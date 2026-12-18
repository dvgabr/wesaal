import { I18nManager, Platform } from 'react-native';

/**
 * The app is Arabic first, so its alignment is fixed to RTL and never derived
 * from the device language, locale or browser language.
 *
 * On a device the native flag is forced for system UI, and every screen, tab
 * bar and sheet also declares `direction: 'rtl'` (the `rtl` token in
 * `src/theme`) so the very first frame is mirrored regardless of the flag's
 * next-cold-start behaviour or of the language the device is set to. On the
 * web the document is pinned to `dir="rtl"`/`lang="ar"`, matching the static
 * shell in `public/index.html`.
 */
export function applyRTL(): void {
  try {
    I18nManager.allowRTL(true);
    // Force it even when the device is already RTL, so switching the device
    // to another language never changes the app's layout direction.
    I18nManager.forceRTL(true);
  } catch {
    // Some test environments have no native module; layout still uses the
    // per-screen direction style.
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('dir', 'rtl');
    root.setAttribute('lang', 'ar');
    root.style.direction = 'rtl';
    document.body?.setAttribute('dir', 'rtl');
  }
}
