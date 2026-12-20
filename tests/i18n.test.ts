/**
 * The two language tables, and the switch that picks one.
 *
 * The point of the checks is that a missing translation cannot ship: both
 * tables carry the same keys, no value is empty, the English carries no Arabic
 * letters by accident, and a placeholder is filled or left visible — never
 * silently dropped.
 *
 * Run with: npx tsx tests/i18n.test.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { DEFAULT_SCALARS, withScalarDefaults } from '../src/store/defaults';
import { validateBackupPayload } from '../src/utils/backupSchema';
import {
  ISOLATE_END,
  ISOLATE_START,
  LANGUAGES,
  STRINGS,
  STRING_KEYS,
  direction,
  isolate,
  translate,
  type Language,
} from '../src/i18n/strings';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const arabicLetters = /[\u0600-\u06FF]/;
const languages: Language[] = ['ar', 'en'];

// ── the tables ───────────────────────────────────────────────────────────
check('there are two languages', LANGUAGES.length === 2);
for (const language of languages) {
  const table = STRINGS[language];
  check(`${language}: every key is present`, STRING_KEYS.every((key) => typeof table[key] === 'string'));
  check(
    `${language}: no value is empty`,
    STRING_KEYS.every((key) => table[key].trim().length > 0),
    STRING_KEYS.filter((key) => table[key].trim().length === 0).join(', '),
  );
}
// The two language names are shown in their own script in both tables — a
// reader looking for Arabic should find «العربية» whatever the app speaks.
const NAMES_IN_OWN_SCRIPT: string[] = ['settings.language.arabic', 'settings.language.english'];
check(
  'the English table carries no Arabic letters',
  STRING_KEYS.filter((key) => !NAMES_IN_OWN_SCRIPT.includes(key)).filter((key) =>
    arabicLetters.test(STRINGS.en[key]),
  ).length === 0,
  STRING_KEYS.filter((key) => arabicLetters.test(STRINGS.en[key])).join(', '),
);
check(
  'both tables agree on their placeholders',
  STRING_KEYS.every(
    (key) =>
      (STRINGS.ar[key].match(/\{\w+\}/g) ?? []).join(',') ===
      (STRINGS.en[key].match(/\{\w+\}/g) ?? []).join(','),
  ),
);

// ── the sentence ─────────────────────────────────────────────────────────
const plain = (value: string) => value.split(ISOLATE_START).join('').split(ISOLATE_END).join('');
check(
  'a placeholder is filled',
  plain(translate('ar', 'home.greeting', { name: 'أحمد' })) === 'أهلاً، أحمد',
);
check(
  'and in English too',
  plain(translate('en', 'home.greeting', { name: 'Ahmed' })) === 'Welcome, Ahmed',
);
check(
  'the value is isolated, so the sentence keeps its punctuation',
  translate('en', 'home.inMemory', { name: 'فاطمة' }) === `In memory of: ${isolate('فاطمة')}`,
);
check('isolation wraps the value in FSI and PDI', isolate('أحمد') === `${ISOLATE_START}أحمد${ISOLATE_END}`);
check('a placeholder with nothing to fill stays visible', translate('en', 'home.greeting').includes('{name}'));
check('a number can be a placeholder value', translate('en', 'home.inMemory', { name: 3 }).includes('3'));
check('a plain sentence is returned as it is', translate('ar', 'tab.home') === 'الرئيسية');
check(
  'every key resolves in both languages',
  languages.every((language) => STRING_KEYS.every((key) => translate(language, key).length > 0)),
);

// ── the direction ────────────────────────────────────────────────────────
check('Arabic reads right to left', direction('ar') === 'rtl');
check('English reads left to right', direction('en') === 'ltr');

// ── the saved choice ─────────────────────────────────────────────────────
check('the app starts in Arabic', DEFAULT_SCALARS.language === 'ar');
check('a saved English comes back', withScalarDefaults({ language: 'en' }).language === 'en');
check('a saved Arabic comes back', withScalarDefaults({ language: 'ar' }).language === 'ar');
check('anything else falls back to Arabic', withScalarDefaults({ language: 'fr' }).language === 'ar');
check('a state from before the switch comes back in Arabic', withScalarDefaults({}).language === 'ar');

// ── screens with no words of their own ───────────────────────────────────
// A screen's words belong in the tables above. This catches the defect that
// shipped more than once: an Arabic sentence left inside a component, so the
// English app shows Arabic. Comments are stripped first, because a note in
// Arabic is for the next reader and never reaches the screen. The list grows
// with each screen that is finished.
const TRANSLATED_SCREENS = [
  'app/privacy.tsx',
  'app/backup.tsx',
  'app/help.tsx',
  'app/about.tsx',
  'src/components/OnboardingSteps.tsx',
  'src/components/LockCover.tsx',
  'src/components/DuaCard.tsx',
  'app/(tabs)/duas.tsx',
  'app/(tabs)/sadaqah.tsx',
  'src/components/MemorialSwitcher.tsx',
  'src/components/TasbihCard.tsx',
  'src/utils/memoryBook.ts',
  'app/memorials.tsx',
  'app/memory/[id].tsx',
  'src/components/SettingsPage.tsx',
  'src/utils/backupSchema.ts',
  'src/utils/backupCrypto.ts',
];
const withoutComments = (source: string) =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/.*$/gm, '');
for (const file of TRANSLATED_SCREENS) {
  const source = withoutComments(readFileSync(join(process.cwd(), file), 'utf8'));
  const stray = source.split('\n').find((line) => arabicLetters.test(line)) ?? '';
  check(`${file}: carries no Arabic of its own`, stray === '', stray.trim());
}

// A refusal the reader cannot read is worse than no refusal: the file is
// rejected in the language the app is speaking, and the English carries no
// Arabic at all.
const englishRefusal = validateBackupPayload({}, 'en');
check(
  'a refused backup explains itself in English',
  !englishRefusal.ok && !arabicLetters.test(englishRefusal.errors.join(' ')),
  englishRefusal.ok ? 'accepted' : englishRefusal.errors.join(' | '),
);
const arabicRefusal = validateBackupPayload({}, 'ar');
check(
  'and in Arabic',
  !arabicRefusal.ok && arabicLetters.test(arabicRefusal.errors.join(' ')),
  arabicRefusal.ok ? 'accepted' : arabicRefusal.errors.join(' | '),
);

if (failures.length > 0) {
  console.log(`\n${failures.length} failed:`);
  for (const failure of failures) console.log(`  ✗ ${failure}`);
}
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length > 0 ? 1 : 0);
