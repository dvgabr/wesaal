import { ar, enUS, type Locale } from 'date-fns/locale';

/**
 * The language a date is written in.
 *
 * Month names are part of the app's words, not part of the user's content, so
 * an English screen has to say «December» where an Arabic one says «ديسمبر».
 * Every date the app prints takes its locale from here; nothing else imports a
 * date-fns locale, which is what keeps the two languages from drifting apart.
 */
export function dateLocale(language: 'ar' | 'en'): Locale {
  return language === 'en' ? enUS : ar;
}
