/**
 * BullBridge — StockAvatar
 * Deterministic local avatar badge replacing external ui-avatars.com requests.
 */

import React, { useMemo } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

const AVATAR_PALETTE = [
  '#0284C7',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0D9488',
  '#4F46E5',
  '#DB2777',
] as const;

interface StockAvatarProps {
  ticker?: string;
  name?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function getStockInitials(ticker?: string, name?: string): string {
  const cleanTicker = (ticker || '')
    .replace(/\.(NS|BO)$/i, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
  if (cleanTicker) return cleanTicker.slice(0, 2);

  const words = (name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return 'BB';
}

export function getStockAvatarColor(ticker?: string, name?: string): string {
  const key = ((ticker || name || 'BB').replace(/\.(NS|BO)$/i, '').trim().toUpperCase()) || 'BB';
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export const StockAvatar: React.FC<StockAvatarProps> = React.memo(function StockAvatar({ ticker, name, size = 32, style }) {
  const { theme } = useTheme();
  const initials = useMemo(() => getStockInitials(ticker, name), [ticker, name]);
  const backgroundColor = useMemo(() => getStockAvatarColor(ticker, name), [ticker, name]);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size / 4),
          backgroundColor,
          borderColor: theme.border,
        },
        style,
      ]}
      accessibilityLabel={`${(ticker || name || 'Stock').replace(/\.(NS|BO)$/i, '')} avatar`}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.4) }]}>{initials}</Text>
    </View>
  );
});
StockAvatar.displayName = 'StockAvatar';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
