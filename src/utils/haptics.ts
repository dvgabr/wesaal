import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptics are a courtesy, never a requirement: every call is guarded so a
 * device without a taptic engine (or the web build) stays silent instead of
 * throwing inside a press handler.
 */
export function tapFeedback(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light): void {
  if (Platform.OS === 'web') return;
  try {
    void Haptics.impactAsync(style);
  } catch {
    // ignored on purpose
  }
}

export function successFeedback(): void {
  if (Platform.OS === 'web') return;
  try {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // ignored on purpose
  }
}
