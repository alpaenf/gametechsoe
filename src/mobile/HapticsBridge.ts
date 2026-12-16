import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export type HapticStrength = 'light' | 'medium' | 'heavy';

/**
 * Triggers native tactile feedback on Android devices when running in Capacitor,
 * safely no-oping in web browsers.
 */
export function triggerHaptic(strength: HapticStrength = 'light'): void {
  if (!Capacitor.isNativePlatform()) return;

  const style =
    strength === 'heavy'
      ? ImpactStyle.Heavy
      : strength === 'medium'
        ? ImpactStyle.Medium
        : ImpactStyle.Light;

  void Haptics.impact({ style }).catch(() => {
    // Ignore on devices without vibration motor
  });
}
