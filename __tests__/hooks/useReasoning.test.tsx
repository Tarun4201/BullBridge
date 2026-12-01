import { renderHook, act } from '@testing-library/react-native';
import { useReasoning } from '../../hooks/useReasoning';
import { useStockStore } from '../../stores/stockStore';
import { analyzeStock } from '../../services/reasoningService';
import { Stock } from '../../types';

jest.mock('../../services/reasoningService', () => ({
  analyzeStock: jest.fn(),
}));

const stockA: Stock = {
  ticker: 'RELIANCE.NS',
  name: 'Reliance Industries',
  exchange: 'NSE',
  price: 2950,
  change: 25,
  changePercent: 0.85,
  volume: 1_000_000,
  dayHigh: 2960,
  dayLow: 2920,
  high52Week: 3200,
  low52Week: 2400,
  marketCap: '19T',
  pe: 28,
  pb: 2,
  eps: 100,
  dividendYield: 0.3,
  previousClose: 2925,
  open: 2930,
  sector: 'Energy',
};

describe('useReasoning hook', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    useStockStore.setState({
      currentStock: null,
      currentPredictions: null,
      currentCandleData: [],
      isLoadingDetail: false,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('remains idle when loading or missing stock, then runs analyzeStock with deep-copied data', async () => {
    (analyzeStock as jest.Mock).mockResolvedValue({
      summary: 'Strong momentum',
      recommendation: 'BUY',
      signals: [],
      confidence: 80,
      risk_level: 'low',
      analysisTimestamp: '2026-01-01T00:00:00Z',
    });

    const { result } = await renderHook(() => useReasoning());
    expect(result.current.reasoning).toBeNull();
    expect(result.current.isLoadingReasoning).toBe(false);

    await act(async () => {
      useStockStore.setState({ currentStock: stockA, isLoadingDetail: false });
    });

    await act(async () => {
      jest.advanceTimersByTime(60);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(analyzeStock).toHaveBeenCalledTimes(1);
    const passedStock = (analyzeStock as jest.Mock).mock.calls[0][0];
    expect(passedStock).toEqual(stockA);
    expect(passedStock).not.toBe(stockA);
    expect(result.current.reasoning?.summary).toBe('Strong momentum');
    expect(result.current.isLoadingReasoning).toBe(false);
  });

  it('handles analyzeStock errors silently without crashing', async () => {
    (analyzeStock as jest.Mock).mockRejectedValue(new Error('unexpected failure'));

    await act(async () => {
      useStockStore.setState({ currentStock: stockA, isLoadingDetail: false });
    });

    const { result } = await renderHook(() => useReasoning());

    await act(async () => {
      jest.advanceTimersByTime(60);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.reasoning).toBeNull();
    expect(result.current.isLoadingReasoning).toBe(false);
  });
});
