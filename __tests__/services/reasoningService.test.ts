import { analyzeStock } from '../../services/reasoningService';
import { checkBackendHealth } from '../../services/apiHealth';
import { Stock, StockPredictions } from '../../types';

jest.mock('../../services/apiHealth', () => ({
  API_BASE_URL: 'http://localhost:8000/api',
  checkBackendHealth: jest.fn(),
}));

const baseStock: Stock = {
  ticker: 'INFY.NS',
  name: 'Infosys',
  exchange: 'NSE',
  price: 1850,
  change: 42,
  changePercent: 2.32,
  volume: 3_500_000,
  dayHigh: 1855,
  dayLow: 1840,
  high52Week: 1900,
  low52Week: 1350,
  marketCap: '7.6T',
  pe: 14.2,
  pb: 6.1,
  eps: 64,
  dividendYield: 2.4,
  previousClose: 1808,
  open: 1815,
  sector: 'Technology',
};

describe('reasoningService.analyzeStock', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (checkBackendHealth as jest.Mock).mockResolvedValue({
      status: 'unreachable',
      latencyMs: -1,
      checkedAt: '2026-01-01T00:00:00Z',
    });
  });

  it('computes bullish multi-factor signals without mutating input stock', async () => {
    const predictions: StockPredictions = {
      ticker: 'INFY.NS',
      timestamp: '2026-01-01T00:00:00Z',
      predictions: [
        { model: 'LSTM', direction: 'BULLISH', targetPrice: 1880, confidence: 82, horizon: 'T+1', factors: [], reasoning: '', accuracy: 84 },
        { model: 'XGBoost', direction: 'BULLISH', targetPrice: 1890, confidence: 79, horizon: 'T+1', factors: [], reasoning: '', accuracy: 80 },
      ],
    };

    const stockCopy = { ...baseStock };
    const result = await analyzeStock(stockCopy, predictions, []);

    expect(stockCopy).toEqual(baseStock);
    expect(result.signals).toHaveLength(5);
    expect(result.confidence).toBeGreaterThanOrEqual(65);
    expect(result.recommendation).toBe('BUY');
    expect(result.risk_level).toBe('low');
    expect(result.summary).toContain('INFY');
  });

  it('identifies high risk, moderate volatility, split predictions, and high P/E valuation', async () => {
    const weakStock: Stock = {
      ...baseStock,
      price: 1360,
      open: 1410,
      previousClose: 1415,
      dayHigh: 1430,
      dayLow: 1355,
      change: -55,
      changePercent: -3.88,
      pe: 0,
    };

    const bearishPreds: StockPredictions = {
      ticker: 'INFY.NS',
      timestamp: '2026-01-01T00:00:00Z',
      predictions: [
        { model: 'LSTM', direction: 'BEARISH', targetPrice: 1300, confidence: 80, horizon: 'T+1', factors: [], reasoning: '', accuracy: 80 },
        { model: 'XGBoost', direction: 'BEARISH', targetPrice: 1290, confidence: 75, horizon: 'T+1', factors: [], reasoning: '', accuracy: 78 },
      ],
    };

    const result = await analyzeStock(weakStock, bearishPreds, []);
    expect(result.risk_level).toBe('high');
    expect(result.recommendation).toBe('SELL');
    expect(result.signals.find(s => s.factor === 'Valuation')?.impact).toBe('negative');

    const neutralStock: Stock = {
      ...baseStock,
      price: 1825,
      open: 1822,
      previousClose: 1820,
      dayHigh: 1848,
      dayLow: 1810,
      change: 5,
      changePercent: 0.27,
      pe: 45,
    };
    const splitPreds: StockPredictions = {
      ticker: 'INFY.NS',
      timestamp: 'now',
      predictions: [
        { model: 'LSTM', direction: 'BULLISH', targetPrice: 1840, confidence: 65, horizon: 'T+1', factors: [], reasoning: '', accuracy: 75 },
        { model: 'XGBoost', direction: 'BEARISH', targetPrice: 1800, confidence: 62, horizon: 'T+1', factors: [], reasoning: '', accuracy: 72 },
      ],
    };
    const neutralRes = await analyzeStock(neutralStock, splitPreds, []);
    expect(neutralRes.recommendation).toBe('HOLD');
  });

  it('uses backend reasoning when healthy and falls back to local computation if fetch fails', async () => {
    (checkBackendHealth as jest.Mock).mockResolvedValue({ status: 'ok', latencyMs: 15, checkedAt: 'now' });
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ reasoning: 'Backend ML summary', prediction: 'HOLD' }),
    }) as any;

    const backendResult = await analyzeStock(baseStock, null, []);
    expect(backendResult.summary).toBe('Backend ML summary');
    expect(backendResult.recommendation).toBe('HOLD');

    global.fetch = jest.fn().mockRejectedValueOnce(new Error('500')) as any;
    const localFallback = await analyzeStock(baseStock, null, []);
    expect(localFallback.signals).toHaveLength(5);
  });
});
