/**
 * The words the app says in each language.
 *
 * One table per language, keyed by the same names, so a screen asks for a key
 * and never for a sentence: the Arabic and the English live side by side and a
 * test fails when one of them is missing a key or carries an empty string.
 *
 * What the user wrote — a memorial's name, a memory, a note — is never
 * translated. Only the app's own words are here.
 */
export type Language = 'ar' | 'en';

const ar = {
  'tab.home': 'الرئيسية',
  'tab.duas': 'الأدعية',
  'tab.memories': 'الذكريات',
  'tab.sadaqah': 'سجل الصدقات',
  'home.greeting': 'أهلاً، {name}',
  'home.inMemory': 'في ذكرى: {name}',
  'settings.language.title': 'اللغة',
  'settings.language.hint':
    'اللغة اللي بيظهر بيها التطبيق. الأسماء والذكريات والملاحظات اللي كتبتها بنفسك بتفضل زي ما هي.',
  'settings.language.arabic': 'العربية',
  'settings.language.english': 'English',
} as const;

export type StringKey = keyof typeof ar;

const en: Record<StringKey, string> = {
  'tab.home': 'Home',
  'tab.duas': 'Duas',
  'tab.memories': 'Memories',
  'tab.sadaqah': 'Giving',
  'home.greeting': 'Welcome, {name}',
  'home.inMemory': 'In memory of: {name}',
  'settings.language.title': 'Language',
  'settings.language.hint':
    'The language the app speaks. Names, memories and notes you wrote stay exactly as you wrote them.',
  'settings.language.arabic': 'العربية',
  'settings.language.english': 'English',
};

export const STRINGS: Record<Language, Record<StringKey, string>> = { ar, en };

export const LANGUAGES: { key: Language; label: string }[] = [
  { key: 'ar', label: 'العربية' },
  { key: 'en', label: 'English' },
];

/** Every key, for the test that keeps the two tables the same shape. */
export const STRING_KEYS = Object.keys(ar) as StringKey[];

/**
 * One sentence in one language. A `{name}` in the text is filled from `vars`;
 * a placeholder with nothing to fill it stays visible rather than vanishing,
 * so a missing value shows up instead of hiding.
 */
export function translate(
  language: Language,
  key: StringKey,
  vars?: Record<string, string | number>,
): string {
  const text = STRINGS[language][key] ?? STRINGS.ar[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = vars[name];
    return value === undefined ? whole : String(value);
  });
}

/** Arabic reads right to left; English left to right. */
export function direction(language: Language): 'rtl' | 'ltr' {
  return language === 'en' ? 'ltr' : 'rtl';
}
