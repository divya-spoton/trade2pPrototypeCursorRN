// Shared types

export type KycStatus = 'unverified' | 'pending' | 'approved' | 'rejected';

export interface User {
  id: string; // same as firebaseUid for prototype
  firebaseUid: string;
  phone: string;
  email: string;
  fullName: string;
  username: string;
  pan: string;
  bankAccount: string;
  token: string; // prototype token
  kycStatus: KycStatus;
  kycDocuments: string[]; // base64 strings
  createdAt: string;
  updatedAt: string;
}

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type OrderStatus = 'OPEN' | 'EXECUTED' | 'CANCELLED';

export interface Holding {
  id: string;
  symbol: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  lastUpdated: string;
}

export interface Order {
  id: string;
  userId: string;
  symbol: string;
  orderType: OrderType;
  side: OrderSide;
  quantity: number;
  price?: number; // for LIMIT
  status: OrderStatus;
  amount: number; // quantity * execution price (for MARKET) or limit price
  createdAt: string;
  updatedAt: string;
}

export interface Trade {
  id: string;
  orderId: string;
  userId: string;
  symbol: string;
  side: OrderSide;
  quantity: number;
  price: number; // execution price
  executedAt: string;
}

export type LedgerType = 'DEPOSIT' | 'WITHDRAWAL' | 'ORDER' | 'TRADE';

export interface Balance {
  available: number;
  blocked: number;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  type: LedgerType;
  amount: number; // positive for credit, negative for debit
  balance: number; // available balance after the entry
  timestamp: string;
  reference?: string;
}

export interface PaymentOrder {
  id: string;
  userId: string;
  amount: number;
  status: 'pending' | 'success' | 'failed';
  createdAt: string;
  paymentId?: string;
  signature?: string;
}

export interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  bankAccountId: string;
  status: 'processed' | 'failed';
  createdAt: string;
}


