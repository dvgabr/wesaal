import { I18nManager, Platform } from 'react-native';

import type { Language } from '../i18n/strings';
import { setActiveDirection } from '../theme';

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
/**
 * The app's direction follows the language the user chose.
 *
 * On the web the document itself is flipped, so every screen, sheet and row
 * follows without a single component asking: Arabic is `rtl`, English `ltr`.
 * On a device the native flag is set to match — and, as with any app, that
 * flag only takes effect on the next cold start.
 */
export function applyDirection(language: Language): void {
  const rtlLanguage = language === 'ar';
  // The theme builds every text style from this, so the words and the lines
  // they sit on move together.
  setActiveDirection(rtlLanguage ? 'rtl' : 'ltr');
  try {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(rtlLanguage);
  } catch {
    // Some test environments have no native module; the layout still follows
    // the document direction on the web.
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const dir = rtlLanguage ? 'rtl' : 'ltr';
    const root = document.documentElement;
    root.setAttribute('dir', dir);
    root.setAttribute('lang', rtlLanguage ? 'ar' : 'en');
    root.style.direction = dir;
    // The shell in `public/index.html` pins the body to `dir="rtl"`, and the
    // attribute alone is not enough: the inline style is what every element
    // below actually inherits once the tree has been drawn.
    if (document.body) {
      document.body.setAttribute('dir', dir);
      document.body.style.direction = dir;
    }
    // The shell also pins `#root` to `direction: rtl` so the very first frame
    // is Arabic; that is the one the tree actually inherits, so it moves too.
    const appRoot = document.getElementById('root');
    if (appRoot) appRoot.style.direction = dir;
  }
}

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
