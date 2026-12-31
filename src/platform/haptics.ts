import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export function triggerHaptic(kind: 'light' | 'medium' | 'success'): void {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === 'success') {
      void Haptics.notification({ type: NotificationType.Success });
    } else {
      void Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
    }
  } catch {
    // Ignore haptic failures on unsupported devices
  }
}
