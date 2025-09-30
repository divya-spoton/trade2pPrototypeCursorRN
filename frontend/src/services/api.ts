import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = 'http://192.168.4.234:3000/api';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('auth_token');
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {}
  return config;
});

export type ApiUser = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  username?: string;
  kycStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  balance?: number;
};

export type KycPayload = {
  firebaseUid: string;
  email: string;
  fullName: string;
  username: string;
  pan: string;
  bankIfsc: string;
  bankAccount: string;
  panImageBase64: string;
  addressImageBase64: string;
};

function normalizeAuthResponse(raw: any) {
  const token = String(raw.token ?? '');
  const user = {
    id: String(raw?.id ?? raw?.firebaseUid ??''),
    name: String(raw?.fullName ?? raw?.name ?? ''),
    phone: String(raw.phone ?? ''),
    email: raw?.email,
    username: raw?.username,
    kycStatus: raw?.kycStatus?.toUpperCase?.()
  } as ApiUser;

  return { token, user };
}

export async function register(payload: KycPayload) {
  const res = await api.post('/auth/register', payload);
  return normalizeAuthResponse(res.data);
}

export async function login(phone: string, otp: string) {
  const res = await api.post('/auth/login', { phone, otp });
  return normalizeAuthResponse(res.data);
}

export async function getProfile() {
  const res = await api.get('/user/profile');
  return res.data as ApiUser;
}

export async function updateProfile(input: { username?: string }) {
  const res = await api.put('/user/profile', input);
  return res.data as ApiUser;
}

export async function getHoldings() {
  const res = await api.get('/holdings');
  return res.data as Array<{ symbol: string; qty: number; avg: number; ltp: number }>;
}

export async function getMarket() {
  const res = await api.get('/market');
  return res.data as Array<{ symbol: string; price: number; changePct: number }>;
}

export async function getOrders() {
  const res = await api.get('/orders');
  return res.data as Array<{
    id: string;
    symbol: string;
    side: 'BUY' | 'SELL';
    qty: number;
    status: 'OPEN' | 'EXECUTED' | 'CANCELLED';
    price?: number;
    createdAt?: string;
  }>;
}

export async function cancelOrder(id: string) {
  const res = await api.delete(`/orders/${id}`);
  return res.data as { success: boolean };
}

export async function addFunds(amount: number) {
  const res = await api.post('/funds/add', { amount });
  return res.data as { success: boolean; balance: number };
}

export async function getQuote(symbol: string) {
  const res = await api.get(`/market/quote/${encodeURIComponent(symbol)}`);
  return res.data as {
    symbol: string;
    price: number;
    change: number;
    changePct: number;
    high: number;
    low: number;
    volume: number;
  };
}

export async function createOrder(input: {
  symbol: string;
  orderType: 'MARKET' | 'LIMIT';
  side: 'BUY' | 'SELL';
  quantity: number;
  price?: number;
}) {
  const res = await api.post('/orders', input);
  return res.data as { success: boolean; id: string };
}

// Funds
export async function getFundsBalance() {
  const res = await api.get('/funds/balance');
  return res.data as { available: number; blocked: number };
}

export async function getFundsLedger() {
  const res = await api.get('/funds/ledger');
  return res.data as Array<{
    id: string;
    type: 'DEPOSIT' | 'WITHDRAWAL' | 'ORDER' | 'TRADE';
    amount: number; // positive credit, negative debit
    balance: number; // after txn
    timestamp: string;
    reference?: string;
  }>;
}

export async function deposit(amount: number) {
  const res = await api.post('/funds/deposit', { amount });
  return res.data as { orderId: string };
}

export async function verifyDeposit(orderId: string, paymentId: string, signature: string) {
  const res = await api.post('/funds/deposit/verify', { orderId, paymentId, signature });
  return res.data as { success: boolean };
}

export async function withdraw(amount: number, bankAccountId: string) {
  const res = await api.post('/funds/withdraw', { amount, bankAccountId });
  return res.data as { success: boolean };
}

export function generateID(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
};