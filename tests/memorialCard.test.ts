/**
 * The memorial card: what it says, and what a switch takes away.
 *
 * The switches are the privacy control, so the checks are about absence as
 * much as presence: a field that is off leaves no line, a fact the app does
 * not have leaves no line, and nothing ever prints an empty label.
 *
 * Run with: npx tsx tests/memorialCard.test.ts
 */
import {
  DEFAULT_CARD_FIELDS,
  MEMORIAL_CARD_DUAS,
  MEMORIAL_CARD_FIELDS,
  allFieldsOff,
  cardDuaText,
  cardElapsedLine,
  cardHeading,
  cardPassingLine,
  composeMemorialCard,
  mercyDua,
} from '../src/utils/memorialCard';
import { dayCountLabel } from '../src/utils/remembrance';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const base = {
  name: 'فاطمة',
  relationship: 'أم',
  passingLabel: '٢٩ نوفمبر ٢٠٢٤',
  hijriLabel: '٢٦ جمادى الأولى ١٤٤٦ هـ',
  daysSince: 400,
  duaText: 'اللهم ارحمها واغفر لها.',
};

// ── the heading ──────────────────────────────────────────────────────────
check('the heading names the person', cardHeading('فاطمة') === 'في ذكرى فاطمة');
check('a name with spaces around it is trimmed', cardHeading('  فاطمة  ') === 'في ذكرى فاطمة');
check('no name still gives a heading', cardHeading('   ') === 'في ذكرى');

// ── the dates ────────────────────────────────────────────────────────────
check(
  'both dates sit on one line',
  cardPassingLine('٢٩ نوفمبر ٢٠٢٤', '٢٦ جمادى الأولى ١٤٤٦ هـ') ===
    'الرحيل: ٢٩ نوفمبر ٢٠٢٤ — ٢٦ جمادى الأولى ١٤٤٦ هـ',
);
check('a Hijri date the app could not read is left out', cardPassingLine('٢٩ نوفمبر ٢٠٢٤', '') === 'الرحيل: ٢٩ نوفمبر ٢٠٢٤');
check('a Gregorian date the app does not have is left out', cardPassingLine('', '٢٦ جمادى الأولى ١٤٤٦ هـ') === 'الرحيل: ٢٦ جمادى الأولى ١٤٤٦ هـ');
check('no dates at all is no line', cardPassingLine('', '') === '');

// ── the elapsed line ─────────────────────────────────────────────────────
check('the day of the passing has no elapsed line', cardElapsedLine(0) === '');
check(
  'a later day counts the way the app counts',
  cardElapsedLine(400) === `مضى على الرحيل ${dayCountLabel(400)}`,
);

// ── the switches ─────────────────────────────────────────────────────────
const full = composeMemorialCard({ ...base, fields: DEFAULT_CARD_FIELDS });
check('the default card carries the relationship first, with its pronoun', full.lines[0] === 'أمي');
check('then the date of passing', full.lines[1]?.startsWith('الرحيل:') === true);
check('the default card leaves the elapsed line off', full.lines.length === 2);
check('and carries the prayer', full.dua === 'اللهم ارحمها واغفر لها.');
check('the heading is always there', full.heading === 'في ذكرى فاطمة');

const withoutRelationship = composeMemorialCard({
  ...base,
  fields: { ...DEFAULT_CARD_FIELDS, relationship: false },
});
check(
  'switching the relationship off removes it and nothing else',
  !withoutRelationship.lines.includes('أمي') && withoutRelationship.lines.length === 1,
);
const asFather = composeMemorialCard({ ...base, relationship: 'أب', fields: DEFAULT_CARD_FIELDS });
check('a father is «أبي»', asFather.lines[0] === 'أبي');
const asWife = composeMemorialCard({ ...base, relationship: 'زوجة', fields: DEFAULT_CARD_FIELDS });
check('a wife is «زوجتي»', asWife.lines[0] === 'زوجتي');
const asNeighbour = composeMemorialCard({ ...base, relationship: 'جارنا', fields: DEFAULT_CARD_FIELDS });
check(
  'a relationship the app does not know keeps the user’s own words',
  asNeighbour.lines[0] === 'جارنا',
);
const noRelationship = composeMemorialCard({
  ...base,
  relationship: '',
  fields: DEFAULT_CARD_FIELDS,
});
check('no relationship is no line', noRelationship.lines.length === 1);

const withElapsed = composeMemorialCard({
  ...base,
  fields: { ...DEFAULT_CARD_FIELDS, elapsed: true },
});
check('switching the elapsed line on adds it last', withElapsed.lines.at(-1) === `مضى على الرحيل ${dayCountLabel(400)}`);

const noDua = composeMemorialCard({ ...base, fields: { ...DEFAULT_CARD_FIELDS, dua: false } });
check('switching the prayer off leaves it out of the card', noDua.dua === '');

const nothing = composeMemorialCard({ ...base, fields: allFieldsOff() });
check('everything off is a card with a heading and nothing else', nothing.lines.length === 0 && nothing.dua === '');

const missing = composeMemorialCard({
  name: 'حسن',
  relationship: '',
  passingLabel: '',
  hijriLabel: '',
  daysSince: 0,
  duaText: '   ',
  fields: { relationship: true, passing: true, elapsed: true, dua: true },
});
check(
  'a memorial with nothing recorded draws no empty lines',
  missing.lines.length === 0 && missing.dua === '' && missing.heading === 'في ذكرى حسن',
);
check(
  'no line is ever blank',
  [...full.lines, ...withElapsed.lines].every((line) => line.trim().length > 0),
);
check('every switch has a word for it', MEMORIAL_CARD_FIELDS.length === 4 && MEMORIAL_CARD_FIELDS.every((field) => field.label.length > 0));

// ── which prayer ─────────────────────────────────────────────────────────
check('the mercy prayer follows a woman', mercyDua('female').includes('ارحمها') && mercyDua('female').includes('قبرها'));
check('and a man', mercyDua('male').includes('ارحمه') && mercyDua('male').includes('قبره'));
check('the daily prayer is used as it comes', cardDuaText('daily', { daily: 'اللهم اجعل قبرها روضةً', gender: 'female' }) === 'اللهم اجعل قبرها روضةً');
check('an empty daily prayer is no prayer', cardDuaText('daily', { daily: '   ', gender: 'female' }) === '');
check('the mercy choice builds its own words', cardDuaText('mercy', { daily: 'x', gender: 'male' }) === mercyDua('male'));
check('there are two prayers to choose from', MEMORIAL_CARD_DUAS.length === 2 && MEMORIAL_CARD_DUAS.every((item) => item.label.length > 0));

if (failures.length > 0) {
  console.log(`\n${failures.length} failed:`);
  for (const failure of failures) console.log(`  ✗ ${failure}`);
}
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length > 0 ? 1 : 0);
