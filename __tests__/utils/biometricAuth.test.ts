import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { authenticateForAppLock, checkBiometricAvailability } from '../../utils/biometricAuth';

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

const nativeAuth = jest.mocked(LocalAuthentication);
const originalOS = Platform.OS;

describe('Android biometric authentication', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    nativeAuth.hasHardwareAsync.mockResolvedValue(true);
    nativeAuth.isEnrolledAsync.mockResolvedValue(true);
    nativeAuth.authenticateAsync.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
  });

  it('requires both biometric hardware and enrollment before offering opt-in', async () => {
    await expect(checkBiometricAvailability()).resolves.toEqual({ available: true });
    expect(nativeAuth.hasHardwareAsync).toHaveBeenCalledTimes(1);
    expect(nativeAuth.isEnrolledAsync).toHaveBeenCalledTimes(1);
  });

  it('explains missing hardware without checking enrollment', async () => {
    nativeAuth.hasHardwareAsync.mockResolvedValue(false);
    await expect(checkBiometricAvailability()).resolves.toEqual({
      available: false,
      reason: 'This device does not support biometric authentication.',
    });
    expect(nativeAuth.isEnrolledAsync).not.toHaveBeenCalled();
  });

  it('explains how to enroll biometrics', async () => {
    nativeAuth.isEnrolledAsync.mockResolvedValue(false);
    await expect(checkBiometricAvailability()).resolves.toEqual({
      available: false,
      reason: expect.stringContaining('Android Settings'),
    });
  });

  it.each(['hasHardwareAsync', 'isEnrolledAsync'] as const)('handles errors from %s', async (method) => {
    nativeAuth[method].mockRejectedValue(new Error('Native module unavailable'));
    await expect(checkBiometricAvailability()).resolves.toEqual({
      available: false,
      reason: 'Unable to check biometrics. Please try again.',
    });
  });

  it.each(['ios', 'web'] as const)('does not invoke native authentication on %s', async (os) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
    await expect(checkBiometricAvailability()).resolves.toEqual({
      available: false,
      reason: 'Biometric app lock is available on Android only.',
    });
    await expect(authenticateForAppLock()).resolves.toBe(false);
    expect(nativeAuth.hasHardwareAsync).not.toHaveBeenCalled();
    expect(nativeAuth.isEnrolledAsync).not.toHaveBeenCalled();
    expect(nativeAuth.authenticateAsync).not.toHaveBeenCalled();
  });

  it('uses Android device credentials as a fallback, even if enrollment was removed', async () => {
    nativeAuth.isEnrolledAsync.mockResolvedValue(false);
    await expect(authenticateForAppLock()).resolves.toBe(true);
    expect(nativeAuth.authenticateAsync).toHaveBeenCalledWith({
      promptMessage: 'Unlock BullBridge',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    expect(nativeAuth.hasHardwareAsync).not.toHaveBeenCalled();
    expect(nativeAuth.isEnrolledAsync).not.toHaveBeenCalled();
  });

  it('supports a separate opt-in confirmation prompt', async () => {
    await expect(authenticateForAppLock('Enable BullBridge app lock')).resolves.toBe(true);
    expect(nativeAuth.authenticateAsync).toHaveBeenCalledWith(expect.objectContaining({
      promptMessage: 'Enable BullBridge app lock',
    }));
  });

  it.each(['user_cancel', 'lockout', 'not_available', 'system_cancel'] as const)(
    'does not unlock on %s', async (error) => {
      nativeAuth.authenticateAsync.mockResolvedValue({ success: false, error });
      await expect(authenticateForAppLock()).resolves.toBe(false);
    }
  );

  it('does not unlock when the native prompt rejects', async () => {
    nativeAuth.authenticateAsync.mockRejectedValue(new Error('Native prompt failed'));
    await expect(authenticateForAppLock()).resolves.toBe(false);
  });
});
