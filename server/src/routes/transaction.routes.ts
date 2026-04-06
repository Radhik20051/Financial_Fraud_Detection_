import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User';
import Transaction from '../models/Transaction';
import AuditLog from '../models/AuditLog';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  addTransactionToNeo4j,
  detectVelocityAnomaly,
  detectRingPattern,
  detectStarPattern,
} from '../services/neo4j.service';
import { predictFraudWithDetails, mapTransactionToFeatures } from '../services/ml.service';

function generateIdempotencyKey(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const router = Router();

const MAX_TRANSACTION_LIMIT = 500000; // ₹5 lakhs max per transaction

// ─── GET /api/transactions/my ─────────────────────────────────────────────────
router.get('/my', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const transactions = await Transaction.find({ user: req.user!.id })
      .populate('counterparty', 'username full_name')
      .sort({ timestamp: -1 })
      .limit(100);
    res.json(transactions);
  } catch (err) {
    console.error('[Transaction] Fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── POST /api/transactions/send ─────────────────────────────────────────────
router.post(
  '/send',
  authMiddleware,
  [
    body('recipient_username').trim().notEmpty().withMessage('Recipient username is required'),
    body('amount').isFloat({ min: 0.01, max: MAX_TRANSACTION_LIMIT }).withMessage(`Amount must be between ₹0.01 and ₹${MAX_TRANSACTION_LIMIT}`),
    body('mpin').matches(/^\d{6}$/).withMessage('MPIN must be 6 digits'),
    body('description').optional().trim(),
    body('sender_lat').optional().isFloat(),
    body('sender_long').optional().isFloat(),
    body('idempotency_key').optional().isUUID().withMessage('Idempotency key must be a valid UUID'),
  ],
  async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    try {
      const {
        recipient_username,
        amount,
        mpin,
        description,
        sender_lat,
        sender_long,
        idempotency_key,
      } = req.body as {
        recipient_username: string;
        amount: number;
        mpin: string;
        description?: string;
        sender_lat?: number;
        sender_long?: number;
        idempotency_key?: string;
      };

      const senderId = req.user!.id;

      // ── Idempotency check ─────────────────────────────────────────────────────
      if (idempotency_key) {
        const existingTx = await Transaction.findOne({ idempotency_key });
        if (existingTx) {
          console.log(`[Transaction] Duplicate request detected: ${idempotency_key}`);
          res.json({
            message: 'Transaction already processed',
            transaction: {
              id: existingTx._id,
              amount: existingTx.transaction_amount,
              status: existingTx.status,
              is_fraud: existingTx.is_fraud,
            },
          });
          return;
        }
      }

      // ── Verify sender + MPIN ─────────────────────────────────────────────
      const sender = await User.findById(senderId);
      if (!sender) {
        res.status(404).json({ message: 'Sender account not found' });
        return;
      }

      const mpinMatch = await bcrypt.compare(mpin, sender.mpin);
      if (!mpinMatch) {
        res.status(401).json({ message: 'Incorrect MPIN' });
        return;
      }

      // ── Verify receiver ──────────────────────────────────────────────────
      const receiver = await User.findOne({ username: recipient_username });
      if (!receiver) {
        res.status(404).json({ message: 'Recipient not found' });
        return;
      }

      if (receiver._id.toString() === senderId) {
        res.status(400).json({ message: 'Cannot send money to yourself' });
        return;
      }

      // ── Balance check ────────────────────────────────────────────────────
      const txAmount = Number(amount);
      if (sender.balance < txAmount) {
        res.status(400).json({ message: 'Insufficient balance' });
        return;
      }

      // ── Rate limiting check ─────────────────────────────────────────────
      const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
      const recentTxCount = await Transaction.countDocuments({
        user: senderId,
        timestamp: { $gte: oneMinuteAgo },
      });
      if (recentTxCount >= 10) {
        res.status(429).json({ message: 'Too many requests. Please wait before sending another transaction.' });
        return;
      }

      // ── Compute transaction metadata ─────────────────────────────────────
      const now = new Date();
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const ip =
        (req.headers['x-forwarded-for'] as string | undefined)
          ?.split(',')[0]
          ?.trim() ||
        req.ip ||
        '0.0.0.0';

      const [dailyCount, weeklyDebits, failed7d, prevFraud, lastTx] =
        await Promise.all([
          Transaction.countDocuments({ user: senderId, timestamp: { $gte: startOfDay } }),
          Transaction.find({
            user: senderId,
            transaction_type: 'DEBIT',
            timestamp: { $gte: weekAgo },
          }),
          Transaction.countDocuments({
            user: senderId,
            status: 'FAILED',
            timestamp: { $gte: weekAgo },
          }),
          Transaction.countDocuments({ user: senderId, is_fraud: true }),
          Transaction.findOne({ user: senderId }).sort({ timestamp: -1 }),
        ]);

      const avg7d =
        weeklyDebits.length > 0
          ? weeklyDebits.reduce((s, t) => s + t.transaction_amount, 0) /
            weeklyDebits.length
          : 0;

      const timeSinceLast = lastTx
        ? Math.floor((now.getTime() - lastTx.timestamp.getTime()) / 60000)
        : 0;

      const accountAge = Math.floor(
        (now.getTime() - (sender as any).createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );

      const weeklyWithDist = weeklyDebits.filter(
        (t) => t.transaction_distance != null && t.transaction_distance > 0
      );
      const distAvg7d =
        weeklyWithDist.length > 0
          ? weeklyWithDist.reduce((s, t) => s + (t.transaction_distance ?? 0), 0) /
            weeklyWithDist.length
          : 0;

      // IP flag: true if this is the user's first time using this IP (after initial tx)
      const prevIpTx = await Transaction.findOne({ user: senderId, ip_address: ip });
      const ipFlag = prevIpTx === null && lastTx !== null;

      const transactionHour = now.getHours();
      const isWeekend = now.getDay() === 0 || now.getDay() === 6;
      const isNight = transactionHour >= 22 || transactionHour < 6;
      const txToBalanceRatio = sender.balance > 0 ? txAmount / sender.balance : 1;

      // ── Neo4j anomaly detection ──────────────────────────────────────────
      console.log(`[Transaction] Checking fraud for ${sender.username} -> ${recipient_username}, amount: ${txAmount}`);
      
      const [velocityAnomaly, ringPattern, starPattern] = await Promise.all([
        detectVelocityAnomaly({
          senderUsername: sender.username,
          transaction_amount: txAmount,
        }),
        detectRingPattern(sender.username),
        detectStarPattern(sender.username),
      ]);

      console.log(`[Transaction] Graph results - velocity: ${velocityAnomaly}, ring: ${ringPattern}, star: ${starPattern}`);

      const is_fraud = velocityAnomaly || ringPattern || starPattern;
      let fraudType: string | null = null;

      if (velocityAnomaly) fraudType = 'VELOCITY';
      else if (ringPattern) fraudType = 'RING';
      else if (starPattern) fraudType = 'STAR';

      // ── ML-based fraud detection ──────────────────────────────────────────
      console.log(`[Transaction] ML features: ipFlag=${ipFlag}, prevFraud=${prevFraud}, dailyCount=${dailyCount}, failed7d=${failed7d}, accountAge=${accountAge}, isWeekend=${isWeekend}, isNight=${isNight}, timeSinceLast=${timeSinceLast}, distAvg7d=${distAvg7d}, txToBalanceRatio=${txToBalanceRatio.toFixed(4)}`);
      
      const mlFeatures = mapTransactionToFeatures({
        ip_address_flag: ipFlag,
        previous_fraudulent_activity: prevFraud,
        daily_transaction_count: dailyCount + 1,
        failed_transaction_count_7d: failed7d,
        account_age: accountAge,
        transaction_distance: undefined,
        is_weekend: isWeekend,
        is_night: isNight,
        time_since_last_transaction: timeSinceLast,
        distance_avg_transaction_7d: distAvg7d,
        transaction_to_balance_ratio: txToBalanceRatio,
      });
      
      let mlFraudFlag = false;
      let mlProbability = 0;
      let mlAnomaly = false;
      let mlAnomalyScore = 0;
      let mlFraudReason = 'NORMAL';
      let mlModelVersion = 'unknown';
      
      try {
        const mlDetails = await predictFraudWithDetails(mlFeatures);
        mlFraudFlag = mlDetails.xgboost.is_fraud;
        mlProbability = mlDetails.xgboost.probability;
        mlAnomaly = mlDetails.isolation_forest.is_anomaly;
        mlAnomalyScore = mlDetails.isolation_forest.anomaly_score;
        mlFraudReason = mlDetails.combined.fraud_reason;
        mlModelVersion = mlDetails.model_version || '1.0.0';
        console.log(`[Transaction] ML results - xgb_prob: ${mlProbability.toFixed(4)}, xgb_fraud: ${mlFraudFlag}, anomaly: ${mlAnomaly}, anomaly_score: ${mlAnomalyScore.toFixed(4)}`);
      } catch (mlError) {
        console.error('[Transaction] ML prediction failed:', mlError);
        // Continue without ML blocking - fall back to graph-only
      }

      // Combine graph-based and ML-based fraud detection
      let finalIsFraud = is_fraud || mlFraudFlag || mlAnomaly;
      let finalFraudType = fraudType;

      if (mlAnomaly && !is_fraud && !mlFraudFlag) {
        finalFraudType = 'ANOMALY';
      } else if (mlFraudFlag && !is_fraud) {
        finalFraudType = 'ML_MODEL';
      } else if (mlFraudFlag && is_fraud) {
        finalFraudType = 'COMBINED';
      } else if (mlAnomaly && is_fraud) {
        finalFraudType = 'COMBINED';
      }

      const finalStatus = finalIsFraud ? 'FRAUD' : 'SUCCESS';

      console.log(`[Transaction] Final decision - is_fraud: ${finalIsFraud}, fraud_type: ${finalFraudType}, status: ${finalStatus}`);

      // ── Update balances only if NOT fraud ─────────────────────────────────
      if (!finalIsFraud) {
        sender.balance = sender.balance - txAmount;
        receiver.balance = receiver.balance + txAmount;
      }

      // ── Create transaction document for sender ───────────────────────────
      const senderTx = new Transaction({
        user: sender._id,
        counterparty: receiver._id,
        transaction_amount: txAmount,
        transaction_type: 'DEBIT',
        description,
        status: finalStatus,
        account_balance: sender.balance,
        ip_address: ip,
        ip_address_flag: ipFlag,
        previous_fraudulent_activity: prevFraud,
        daily_transaction_count: dailyCount + 1,
        avg_transaction_amount_7d: avg7d,
        failed_transaction_count_7d: failed7d,
        account_age: accountAge,
        timestamp: now,
        transaction_hour: transactionHour,
        is_weekend: isWeekend,
        is_night: isNight,
        time_since_last_transaction: timeSinceLast,
        transaction_to_balance_ratio: txToBalanceRatio,
        sender_lat: sender_lat ?? null,
        sender_long: sender_long ?? null,
        distance_avg_transaction_7d: distAvg7d,
        is_fraud: finalIsFraud,
        ml_probability: mlProbability,
        fraud_type: finalFraudType,
        anomaly_score: mlAnomalyScore,
        fraud_reason: mlFraudReason,
        idempotency_key: idempotency_key || generateIdempotencyKey(),
        model_version: mlModelVersion,
        confirmed_fraud: null, // Pending review
      });

      // ── Create receiver transaction ONLY if not fraud ───────────────────
      let receiverTx = null;
      if (!finalIsFraud) {
        receiverTx = new Transaction({
          user: receiver._id,
          counterparty: sender._id,
          transaction_amount: txAmount,
          transaction_type: 'CREDIT',
          description,
          status: 'SUCCESS',
          account_balance: receiver.balance,
          ip_address: ip,
          timestamp: now,
          transaction_hour: transactionHour,
          is_weekend: isWeekend,
          is_night: isNight,
          is_fraud: false,
          idempotency_key: idempotency_key ? `${idempotency_key}-receiver` : undefined,
          model_version: mlModelVersion,
        });
      }

      // ── Persist transactions ─────────────────────────────────────────────────
      const useTransactions = process.env.MONGO_USE_TRANSACTIONS === 'true';

      if (useTransactions) {
        const session = await mongoose.startSession();
        try {
          session.startTransaction();

          await senderTx.save({ session });
          if (receiverTx) {
            await receiverTx.save({ session });
          }
          await sender.save({ session });
          await receiver.save({ session });

          await session.commitTransaction();
        } catch (dbError) {
          await session.abortTransaction();
          console.warn('[Transaction] Transaction failed, aborting');
          throw dbError;
        } finally {
          session.endSession();
        }
      } else {
        // Standalone MongoDB
        if (receiverTx) {
          await Promise.all([
            senderTx.save(),
            receiverTx.save(),
            sender.save(),
            receiver.save(),
          ]);
        } else {
          await Promise.all([
            senderTx.save(),
            sender.save(),
          ]);
        }
      }

      // ── Create audit log ─────────────────────────────────────────────────
      try {
        await AuditLog.create({
          transaction_id: senderTx._id,
          event_type: finalIsFraud ? 'FRAUD_DETECTED' : 'TRANSACTION_CREATED',
          input_data: {
            sender_username: sender.username,
            receiver_username: receiver.username,
            amount: txAmount,
            ip_address: ip,
            sender_lat: sender_lat ?? null,
            sender_long: sender_long ?? null,
          },
          ml_results: {
            xgboost: { probability: mlProbability, is_fraud: mlFraudFlag },
            isolation_forest: { is_anomaly: mlAnomaly, anomaly_score: mlAnomalyScore },
            combined: { is_fraud: finalIsFraud, fraud_reason: mlFraudReason },
          },
          graph_results: {
            velocity_anomaly: velocityAnomaly,
            ring_pattern: ringPattern,
            star_pattern: starPattern,
          },
          decision: {
            blocked: finalIsFraud,
            fraud_type: finalFraudType,
            reason: finalIsFraud ? `Fraud detected via ${finalFraudType}` : 'Approved',
          },
          model_version: mlModelVersion,
          actor_type: 'SYSTEM',
        });
      } catch (auditError) {
        console.error('[Audit] Failed to create audit log:', auditError);
        // Don't fail transaction for audit log errors
      }

      // ── Neo4j graph update (non-blocking) ─────────────────────────────────
      const neo4jPromise = addTransactionToNeo4j({
        _id: senderTx._id as any,
        senderUsername: sender.username,
        receiverUsername: receiver.username,
        transaction_amount: txAmount,
        description,
        status: finalStatus,
        ip_address: ip,
        is_fraud: finalIsFraud,
      });
      
      neo4jPromise
        .then(() => console.log('[Neo4j] Transaction logged successfully'))
        .catch((err) => {
          console.error('[Neo4j] Failed to log transaction:', err);
        });

      res.json({
        message: finalIsFraud
          ? 'Transaction blocked: flagged as suspicious'
          : 'Transaction successful',
        transaction: {
          id: senderTx._id,
          amount: txAmount,
          recipient: receiver.username,
          recipient_name: receiver.full_name,
          status: finalStatus,
          is_fraud: finalIsFraud,
          ml_probability: mlProbability,
          new_balance: sender.balance,
        },
      });
    } catch (err) {
      console.error('[Transaction] Send error:', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

export default router;
