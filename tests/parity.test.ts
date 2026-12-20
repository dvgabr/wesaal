/**
 * Bilingual parity, checked instead of hoped for.
 *
 * The app is written in two languages, and every word it says comes from one
 * table. Dates and the fixed categories used to slip past that: the month came
 * from a hardcoded Arabic locale and the five memory categories were printed
 * from an Arabic-only list, so an English screen said «17 ديسمبر 2026» and
 * «موقف مضحك». These checks fail the build if either comes back.
 *
 * Run with: npx tsx tests/parity.test.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { format, parseISO } from 'date-fns';

import { STRINGS, translate } from '../src/i18n/strings';
import { CURRENCIES, currencyLabel } from '../src/utils/currency';
import { dateLocale } from '../src/utils/dateLocale';
import { formatAmount } from '../src/utils/sadaqah';
import { formatHijri } from '../src/utils/hijri';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const arabic = /[\u0600-\u06FF]/;

// ── No English sentence is written in Arabic ────────────────────────────────
// The one exception is the language's own name in the picker: a list of
// languages is the one place where the word belongs to the other language.
const allowed = new Set(['settings.language.arabic']);
const arabicInEnglish = Object.entries(STRINGS.en)
  .filter(([key, value]) => !allowed.has(key) && typeof value === 'string' && arabic.test(value))
  .map(([key]) => key);
check(
  'an English screen never prints an Arabic word',
  arabicInEnglish.length === 0,
  arabicInEnglish.join(', '),
);
check(
  'and the language picker still names Arabic in Arabic',
  arabic.test(STRINGS.en['settings.language.arabic']),
);

// ── Dates ───────────────────────────────────────────────────────────────────
const months = ['January', 'December'];
const englishYear = format(new Date(2026, 11, 17), 'd MMMM yyyy', { locale: dateLocale('en') });
check('an English date says the month in English', englishYear === '17 December 2026', englishYear);
check('and carries no Arabic', !arabic.test(englishYear), englishYear);
const arabicYear = format(new Date(2026, 11, 17), 'd MMMM yyyy', { locale: dateLocale('ar') });
check('an Arabic date says the month in Arabic', arabic.test(arabicYear), arabicYear);

const everyMonth: string[] = [];
for (let month = 0; month < 12; month += 1) {
  everyMonth.push(format(new Date(2026, month, 15), 'd MMMM yyyy', { locale: dateLocale('en') }));
}
check(
  'every month of the year is written in English',
  everyMonth.every((line) => !arabic.test(line) && /^\d{1,2} [A-Za-z' ]+ \d{4}$/.test(line)),
  everyMonth.filter((line) => arabic.test(line)).join(' | '),
);
check(
  'the English months are the English names, not transliterations',
  months.every((name) => everyMonth.some((line) => line.includes(name))),
  everyMonth.join(' | '),
);

const hijriEn = formatHijri(parseISO('2024-03-11'), 'en');
check('the Hijri date is written in English too', !arabic.test(hijriEn), hijriEn);
check('and the Arabic one stays Arabic', arabic.test(formatHijri(parseISO('2024-03-11'), 'ar')));

// ── The fixed categories ────────────────────────────────────────────────────
const memoryTags = ['moment', 'advice', 'food', 'photo', 'other'] as const;
for (const tag of memoryTags) {
  const english = translate('en', `memoryTag.${tag}` as never);
  const arabicLabel = translate('ar', `memoryTag.${tag}` as never);
  check(`«${tag}» is said in English on an English screen`, english.length > 0 && !arabic.test(english), english);
  check(`and in Arabic on an Arabic one`, arabic.test(arabicLabel), arabicLabel);
}
const sadaqahKinds = ['money', 'water', 'food', 'quran'] as const;
for (const kind of sadaqahKinds) {
  const english = translate('en', `kind.${kind}` as never);
  check(`giving «${kind}» is said in English on an English screen`, english.length > 0 && !arabic.test(english), english);
}

// ── Money ──────────────────────────────────────────────────────────────────
// An amount is printed with its currency after it; on an English screen that
// label cannot be an Arabic one, or the giving log reads «Total: ج.م 500».
const arabicCurrency = CURRENCIES.filter((currency) => arabic.test(currencyLabel(currency.code, 'en'))).map(
  (currency) => currency.code,
);
check('every currency has an English label', arabicCurrency.length === 0, arabicCurrency.join(', '));
check(
  'and the Arabic label is still Arabic',
  arabic.test(currencyLabel('EGP', 'ar')) && currencyLabel('EGP', 'ar') !== currencyLabel('EGP', 'en'),
  `${currencyLabel('EGP', 'ar')} / ${currencyLabel('EGP', 'en')}`,
);
check('an English amount carries the English label', !arabic.test(formatAmount(500, 'en')), formatAmount(500, 'en'));
check('an Arabic amount carries the Arabic one', arabic.test(formatAmount(500, 'ar')), formatAmount(500, 'ar'));

// ── Nothing goes back to a hardcoded locale ────────────────────────────────
// One helper decides the month names; a screen that imports its own locale is
// how the two languages drifted apart in the first place. The share message is
// the exception: it is an Arabic letter the user sends, not app chrome.
const LOCALE_ALLOWED = new Set(['src/utils/dateLocale.ts', 'src/utils/memorialShare.ts']);
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(path.split('\\').join('/'));
  }
  return out;
}
const sources = [...walk('src'), ...walk('app')];
const importingLocale = sources.filter(
  (file) => !LOCALE_ALLOWED.has(file) && /from 'date-fns\/locale'/.test(readFileSync(file, 'utf8')),
);
check(
  'only one file chooses the date language',
  importingLocale.length === 0,
  importingLocale.join(', '),
);

// ── Report ─────────────────────────────────────────────────────────────────
if (failures.length > 0) {
  console.error(`\n${failures.length} failed:`);
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  console.error(`\n${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`\n${passed} passed, 0 failed`);
