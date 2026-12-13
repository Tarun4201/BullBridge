import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, Modal, Platform, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../constants/colors';
import { BorderRadius, Spacing, Typography } from '../../constants/theme';
import { useAuthStore } from '../../stores/authStore';
import { useTheme } from '../../theme/ThemeProvider';
import { authenticateForAppLock } from '../../utils/biometricAuth';

/** Device-wide, opt-in app lock. Only the preference, never the unlocked state, is persisted. */
export function BiometricLockGate({ children }: {
  children: ReactNode | ((blocked: boolean) => ReactNode);
}) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const enabled = useAuthStore((state) => state.isBiometricLockEnabled);
  const [hasHydrated, setHasHydrated] = useState(useAuthStore.persist.hasHydrated());
  const [isLocked, setIsLocked] = useState(true);
  const [appState, setAppState] = useState(AppState.currentState);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [hasError, setHasError] = useState(false);
  const authenticatingRef = useRef(false);
  const attemptRef = useRef(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const unsubscribeHydrate = useAuthStore.persist.onHydrate(() => {
      attemptRef.current += 1;
      authenticatingRef.current = false;
      setIsAuthenticating(false);
      setHasError(false);
      setHasHydrated(false);
      setIsLocked(true);
    });
    const unsubscribeFinish = useAuthStore.persist.onFinishHydration(() => setHasHydrated(true));
    // Hydration may have finished between render and subscribing.
    setHasHydrated(useAuthStore.persist.hasHydrated());

    return () => {
      unsubscribeHydrate();
      unsubscribeFinish();
      attemptRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (hasHydrated && !enabled) {
      attemptRef.current += 1;
      authenticatingRef.current = false;
      setIsAuthenticating(false);
      setHasError(false);
      setIsLocked(false);
    }
  }, [enabled, hasHydrated]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppState(nextState);
      if (enabled && (nextState === 'background' || nextState === 'inactive')) {
        // Cover the app before it returns to the foreground, not after a prompt resolves.
        setIsLocked(true);
        setHasError(false);
      }
    });
    return () => subscription.remove();
  }, [enabled]);

  const unlock = async () => {
    if (authenticatingRef.current || appState !== 'active') return;

    authenticatingRef.current = true;
    const attempt = ++attemptRef.current;
    setIsAuthenticating(true);
    setHasError(false);
    const success = await authenticateForAppLock();
    if (attempt !== attemptRef.current) return;

    authenticatingRef.current = false;
    setIsAuthenticating(false);
    if (success) setIsLocked(false);
    else setHasError(true);
  };

  const blocked = Platform.OS === 'android' &&
    (!hasHydrated || (enabled && (isLocked || appState !== 'active')));
  // Native dialogs render outside the view hierarchy; let callers defer them while locked.
  const content = typeof children === 'function' ? children(blocked) : children;
  if (Platform.OS !== 'android') return <>{content}</>;

  return (
    <View style={styles.container}>
      <View
        style={styles.container}
        pointerEvents={blocked ? 'none' : 'auto'}
        accessibilityElementsHidden={blocked}
        importantForAccessibility={blocked ? 'no-hide-descendants' : 'auto'}
      >
        {content}
      </View>
      <Modal
        testID="biometric-lock-modal"
        visible={blocked}
        transparent={false}
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => {
          // Android Back must not dismiss the lock screen.
        }}
      >
        <View testID="biometric-lock-screen" style={styles.lockScreen} accessibilityViewIsModal>
          <Ionicons name="lock-closed-outline" size={48} color={theme.primary} />
          <Text style={styles.title} accessibilityRole="header">BullBridge is locked</Text>
          {!hasHydrated ? (
            <>
              <ActivityIndicator color={theme.primary} />
              <Text style={styles.description}>Loading security settings…</Text>
            </>
          ) : (
            <>
              <Text style={styles.description}>
                Unlock with biometrics or your device PIN, pattern or password.
              </Text>
              {hasError && (
                <Text style={styles.error} accessibilityRole="alert">
                  Authentication was not completed. Please try again.
                </Text>
              )}
              <TouchableOpacity
                style={styles.unlockButton}
                accessibilityRole="button"
                accessibilityLabel="Unlock BullBridge"
                accessibilityState={{ busy: isAuthenticating, disabled: isAuthenticating || appState !== 'active' }}
                disabled={isAuthenticating || appState !== 'active'}
                onPress={unlock}
              >
                {isAuthenticating && <ActivityIndicator color={theme.textInverse} />}
                <Text style={styles.unlockText}>Unlock BullBridge</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const getStyles = (theme: ThemeColors) => StyleSheet.create({
  container: { flex: 1 },
  lockScreen: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: Spacing.xl, backgroundColor: theme.background, gap: Spacing.lg,
  },
  title: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: theme.textPrimary, textAlign: 'center' },
  description: { fontSize: Typography.base, color: theme.textSecondary, textAlign: 'center', lineHeight: 22 },
  error: { fontSize: Typography.base, color: theme.bearish, textAlign: 'center' },
  unlockButton: {
    backgroundColor: theme.primary, borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.base,
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
  },
  unlockText: { fontSize: Typography.md, fontWeight: Typography.bold, color: theme.textInverse },
});
