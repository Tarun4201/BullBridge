import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import Index from '../../app/index';
import LoginScreen from '../../app/(auth)/login';
import SignUpScreen from '../../app/(auth)/signup';
import WatchlistScreen from '../../app/(tabs)/watchlist';
import ProfileScreen from '../../app/(tabs)/profile';
import SearchScreen from '../../app/(tabs)/search';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { useAuthStore } from '../../stores/authStore';
import { useWatchlistStore } from '../../stores/watchlistStore';
import { useStockStore } from '../../stores/stockStore';
import { StockAPI } from '../../services/api';
import Constants from 'expo-constants';

jest.mock('../../services/api', () => ({
  StockAPI: {
    getAll: jest.fn().mockResolvedValue([]),
    getByTicker: jest.fn(),
    getCandleData: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '3.2.1', android: { versionCode: 42 } } },
}));

describe('Screen Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      hasAcknowledgedDisclaimer: false,
      hasCompletedOnboarding: false,
      isBiometricLockEnabled: false,
      registeredUsers: [],
    });
    useWatchlistStore.setState({ watchlistTickers: [] });
  });

  it('Index redirects based on authentication state', async () => {
    const unauth = await render(<Index />);
    expect(unauth.getByTestId('redirect').props.children).toBe('/(auth)/login');

    await act(async () => {
      useAuthStore.setState({ isAuthenticated: true });
    });
    const auth = await render(<Index />);
    expect(auth.getByTestId('redirect').props.children).toBe('/(tabs)');
  });

  it('LoginScreen validates empty fields, logs in valid user, and navigates to SignUp', async () => {
    const loginSpy = jest.fn().mockResolvedValue(true);
    useAuthStore.setState({ login: loginSpy } as any);

    const { getByPlaceholderText, getByText } = await render(
      <ThemeProvider>
        <LoginScreen />
      </ThemeProvider>
    );

    await fireEvent.press(getByText('Sign In'));
    expect(loginSpy).not.toHaveBeenCalled();

    await fireEvent.changeText(getByPlaceholderText('Email address'), 'trader@bullbridge.in');
    await fireEvent.changeText(getByPlaceholderText('Password'), 'Pass1234');
    await fireEvent.press(getByText('Sign In'));

    await waitFor(() => expect(loginSpy).toHaveBeenCalledWith('trader@bullbridge.in', 'Pass1234'));
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');

    await fireEvent.press(getByText('Sign Up'));
    expect(router.push).toHaveBeenCalledWith('/(auth)/signup');
  });

  it('SignUpScreen validates password match and terms checkbox before calling signUp', async () => {
    const signUpSpy = jest.fn().mockResolvedValue(true);
    useAuthStore.setState({ signUp: signUpSpy } as any);

    const { getByPlaceholderText, getByText, getAllByText } = await render(
      <ThemeProvider>
        <SignUpScreen />
      </ThemeProvider>
    );

    await fireEvent.changeText(getByPlaceholderText('Full Name'), 'Dev User');
    await fireEvent.changeText(getByPlaceholderText('Email address'), 'dev@bullbridge.in');
    await fireEvent.changeText(getByPlaceholderText('Password'), 'StrongPass1');
    await fireEvent.changeText(getByPlaceholderText('Confirm Password'), 'Mismatch1');

    const createButtons = getAllByText('Create Account');
    await fireEvent.press(createButtons[createButtons.length - 1]);
    expect(signUpSpy).not.toHaveBeenCalled();

    await fireEvent.changeText(getByPlaceholderText('Confirm Password'), 'StrongPass1');
    await fireEvent.press(getByText(/I agree to the/));
    await fireEvent.press(createButtons[createButtons.length - 1]);

    await waitFor(() =>
      expect(signUpSpy).toHaveBeenCalledWith('Dev User', 'dev@bullbridge.in', 'StrongPass1')
    );
    expect(router.back).toHaveBeenCalled();
  });

  it('WatchlistScreen renders empty state and live watched stocks', async () => {
    const { getByText, rerender } = await render(
      <ThemeProvider>
        <WatchlistScreen />
      </ThemeProvider>
    );

    await waitFor(() => expect(getByText('No stocks in watchlist')).toBeTruthy());
    await fireEvent.press(getByText('Add Stocks'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/search');

    (StockAPI.getByTicker as jest.Mock).mockResolvedValueOnce({
      ticker: 'RELIANCE.NS',
      name: 'Reliance Industries',
      exchange: 'NSE',
      price: 2980,
      change: 40,
      changePercent: 1.36,
      sector: 'Energy',
    });
    await act(async () => {
      useWatchlistStore.setState({ watchlistTickers: ['RELIANCE.NS'] });
    });

    await rerender(
      <ThemeProvider>
        <WatchlistScreen />
      </ThemeProvider>
    );

    await waitFor(() => expect(getByText('Reliance Industries')).toBeTruthy());
    await fireEvent.press(getByText('Reliance Industries'));
    expect(router.push).toHaveBeenCalledWith('/stock/RELIANCE.NS');
  });

  it('ProfileScreen displays user profile, toggles theme, and logs out', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: '1',
        name: 'Tarun Trader',
        email: 'tarun@bullbridge.in',
        experienceLevel: 'Intermediate',
        sectors: ['Banking'],
        joinedDate: '2026-01-01',
        hasAcknowledgedDisclaimer: true,
      },
    });

    const { getByText } = await render(
      <ThemeProvider>
        <ProfileScreen />
      </ThemeProvider>
    );

    expect(getByText('Tarun Trader')).toBeTruthy();
    expect(getByText('tarun@bullbridge.in')).toBeTruthy();
    expect(getByText('BullBridge v3.2.1 (Build 42)')).toBeTruthy();

    await fireEvent.press(getByText('Dark Theme'));
    expect(getByText('Light Theme')).toBeTruthy();

    await fireEvent.press(getByText('Log Out'));
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(router.replace).toHaveBeenCalledWith('/(auth)/login');
  });

  it('Profile falls back to default version and build when config is missing', async () => {
    const mockedConstants = Constants as unknown as { expoConfig: unknown };
    const original = mockedConstants.expoConfig;
    mockedConstants.expoConfig = null;
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: '1',
        name: 'Tarun Trader',
        email: 'tarun@bullbridge.in',
        experienceLevel: 'Intermediate',
        sectors: ['Banking'],
        joinedDate: '2026-01-01',
        hasAcknowledgedDisclaimer: true,
      },
    });

    try {
      const { getByText } = await render(
        <ThemeProvider>
          <ProfileScreen />
        </ThemeProvider>
      );
      expect(getByText('BullBridge v1.0.0 (Build 1)')).toBeTruthy();
    } finally {
      mockedConstants.expoConfig = original;
    }
  });

  it('SearchScreen removes a single recent search chip and clears the rest', async () => {
    useStockStore.setState({ recentSearches: ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS'] });

    const { getByLabelText, getByText, queryByText } = await render(
      <ThemeProvider>
        <SearchScreen />
      </ThemeProvider>
    );

    expect(getByText('TCS')).toBeTruthy();
    await fireEvent.press(getByLabelText('Remove TCS from recent searches'));
    expect(queryByText('TCS')).toBeNull();
    expect(useStockStore.getState().recentSearches).toEqual(['RELIANCE.NS', 'HDFCBANK.NS']);

    await fireEvent.press(getByLabelText('Clear all recent searches'));
    expect(useStockStore.getState().recentSearches).toEqual([]);
    expect(queryByText('Recent Searches')).toBeNull();
  });
});
