import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { ordersByUser, tradesByUser, balancesByUser } from '../data/stores.js';
import { findSymbolInfo, getPrice } from '../data/market.js';
import { generateId, nowIso } from '../utils.js';
import { LedgerType } from '../types.js';
import type { Order, OrderSide, OrderType, OrderStatus, Trade, User } from '../types.js';
import { ledgerByUser } from '../data/stores.js';

export const ordersRouter = Router();

function ensureOrderStore(userId: string) {
  if (!ordersByUser.has(userId)) ordersByUser.set(userId, new Map());
}

function ensureTradesStore(userId: string) {
  if (!tradesByUser.has(userId)) tradesByUser.set(userId, []);
}

function ensureBalance(userId: string) {
  if (!balancesByUser.has(userId)) {
    balancesByUser.set(userId, { available: 50000, blocked: 0 });
  }
  if (!ledgerByUser.has(userId)) {
    ledgerByUser.set(userId, []);
  }
}

function pushLedger(userId: string, type: LedgerType, amount: number, reference?: string) {
  ensureBalance(userId);
  const bal = balancesByUser.get(userId)!;
  const availableAfter = Math.round(bal.available * 100) / 100;
  const entry = {
    id: generateId('ldg'),
    userId,
    type,
    amount: Math.round(amount * 100) / 100,
    balance: availableAfter,
    timestamp: nowIso(),
  };
  if (typeof reference === 'string') (entry as any).reference = reference;
  ledgerByUser.get(userId)!.push(entry as any);
}

// POST /api/orders
ordersRouter.post('/', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureOrderStore(user.id);
  ensureTradesStore(user.id);
  ensureBalance(user.id);

  const { symbol, orderType, side, quantity, price } = req.body ?? {} as {
    symbol?: string; orderType?: OrderType; side?: OrderSide; quantity?: number; price?: number;
  };
  if (!symbol || !findSymbolInfo(symbol)) {
    return res.status(400).json({ error: 'Valid symbol is required' });
  }
  if (orderType !== 'MARKET' && orderType !== 'LIMIT') {
    return res.status(400).json({ error: 'orderType must be MARKET or LIMIT' });
  }
  if (side !== 'BUY' && side !== 'SELL') {
    return res.status(400).json({ error: 'side must be BUY or SELL' });
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return res.status(400).json({ error: 'quantity must be a positive number' });
  }
  if (orderType === 'LIMIT' && (!Number.isFinite(price!) || price! <= 0)) {
    return res.status(400).json({ error: 'price must be a positive number for LIMIT orders' });
  }

  const id = generateId('ord');
  const createdAt = nowIso();
  let status: OrderStatus = 'OPEN';
  let executionPrice: number | undefined = price;

  if (orderType === 'MARKET') {
    executionPrice = getPrice(symbol);
    status = 'EXECUTED';
  }

  const amount = Math.round(((executionPrice ?? price ?? 0) * quantity) * 100) / 100;
  const order: Order = {
    id,
    userId: user.id,
    symbol: symbol.toUpperCase(),
    orderType,
    side,
    quantity,
    price,
    status,
    amount,
    createdAt,
    updatedAt: createdAt,
  };
  ordersByUser.get(user.id)!.set(id, order);

  if (status === 'EXECUTED') {
    const bal = balancesByUser.get(user.id)!;
    if (order.side === 'BUY') {
      if (bal.available < amount) {
        ordersByUser.get(user.id)!.delete(id);
        return res.status(400).json({ error: 'Insufficient balance for MARKET BUY' });
      }
      bal.available = Math.round((bal.available - amount) * 100) / 100;
      balancesByUser.set(user.id, bal);
      pushLedger(user.id, 'ORDER', -amount, `order:${id}`);
    } else {
      const credit = amount;
      bal.available = Math.round((bal.available + credit) * 100) / 100;
      balancesByUser.set(user.id, bal);
      pushLedger(user.id, 'ORDER', credit, `order:${id}`);
    }

    const trade: Trade = {
      id: generateId('trd'),
      orderId: id,
      userId: user.id,
      symbol: order.symbol,
      side: order.side,
      quantity: order.quantity,
      price: executionPrice!,
      executedAt: nowIso(),
    };
    tradesByUser.get(user.id)!.push(trade);
  } else {
    const bal = balancesByUser.get(user.id)!;
    if (order.side === 'BUY') {
      const blockAmount = Math.round(((price ?? 0) * quantity) * 100) / 100;
      if (bal.available < blockAmount) {
        ordersByUser.get(user.id)!.delete(id);
        return res.status(400).json({ error: 'Insufficient balance to place LIMIT BUY' });
      }
      bal.available = Math.round((bal.available - blockAmount) * 100) / 100;
      bal.blocked = Math.round((bal.blocked + blockAmount) * 100) / 100;
      balancesByUser.set(user.id, bal);
      pushLedger(user.id, 'ORDER', -blockAmount, `order:block:${id}`);
    }
  }

  return res.status(201).json(order);
});

// GET /api/orders
ordersRouter.get('/', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureOrderStore(user.id);
  const statusFilter = (req.query.status as string | undefined)?.toUpperCase();
  const all = Array.from(ordersByUser.get(user.id)!.values());
  const filtered = statusFilter && ['OPEN', 'EXECUTED', 'CANCELLED'].includes(statusFilter)
    ? all.filter((o) => o.status === statusFilter)
    : all;
  return res.status(200).json(filtered);
});

// DELETE /api/orders/:id
ordersRouter.delete('/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  ensureOrderStore(user.id);
  ensureBalance(user.id);
  const id = String(req.params.id);
  const store = ordersByUser.get(user.id)!;
  const order = store.get(id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'EXECUTED') return res.status(400).json({ error: 'Cannot cancel executed order' });
  if (order.status === 'CANCELLED') return res.status(200).json(order);
  order.status = 'CANCELLED';
  order.updatedAt = nowIso();
  store.set(id, order);
  if (order.orderType === 'LIMIT' && order.side === 'BUY' && Number.isFinite(order.price)) {
    const unblockAmount = Math.round(((order.price ?? 0) * order.quantity) * 100) / 100;
    const bal = balancesByUser.get(user.id)!;
    bal.blocked = Math.max(0, Math.round((bal.blocked - unblockAmount) * 100) / 100);
    bal.available = Math.round((bal.available + unblockAmount) * 100) / 100;
    balancesByUser.set(user.id, bal);
    pushLedger(user.id, 'ORDER', unblockAmount, `order:release:${id}`);
  }
  return res.status(200).json(order);
});


