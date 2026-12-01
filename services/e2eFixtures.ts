/**
 * Bull Bridge — Deterministic E2E Test Fixtures
 * Strictly gated behind EXPO_PUBLIC_E2E_MODE === '1'.
 * Never active in default development or production builds.
 */

import { CandleData, MarketIndex, NewsArticle, Stock, StockQuote } from '../types';

export const IS_E2E_MODE = process.env.EXPO_PUBLIC_E2E_MODE === '1';

export const E2E_INDICES: MarketIndex[] = [
  { name: 'NIFTY 50', ticker: '^NSEI', value: 24350.5, change: 145.25, changePercent: 0.6 },
  { name: 'SENSEX', ticker: '^BSESN', value: 80120.75, change: 410.4, changePercent: 0.51 },
  { name: 'NIFTY Bank', ticker: '^NSEBANK', value: 52180.3, change: -85.1, changePercent: -0.16 },
];

export const E2E_STOCKS: Record<string, Stock> = {
  'RELIANCE.NS': {
    ticker: 'RELIANCE.NS',
    name: 'Reliance Industries',
    exchange: 'NSE',
    price: 2985.4,
    change: 45.3,
    changePercent: 1.54,
    volume: 6_200_000,
    dayHigh: 3001.0,
    dayLow: 2940.0,
    high52Week: 3217.0,
    low52Week: 2220.0,
    marketCap: '20.18T',
    pe: 28.4,
    pb: 2.3,
    eps: 105.1,
    dividendYield: 0.34,
    previousClose: 2940.1,
    open: 2948.0,
    sector: 'Energy',
  },
  'TCS.NS': {
    ticker: 'TCS.NS',
    name: 'Tata Consultancy Services',
    exchange: 'NSE',
    price: 3942.2,
    change: 58.6,
    changePercent: 1.51,
    volume: 2_400_000,
    dayHigh: 3960.0,
    dayLow: 3890.0,
    high52Week: 4592.0,
    low52Week: 3591.0,
    marketCap: '14.25T',
    pe: 30.1,
    pb: 14.2,
    eps: 130.9,
    dividendYield: 1.45,
    previousClose: 3883.6,
    open: 3895.0,
    sector: 'Technology',
  },
  'HDFCBANK.NS': {
    ticker: 'HDFCBANK.NS',
    name: 'HDFC Bank',
    exchange: 'NSE',
    price: 1724.3,
    change: -14.2,
    changePercent: -0.82,
    volume: 8_900_000,
    dayHigh: 1745.0,
    dayLow: 1718.0,
    high52Week: 1880.0,
    low52Week: 1363.0,
    marketCap: '13.10T',
    pe: 19.2,
    pb: 2.8,
    eps: 89.8,
    dividendYield: 1.13,
    previousClose: 1738.5,
    open: 1736.0,
    sector: 'Banking',
  },
  '^NSEI': {
    ticker: '^NSEI',
    name: 'NIFTY 50',
    exchange: 'NSE',
    price: 24350.5,
    change: 145.25,
    changePercent: 0.6,
    volume: 0,
    dayHigh: 24410.0,
    dayLow: 24210.0,
    high52Week: 26277.0,
    low52Week: 21281.0,
    marketCap: '-',
    pe: 0,
    pb: 0,
    eps: 0,
    dividendYield: 0,
    previousClose: 24205.25,
    open: 24230.0,
    sector: 'Index',
  },
};

export const E2E_GAINERS: StockQuote[] = [
  { ticker: 'RELIANCE.NS', name: 'Reliance Industries', price: 2985.4, change: 45.3, changePercent: 1.54 },
  { ticker: 'TCS.NS', name: 'Tata Consultancy Services', price: 3942.2, change: 58.6, changePercent: 1.51 },
];

export const E2E_LOSERS: StockQuote[] = [
  { ticker: 'HDFCBANK.NS', name: 'HDFC Bank', price: 1724.3, change: -14.2, changePercent: -0.82 },
];

export const E2E_ACTIVE: StockQuote[] = [
  { ticker: 'HDFCBANK.NS', name: 'HDFC Bank', price: 1724.3, change: -14.2, changePercent: -0.82 },
  { ticker: 'RELIANCE.NS', name: 'Reliance Industries', price: 2985.4, change: 45.3, changePercent: 1.54 },
  { ticker: 'TCS.NS', name: 'Tata Consultancy Services', price: 3942.2, change: 58.6, changePercent: 1.51 },
];

export const E2E_CANDLES: CandleData[] = Array.from({ length: 15 }, (_, i) => ({
  date: `2026-11-${String(i + 1).padStart(2, '0')}`,
  open: 2880 + i * 6,
  high: 2905 + i * 6,
  low: 2870 + i * 6,
  close: 2895 + i * 6,
  volume: 4_000_000 + i * 100_000,
}));

export const E2E_NEWS: NewsArticle[] = [
  {
    id: 'e2e-news-1',
    title: 'Nifty 50 advances as Reliance and IT shares lead market gains',
    source: 'BullBridge Test Feed',
    timestamp: '2026-12-01T04:00:00Z',
    url: 'https://example.com/e2e-news-1',
    sentiment: 'positive',
    relatedTickers: ['^NSEI', 'RELIANCE.NS', 'TCS.NS'],
  },
];
