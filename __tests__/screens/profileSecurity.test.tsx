import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import ProfileScreen from '../../app/(tabs)/profile';
import { useAuthStore } from '../../stores/authStore';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { authenticateForAppLock, checkBiometricAvailability } from '../../utils/biometricAuth';

jest.mock('../../utils/biometricAuth');

const checkAvailability = jest.mocked(checkBiometricAvailability);
const authenticate = jest.mocked(authenticateForAppLock);

async function openSecurity() {
  const screen = await render(<ThemeProvider><ProfileScreen /></ThemeProvider>);
  await fireEvent.press(screen.getByTestId('profile-menu-Security'));
  return screen;
}

describe('Profile security settings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ isBiometricLockEnabled: false });
    checkAvailability.mockReset().mockResolvedValue({ available: true });
    authenticate.mockReset().mockResolvedValue(true);
  });

  it('offers a default-off toggle and only enables it after successful authentication', async () => {
    const screen = await openSecurity();
    await waitFor(() => expect(screen.getByText('Biometrics are available on this device.')).toBeTruthy());
    const toggle = screen.getByRole('switch', { name: 'Biometric app lock' });
    expect(toggle.props.value).toBe(false);
    expect(checkAvailability).toHaveBeenCalledTimes(1);
    await fireEvent(toggle, 'valueChange', true);
    expect(authenticate).toHaveBeenCalledWith('Enable BullBridge app lock');
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(true);
    expect(screen.getByRole('switch', { name: 'Biometric app lock' }).props.value).toBe(true);

    await fireEvent(screen.getByRole('switch'), 'valueChange', false);
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(false);
    expect(authenticate).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText('Done'));
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('disables opt-in while availability is being checked', async () => {
    let resolveAvailability!: (value: { available: true }) => void;
    checkAvailability.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAvailability = resolve;
    }));
    const screen = await openSecurity();
    expect(screen.getByText('Checking biometric availability…')).toBeTruthy();
    expect(screen.getByRole('switch')).toBeDisabled();
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    expect(authenticate).not.toHaveBeenCalled();
    await act(async () => resolveAvailability({ available: true }));
    expect(screen.getByRole('switch')).not.toBeDisabled();
  });

  it.each([
    'This device does not support biometric authentication.',
    'Set up a fingerprint or other biometrics in Android Settings to enable app lock.',
    'Biometric app lock is available on Android only.',
    'Unable to check biometrics. Please try again.',
  ])('explains unavailable biometrics: %s', async (reason) => {
    checkAvailability.mockResolvedValue({ available: false, reason });
    const screen = await openSecurity();
    await waitFor(() => expect(screen.getByText(reason)).toBeTruthy());
    expect(screen.getByRole('switch')).toBeDisabled();
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(false);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('keeps opt-in off on cancellation or failure and permits a successful retry', async () => {
    authenticate.mockResolvedValueOnce(false);
    const screen = await openSecurity();
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(false);
    expect(screen.getByRole('alert').props.children).toBe('Authentication was not completed. App lock is still off.');
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('allows disabling an existing opt-in even if biometrics are no longer available', async () => {
    useAuthStore.getState().setBiometricLockEnabled(true);
    checkAvailability.mockResolvedValue({ available: false, reason: 'Biometrics were removed.' });
    const screen = await openSecurity();
    expect(screen.getByRole('switch')).not.toBeDisabled();
    await fireEvent(screen.getByRole('switch'), 'valueChange', false);
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(false);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('prevents duplicate confirmation prompts and does not persist opt-in before success', async () => {
    let resolveAuthentication!: (value: boolean) => void;
    authenticate.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAuthentication = resolve;
    }));
    const screen = await openSecurity();
    const toggle = screen.getByRole('switch');
    const confirmation = fireEvent(toggle, 'valueChange', true);
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await fireEvent(toggle, 'valueChange', true);
    expect(authenticate).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(false);
    expect(screen.getByRole('switch')).toBeDisabled();
    await fireEvent.press(screen.getByText('Done'));
    expect(screen.getByRole('switch')).toBeTruthy();
    await act(async () => resolveAuthentication(true));
    await confirmation;
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(true);
  });

  it('ignores a late opt-in confirmation after leaving the profile', async () => {
    let resolveAuthentication!: (value: boolean) => void;
    authenticate.mockImplementationOnce(() => new Promise((resolve) => {
      resolveAuthentication = resolve;
    }));
    const screen = await openSecurity();
    const confirmation = fireEvent(screen.getByRole('switch'), 'valueChange', true);
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await screen.unmount();
    await act(async () => resolveAuthentication(true));
    await confirmation;
    expect(useAuthStore.getState().isBiometricLockEnabled).toBe(false);
  });
});
