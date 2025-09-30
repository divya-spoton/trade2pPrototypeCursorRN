import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { holdingsByUser } from '../data/stores.js';
import { getPrice } from '../data/market.js';
import { nowIso } from '../utils.js';
import type { Holding, User } from '../types.js';

export const holdingsRouter = Router();

function ensureUserHoldings(userId: string) {
  if (holdingsByUser.has(userId)) return;
  const now = nowIso();
  const picks = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'HINDUNILVR', 'ICICIBANK', 'ITC'];
  const rows: Holding[] = picks.map((sym, idx) => {
    const cp = getPrice(sym);
    const qty = [10, 5, 8, 12, 7, 15, 20][idx] || 5;
    const avg = Math.max(1, Math.round((cp * (0.95 + Math.random() * 0.1)) * 100) / 100);
    return {
      id: String(idx + 1),
      symbol: sym,
      quantity: qty,
      avgPrice: avg,
      currentPrice: cp,
      lastUpdated: now,
    };
  });
  holdingsByUser.set(userId, rows);
}

// GET /api/holdings
holdingsRouter.get('/', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureUserHoldings(user.id);
  const updated = (holdingsByUser.get(user.id) || []).map((h) => ({
    ...h,
    currentPrice: getPrice(h.symbol),
    lastUpdated: nowIso(),
  }));
  return res.status(200).json(updated);
});


