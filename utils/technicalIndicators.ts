/**
 * BullBridge — Technical Indicators
 * SMA, EMA, RSI and MACD over candle closes, computed by the ta-lib package.
 */

import { ema, macd, rsi, sma } from 'ta-lib/js';
import { CandleData } from '../types';

/** One value per input candle; `null` until the indicator has enough history. */
export type IndicatorSeries = (number | null)[];

export interface MACDSeries {
  macd: IndicatorSeries;
  signal: IndicatorSeries;
  histogram: IndicatorSeries;
}

function closes(candles: CandleData[]): number[] {
  return candles.map((c) => c.close);
}

// ta-lib rejects an empty input; every other length shorter than the lookback yields no values.
function align(length: number, begIdx: number, values: ArrayLike<number>): IndicatorSeries {
  const out: IndicatorSeries = new Array(length).fill(null);
  for (let k = 0; k < values.length; k++) {
    out[begIdx + k] = values[k];
  }
  return out;
}

export function calculateSMA(candles: CandleData[], period: number): IndicatorSeries {
  if (candles.length === 0) return [];
  const { begIdx, values } = sma(closes(candles), { timePeriod: period });
  return align(candles.length, begIdx, values);
}

/** EMA seeded with the SMA of the first `period` closes. */
export function calculateEMA(candles: CandleData[], period: number): IndicatorSeries {
  if (candles.length === 0) return [];
  const { begIdx, values } = ema(closes(candles), { timePeriod: period });
  return align(candles.length, begIdx, values);
}

/** Wilder's RSI; 50 over a window with no price change. */
export function calculateRSI(candles: CandleData[], period = 14): IndicatorSeries {
  if (candles.length === 0) return [];
  const { begIdx, values } = rsi(closes(candles), { timePeriod: period });
  return align(candles.length, begIdx, values);
}

export function calculateMACD(
  candles: CandleData[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9,
): MACDSeries {
  if (candles.length === 0) return { macd: [], signal: [], histogram: [] };
  const r = macd(closes(candles), { fastPeriod, slowPeriod, signalPeriod });
  return {
    macd: align(candles.length, r.begIdx, r.outMacd),
    signal: align(candles.length, r.begIdx, r.outMacdSignal),
    histogram: align(candles.length, r.begIdx, r.outMacdHist),
  };
}
