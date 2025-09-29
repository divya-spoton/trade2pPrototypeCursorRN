import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { tradesByUser } from '../data/stores.js';
import { getPrice } from '../data/market.js';
import type { Trade, User } from '../types.js';

export const tradesRouter = Router();

// GET /api/trades
tradesRouter.get('/', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  const trades = (tradesByUser.get(user.id) || []).map((t) => {
    const current = getPrice(t.symbol);
    const direction = t.side === 'BUY' ? 1 : -1;
    const pnl = Math.round(((current - t.price) * direction * t.quantity) * 100) / 100;
    return { ...t, currentPrice: current, pnl } as Trade & { currentPrice: number; pnl: number };
  });
  return res.status(200).json(trades);
});


