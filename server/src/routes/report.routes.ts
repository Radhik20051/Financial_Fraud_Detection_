import { Router, Request, Response } from 'express';
import Transaction from '../models/Transaction';
import { adminMiddleware } from '../middleware/admin.middleware';

const router = Router();

router.use(adminMiddleware);

router.get('/transactions/csv', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, from, to } = req.query;
    const filter: Record<string, unknown> = {};
    if (status && status !== 'all') {
      filter.status = status.toString().toUpperCase();
    }
    if (from || to) {
      filter.timestamp = {};
      if (from) (filter.timestamp as Record<string, unknown>).$gte = new Date(from as string);
      if (to) (filter.timestamp as Record<string, unknown>).$lte = new Date(to as string);
    }

    const transactions = await Transaction.find(filter)
      .sort({ timestamp: -1 })
      .limit(10000)
      .populate('user', 'username')
      .populate('counterparty', 'username');

    const headers = ['ID', 'Sender', 'Receiver', 'Amount', 'Type', 'Status', 'Fraud', 'Date', 'Description'];
    const rows = transactions.map(tx => [
      (tx as any)._id.toString(),
      (tx as any).user?.username ?? 'Unknown',
      (tx as any).counterparty?.username ?? 'Unknown',
      tx.transaction_amount,
      tx.transaction_type,
      tx.status,
      tx.is_fraud ? 'Yes' : 'No',
      tx.timestamp.toISOString(),
      (tx.description ?? '').replace(/"/g, '""'),
    ]);

    const escape = (v: unknown) => {
      const s = String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const csv = [headers.join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="transactions_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('[Reports] CSV error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
