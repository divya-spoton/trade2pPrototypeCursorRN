import { Router, type Request, type Response } from 'express';
import { getQuote, SYMBOLS } from '../data/market.js';

export const marketRouter = Router();

// GET /api/market/quote/:symbol
marketRouter.get('/quote/:symbol', (req: Request, res: Response) => {
  const { symbol } = req.params;
  const q = getQuote(String(symbol));
  if (!q) return res.status(404).json({ error: 'Symbol not found' });
  return res.status(200).json(q);
});

// GET /api/market/search
marketRouter.get('/search', (req: Request, res: Response) => {
  const q = String((req.query.q as string | undefined)?.toUpperCase() || '');
  const results = SYMBOLS.filter((s) =>
    s.symbol.includes(q) || s.name.toUpperCase().includes(q)
  ).map((s) => ({ symbol: s.symbol, name: s.name }));
  return res.status(200).json(results);
});


