import { I18nManager, Platform } from 'react-native';

/**
 * Arabic-first means the layout is right-to-left before the first frame.
 *
 * On a device the flag is set for the native layer, and every screen also
 * declares `direction: 'rtl'` so the very first launch is mirrored even
 * before the forced flag takes effect on the next cold start.
 */
export function applyRTL(): void {
  try {
    I18nManager.allowRTL(true);
    if (!I18nManager.isRTL) {
      I18nManager.forceRTL(true);
    }
  } catch {
    // Some test environments have no native module; layout still uses the
    // per-screen direction style.
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'ar');
  }
}
