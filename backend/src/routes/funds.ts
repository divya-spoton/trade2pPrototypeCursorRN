import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { balancesByUser, ledgerByUser, paymentOrdersByUser, withdrawalsByUser } from '../data/stores.js';
import { generateId, nowIso } from '../utils.js';
import type { LedgerType, LedgerEntry, PaymentOrder, User, Withdrawal } from '../types.js';

export const fundsRouter = Router();

function ensureBalance(userId: string) {
  if (!balancesByUser.has(userId)) {
    balancesByUser.set(userId, { available: 50000, blocked: 0 });
  }
  if (!ledgerByUser.has(userId)) {
    ledgerByUser.set(userId, []);
  }
  if (!paymentOrdersByUser.has(userId)) {
    paymentOrdersByUser.set(userId, new Map());
  }
  if (!withdrawalsByUser.has(userId)) {
    withdrawalsByUser.set(userId, []);
  }
}

function pushLedger(userId: string, type: LedgerType, amount: number, reference?: string) {
  ensureBalance(userId);
  const bal = balancesByUser.get(userId)!;
  const availableAfter = Math.round(bal.available * 100) / 100;
  const entry: LedgerEntry = {
    id: generateId('ldg'),
    userId,
    type,
    amount: Math.round(amount * 100) / 100,
    balance: availableAfter,
    timestamp: nowIso(),
  };
  if (typeof reference === 'string') entry.reference = reference;
  ledgerByUser.get(userId)!.push(entry);
}

// GET /api/funds/balance
fundsRouter.get('/balance', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureBalance(user.id);
  const { available, blocked } = balancesByUser.get(user.id)!;
  const total = Math.round((available + blocked) * 100) / 100;
  return res.status(200).json({ available, blocked, total });
});

// POST /api/funds/deposit
fundsRouter.post('/deposit', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureBalance(user.id);
  const { amount } = req.body ?? {} as { amount?: number };
  if (!Number.isFinite(amount) || amount! <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }
  const orderId = generateId('pay');
  const po: PaymentOrder = {
    id: orderId,
    userId: user.id,
    amount: Math.round(amount! * 100) / 100,
    status: 'pending',
    createdAt: nowIso(),
  };
  paymentOrdersByUser.get(user.id)!.set(orderId, po);
  return res.status(201).json({ orderId, amount: po.amount, status: 'pending' });
});

// POST /api/funds/deposit/verify
fundsRouter.post('/deposit/verify', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureBalance(user.id);
  const { orderId, paymentId, signature } = req.body ?? {} as { orderId?: string; paymentId?: string; signature?: string };
  if (!orderId || typeof orderId !== 'string') {
    return res.status(400).json({ error: 'orderId is required' });
  }
  const store = paymentOrdersByUser.get(user.id)!;
  const po = store.get(orderId);
  if (!po) return res.status(404).json({ error: 'Payment order not found' });
  if (po.status === 'success') {
    const bal = balancesByUser.get(user.id)!;
    return res.status(200).json({ available: bal.available, blocked: bal.blocked, total: bal.available + bal.blocked });
  }
  po.status = 'success';
  po.paymentId = paymentId;
  po.signature = signature;
  store.set(orderId, po);
  const bal = balancesByUser.get(user.id)!;
  bal.available = Math.round((bal.available + po.amount) * 100) / 100;
  balancesByUser.set(user.id, bal);
  pushLedger(user.id, 'DEPOSIT', po.amount, `payment:${orderId}`);
  const total = Math.round((bal.available + bal.blocked) * 100) / 100;
  return res.status(200).json({ available: bal.available, blocked: bal.blocked, total });
});

// POST /api/funds/withdraw
fundsRouter.post('/withdraw', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureBalance(user.id);
  const { amount, bankAccountId } = req.body ?? {} as { amount?: number; bankAccountId?: string };
  if (!Number.isFinite(amount) || amount! <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }
  if (!bankAccountId || typeof bankAccountId !== 'string') {
    return res.status(400).json({ error: 'bankAccountId is required' });
  }
  const bal = balancesByUser.get(user.id)!;
  if (bal.available < amount!) {
    return res.status(400).json({ error: 'Insufficient balance' });
  }
  bal.available = Math.round((bal.available - amount!) * 100) / 100;
  balancesByUser.set(user.id, bal);
  const wd: Withdrawal = {
    id: generateId('wd'),
    userId: user.id,
    amount: Math.round(amount! * 100) / 100,
    bankAccountId,
    status: 'processed',
    createdAt: nowIso(),
  };
  withdrawalsByUser.get(user.id)!.push(wd);
  pushLedger(user.id, 'WITHDRAWAL', -wd.amount, `withdrawal:${wd.id}`);
  const total = Math.round((bal.available + bal.blocked) * 100) / 100;
  return res.status(200).json({ success: true, withdrawalId: wd.id, balance: { available: bal.available, blocked: bal.blocked, total } });
});

// GET /api/funds/ledger
fundsRouter.get('/ledger', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureBalance(user.id);
  return res.status(200).json(ledgerByUser.get(user.id) || []);
});


