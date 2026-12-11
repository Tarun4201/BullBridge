import React from 'react';
import { render } from '@testing-library/react-native';
import {
  TechnicalIndicatorsPanel,
  describeMACD,
  formatCandleDate,
  getRSIZone,
} from '../../components/stock/TechnicalIndicatorsPanel';
import { CandleData } from '../../types';

// Consecutive calendar days from 2026-10-01.
function candlesFromCloses(closes: number[]): CandleData[] {
  return closes.map((close, i) => ({
    date: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10),
    open: close,
    high: close,
    low: close,
    close,
    volume: 1000,
  }));
}

// Alternating moves: up on odd bars, down on even ones.
function steps(n: number, up: number, down: number): number[] {
  const out = [100];
  for (let i = 1; i < n; i++) out.push(Math.round((out[i - 1] + (i % 2 ? up : -down)) * 100) / 100);
  return out;
}

function pseudoRandomCloses(n: number): number[] {
  let seed = 12345;
  let price = 2500;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    price = Math.round((price + (seed / 2147483648 - 0.48) * 40) * 100) / 100;
    out.push(price);
  }
  return out;
}

const rising = Array.from({ length: 60 }, (_, i) => 100 + 0.02 * i * i);
const falling = Array.from({ length: 60 }, (_, i) => 100 - 0.02 * i * i);
const choppy = Array.from({ length: 60 }, (_, i) => (i % 2 === 0 ? 100 : 101));

describe('getRSIZone', () => {
  it.each([
    [70.06, 'Overbought'],
    [70.04, 'Neutral'],
    [70.0, 'Neutral'],
    [69.96, 'Neutral'],
    [30.04, 'Neutral'],
    [30.0, 'Neutral'],
    [29.96, 'Neutral'],
    [29.94, 'Oversold'],
  ])('RSI %f is %s', (rsi, zone) => {
    expect(getRSIZone(rsi)).toBe(zone);
  });
});

describe('describeMACD', () => {
  it.each([
    [0.006, 'MACD above signal'],
    [0.004, 'MACD at signal'],
    [0, 'MACD at signal'],
    [-0.004, 'MACD at signal'],
    [-0.006, 'MACD below signal'],
    [null, 'Not enough data'],
  ])('histogram %p reads %s', (histogram, text) => {
    expect(describeMACD(histogram)).toBe(text);
  });
});

describe('formatCandleDate', () => {
  it('formats a calendar date in the local day', () => {
    expect(formatCandleDate('2026-12-10')).toBe('10 Dec');
    expect(formatCandleDate('2026-01-01')).toBe('1 Jan');
  });
});

describe('TechnicalIndicatorsPanel', () => {
  it('shows every reading as computed', async () => {
    const { getByTestId, getByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses(pseudoRandomCloses(62))} />
    );
    expect(getByText('As of 1 Dec · 62 daily candles')).toBeTruthy();
    expect(getByText('SMA (20)')).toBeTruthy();
    expect(getByText('SMA (50)')).toBeTruthy();
    expect(getByText('EMA (20)')).toBeTruthy();
    expect(getByTestId('indicator-sma').props.children).toBe('2,630.67');
    expect(getByTestId('indicator-sma-long').props.children).toBe('2,608.58');
    expect(getByTestId('indicator-ema').props.children).toBe('2,622.43');
    expect(getByTestId('indicator-rsi').props.children).toBe('41.1');
    expect(getByTestId('indicator-macd').props.children).toBe('2.66');
    expect(getByTestId('indicator-signal').props.children).toBe('8.05');
    expect(getByTestId('indicator-histogram').props.children).toBe('-5.39');
    expect(getByText('Neutral')).toBeTruthy();
    expect(getByText('MACD below signal')).toBeTruthy();
  });

  it('shows Overbought at an RSI of about 75', async () => {
    const { getByTestId, getByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses(steps(62, 3, 1))} />
    );
    expect(getByTestId('indicator-rsi').props.children).toBe('76.4');
    expect(getByText('Overbought')).toBeTruthy();
  });

  it('shows Neutral at an RSI of about 65', async () => {
    const { getByTestId, getByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses(steps(62, 1.8, 1))} />
    );
    expect(getByTestId('indicator-rsi').props.children).toBe('66.0');
    expect(getByText('Neutral')).toBeTruthy();
  });

  it('shows Overbought after a steady rise', async () => {
    const { getByText, queryByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses(rising)} />
    );
    expect(getByText('Technical Indicators')).toBeTruthy();
    expect(getByText('Overbought')).toBeTruthy();
    expect(getByText('MACD above signal')).toBeTruthy();
    expect(getByText('As of 29 Nov · 60 daily candles')).toBeTruthy();
    expect(queryByText('Not enough data')).toBeNull();
    expect(getByText(/educational purposes only/)).toBeTruthy();
  });

  it('shows Oversold after a steady fall', async () => {
    const { getByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses(falling)} />
    );
    expect(getByText('Oversold')).toBeTruthy();
    expect(getByText('MACD below signal')).toBeTruthy();
  });

  it('shows Neutral when gains and losses balance', async () => {
    const { getByText, queryByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses(choppy)} />
    );
    expect(getByText('Neutral')).toBeTruthy();
    expect(queryByText('Overbought')).toBeNull();
    expect(queryByText('Oversold')).toBeNull();
  });

  it('shows placeholders when there are too few candles', async () => {
    const { getAllByText, getByText, queryByText } = await render(
      <TechnicalIndicatorsPanel candles={candlesFromCloses([100, 101, 102])} />
    );
    expect(getAllByText('Not enough data')).toHaveLength(2);
    expect(getAllByText('-')).toHaveLength(7);
    expect(getByText('As of 3 Oct · 3 daily candles')).toBeTruthy();
    expect(queryByText('Neutral')).toBeNull();
  });

  it('counts a single candle in the singular', async () => {
    const { getByText } = await render(<TechnicalIndicatorsPanel candles={candlesFromCloses([100])} />);
    expect(getByText('As of 1 Oct · 1 daily candle')).toBeTruthy();
  });

  it('renders with no candles', async () => {
    const { getAllByText, queryByText } = await render(<TechnicalIndicatorsPanel candles={[]} />);
    expect(getAllByText('Not enough data')).toHaveLength(2);
    expect(queryByText(/As of/)).toBeNull();
  });
});
