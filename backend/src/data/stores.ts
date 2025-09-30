import type { Balance, LedgerEntry, Order, Trade, User, PaymentOrder, Withdrawal, Holding } from '../types.js';

export const usersById = new Map<string, User>();

export const holdingsByUser = new Map<string, Holding[]>();
export const ordersByUser = new Map<string, Map<string, Order>>();
export const tradesByUser = new Map<string, Trade[]>();

export const balancesByUser = new Map<string, Balance>();
export const ledgerByUser = new Map<string, LedgerEntry[]>();
export const paymentOrdersByUser = new Map<string, Map<string, PaymentOrder>>();
export const withdrawalsByUser = new Map<string, Withdrawal[]>();


