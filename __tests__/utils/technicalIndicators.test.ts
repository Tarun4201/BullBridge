import {
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
} from '../../utils/technicalIndicators';
import { CandleData } from '../../types';

const TOL = 1e-9;

function makeCandles(n: number): CandleData[] {
  let seed = 12345;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const candles: CandleData[] = [];
  let price = 2500;
  for (let i = 0; i < n; i++) {
    price = Math.round((price + (rand() - 0.48) * 40) * 100) / 100;
    candles.push({
      date: `2026-01-01T${String(i).padStart(4, '0')}`,
      open: price,
      high: price + 5,
      low: price - 5,
      close: price,
      volume: 1000 + i,
    });
  }
  return candles;
}

function naiveSMA(x: number[], p: number): (number | null)[] {
  return x.map((_, i) => {
    if (i < p - 1) return null;
    let s = 0;
    for (let j = i - p + 1; j <= i; j++) s += x[j];
    return s / p;
  });
}

// EMA seeded with the SMA of the `p` values ending at `seedEnd`.
function naiveEMA(x: number[], p: number, seedEnd = p - 1): (number | null)[] {
  const out: (number | null)[] = new Array(x.length).fill(null);
  if (x.length <= seedEnd) return out;
  const k = 2 / (p + 1);
  let s = 0;
  for (let j = seedEnd - p + 1; j <= seedEnd; j++) s += x[j];
  let prev = s / p;
  out[seedEnd] = prev;
  for (let i = seedEnd + 1; i < x.length; i++) {
    prev = (x[i] - prev) * k + prev;
    out[i] = prev;
  }
  return out;
}

function naiveRSI(x: number[], p: number): (number | null)[] {
  const out: (number | null)[] = new Array(x.length).fill(null);
  if (x.length <= p) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= p; i++) {
    const d = x[i] - x[i - 1];
    if (d > 0) gain += d;
    else loss -= d;
  }
  gain /= p;
  loss /= p;
  const rsi = () => (gain + loss === 0 ? 50 : (100 * gain) / (gain + loss));
  out[p] = rsi();
  for (let i = p + 1; i < x.length; i++) {
    const d = x[i] - x[i - 1];
    gain = (gain * (p - 1) + (d > 0 ? d : 0)) / p;
    loss = (loss * (p - 1) + (d < 0 ? -d : 0)) / p;
    out[i] = rsi();
  }
  return out;
}

// Both EMAs are seeded on the same bar (slow - 1), the convention TA-Lib uses.
function naiveMACD(x: number[], fast: number, slow: number, signal: number) {
  const f = naiveEMA(x, fast, slow - 1);
  const s = naiveEMA(x, slow, slow - 1);
  const line = x.map((_, i) => (f[i] === null || s[i] === null ? null : f[i]! - s[i]!));
  const start = slow - 1;
  const sigTail = naiveEMA(line.slice(start).map((v) => v as number), signal);
  const sig: (number | null)[] = [...new Array(start).fill(null), ...sigTail];
  const macd = line.map((v, i) => (sig[i] === null ? null : v));
  const hist = macd.map((v, i) => (v === null ? null : v - sig[i]!));
  return { macd, signal: sig, histogram: hist };
}

function expectSeries(actual: (number | null)[], expected: (number | null)[]) {
  expect(actual).toHaveLength(expected.length);
  let compared = 0;
  actual.forEach((v, i) => {
    if (expected[i] === null) {
      expect(v).toBeNull();
    } else {
      expect(v).not.toBeNull();
      expect(Math.abs((v as number) - (expected[i] as number))).toBeLessThanOrEqual(TOL);
      compared++;
    }
  });
  expect(compared).toBeGreaterThan(0);
}

describe('utils: technicalIndicators', () => {
  const candles = makeCandles(200);
  const close = candles.map((c) => c.close);

  it('SMA matches a naive rolling mean', () => {
    expectSeries(calculateSMA(candles, 20), naiveSMA(close, 20));
  });

  it('EMA matches an SMA-seeded naive EMA', () => {
    expectSeries(calculateEMA(candles, 20), naiveEMA(close, 20));
  });

  it("RSI(14) matches Wilder's RSI", () => {
    const actual = calculateRSI(candles);
    expectSeries(actual, naiveRSI(close, 14));
    expect(actual[13]).toBeNull();
    expect(actual[14]).not.toBeNull();
  });

  it('MACD(12,26,9) matches a naive MACD', () => {
    const actual = calculateMACD(candles);
    const expected = naiveMACD(close, 12, 26, 9);
    expectSeries(actual.macd, expected.macd);
    expectSeries(actual.signal, expected.signal);
    expectSeries(actual.histogram, expected.histogram);
    expect(actual.macd[32]).toBeNull();
    expect(actual.macd[33]).not.toBeNull();
  });

  it('returns all-null series when the input is shorter than the period', () => {
    const short = makeCandles(10);
    expect(calculateSMA(short, 20)).toEqual(new Array(10).fill(null));
    expect(calculateEMA(short, 20)).toEqual(new Array(10).fill(null));
    expect(calculateRSI(short)).toEqual(new Array(10).fill(null));
    const m = calculateMACD(short);
    expect(m.macd).toEqual(new Array(10).fill(null));
    expect(m.signal).toEqual(new Array(10).fill(null));
    expect(m.histogram).toEqual(new Array(10).fill(null));
  });

  it('RSI is 50 over a flat window', () => {
    const flat = makeCandles(20).map((c) => ({ ...c, close: 100 }));
    const actual = calculateRSI(flat);
    expectSeries(actual, naiveRSI(flat.map((c) => c.close), 14));
    expect(actual[19]).toBe(50);
  });

  it('returns empty series for no candles', () => {
    expect(calculateSMA([], 20)).toEqual([]);
    expect(calculateEMA([], 20)).toEqual([]);
    expect(calculateRSI([])).toEqual([]);
    expect(calculateMACD([])).toEqual({ macd: [], signal: [], histogram: [] });
  });
});
