import { Router, Request, Response } from 'express';
import Transaction from '../models/Transaction';
import User from '../models/User';
import { adminMiddleware } from '../middleware/admin.middleware';

const router = Router();

router.use(adminMiddleware);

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
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalFraud = fraudByType.reduce((s, d) => s + d.count, 0);
    const fraudTypes = [
      { name: 'Velocity', value: Math.round((fraudByType.find(d => d._id === 'FRAUD')?.count ?? 0) / (totalFraud || 1) * 100) },
      { name: 'Geo Anomaly', value: 25 },
      { name: 'Device', value: 20 },
      { name: 'Ring', value: 12 },
      { name: 'Star', value: Math.max(0, 100 - 35 - 25 - 20 - 12) },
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
