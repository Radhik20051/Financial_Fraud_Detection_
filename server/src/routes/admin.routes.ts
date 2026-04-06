import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import Transaction from '../models/Transaction';
import User from '../models/User';
import AuditLog from '../models/AuditLog';
import { adminMiddleware } from '../middleware/admin.middleware';

const router = Router();

router.use(adminMiddleware);

// ─── GET /api/admin/metrics ───────────────────────────────────────────────────
router.get('/metrics', async (_req: Request, res: Response): Promise<void> => {
  try {
    const totalTx = await Transaction.countDocuments();
    const flaggedTx = await Transaction.countDocuments({ is_fraud: true });
    const confirmedFraud = await Transaction.countDocuments({ confirmed_fraud: true });
    const falsePositives = await Transaction.countDocuments({ confirmed_fraud: false });
    const pendingReview = await Transaction.countDocuments({ 
      is_fraud: true, 
      confirmed_fraud: null 
    });

    // Calculate metrics
    const TP = confirmedFraud;
    const FP = falsePositives;
    const FN = flaggedTx - confirmedFraud;
    const TN = totalTx - flaggedTx;

    const precision = TP + FP > 0 ? (TP / (TP + FP)) * 100 : 0;
    const recall = TP + FN > 0 ? (TP / (TP + FN)) * 100 : 0;
    const fpr = FP + TN > 0 ? (FP / (FP + TN)) * 100 : 0;
    const fnr = FN + TP > 0 ? (FN / (FN + TP)) * 100 : 0;
    const accuracy = totalTx > 0 ? ((TP + TN) / totalTx) * 100 : 0;

    res.json({
      totals: {
        transactions: totalTx,
        flagged: flaggedTx,
        confirmed_fraud: confirmedFraud,
        false_positives: falsePositives,
        pending_review: pendingReview,
      },
      metrics: {
        precision: precision.toFixed(2) + '%',
        recall: recall.toFixed(2) + '%',
        false_positive_rate: fpr.toFixed(2) + '%',
        false_negative_rate: fnr.toFixed(2) + '%',
        accuracy: accuracy.toFixed(2) + '%',
      },
      raw: { TP, FP, FN, TN },
    });
  } catch (err) {
    console.error('[Admin] Metrics error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── POST /api/admin/transactions/:id/confirm-fraud ───────────────────────────
router.post('/transactions/:id/confirm-fraud', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = new mongoose.Types.ObjectId(req.user!.id);

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      res.status(404).json({ message: 'Transaction not found' });
      return;
    }

    if (!transaction.is_fraud) {
      res.status(400).json({ message: 'Transaction was not flagged as fraud' });
      return;
    }

    transaction.confirmed_fraud = true;
    transaction.fraud_confirmed_at = new Date();
    transaction.fraud_confirmed_by = adminId;
    await transaction.save();

    await AuditLog.create({
      transaction_id: transaction._id,
      event_type: 'FRAUD_CONFIRMED',
      decision: {
        blocked: true,
        fraud_type: transaction.fraud_type,
        reason: 'Admin confirmed fraud after review',
      },
      actor_type: 'ADMIN',
      actor_id: adminId,
      notes: req.body.notes || 'Confirmed as actual fraud',
    });

    res.json({ message: 'Fraud confirmed', transaction });
  } catch (err) {
    console.error('[Admin] Confirm fraud error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── POST /api/admin/transactions/:id/mark-false-positive ─────────────────────
router.post('/transactions/:id/mark-false-positive', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = new mongoose.Types.ObjectId(req.user!.id);

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      res.status(404).json({ message: 'Transaction not found' });
      return;
    }

    if (!transaction.is_fraud) {
      res.status(400).json({ message: 'Transaction was not flagged as fraud' });
      return;
    }

    transaction.confirmed_fraud = false;
    transaction.fraud_confirmed_at = new Date();
    transaction.fraud_confirmed_by = adminId;
    
    // Reverse the transaction - return money to sender
    const sender = await User.findById(transaction.user);
    const receiver = await User.findById(transaction.counterparty);

    if (sender && receiver) {
      sender.balance = sender.balance + transaction.transaction_amount;
      receiver.balance = receiver.balance - transaction.transaction_amount;
      await Promise.all([sender.save(), receiver.save()]);
    }

    transaction.status = 'SUCCESS';
    await transaction.save();

    await AuditLog.create({
      transaction_id: transaction._id,
      event_type: 'FALSE_POSITIVE_CONFIRMED',
      decision: {
        blocked: false,
        fraud_type: transaction.fraud_type,
        reason: 'Admin marked as false positive - transaction reversed',
      },
      actor_type: 'ADMIN',
      actor_id: adminId,
      notes: req.body.notes || 'Marked as false positive, transaction reversed',
    });

    res.json({ message: 'Marked as false positive, transaction reversed', transaction });
  } catch (err) {
    console.error('[Admin] False positive error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── POST /api/admin/transactions/:id/override ─────────────────────────────────
router.post('/transactions/:id/override', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { override, notes } = req.body;
    const adminId = new mongoose.Types.ObjectId(req.user!.id);

    if (override !== 'approve' && override !== 'block') {
      res.status(400).json({ message: 'Override must be "approve" or "block"' });
      return;
    }

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      res.status(404).json({ message: 'Transaction not found' });
      return;
    }

    const isApproved = override === 'approve';
    
    if (isApproved && transaction.is_fraud) {
      // Override fraud - allow transaction
      const sender = await User.findById(transaction.user);
      const receiver = await User.findById(transaction.counterparty);

      if (sender && receiver && !transaction.is_fraud) {
        sender.balance = sender.balance + transaction.transaction_amount;
        receiver.balance = receiver.balance - transaction.transaction_amount;
        await Promise.all([sender.save(), receiver.save()]);
      }

      transaction.status = 'SUCCESS';
      transaction.is_fraud = false;
      transaction.confirmed_fraud = false;
      transaction.fraud_confirmed_at = new Date();
      transaction.fraud_confirmed_by = adminId;
      await transaction.save();

      await AuditLog.create({
        transaction_id: transaction._id,
        event_type: 'FRAUD_OVERRIDE',
        decision: {
          blocked: false,
          reason: 'Admin override: approved transaction',
        },
        actor_type: 'ADMIN',
        actor_id: adminId,
        notes: notes || 'Admin override - transaction approved',
      });

      res.json({ message: 'Transaction approved by admin', transaction });
    } else if (!isApproved && !transaction.is_fraud) {
      // Block legitimate transaction
      transaction.status = 'FRAUD';
      transaction.is_fraud = true;
      transaction.confirmed_fraud = true;
      transaction.fraud_type = 'ADMIN_OVERRIDE';
      transaction.fraud_confirmed_at = new Date();
      transaction.fraud_confirmed_by = adminId;
      await transaction.save();

      await AuditLog.create({
        transaction_id: transaction._id,
        event_type: 'FRAUD_DETECTED',
        decision: {
          blocked: true,
          fraud_type: 'ADMIN_OVERRIDE',
          reason: 'Admin override: blocked transaction',
        },
        actor_type: 'ADMIN',
        actor_id: adminId,
        notes: notes || 'Admin override - transaction blocked',
      });

      res.json({ message: 'Transaction blocked by admin', transaction });
    } else {
      res.status(400).json({ message: 'Invalid override action for this transaction state' });
    }
  } catch (err) {
    console.error('[Admin] Override error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── GET /api/admin/audit-logs ────────────────────────────────────────────────
router.get('/audit-logs', async (req: Request, res: Response): Promise<void> => {
  try {
    const { transaction_id, event_type, page = '1', limit = '50' } = req.query;
    
    const filter: Record<string, unknown> = {};
    if (transaction_id) filter.transaction_id = transaction_id;
    if (event_type) filter.event_type = event_type;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('actor_id', 'username'),
      AuditLog.countDocuments(filter),
    ]);

    res.json({ logs, total, page: pageNum, limit: limitNum });
  } catch (err) {
    console.error('[Admin] Audit logs error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/stats', async (_req: Request, res: Response): Promise<void> => {
  try {
    const [totalTransactions, fraudCount, totalVolume, activeUsers, recentTransactions] = await Promise.all([
      Transaction.countDocuments(),
      Transaction.countDocuments({ is_fraud: true }),
      Transaction.aggregate([{ $group: { _id: null, total: { $sum: '$transaction_amount' } } }]),
      User.countDocuments({ latest_login: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      Transaction.find()
        .sort({ timestamp: -1 })
        .limit(100)
        .populate('user', 'username full_name')
        .populate('counterparty', 'username full_name'),
    ]);

    const totalVol = totalVolume[0]?.total ?? 0;

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const dailyStats = await Transaction.aggregate([
      { $match: { timestamp: { $gte: weekAgo } } },
      {
        $group: {
          _id: {
            day: { $dayOfWeek: '$timestamp' },
            isFraud: '$is_fraud',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.day': 1 } },
    ]);

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const barData = days.map((day, idx) => ({
      day,
      normal: dailyStats.find(d => d._id.day === idx + 1 && !d._id.isFraud)?.count ?? 0,
      fraud: dailyStats.find(d => d._id.day === idx + 1 && d._id.isFraud)?.count ?? 0,
    }));

    const fraudByType = await Transaction.aggregate([
      { $match: { is_fraud: true } },
      {
        $group: {
          _id: '$fraud_type',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalFraud = fraudByType.reduce((s, d) => s + d.count, 0);
    const fraudTypes = [
      { name: 'Velocity', value: Math.round((fraudByType.find(d => d._id === 'VELOCITY')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Geo Anomaly', value: Math.round((fraudByType.find(d => d._id === 'GEO_ANOMALY')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Device', value: Math.round((fraudByType.find(d => d._id === 'DEVICE')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Ring', value: Math.round((fraudByType.find(d => d._id === 'RING')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Star', value: Math.round((fraudByType.find(d => d._id === 'STAR')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'ML Model', value: Math.round((fraudByType.find(d => d._id === 'ML_MODEL')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Anomaly', value: Math.round((fraudByType.find(d => d._id === 'ANOMALY')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Combined', value: Math.round((fraudByType.find(d => d._id === 'COMBINED')?.count ?? 0) / (totalFraud || 1) * 100) },
    ];

    const volumeTrend = await Transaction.aggregate([
      { $match: { timestamp: { $gte: weekAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          vol: { $sum: '$transaction_amount' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 14 },
    ]);

    const lineData = volumeTrend.map(v => ({
      date: v._id.slice(5),
      vol: v.vol,
    }));

    const enrichedTx = recentTransactions.map(tx => ({
      id: (tx as any)._id.toString(),
      sender: (tx as any).user?.username ?? 'Unknown',
      receiver: (tx as any).counterparty?.username ?? 'Unknown',
      amount: tx.transaction_amount,
      date: tx.timestamp.toISOString().slice(0, 10),
      status: tx.status.toLowerCase(),
      is_fraud: tx.is_fraud,
      anomalies: tx.is_fraud ? ['Fraud'] : [],
    }));

    res.json({
      totalTransactions,
      fraudCount,
      totalVolume: totalVol,
      activeUsers,
      barData,
      fraudTypes,
      lineData,
      transactions: enrichedTx,
    });
  } catch (err) {
    console.error('[Admin] Stats error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/transactions', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '50' } = req.query;
    const filter: Record<string, unknown> = {};
    if (status && status !== 'all') {
      filter.status = status.toString().toUpperCase();
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('user', 'username full_name')
        .populate('counterparty', 'username full_name'),
      Transaction.countDocuments(filter),
    ]);

    const data = transactions.map(tx => ({
      id: (tx as any)._id.toString(),
      sender: (tx as any).user?.username ?? 'Unknown',
      receiver: (tx as any).counterparty?.username ?? 'Unknown',
      sender_name: (tx as any).user?.full_name ?? '',
      receiver_name: (tx as any).counterparty?.full_name ?? '',
      amount: tx.transaction_amount,
      type: tx.transaction_type,
      description: tx.description ?? '',
      date: tx.timestamp.toISOString(),
      status: tx.status.toLowerCase(),
      is_fraud: tx.is_fraud,
      anomalies: tx.is_fraud ? ['FRAUD'] : [],
    }));

    res.json({ transactions: data, total, page: pageNum, limit: limitNum });
  } catch (err) {
    console.error('[Admin] Transactions error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/users', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .select('-mpin -totpSecret'),
      User.countDocuments(),
    ]);

    const withStats = await Promise.all(
      users.map(async (u) => {
        const [txCount, fraudCount] = await Promise.all([
          Transaction.countDocuments({ user: u._id }),
          Transaction.countDocuments({ user: u._id, is_fraud: true }),
        ]);
        return {
          id: u._id.toString(),
          username: u.username,
          full_name: u.full_name ?? '',
          gender: u.gender ?? '',
          pan_card: u.pan_card ?? '',
          balance: u.balance,
          latest_login: u.latest_login,
          createdAt: u.createdAt,
          txCount,
          fraudCount,
        };
      })
    );

    res.json({ users: withStats, total, page: pageNum, limit: limitNum });
  } catch (err) {
    console.error('[Admin] Users error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/users/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).select('-mpin -totpSecret');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const [txCount, fraudCount, transactions] = await Promise.all([
      Transaction.countDocuments({ user: user._id }),
      Transaction.countDocuments({ user: user._id, is_fraud: true }),
      Transaction.find({ user: user._id })
        .sort({ timestamp: -1 })
        .limit(20)
        .populate('counterparty', 'username full_name'),
    ]);

    res.json({
      user: {
        id: user._id.toString(),
        username: user.username,
        full_name: user.full_name ?? '',
        gender: user.gender ?? '',
        pan_card: user.pan_card ?? '',
        balance: user.balance,
        latest_login: user.latest_login,
        createdAt: user.createdAt,
      },
      stats: { txCount, fraudCount },
      recentTransactions: transactions.map(tx => ({
        id: (tx as any)._id.toString(),
        counterparty: (tx as any).counterparty?.username ?? 'Unknown',
        amount: tx.transaction_amount,
        type: tx.transaction_type,
        status: tx.status.toLowerCase(),
        is_fraud: tx.is_fraud,
        timestamp: tx.timestamp,
      })),
    });
  } catch (err) {
    console.error('[Admin] User detail error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
