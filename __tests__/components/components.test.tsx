import React from 'react';
import { Linking, Text } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider, useTheme } from '../../theme/ThemeProvider';
import { DisclaimerModal } from '../../components/ui/DisclaimerModal';
import { ReasoningPanel } from '../../components/reasoning/ReasoningPanel';
import { SimpleLineChart } from '../../components/charts/SimpleLineChart';
import { TradingViewWidget } from '../../components/charts/TradingViewWidget';
import { NewsCarousel } from '../../components/ui/NewsCarousel';
import { PressableScale } from '../../components/ui/PressableScale';
import { Skeleton } from '../../components/ui/Skeleton';
import { StockAPI } from '../../services/api';
import { ReasoningResult } from '../../types';

jest.mock('../../services/api', () => ({
  StockAPI: {
    getCandleData: jest.fn(),
  },
}));

function ThemeProbe() {
  const { isDark, themeMode, toggleTheme, setThemeMode } = useTheme();
  return (
    <>
      <Text testID="theme-state">{`${themeMode}:${isDark}`}</Text>
      <Text testID="toggle-theme" onPress={toggleTheme}>Toggle</Text>
      <Text testID="set-system" onPress={() => setThemeMode('system')}>System</Text>
    </>
  );
}

describe('UI Components & ThemeProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ThemeProvider defaults to light, toggles dark, and supports system mode', async () => {
    const { getByTestId } = await render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(getByTestId('theme-state').props.children).toBe('light:false');
    await fireEvent.press(getByTestId('toggle-theme'));
    expect(getByTestId('theme-state').props.children).toBe('dark:true');
    await fireEvent.press(getByTestId('set-system'));
    expect(getByTestId('theme-state').props.children).toContain('system:');
  });

  it('DisclaimerModal displays educational notice and triggers onAccept', async () => {
    const onAccept = jest.fn();
    const { getByText } = await render(<DisclaimerModal visible onAccept={onAccept} />);

    expect(getByText('Important Disclaimer')).toBeTruthy();
    expect(getByText(/BULLISH\/BEARISH/)).toBeTruthy();
    await fireEvent.press(getByText('I Understand'));
    expect(onAccept).toHaveBeenCalledTimes(1);
  });
  it('DisclaimerModal ignores onRequestClose and still accepts', async () => {
    const onAccept = jest.fn();
    const { getByText, getByTestId } = await render(
      <DisclaimerModal visible onAccept={onAccept} />,
    );
    await fireEvent(getByTestId('disclaimer-modal'), 'requestClose');
    expect(onAccept).not.toHaveBeenCalled();
    expect(getByText('Important Disclaimer')).toBeTruthy();
    await fireEvent.press(getByText('I Understand'));
    expect(onAccept).toHaveBeenCalledTimes(1);
  });    

  it('ReasoningPanel renders loading state, loaded signals, and toggles collapse/expand', async () => {
    const { rerender, getByText, queryByText, getByLabelText } = await render(
      <ReasoningPanel reasoning={null} isLoading />
    );

    expect(getByText('AI Reasoning')).toBeTruthy();
    expect(queryByText('Factor Analysis')).toBeNull();

    const reasoning: ReasoningResult = {
      summary: 'TCS shows bullish trend.',
      recommendation: 'BUY',
      confidence: 78,
      risk_level: 'low',
      analysisTimestamp: '2026-01-01T00:00:00Z',
      signals: [
        { factor: 'Price Trend', impact: 'positive', explanation: 'Strong uptrend', weight: 0.25 },
        { factor: 'Volatility', impact: 'negative', explanation: 'High swing', weight: 0.15 },
        { factor: 'Valuation', impact: 'neutral', explanation: 'Fair P/E', weight: 0.15 },
      ],
    };

    await rerender(<ReasoningPanel reasoning={reasoning} isLoading={false} />);
    expect(getByText('TCS shows bullish trend.')).toBeTruthy();
    expect(getByText('Factor Analysis')).toBeTruthy();
    expect(getByText('Price Trend')).toBeTruthy();
    expect(getByText('LOW')).toBeTruthy();

    await fireEvent.press(getByLabelText('Toggle AI Reasoning panel'));
    expect(queryByText('Factor Analysis')).toBeNull();
  });

  it('SimpleLineChart renders chart data, handles index fallback, and shows unavailable state', async () => {
    (StockAPI.getCandleData as jest.Mock).mockResolvedValueOnce([
      { date: '2026-01-01', open: 100, high: 105, low: 98, close: 102, volume: 1000 },
      { date: '2026-01-02', open: 102, high: 110, low: 101, close: 108, volume: 1200 },
    ]);

    const { getByText, rerender } = await render(<SimpleLineChart ticker="RELIANCE.NS" />);
    await waitFor(() => expect(getByText('Last 30 Days Trend')).toBeTruthy());

    (StockAPI.getCandleData as jest.Mock).mockResolvedValueOnce([]);
    await rerender(<SimpleLineChart ticker="^NSEI" />);
    await waitFor(() => expect(getByText('Last 30 Days Trend')).toBeTruthy());

    (StockAPI.getCandleData as jest.Mock).mockResolvedValueOnce([]);
    await rerender(<SimpleLineChart ticker="TCS.NS" />);
    await waitFor(() => expect(getByText('Chart data unavailable')).toBeTruthy());
  });

  it('TradingViewWidget maps Indian symbols and opens external chart link', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const { getByTestId, getByText } = await render(<TradingViewWidget ticker="RELIANCE.NS" />);

    const webview = getByTestId('mock-webview');
    expect(webview.props.source.html).toContain('BSE:RELIANCE');

    await fireEvent.press(getByText('Open Full Chart'));
    expect(openUrlSpy).toHaveBeenCalledWith('https://in.tradingview.com/chart/?symbol=BSE:RELIANCE');
    openUrlSpy.mockRestore();
  });

  it('NewsCarousel renders null when empty and renders news cards when populated', async () => {
    const empty = await render(<NewsCarousel data={[]} />);
    expect(empty.toJSON()).toBeNull();

    const { getAllByText } = await render(
      <NewsCarousel
        data={[
          {
            id: '1',
            title: 'Nifty hits record',
            source: 'ET',
            timestamp: '2026-01-01T00:00:00Z',
            url: '/stock/RELIANCE.NS',
            sentiment: 'positive',
            relatedTickers: ['RELIANCE.NS'],
          },
        ]}
      />
    );
    expect(getAllByText('Nifty hits record')).toHaveLength(2);
  });

  it('PressableScale and Skeleton render and handle interactions', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <>
        <PressableScale onPress={onPress}>
          <Text>Tap Me</Text>
        </PressableScale>
        <Skeleton width={100} height={20} />
      </>
    );

    const btn = getByText('Tap Me');
    await fireEvent(btn, 'pressIn');
    await fireEvent(btn, 'pressOut');
    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
