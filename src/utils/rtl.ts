import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { I18nManager, Platform } from 'react-native';

import type { Language } from '../i18n/strings';
import { setActiveDirection } from '../theme';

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
    // `textAlign: 'right'` and `left`/`right` offsets mean what they say.
    I18nManager.swapLeftAndRightInRTL(false);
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

const RELOAD_KEY = 'direction-reload';

/**
 * React Native reads the direction flag only when the app starts. If the
 * running layout still disagrees with the language, reload once. The stored
 * marker stops a loop on a host that ignores the flag.
 */
export async function reloadForDirection(language: Language): Promise<void> {
  if (Platform.OS === 'web') return;
  if (I18nManager.isRTL === (language === 'ar')) {
    await AsyncStorage.removeItem(RELOAD_KEY);
    return;
  }
  if ((await AsyncStorage.getItem(RELOAD_KEY)) === language) return;
  await AsyncStorage.setItem(RELOAD_KEY, language);
  await reloadAppAsync('layout direction changed');
}
