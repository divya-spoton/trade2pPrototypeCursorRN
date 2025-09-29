import { pseudoRandom } from '../utils.js';

export const SYMBOLS: { symbol: string; name: string; base: number }[] = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', base: 2600 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', base: 3500 },
  { symbol: 'INFY', name: 'Infosys', base: 1600 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', base: 1600 },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever', base: 2500 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', base: 1150 },
  { symbol: 'ITC', name: 'ITC', base: 470 },
  { symbol: 'SBI', name: 'State Bank of India', base: 800 },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', base: 1850 },
  { symbol: 'LT', name: 'Larsen & Toubro', base: 3700 },
];

export function findSymbolInfo(symbol: string) {
  return SYMBOLS.find((s) => s.symbol.toUpperCase() === symbol.toUpperCase());
}

export function getQuote(symbol: string) {
  const info = findSymbolInfo(symbol);
  if (!info) return null;
  const base = info.base;
  const t = Math.floor(Date.now() / 60000); // minute buckets
  const r = pseudoRandom(t + base);
  const change = (r - 0.5) * (base * 0.01); // +/-1% range
  const price = Math.max(1, Math.round((base + change) * 100) / 100);
  const high = Math.round((price * (1 + Math.abs(change) / base)) * 100) / 100;
  const low = Math.round((price * (1 - Math.abs(change) / base)) * 100) / 100;
  const volume = Math.floor(1000000 + r * 900000);
  const changePercent = Math.round(((price - base) / base) * 10000) / 100;
  return { symbol: info.symbol, price, change: Math.round((price - base) * 100) / 100, changePercent, high, low, volume };
}

export function getPrice(symbol: string): number {
  const q = getQuote(symbol);
  return q ? q.price : 0;
}


