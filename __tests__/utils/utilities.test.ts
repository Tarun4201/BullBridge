import { Alert, Platform } from 'react-native';
import { generateDynamicPredictions } from '../../utils/predictionGenerator';
import { getStockInsights } from '../../utils/stockInsights';
import { PermissionHandler } from '../../utils/permissionHandler';
import { CandleData, Stock } from '../../types';

const sampleStock: Stock = {
  ticker: 'RELIANCE.NS',
  name: 'Reliance Industries',
  exchange: 'NSE',
  price: 2950,
  change: 35,
  changePercent: 1.2,
  volume: 4_000_000,
  dayHigh: 2970,
  dayLow: 2910,
  high52Week: 3200,
  low52Week: 2400,
  marketCap: '19.8T',
  pe: 28,
  pb: 2.3,
  eps: 105,
  dividendYield: 0.4,
  previousClose: 2915,
  open: 2920,
  sector: 'Banking',
};

describe('utils: predictionGenerator, stockInsights, permissionHandler', () => {
  it('generates 3 T+1 model predictions for uptrend and downtrend candle series', () => {
    const upCandles: CandleData[] = [100, 102, 104, 106, 110].map((close, idx) => ({
      date: `2026-01-0${idx + 1}`,
      open: close - 1,
      high: close + 2,
      low: close - 2,
      close,
      volume: 1000,
    }));

    const upResult = generateDynamicPredictions(sampleStock, upCandles);
    expect(upResult.ticker).toBe('RELIANCE.NS');
    expect(upResult.predictions.map(p => p.model)).toEqual(['LSTM', 'XGBoost', 'Ensemble']);
    upResult.predictions.forEach(p => {
      expect(p.direction).toBe('BULLISH');
      expect(p.targetPrice).toBeGreaterThan(sampleStock.price);
      expect(p.horizon).toBe('T+1');
    });

    const downCandles: CandleData[] = [120, 118, 115, 112, 108].map((close, idx) => ({
      date: `2026-01-0${idx + 1}`,
      open: close + 1,
      high: close + 2,
      low: close - 2,
      close,
      volume: 1000,
    }));

    const downStock = { ...sampleStock, changePercent: -1.8 };
    const downResult = generateDynamicPredictions(downStock, downCandles);
    downResult.predictions.forEach(p => {
      expect(p.direction).toBe('BEARISH');
      expect(p.targetPrice).toBeLessThan(downStock.price);
    });

    // Handles fewer than 5 candles safely
    const shortResult = generateDynamicPredictions(sampleStock, []);
    expect(shortResult.predictions).toHaveLength(3);
  });

  it('builds industry-mapped peers, financials, and 100%-summed shareholding', () => {
    const mapped = getStockInsights(sampleStock);
    expect(mapped.peers.map(p => p.ticker)).toEqual(['ONGC.NS', 'IOC.NS', 'BPCL.NS']);
    expect(mapped.financials).toHaveLength(3);
    const totalShare =
      mapped.shareholding.promoters +
      mapped.shareholding.fii +
      mapped.shareholding.dii +
      mapped.shareholding.public;
    expect(totalShare).toBe(100);

    const unmapped = getStockInsights({
      ...sampleStock,
      ticker: 'CUSTOM.NS',
      sector: 'Chemicals',
      eps: 0,
      pb: 0,
    });
    expect(unmapped.peers.length).toBeGreaterThan(0);
    expect(unmapped.about).toContain('Chemicals');
    expect(unmapped.eps).toBe(12.5);
    expect(unmapped.pb).toBe(1.8);
  });

  it('handles notification permission check on Android and non-Android platforms', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const originalOS = Platform.OS;

    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    expect(await PermissionHandler.requestNotificationPermission()).toBe(false);
    expect(alertSpy).toHaveBeenCalled();

    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    expect(await PermissionHandler.requestNotificationPermission()).toBe(true);
    expect(await PermissionHandler.checkStatus()).toBe(true);

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    alertSpy.mockRestore();
  });
});
