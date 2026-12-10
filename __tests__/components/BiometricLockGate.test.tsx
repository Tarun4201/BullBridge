import React, { useEffect } from 'react';
import { AppState, AppStateStatus, Platform, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import RootLayout from '../../app/_layout';
import { BiometricLockGate } from '../../components/security/BiometricLockGate';
import { darkTheme, lightTheme } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { ThemeProvider, useTheme } from '../../theme/ThemeProvider';
import { authenticateForAppLock } from '../../utils/biometricAuth';

jest.mock('../../utils/biometricAuth');

const authenticate = jest.mocked(authenticateForAppLock);
const originalOS = Platform.OS;
const originalAppState = AppState.currentState;
let changeListener: (state: AppStateStatus) => void;
let removeListener: jest.Mock;

function ThemeMode({ dark }: { dark: boolean }) {
  const { setThemeMode } = useTheme();
  useEffect(() => setThemeMode(dark ? 'dark' : 'light'), [dark, setThemeMode]);
  return null;
}

async function changeAppState(state: AppStateStatus) {
  await act(async () => {
    AppState.currentState = state;
    changeListener(state);
  });
}

async function renderGate() {
  return render(
    <BiometricLockGate>
      <Text>Private portfolio</Text>
    </BiometricLockGate>
  );
}

describe('BiometricLockGate', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    AppState.currentState = 'active';
    await AsyncStorage.clear();
    useAuthStore.setState({
      isBiometricLockEnabled: false,
      isAuthenticated: false,
      hasAcknowledgedDisclaimer: false,
    });
    await useAuthStore.persist.rehydrate();
    authenticate.mockReset().mockResolvedValue(true);
    removeListener = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
      if (event === 'change') changeListener = listener as (state: AppStateStatus) => void;
      return { remove: removeListener };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
    AppState.currentState = originalAppState;
  });

  it('leaves the app accessible by default, including after background return', async () => {
    const screen = await renderGate();
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    expect(screen.queryByText('BullBridge is locked')).toBeNull();
    await changeAppState('background');
    await changeAppState('active');
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('waits for persisted settings before exposing content or allowing unlock', async () => {
    let resolveStorage!: (value: string) => void;
    jest.mocked(AsyncStorage.getItem).mockImplementationOnce(() => new Promise((resolve) => {
      resolveStorage = resolve;
    }));
    const hydration = useAuthStore.persist.rehydrate();
    const screen = await renderGate();
    expect(screen.getByText('Loading security settings…')).toBeTruthy();
    expect(screen.queryByText('Private portfolio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Unlock BullBridge' })).toBeNull();

    await act(async () => {
      resolveStorage(JSON.stringify({ state: { isBiometricLockEnabled: true }, version: 0 }));
      await hydration;
    });
    expect(screen.queryByText('Loading security settings…')).toBeNull();
    expect(screen.getByText('BullBridge is locked')).toBeTruthy();
    expect(screen.queryByText('Private portfolio')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    expect(screen.getByText('Private portfolio')).toBeTruthy();
  });

  it('unlocks a cold launch only after authentication, then re-locks on background return', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    const screen = await renderGate();
    expect(screen.queryByText('Private portfolio')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    expect(screen.getByText('Private portfolio')).toBeTruthy();

    await changeAppState('background');
    expect(screen.queryByText('Private portfolio')).toBeNull();
    await changeAppState('active');
    expect(screen.getByText('BullBridge is locked')).toBeTruthy();
    // Prompting is explicit, so cancellation cannot cause an automatic prompt loop.
    expect(authenticate).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    expect(authenticate).toHaveBeenCalledTimes(2);
  });

  it('does not immediately re-lock an opt-in that was just confirmed in settings', async () => {
    const screen = await renderGate();
    await act(async () => useAuthStore.getState().setBiometricLockEnabled(true));
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    await changeAppState('inactive');
    await changeAppState('active');
    expect(screen.queryByText('Private portfolio')).toBeNull();
    expect(screen.getByText('BullBridge is locked')).toBeTruthy();
  });

  it('keeps an opaque, non-dismissible lock on failure or cancellation and allows retry', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    authenticate.mockResolvedValueOnce(false);
    const screen = await renderGate();
    const modal = screen.getByTestId('biometric-lock-modal');
    expect(modal.props.transparent).toBe(false);
    expect(modal.props.animationType).toBe('none');
    await fireEvent(modal, 'requestClose');
    expect(screen.queryByText('Private portfolio')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByText('Private portfolio')).toBeNull();
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    expect(screen.getByText('Private portfolio')).toBeTruthy();
  });

  it('prevents duplicate prompts and handles native device-lock lifecycle transitions', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    let resolveAuthentication!: (value: boolean) => void;
    authenticate.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAuthentication = resolve;
    }));
    const screen = await renderGate();
    const button = screen.getByRole('button', { name: 'Unlock BullBridge' });
    const press = fireEvent.press(button);
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await fireEvent.press(button);
    expect(authenticate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Unlock BullBridge' })).toBeDisabled();
    await changeAppState('background');
    await act(async () => resolveAuthentication(true));
    await press;
    expect(screen.queryByText('Private portfolio')).toBeNull();
    await changeAppState('active');
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    expect(authenticate).toHaveBeenCalledTimes(1);
  });

  it('ignores a late authentication result after disabling and re-enabling the lock', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    let resolveAuthentication!: (value: boolean) => void;
    authenticate.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAuthentication = resolve;
    }));
    const screen = await renderGate();
    const press = fireEvent.press(screen.getByRole('button'));
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await act(async () => useAuthStore.getState().setBiometricLockEnabled(false));
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    await act(async () => useAuthStore.getState().setBiometricLockEnabled(true));
    await changeAppState('background');
    await changeAppState('active');
    await act(async () => resolveAuthentication(true));
    await press;
    expect(screen.queryByText('Private portfolio')).toBeNull();
  });

  it('re-locks during rehydration and discards authentication from the previous session', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    const screen = await renderGate();
    let resolveAuthentication!: (value: boolean) => void;
    authenticate.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAuthentication = resolve;
    }));
    const press = fireEvent.press(screen.getByRole('button'));
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await act(async () => { await useAuthStore.persist.rehydrate(); });
    await act(async () => resolveAuthentication(true));
    await press;
    expect(screen.queryByText('Private portfolio')).toBeNull();
    expect(screen.getByRole('button', { name: 'Unlock BullBridge' })).not.toBeDisabled();
    await fireEvent.press(screen.getByRole('button'));
    expect(screen.getByText('Private portfolio')).toBeTruthy();
  });

  it('cleans up its AppState listener and ignores results after unmount', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    let resolveAuthentication!: (value: boolean) => void;
    authenticate.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAuthentication = resolve;
    }));
    const screen = await renderGate();
    const press = fireEvent.press(screen.getByRole('button'));
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await screen.unmount();
    expect(removeListener).toHaveBeenCalledTimes(1);
    await act(async () => resolveAuthentication(true));
    await press;
  });

  it.each(['ios', 'web'] as const)('does not gate %s even with a persisted opt-in', async (os) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
    useAuthStore.getState().setBiometricLockEnabled(true);
    const screen = await renderGate();
    expect(screen.getByText('Private portfolio')).toBeTruthy();
    expect(AppState.addEventListener).not.toHaveBeenCalled();
    expect(authenticate).not.toHaveBeenCalled();
  });

  it.each([false, true])('uses an opaque theme background (dark: %s)', async (dark) => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    const screen = await render(
      <ThemeProvider>
        <ThemeMode dark={dark} />
        <BiometricLockGate><Text>Private portfolio</Text></BiometricLockGate>
      </ThemeProvider>
    );
    const style = StyleSheet.flatten(screen.getByTestId('biometric-lock-screen').props.style);
    expect(style.backgroundColor).toBe(dark ? darkTheme.background : lightTheme.background);
  });

  it('is wired above the root navigator without bypassing the educational disclaimer', async () => {
    useAuthStore.setState({ isBiometricLockEnabled: true, isAuthenticated: true });
    const screen = await render(<RootLayout />);
    expect(screen.getByText('BullBridge is locked')).toBeTruthy();
    expect(screen.queryByText('Important Disclaimer', { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    expect(screen.getByText('Important Disclaimer')).toBeTruthy();
    await changeAppState('background');
    await changeAppState('active');
    expect(screen.queryByText('Important Disclaimer', { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock BullBridge' }));
    await fireEvent.press(screen.getByText('I Understand'));
    expect(useAuthStore.getState().hasAcknowledgedDisclaimer).toBe(true);
  });
});
