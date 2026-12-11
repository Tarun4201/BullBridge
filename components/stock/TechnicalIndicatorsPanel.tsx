/**
 * Bull Bridge — Technical Indicators Panel
 * Latest SMA, EMA, RSI and MACD readings computed from the loaded candles.
 * SEBI compliant: describes readings only, never a buy or sell call.
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../constants/colors';
import { useTheme } from '../../theme/ThemeProvider';
import { Typography, Spacing, BorderRadius } from '../../constants/theme';
import { CandleData } from '../../types';
import {
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  IndicatorSeries,
} from '../../utils/technicalIndicators';

const MA_PERIOD = 20;
const SMA_LONG_PERIOD = 50;
const RSI_OVERBOUGHT = 70;
const RSI_OVERSOLD = 30;
const NOT_ENOUGH_DATA = 'Not enough data';

interface TechnicalIndicatorsPanelProps {
  candles: CandleData[];
}

export type RSIZone = 'Overbought' | 'Oversold' | 'Neutral';

export function TechnicalIndicatorsPanel({ candles }: TechnicalIndicatorsPanelProps) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const readings = useMemo(() => {
    const m = calculateMACD(candles);
    return {
      sma: last(calculateSMA(candles, MA_PERIOD)),
      smaLong: last(calculateSMA(candles, SMA_LONG_PERIOD)),
      ema: last(calculateEMA(candles, MA_PERIOD)),
      rsi: last(calculateRSI(candles)),
      macd: last(m.macd),
      signal: last(m.signal),
      histogram: last(m.histogram),
    };
  }, [candles]);

  const asOf = candles.length > 0 ? describeCandles(candles) : null;
  const zone = readings.rsi === null ? null : getRSIZone(readings.rsi);
  const zoneColors = zone ? getZoneColors(zone, theme) : null;

  return (
    <View style={styles.container} testID="technical-indicators-panel">
      <View style={styles.header}>
        <Ionicons name="analytics" size={18} color={theme.primary} />
        <Text style={styles.headerTitle}>Technical Indicators</Text>
      </View>
      {asOf && <Text style={styles.asOf}>{asOf}</Text>}

      <IndicatorRow label={`SMA (${MA_PERIOD})`} value={formatPrice(readings.sma)} theme={theme} testID="indicator-sma" />
      <IndicatorRow label={`SMA (${SMA_LONG_PERIOD})`} value={formatPrice(readings.smaLong)} theme={theme} testID="indicator-sma-long" />
      <IndicatorRow label={`EMA (${MA_PERIOD})`} value={formatPrice(readings.ema)} theme={theme} testID="indicator-ema" />
      <IndicatorRow label="RSI (14)" value={formatValue(readings.rsi, 1)} theme={theme} testID="indicator-rsi">
        {zone && zoneColors ? (
          <View style={[styles.badge, { backgroundColor: zoneColors.bg }]}>
            <Text style={[styles.badgeText, { color: zoneColors.color }]}>{zone}</Text>
          </View>
        ) : (
          <Text style={styles.caption}>{NOT_ENOUGH_DATA}</Text>
        )}
      </IndicatorRow>

      <Text style={styles.macdTitle}>MACD (12, 26, 9)</Text>
      <View style={styles.metricsRow}>
        <Metric label="MACD" value={formatValue(readings.macd)} theme={theme} testID="indicator-macd" />
        <Metric label="Signal" value={formatValue(readings.signal)} theme={theme} testID="indicator-signal" />
        <Metric label="Histogram" value={formatValue(readings.histogram)} theme={theme} testID="indicator-histogram" />
      </View>
      <Text style={styles.caption}>{describeMACD(readings.histogram)}</Text>

      <View style={styles.disclaimer}>
        <Ionicons name="warning" size={12} color={theme.warning} />
        <Text style={styles.disclaimerText}>
          Technical indicators are for educational purposes only. Not financial advice.
        </Text>
      </View>
    </View>
  );
}

// ─── Sub-Components ──────────────────────────

function IndicatorRow({
  label, value, theme, testID, children,
}: { label: string; value: string; theme: ThemeColors; testID: string; children?: React.ReactNode }) {
  const styles = getStyles(theme);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {children}
        <Text style={styles.rowValue} testID={testID}>{value}</Text>
      </View>
    </View>
  );
}

function Metric({
  label, value, theme, testID,
}: { label: string; value: string; theme: ThemeColors; testID: string }) {
  const styles = getStyles(theme);
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} testID={testID}>{value}</Text>
    </View>
  );
}

// ─── Helpers ─────────────────────────────────

function last(series: IndicatorSeries): number | null {
  return series.length > 0 ? series[series.length - 1] : null;
}

/** `value` rounded as it is displayed, with -0 folded to 0. */
export function roundForDisplay(value: number, digits: number): number {
  return Number(value.toFixed(digits)) || 0;
}

// Zone and MACD captions judge the value as displayed, so they never contradict the number shown.
export function getRSIZone(rsi: number): RSIZone {
  const shown = roundForDisplay(rsi, 1);
  if (shown > RSI_OVERBOUGHT) return 'Overbought';
  if (shown < RSI_OVERSOLD) return 'Oversold';
  return 'Neutral';
}

// Overbought and oversold share one color, distinct from bullish and bearish in both themes,
// so neither reads as a buy or sell cue.
function getZoneColors(zone: RSIZone, theme: ThemeColors) {
  switch (zone) {
    case 'Overbought':
    case 'Oversold': return { color: theme.info, bg: theme.infoMuted };
    case 'Neutral': return { color: theme.textSecondary, bg: theme.glassLight };
  }
}

export function describeMACD(histogram: number | null): string {
  if (histogram === null) return NOT_ENOUGH_DATA;
  const shown = roundForDisplay(histogram, 2);
  if (shown > 0) return 'MACD above signal';
  if (shown < 0) return 'MACD below signal';
  return 'MACD at signal';
}

/** "YYYY-MM-DD" as "10 Dec"; split by hand because `new Date('YYYY-MM-DD')` parses as UTC. */
export function formatCandleDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// The stock screen always passes daily candles, whatever timeframe its chart shows.
function describeCandles(candles: CandleData[]): string {
  const n = candles.length;
  return `As of ${formatCandleDate(candles[n - 1].date)} · ${n} daily ${n === 1 ? 'candle' : 'candles'}`;
}

function formatPrice(value: number | null): string {
  return value === null
    ? '-'
    : roundForDisplay(value, 2).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatValue(value: number | null, digits = 2): string {
  return value === null ? '-' : roundForDisplay(value, digits).toFixed(digits);
}

// ─── Styles ──────────────────────────────────

const getStyles = (theme: ThemeColors) => StyleSheet.create({
  container: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: theme.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: theme.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  headerTitle: {
    fontSize: Typography.md,
    fontWeight: Typography.bold,
    color: theme.textPrimary,
  },
  asOf: {
    fontSize: Typography.xs,
    color: theme.textMuted,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.borderLight,
  },
  rowLabel: {
    fontSize: Typography.sm,
    color: theme.textMuted,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rowValue: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: theme.textPrimary,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontSize: Typography.xs,
    fontWeight: Typography.bold,
  },
  caption: {
    fontSize: Typography.xs,
    color: theme.textMuted,
  },
  macdTitle: {
    fontSize: Typography.sm,
    color: theme.textMuted,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  metricCard: {
    flex: 1,
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: Typography.xs,
    color: theme.textMuted,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: theme.textPrimary,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: theme.warningMuted,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.md,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 10,
    color: theme.warning,
    lineHeight: 14,
  },
});
