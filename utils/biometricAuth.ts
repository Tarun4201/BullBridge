import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

export type BiometricAvailability =
  | { available: true }
  | { available: false; reason: string };

/** Only offer opt-in on Android devices with hardware and enrolled biometrics. */
export async function checkBiometricAvailability(): Promise<BiometricAvailability> {
  if (Platform.OS !== 'android') {
    return { available: false, reason: 'Biometric app lock is available on Android only.' };
  }

  try {
    if (!(await LocalAuthentication.hasHardwareAsync())) {
      return { available: false, reason: 'This device does not support biometric authentication.' };
    }
    if (!(await LocalAuthentication.isEnrolledAsync())) {
      return {
        available: false,
        reason: 'Set up a fingerprint or other biometrics in Android Settings to enable app lock.',
      };
    }
    return { available: true };
  } catch {
    return { available: false, reason: 'Unable to check biometrics. Please try again.' };
  }
}

/**
 * Let Android verify biometrics or the device PIN, pattern or password. Do not
 * re-check enrollment here: device credentials must still work if biometrics
 * are removed after opt-in. Cancellation and native errors never unlock the app.
 */
export async function authenticateForAppLock(promptMessage = 'Unlock BullBridge'): Promise<boolean> {
  if (Platform.OS !== 'android') return false;

  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}
