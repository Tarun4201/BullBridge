/**
 * BullBridge — Android hardware back button guard
 * Subscribes to the Android hardware back button while `enabled` and calls
 * `onBack` when it is pressed. Returning `true` from `onBack` consumes the
 * press (no navigation back, no app exit); returning `false` lets the
 * default behaviour happen. The subscription is removed on unmount and
 * whenever `enabled` turns false.
 */
import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

export function useAndroidBackGuard(enabled: boolean, onBack: () => boolean): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => onBackRef.current());
    return () => subscription.remove();
  }, [enabled]);
}
