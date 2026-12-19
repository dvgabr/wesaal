/**
 * Content and crypto tests that do not need a device.
 * Run with: npx tsx tests/content.test.ts
 */
import { randomBytes } from 'node:crypto';

import { CATEGORIES, DUAS, ROTATING_DUAS, SHARE_CARDS, duaReference, formatDua } from '../src/data/duas';
import {
  MAX_CUSTOM_LINE,
  REMINDER_COPIES,
  pickReminderCopy,
  reminderTitle,
  renderCustomLine,
  renderReminderCopy,
} from '../src/data/notificationCopy';
import {
  BackupError,
  base64ToBytes,
  bytesToBase64,
  decryptBackup,
  encryptBackup,
} from '../src/utils/backupCrypto';
import {
  formatHijri,
  getNextHijriAnniversary,
  hijriCalendar,
  toHijriParts,
} from '../src/utils/hijri';
import {
  composeShareText,
  possessiveRelationship,
  shareCardDate,
  shareCardHeading,
  shareCardShowsDate,
} from '../src/utils/shareText';
import {
  BACKUP_NUDGE_DAYS,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS_TOTAL_BYTES,
  backupAgeDays,
  backupAgeLabel,
  backupNudgeLine,
  needsBackupNudge,
  photoPlanLine,
  planPhotoBackup,
} from '../src/utils/photoBackup';
import {
  memoryMatches,
  memorySearchLine,
  monthKey,
  monthLabel,
  normalizeArabic,
  searchMemories,
} from '../src/utils/memorySearch';
import { buildWidgetSnapshot, widgetDatesLine, WIDGET_SNAPSHOT_VERSION } from '../src/utils/widgetSnapshot';
import { DEDICATION, SUPPORT_CONTACTS, SUPPORT_LINKS } from '../src/data/contacts';
import { formatAmount } from '../src/utils/sadaqah';
import { formatDigits, toArabicDigits, toWesternDigits } from '../src/utils/digits';
import { dayCountLabel, dayCountPhrase } from '../src/utils/remembrance';
import {
  ANNIVERSARY_LEAD_DAYS,
  composeMemorialShare,
  hijriLabel,
  whatsappDeepLink,
  whatsappWebUrl,
} from '../src/utils/memorialShare';
import { genderize } from '../src/utils/text';

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, detail = ''): void {
  if (condition) {
    passed += 1;
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function expectThrow(name: string, fn: () => unknown): void {
  try {
    fn();
    failures.push(`${name} — did not throw`);
  } catch (error) {
    check(name, error instanceof BackupError, error instanceof Error ? error.message : 'unknown');
  }
}

const random = (length: number) => new Uint8Array(randomBytes(length));

// ── Encryption ──────────────────────────────────────────────────────────────
const payload = {
  app: 'dhikra',
  memorials: [{ id: 'm1', name: 'أبي', relationship: 'أب', gender: 'male' }],
  memories: [{ id: 'x', title: 'صوته في صباح العيد', body: 'كان يفتح النافذة قبل الفجر.' }],
  tasbih: { session: 0, overall: 42 },
};

const password = 'كلمة-سر-قوية-2026';
const sealed = encryptBackup(payload, password, random, 20_000);
check('round trip returns the same data', JSON.stringify(decryptBackup(sealed, password)) === JSON.stringify(payload));
check('ciphertext does not contain the plaintext', !sealed.includes('صوته في صباح العيد'));
check('file declares format and version', JSON.parse(sealed).format === 'dhikra-backup' && JSON.parse(sealed).version === 1);
expectThrow('wrong password fails', () => decryptBackup(sealed, 'كلمة-سر-خاطئة-2026'));

const tampered = (() => {
  const file = JSON.parse(sealed);
  const bytes = base64ToBytes(file.payload);
  bytes[5] = (bytes[5] ?? 0) ^ 0xff;
  file.payload = bytesToBase64(bytes);
  return JSON.stringify(file);
})();
expectThrow('tampered payload fails', () => decryptBackup(tampered, password));

const swappedNonce = (() => {
  const file = JSON.parse(sealed);
  file.cipher.nonce = bytesToBase64(random(12));
  return JSON.stringify(file);
})();
expectThrow('swapped nonce fails', () => decryptBackup(swappedNonce, password));

const wrongVersion = (() => {
  const file = JSON.parse(sealed);
  file.version = 99;
  return JSON.stringify(file);
})();
expectThrow('unknown version is rejected', () => decryptBackup(wrongVersion, password));
expectThrow('foreign file is rejected', () => decryptBackup('{"hello":"world"}', password));
expectThrow('short password is refused', () => encryptBackup(payload, '123', random));

const sealedAgain = encryptBackup(payload, password, random, 20_000);
check('fresh salt and nonce per export', JSON.parse(sealed).kdf.salt !== JSON.parse(sealedAgain).kdf.salt && JSON.parse(sealed).cipher.nonce !== JSON.parse(sealedAgain).cipher.nonce);
check('both exports decrypt to the same data', JSON.stringify(decryptBackup(sealedAgain, password)) === JSON.stringify(payload));
const sample = random(37);
check('base64 round trips', bytesToBase64(base64ToBytes(bytesToBase64(sample))) === bytesToBase64(sample));

// ── Hijri ───────────────────────────────────────────────────────────────────
const reference = new Date(Date.UTC(2026, 11, 18));
const parts = toHijriParts(reference);
check('hijri parts are plausible', parts.year > 1400 && parts.month >= 1 && parts.month <= 12 && parts.day >= 1 && parts.day <= 30, JSON.stringify(parts));
check('hijri format includes a month name', /[0-9]+ [\u0600-\u06FF ]+ [0-9]+/.test(formatHijri(reference)), formatHijri(reference));
check('calendar is reported', hijriCalendar() === 'umalqura' || hijriCalendar() === 'arithmetic');

const death = new Date(Date.UTC(2022, 10, 5));
const anniversary = getNextHijriAnniversary(death, reference);
check('anniversary found', anniversary !== null);
if (anniversary) {
  const target = toHijriParts(death);
  check('anniversary matches the hijri day and month', anniversary.hijri.day === target.day && anniversary.hijri.month === target.month, JSON.stringify(anniversary.hijri));
  check('anniversary is within a hijri year', anniversary.daysAway >= 0 && anniversary.daysAway <= 355, String(anniversary.daysAway));
}

// ── Reminder pool ───────────────────────────────────────────────────────────
check('at least 30 reminder lines', REMINDER_COPIES.length >= 30, String(REMINDER_COPIES.length));
check('reminder ids are unique', new Set(REMINDER_COPIES.map((copy) => copy.id)).size === REMINDER_COPIES.length);

const genders = ['male', 'female'] as const;
for (const copy of REMINDER_COPIES) {
  for (const userGender of genders) {
    for (const deceasedGender of genders) {
      const rendered = renderReminderCopy(copy, { userName: 'أحمد', userGender, deceasedGender, days: 3 });
      check(`${copy.id} renders clean (${userGender}/${deceasedGender})`, !rendered.includes('{') && rendered.length > 8, rendered);
    }
  }
}

const first = REMINDER_COPIES[0]!;
for (const deceasedGender of genders) {
  const toMan = renderReminderCopy(first, { userName: 'أحمد', userGender: 'male', deceasedGender, days: 2 });
  const toWoman = renderReminderCopy(first, { userName: 'سارة', userGender: 'female', deceasedGender, days: 2 });
  check(`first line is the Egyptian request, by name (male, deceased ${deceasedGender})`, toMan === 'يا أحمد، متنسانيش من دعوة.', toMan);
  check(`first line carries the user's own name (female, deceased ${deceasedGender})`, toWoman === 'يا سارة، متنسانيش من دعوة.', toWoman);
}

// Egyptian register, not classical Arabic: the classical imperative «ادعُ لي»
// and the formal «لم تستغفر لي» are exactly what he asked to drop.
for (const copy of REMINDER_COPIES) {
  for (const userGender of genders) {
    for (const deceasedGender of genders) {
      const rendered = renderReminderCopy(copy, { userName: 'أحمد', userGender, deceasedGender, days: 5 });
      check(`${copy.id} is not classical (${userGender}/${deceasedGender})`, !/ادعُ|ادعُ لي|لم تستغفر|دعاؤك يصلني/.test(rendered), rendered);
    }
  }
}

// Speaker gender belongs to the person remembered, addressee gender to the user.
const speakerLine = REMINDER_COPIES.find((copy) => copy.id === 'r11')!;
check(
  'male speaker stays masculine whatever the user is',
  renderReminderCopy(speakerLine, { userName: 'سارة', userGender: 'female', deceasedGender: 'male', days: 4 }).includes('أنا عارف'),
  renderReminderCopy(speakerLine, { userName: 'سارة', userGender: 'female', deceasedGender: 'male', days: 4 }),
);
check(
  'female speaker turns feminine',
  renderReminderCopy(speakerLine, { userName: 'أحمد', userGender: 'male', deceasedGender: 'female', days: 4 }).includes('أنا عارفة'),
  renderReminderCopy(speakerLine, { userName: 'أحمد', userGender: 'male', deceasedGender: 'female', days: 4 }),
);
const addresseeLine = REMINDER_COPIES.find((copy) => copy.id === 'r09')!;
check(
  'male user is addressed with «فاكر»',
  renderReminderCopy(addresseeLine, { userName: 'أحمد', userGender: 'male', deceasedGender: 'male', days: 4 }).includes('فاكر موقف'),
);
check(
  'female user is addressed with «فاكرة»',
  renderReminderCopy(addresseeLine, { userName: 'سارة', userGender: 'female', deceasedGender: 'male', days: 4 }).includes('فاكرة موقف'),
);
const bothLine = REMINDER_COPIES.find((copy) => copy.id === 'r29')!;
const bothFemale = renderReminderCopy(bothLine, { userName: 'سارة', userGender: 'female', deceasedGender: 'female', days: 4 });
check('both-female line is feminine on both sides', bothFemale.includes('ليكي') && bothFemale.includes('عايزة'), bothFemale);

const referenceLine = REMINDER_COPIES.find((copy) => copy.id === 'r23')!;
const referenceMale = renderReminderCopy(referenceLine, { userName: 'أحمد', userGender: 'male', deceasedGender: 'male', days: 2 });
const referenceFemale = renderReminderCopy(referenceLine, { userName: 'أحمد', userGender: 'male', deceasedGender: 'female', days: 2 });
check('reference line uses «اغفر له» for a man', referenceMale.includes('اغفر له وارحمه'), referenceMale);
check('reference line uses «اغفر لها» for a woman', referenceFemale.includes('اغفر لها وارحمها'), referenceFemale);

// ── Dua pronouns ────────────────────────────────────────────────────────────
const NAMES = { male: 'محمد', female: 'فاطمة' } as const;
for (const dua of [...DUAS, ...ROTATING_DUAS]) {
  const label = 'id' in dua ? dua.id : 'rot';
  for (const gender of genders) {
    const text = genderize(dua.text, gender, NAMES[gender]);
    check(`dua ${label} clean (${gender})`, !text.includes('{'), text.slice(0, 60));
  }
}

// A display name can itself be a relationship word («أبي», «جدتي»). No sentence
// may then treat the deceased as a man when the gender says otherwise.
const c3FemaleAsFather = genderize(DUAS.find((dua) => dua.id === 'c3')!.text, 'female', 'أبي');
check('female deceased named «أبي» is still feminine', c3FemaleAsFather.startsWith('اللهم إنها') && !c3FemaleAsFather.includes('إن أبي'), c3FemaleAsFather.slice(0, 40));
const c3MaleAsFather = genderize(DUAS.find((dua) => dua.id === 'c3')!.text, 'male', 'أبي');
check('male deceased named «أبي» is masculine', c3MaleAsFather.startsWith('اللهم إنه'), c3MaleAsFather.slice(0, 40));

const femaleC1 = genderize(DUAS[0]!.text, 'female');
check('female dua uses لها وارحمها', femaleC1.includes('اغفر لها وارحمها'));
const femaleC3 = genderize(DUAS.find((dua) => dua.id === 'c3')!.text, 'female', 'فاطمة');
check('female adapted dua opens with إنها', femaleC3.startsWith('اللهم إنها في ذمّتِك'), femaleC3.slice(0, 40));
const maleC3 = genderize(DUAS.find((dua) => dua.id === 'c3')!.text, 'male', 'محمد');
check('male adapted dua opens with إنه', maleC3.startsWith('اللهم إنه في ذمّتِك'), maleC3.slice(0, 40));

// ── Provenance labels ───────────────────────────────────────────────────────
const c2 = DUAS.find((dua) => dua.id === 'c2')!;
check('excerpt is labelled', duaReference(c2).includes('مقتطف'), duaReference(c2));
const c3 = DUAS.find((dua) => dua.id === 'c3')!;
check('adaptation is labelled', duaReference(c3).includes('بصياغة معدّلة'), duaReference(c3));
const c1 = DUAS.find((dua) => dua.id === 'c1')!;
check('verbatim male render is «بلفظه»', duaReference(c1, 'male').includes('بلفظه') && duaReference(c1, 'male').includes('رواه مسلم'), duaReference(c1, 'male'));
check('verbatim female render is a pronoun adaptation', duaReference(c1, 'female').includes('بتعديل الضمائر') && !duaReference(c1, 'female').includes('بلفظه'), duaReference(c1, 'female'));
check('token-free excerpt is not labelled as a pronoun change', duaReference(c2, 'female') === duaReference(c2, 'male'), duaReference(c2, 'female'));
const c4 = DUAS.find((dua) => dua.id === 'c4')!;
check('gendered excerpt carries both labels', duaReference(c4, 'female').includes('مقتطف') && duaReference(c4, 'female').includes('بتعديل الضمائر'), duaReference(c4, 'female'));
check('excerpt without gendered tokens stays plain (male)', duaReference(c2, 'male') === 'رواه الترمذي · مقتطف', duaReference(c2, 'male'));
const unsourced = DUAS.find((dua) => dua.id === 'c6')!;
check('unsourced prayer has no reference', duaReference(unsourced, 'female') === '', duaReference(unsourced, 'female'));

// ── Removed lists and share cards ───────────────────────────────────────────
check('one dua category remains', CATEGORIES.length === 1 && CATEGORIES[0]?.key === 'comprehensive', JSON.stringify(CATEGORIES));
check('no daily adhkar shipped', DUAS.every((dua) => dua.category === 'comprehensive'));
check('no charity list shipped', !DUAS.some((dua) => dua.id.startsWith('s')), DUAS.map((dua) => dua.id).join(','));
check('dua ids are unique', new Set(DUAS.map((dua) => dua.id)).size === DUAS.length);
check('at least 50 duas ship', DUAS.length >= 50, String(DUAS.length));
check('five share cards', SHARE_CARDS.length === 5, String(SHARE_CARDS.length));
for (const card of SHARE_CARDS) {
  // The four relationship cards are fixed and already gendered; the general
  // one carries tokens so it can follow whoever the memorial is for.
  const tokenFree = card.id !== 'all';
  check(
    `share card ${card.id} ${tokenFree ? 'has no gender tokens' : 'carries gender tokens'}`,
    tokenFree ? !card.text.includes('{') : card.text.includes('{hu}'),
    card.text.slice(0, 40),
  );
  check(`share card ${card.id} names the app's prayer`, card.text.startsWith('اللهم اغفر'), card.text.slice(0, 30));
}
check(
  'mother card is feminine and father card masculine',
  SHARE_CARDS.find((card) => card.id === 'mother')!.text.includes('وارحمها') &&
    SHARE_CARDS.find((card) => card.id === 'father')!.text.includes('وارحمه'),
);
const sisterCard = SHARE_CARDS.find((card) => card.id === 'sister')!;
const copied = composeShareText(sisterCard.text, 'دعاء عام');
check('copied text keeps the dua', copied.startsWith(sisterCard.text), copied.slice(0, 40));
check('copied text keeps the reference', copied.includes('دعاء عام'));
check('copied text carries the app copyright', copied.includes('© وصال') && copied.includes('وصال'), copied);
check(
  'copied text without a reference still carries the copyright',
  composeShareText(sisterCard.text).endsWith('وصال · © وصال'),
  composeShareText(sisterCard.text),
);
// the card's heading and date, as the reference card writes them
check(
  'the heading says the relationship, not the name',
  shareCardHeading({ relationship: 'أم', name: 'فاطمة' }) === 'دعاء لأمي',
  shareCardHeading({ relationship: 'أم', name: 'فاطمة' }),
);
check(
  'an unknown relationship falls back to the name',
  shareCardHeading({ relationship: 'أخرى', name: 'فاطمة' }) === 'دعاء لفاطمة',
  shareCardHeading({ relationship: 'أخرى', name: 'فاطمة' }),
);
check(
  'a heading with neither is still a dua',
  shareCardHeading({}) === 'دعاء',
  shareCardHeading({}),
);
check(
  'a ready-made card keeps its own wording',
  shareCardHeading({ relationship: 'أم', name: 'فاطمة', cardLabel: 'لأبي' }) === 'دعاء لأبي',
  shareCardHeading({ relationship: 'أم', name: 'فاطمة', cardLabel: 'لأبي' }),
);
check(
  'the date is written dd/mm/yyyy',
  shareCardDate('2024-11-29') === '29/11/2024',
  shareCardDate('2024-11-29'),
);
check(
  'a missing or malformed date prints nothing',
  shareCardDate('') === '' && shareCardDate(undefined) === '' && shareCardDate('29/11/2024') === '',
  `${shareCardDate('')}|${shareCardDate(undefined)}|${shareCardDate('29/11/2024')}`,
);
check(
  'a general card prints the date of its own relationship only',
  shareCardShowsDate('mother', 'أم') &&
    !shareCardShowsDate('father', 'أم') &&
    !shareCardShowsDate('mother', 'أب') &&
    !shareCardShowsDate('all', 'أم') &&
    !shareCardShowsDate('mother', undefined),
  'gating',
);
check(
  'relationships become possessives, unknown ones become null',
  possessiveRelationship('أخت') === 'أختي' &&
    possessiveRelationship('جدة') === 'جدتي' &&
    possessiveRelationship('أخرى') === null &&
    possessiveRelationship(undefined) === null,
  `${possessiveRelationship('أخت')}|${possessiveRelationship('أخرى')}`,
);

check(
  'sister card is feminine and brother card masculine',
  SHARE_CARDS.find((card) => card.id === 'sister')!.text.includes('وارحمها') &&
    SHARE_CARDS.find((card) => card.id === 'brother')!.text.includes('وارحمه'),
);

// the contract's named API: formatDua is the same render as genderize
check('formatDua is exported and matches genderize', formatDua(c1.text, 'female', 'فاطمة') === genderize(c1.text, 'female', 'فاطمة'), formatDua(c1.text, 'female', 'فاطمة'));
check('formatDua fills the name token', formatDua(DUAS.find((dua) => dua.text.includes('{name}'))!.text, 'male', 'أبي').includes('أبي'), 'name');
check('formatDua leaves a token-free dua untouched', formatDua(c2.text, 'female') === c2.text, formatDua(c2.text, 'female'));
check('formatDua keeps a masculine render masculine', formatDua(c1.text, 'male').includes('وارحمه') && !formatDua(c1.text, 'male').includes('وارحمها'), formatDua(c1.text, 'male'));

// ── Gender, end to end: no feminine word may reach a masculine memorial ─────
// The two lists are words that point at the person remembered, never neutral
// words such as «اجعل» or a relative pronoun that refers to something else.
const AR = '\u0621-\u064A\u0671-\u06D3\u064B-\u0652';
const hasWord = (text: string, word: string) =>
  new RegExp(`(?<![${AR}])${word}(?![${AR}])`).test(text);

const FEMININE_WORDS = [
  'لها', 'وارحمها', 'عنها', 'إنها', 'عافها', 'عافِها', 'وأهلها', 'دارها', 'زوجها',
  'أدخلها', 'أعذها', 'اغسلها', 'ونقها', 'ونقِّها', 'وأبدلها', 'ابدلها', 'مُدخَلَها',
  'نُزُلَها', 'درجتها', 'عقبها', 'قبرها', 'حفرتها', 'عملها', 'حسناتها', 'أنسها',
  'وحدتها', 'ارحمها', 'أنزلها', 'أسكنها', 'شفيعها', 'لسانها', 'صحائفها', 'سيرتها',
  'روحها', 'أثرها', 'مقامها',
];
const MASCULINE_WORDS = [
  'له', 'وارحمه', 'عنه', 'إنه', 'عافه', 'عافِه', 'وأهله', 'داره', 'زوجه', 'أدخله',
  'أعذه', 'اغسله', 'ونقه', 'ونقِّه', 'وأبدله', 'ابدله', 'مُدخَلَه', 'نُزُلَه',
  'درجته', 'عقبه', 'قبره', 'حفرته', 'عمله', 'حسناته', 'أنسه', 'وحدته', 'ارحمه',
  'أنزله', 'أسكنه', 'شفيعيه', 'لسانه', 'صحائفه', 'سيرته', 'روحه', 'أثره', 'مقامه',
];

const everyPrayer = [
  ...DUAS.map((dua) => ({ id: dua.id, text: dua.text })),
  ...ROTATING_DUAS.map((dua, index) => ({ id: `rotating-${index}`, text: dua.text })),
];

const feminineLeaks = everyPrayer
  .filter((prayer) => FEMININE_WORDS.some((word) => hasWord(formatDua(prayer.text, 'male', 'محمد'), word)))
  .map((prayer) => prayer.id);
check(
  'no prayer carries a feminine pronoun when it is for a man',
  feminineLeaks.length === 0,
  feminineLeaks.join(', '),
);

const masculineLeaks = everyPrayer
  .filter((prayer) => MASCULINE_WORDS.some((word) => hasWord(formatDua(prayer.text, 'female', 'فاطمة'), word)))
  .map((prayer) => prayer.id);
check(
  'no prayer carries a masculine pronoun when it is for a woman',
  masculineLeaks.length === 0,
  masculineLeaks.join(', '),
);

check(
  'every token is resolved before the text is shown',
  everyPrayer.every((prayer) => !formatDua(prayer.text, 'male', 'محمد').includes('{')),
);

// A pronoun that was typed into the template as well as added by the token
// renders as «إليهه» / «إليهاها»; none of the prayers may do that again.
const doubled = ['إليهه', 'إليهاها', 'بهه', 'بهاها'];
check(
  'no prayer repeats the attached pronoun',
  everyPrayer.every((prayer) => {
    const male = formatDua(prayer.text, 'male', 'محمد');
    const female = formatDua(prayer.text, 'female', 'فاطمة');
    return doubled.every((bad) => !male.includes(bad) && !female.includes(bad));
  }),
);

const generalCard = SHARE_CARDS.find((card) => card.id === 'all')!;
check(
  'the general card follows the memorial gender',
  formatDua(generalCard.text, 'male').includes('وارحمه') &&
    formatDua(generalCard.text, 'female').includes('وارحمها') &&
    formatDua(generalCard.text, 'male').includes('وحدته') &&
    formatDua(generalCard.text, 'female').includes('وحدتها'),
  formatDua(generalCard.text, 'male'),
);
check(
  'the relationship cards keep their own gender',
  SHARE_CARDS.find((card) => card.id === 'mother')!.text.includes('لأمي') &&
    SHARE_CARDS.find((card) => card.id === 'father')!.text.includes('لأبي') &&
    !SHARE_CARDS.find((card) => card.id === 'mother')!.text.includes('{'),
);

// ── Arabic counts read correctly after a verb ──────────────────────────────
check('one day is «يوم واحد»', dayCountLabel(1) === 'يوم واحد', dayCountLabel(1));
check('two days are «يومين», not «يومان»', dayCountLabel(2) === 'يومين', dayCountLabel(2));
check('three to ten take «أيام»', dayCountLabel(3) === '3 أيام' && dayCountLabel(10) === '10 أيام');
check('eleven and up take «يومًا»', dayCountLabel(11) === '11 يومًا', dayCountLabel(11));
check(
  'the banner phrase follows the verb',
  dayCountPhrase(1) === 'في يوم واحد' && dayCountPhrase(2) === 'في يومين',
  `${dayCountPhrase(1)} | ${dayCountPhrase(2)}`,
);

// ── His own reminder line ──────────────────────────────────────────────────
check(
  'a custom line fills the user name',
  renderCustomLine('متنسانيش من دعوة يا {userName}', { userName: 'أحمد', name: 'فاطمة' }) ===
    'متنسانيش من دعوة يا أحمد',
);
check(
  'a custom line fills the memorial name',
  renderCustomLine('اذكر {name} بدعوة', { userName: 'أحمد', name: 'فاطمة' }) === 'اذكر فاطمة بدعوة',
);
check(
  'a custom line without tokens is used exactly as written',
  renderCustomLine('  افتح وصال واقرأ دعوة.  ', { userName: 'أحمد', name: 'فاطمة' }) ===
    'افتح وصال واقرأ دعوة.',
);
check(
  'a custom line is not gender-rewritten',
  renderCustomLine('أنا عايز دعوة منك', { userName: 'أحمد', name: 'فاطمة' }) === 'أنا عايز دعوة منك',
);
check('the daily reminder has a title of its own', reminderTitle('daily', 'فاطمة', 'أحمد') === 'وصال · تذكير اليوم', reminderTitle('daily', 'فاطمة', 'أحمد'));
check('the custom line has a ceiling', MAX_CUSTOM_LINE > 0 && MAX_CUSTOM_LINE <= 200, String(MAX_CUSTOM_LINE));

// ── A reminder for an occasion is never used on another day ────────────────
const occasionOf = (id: string) =>
  REMINDER_COPIES.find((copy) => copy.id === id)?.occasion ?? 'any';

// Walk the whole pool the way the inactivity sequence does: six at a time,
// each one remembered, until every eligible line has been used.
const walk = (occasion: 'any' | 'friday' | 'anniversary', rounds: number) => {
  const history: string[] = [];
  const used: string[] = [];
  for (let round = 0; round < rounds; round += 1) {
    for (let step = 0; step < 6; step += 1) {
      const copy = pickReminderCopy(history, occasion);
      history.unshift(copy.id);
      used.push(copy.id);
    }
  }
  return used;
};

const ordinaryUse = walk('any', 12);
check(
  'the ordinary sequence never picks a Friday or anniversary line',
  ordinaryUse.every((id) => occasionOf(id) === 'any'),
  ordinaryUse.filter((id) => occasionOf(id) !== 'any').join(', '),
);
check(
  'the ordinary sequence still covers the whole everyday pool',
  new Set(ordinaryUse).size === REMINDER_COPIES.filter((copy) => (copy.occasion ?? 'any') === 'any').length,
);

const fridayUse = walk('friday', 8);
check(
  'a Friday reminder is a Friday line or an everyday one',
  fridayUse.every((id) => occasionOf(id) === 'any' || occasionOf(id) === 'friday'),
  fridayUse.filter((id) => occasionOf(id) === 'anniversary').join(', '),
);
check(
  'a Friday reminder does reach the Friday lines',
  fridayUse.some((id) => occasionOf(id) === 'friday'),
);

const anniversaryUse = walk('anniversary', 8);
check(
  'an anniversary reminder is an anniversary line or an everyday one',
  anniversaryUse.every((id) => occasionOf(id) === 'any' || occasionOf(id) === 'anniversary'),
  anniversaryUse.filter((id) => occasionOf(id) === 'friday').join(', '),
);
check(
  'an anniversary reminder does reach the anniversary lines',
  anniversaryUse.some((id) => occasionOf(id) === 'anniversary'),
);

check(
  'a Friday reminder never falls back to an anniversary line',
  walk('friday', 3).every((id) => occasionOf(id) !== 'anniversary'),
);
check(
  'every reminder title names the app first',
  reminderTitle('inactivity', 'فاطمة', 'أحمد').startsWith('وصال · ') &&
    reminderTitle('friday', 'فاطمة', 'أحمد').startsWith('وصال · ') &&
    reminderTitle('anniversary', 'فاطمة', 'أحمد').startsWith('وصال · ') &&
    reminderTitle('test', 'فاطمة', 'أحمد').startsWith('وصال · '),
  reminderTitle('friday', 'فاطمة', 'أحمد'),
);

// ── Sharing the memorial itself ────────────────────────────────────────────
const fatima = {
  name: 'فاطمة',
  gender: 'female' as const,
  daysSince: 365,
  dateOfDeath: '2025-03-12',
  hijri: { year: 1446, month: 9, day: 12 },
};

const plain = composeMemorialShare(fatima);
check('the plain share opens with the name', plain.startsWith('في ذكرى فاطمة.'), plain.split('\n')[0]);
check('the plain share counts the days since', plain.includes('مضى على الرحيل 365 يومًا.'), plain);
check('the plain share prints both dates', plain.includes('12 مارس 2025') && plain.includes('12 رمضان 1446 هـ'), plain);
check('the mercy line follows a woman', plain.includes('اللهم ارحمها واغفر لها واجعل قبرها'), plain);
check('the share ends with the app mark', plain.trimEnd().endsWith('وصال · © وصال'), plain);
check('the share carries no unresolved token', !/[{}]/.test(plain), plain);

const mansShare = composeMemorialShare({ ...fatima, name: 'أحمد', gender: 'male', daysSince: 1 });
check('the mercy line follows a man', mansShare.includes('اللهم ارحمه واغفر له واجعل قبره'), mansShare);
check('one day is said the way Arabic says it', mansShare.includes('مضى على الرحيل يوم واحد.'), mansShare);

const today = composeMemorialShare({
  ...fatima,
  anniversary: { daysAway: 0, hijri: { year: 1447, month: 9, day: 12 } },
});
check('the anniversary leads on the day itself', today.startsWith('اليوم ذكرى رحيل فاطمة.'), today.split('\n')[0]);
check('the day itself still counts and dates', today.includes('مضى على الرحيل') && today.includes('12 رمضان 1446 هـ'), today);

const soon = composeMemorialShare({
  ...fatima,
  anniversary: { daysAway: ANNIVERSARY_LEAD_DAYS, hijri: { year: 1447, month: 9, day: 12 } },
});
check('the anniversary leads within the week', soon.startsWith('باقي 7 أيام على ذكرى رحيل فاطمة.'), soon.split('\n')[0]);

const far = composeMemorialShare({
  ...fatima,
  anniversary: { daysAway: ANNIVERSARY_LEAD_DAYS + 1, hijri: { year: 1447, month: 9, day: 12 } },
});
check('the anniversary stays quiet outside the week', far.startsWith('في ذكرى فاطمة.'), far.split('\n')[0]);

const noDate = composeMemorialShare({ name: 'فاطمة', gender: 'female', daysSince: 0 });
check('a memorial without a date drops the date line', !noDate.includes('الرحيل:'), noDate);
check('a memorial without elapsed days drops the count', !noDate.includes('مضى على الرحيل'), noDate);
check('hijri label needs a month it knows', hijriLabel({ year: 1446, month: 9, day: 12 }) === '12 رمضان 1446 هـ' && hijriLabel({ year: 1446, month: 13, day: 1 }) === '');

const waText = 'في ذكرى فاطمة.\nمضى على الرحيل 365 يومًا.';
check(
  'the WhatsApp deep link carries the text encoded',
  whatsappDeepLink(waText).startsWith('whatsapp://send?text=') &&
    whatsappDeepLink(waText).includes('%0A') &&
    !whatsappDeepLink(waText).includes(' '),
  whatsappDeepLink(waText),
);
check(
  'the WhatsApp web link is the same share by link',
  whatsappWebUrl(waText).startsWith('https://wa.me/?text=') &&
    decodeURIComponent(whatsappWebUrl(waText).slice('https://wa.me/?text='.length)) === waText,
  whatsappWebUrl(waText),
);

// ── Photos in the backup, and the nudge when it is overdue ────────────────
const small = [
  { memoryId: 'a', size: 800_000 },
  { memoryId: 'b', size: 1_200_000 },
];
const planSmall = planPhotoBackup(small);
check('both small photos fit', planSmall.included.length === 2 && planSmall.skipped.length === 0);
check('the plan adds up the bytes it took', planSmall.totalBytes === 2_000_000, String(planSmall.totalBytes));
check('the wording says how many pictures went in', photoPlanLine(planSmall) === 'صورتان في النسخة', photoPlanLine(planSmall));

const huge = planPhotoBackup([{ memoryId: 'c', size: MAX_PHOTO_BYTES + 1 }]);
check('one photo over the ceiling is left out', huge.included.length === 0 && huge.skipped.length === 1);
check('and the line says so plainly', photoPlanLine(huge) === 'صورة كبيرة أوي فاتت', photoPlanLine(huge));

const many = planPhotoBackup(
  Array.from({ length: 20 }, (_, index) => ({ memoryId: `m${index}`, size: 1_500_000 })),
);
check(
  'the whole set stops at its ceiling instead of failing',
  many.totalBytes <= MAX_PHOTOS_TOTAL_BYTES && many.included.length === 13,
  `${many.included.length} / ${many.totalBytes}`,
);
check('what did not fit is counted, not hidden', many.skipped.length === 7, String(many.skipped.length));
check('nothing at all says nothing', photoPlanLine(planPhotoBackup([])) === '');

const now = new Date('2026-12-19T12:00:00');
check('never backed up has no age', backupAgeDays(null, now) === null);
check('a backup made today is today', backupAgeLabel(new Date('2026-12-19T09:00:00').toISOString(), now) === 'آخر نسخة احتياطية: النهاردة');
check('yesterday is said the Egyptian way', backupAgeLabel(new Date('2026-12-18T09:00:00').toISOString(), now) === 'آخر نسخة احتياطية: إمبارح');
check('two days take the dual', backupAgeLabel(new Date('2026-12-17T09:00:00').toISOString(), now) === 'آخر نسخة احتياطية: قبل يومين');
check('five days take the plural', backupAgeLabel(new Date('2026-12-14T09:00:00').toISOString(), now) === 'آخر نسخة احتياطية: قبل 5 أيام');
check('past ten days it is singular again', backupAgeLabel(new Date('2026-11-09T09:00:00').toISOString(), now) === 'آخر نسخة احتياطية: قبل 40 يوم');
check('never backed up reads as never', backupAgeLabel(null, now) === 'لسه ما عملتش نسخة احتياطية');
check('a fresh backup needs no nudge', needsBackupNudge(new Date('2026-12-01T09:00:00').toISOString(), now) === false);
check('never backed up always needs one', needsBackupNudge(null, now) === true);
check(
  `the nudge starts at ${BACKUP_NUDGE_DAYS} days`,
  needsBackupNudge(new Date('2026-11-20T09:00:00').toISOString(), now) === false &&
    needsBackupNudge(new Date('2026-11-19T09:00:00').toISOString(), now) === true,
);
check('the nudge names the gap', backupNudgeLine(new Date('2026-11-09T09:00:00').toISOString(), now).includes('40 يوم'), backupNudgeLine(new Date('2026-11-09T09:00:00').toISOString(), now));
check('a fresh backup has nothing to say', backupNudgeLine(new Date('2026-12-18T09:00:00').toISOString(), now) === '');

// ── Searching the memories, and the month they belong to ──────────────────
const memoriesFixture = [
  { title: 'صوته في صباح العيد', body: 'كان يفتح النافذة قبل الفجر.', tag: 'moment', createdAt: '2026-12-04T10:00:00.000Z' },
  { title: 'وصية فاطمة', body: 'صلي على النبي كل يوم.', tag: 'advice', createdAt: '2026-12-19T10:00:00.000Z' },
  { title: 'كوب الشاي', body: 'بعد صلاة العصر، على النافذة.', tag: 'food', createdAt: '2026-11-02T10:00:00.000Z' },
];

check('diacritics are folded away', normalizeArabic('صَوْتُهُ') === 'صوته', normalizeArabic('صَوْتُهُ'));
check('an alef is an alef however it is written', normalizeArabic('أحمد') === normalizeArabic('احمد'));
check('a ta marbuta reads as a ha', normalizeArabic('فاطمة') === normalizeArabic('فاطمه'));
check('an alef maqsura reads as a ya', normalizeArabic('على') === normalizeArabic('علي'));
check('a doubled space is one space', normalizeArabic('  صوته   في ') === 'صوته في');

check('a word in the title is found', memoryMatches(memoriesFixture[0]!, 'العيد') === true);
check('a word in the body is found', memoryMatches(memoriesFixture[1]!, 'النبي') === true);
check('the loose spelling still finds it', memoryMatches(memoriesFixture[1]!, 'فاطمه') === true);
check('a word that is not there is not found', memoryMatches(memoriesFixture[2]!, 'عيد') === false);
check('an empty query keeps everything', searchMemories(memoriesFixture, '   ').length === 3);
check(
  'the search keeps the order it was given',
  searchMemories(memoriesFixture, 'عيد').map((m) => m.title).join('|') === memoriesFixture[0]!.title,
  searchMemories(memoriesFixture, 'عيد').map((m) => m.title).join('|'),
);

check('a month is read from the memory itself', monthKey('2026-12-04T10:00:00.000Z') === '2026-12', monthKey('2026-12-04T10:00:00.000Z'));
check('the month has a name in Arabic', /^(نوفمبر|ديسمبر) 2026$/.test(monthLabel('2026-12-04T10:00:00.000Z')), monthLabel('2026-12-04T10:00:00.000Z'));
check('a broken date has no month', monthKey('not a date') === '' && monthLabel('not a date') === '');
check('one match is said in the singular', memorySearchLine(1, 'عيد') === 'ذكرى واحدة فيها «عيد»', memorySearchLine(1, 'عيد'));
check('two take the dual', memorySearchLine(2, 'عيد') === 'ذكرتان فيهما «عيد»');
check('a few take the plural', memorySearchLine(3, 'عيد') === '3 ذكريات فيها «عيد»');
check('nothing found is said plainly', memorySearchLine(0, 'عيد') === 'مفيش ذكرى فيها «عيد»');
check('no query says nothing', memorySearchLine(3, '  ') === '');

// ── Arabic-Indic digits on screen ─────────────────────────────────────────
check('every digit has its twin', toArabicDigits('0123456789') === '٠١٢٣٤٥٦٧٨٩', toArabicDigits('0123456789'));
check('a number becomes its Arabic form', formatDigits(150, true) === '١٥٠', formatDigits(150, true));
check('the same number stays Western when the setting is off', formatDigits(150, false) === '150');
check('an amount keeps its currency', formatDigits(formatAmount(150), true) === '١٥٠ ج.م', formatDigits(formatAmount(150), true));
check('letters and punctuation are untouched', toArabicDigits('150 ج.م') === '١٥٠ ج.م');
check('a date goes there and back unchanged', toWesternDigits(toArabicDigits('2026-12-19')) === '2026-12-19');
check('the app never shows a Western digit when the setting is on', !/[0-9]/.test(formatDigits('2026-12-19', true)));

// ── The widget snapshot the app hands to the native side ──────────────────
const widgetNow = new Date('2026-12-19T10:00:00');
const widgetBase = {
  name: 'فاطمة',
  daysSince: 354,
  rememberedThisMonth: 4,
  passingDate: new Date(2025, 11, 30),
  theme: 'light' as const,
  arabicDigits: true,
  now: widgetNow,
};

const widgetArabic = buildWidgetSnapshot(widgetBase);
check('the snapshot declares its version', widgetArabic.version === WIDGET_SNAPSHOT_VERSION);
check('the big figure follows the digits setting', widgetArabic.daysSinceText === '٣٥٤', widgetArabic.daysSinceText);
check('the label is the same in every variant', widgetArabic.daysSinceLabel === 'يوم من الرحيل');
check('the month line reads in Arabic digits', widgetArabic.rememberedText === '٤ أيام تذكّر في ديسمبر', widgetArabic.rememberedText);
check('the Hijri date is finished here, not in native', widgetArabic.hijriText === '٩ رجب ١٤٤٧ هـ', widgetArabic.hijriText);
check('the Gregorian date is finished here too', widgetArabic.gregorianText === '٣٠ ديسمبر ٢٠٢٥', widgetArabic.gregorianText);
check('the theme travels with the snapshot', widgetArabic.theme === 'light');

const widgetWestern = buildWidgetSnapshot({ ...widgetBase, arabicDigits: false, theme: 'night' });
check('western digits stay western', widgetWestern.daysSinceText === '354' && widgetWestern.rememberedText === '4 أيام تذكّر في ديسمبر', widgetWestern.rememberedText);
check('the dates follow the same choice', widgetWestern.hijriText === '9 رجب 1447 هـ' && widgetWestern.gregorianText === '30 ديسمبر 2025');
check('the night theme travels too', widgetWestern.theme === 'night');

const widgetQuiet = buildWidgetSnapshot({ ...widgetBase, rememberedThisMonth: 0 });
check('an empty month says so gently', widgetQuiet.rememberedText === 'لسه ما تذكّرتش في ديسمبر', widgetQuiet.rememberedText);
check('one remembered day is singular', buildWidgetSnapshot({ ...widgetBase, rememberedThisMonth: 1 }).rememberedText === 'يوم واحد تذكّر في ديسمبر');
check('two remembered days take the dual', buildWidgetSnapshot({ ...widgetBase, rememberedThisMonth: 2 }).rememberedText === 'يومين تذكّر في ديسمبر');

const widgetUndated = buildWidgetSnapshot({ ...widgetBase, passingDate: null });
check('a memorial without a date carries no dates', widgetUndated.hijriText === '' && widgetUndated.gregorianText === '');
check('and the medium line is empty rather than a stray separator', widgetDatesLine(widgetUndated) === '');
check('the medium line joins both dates', widgetDatesLine(widgetArabic) === '٩ رجب ١٤٤٧ هـ · ٣٠ ديسمبر ٢٠٢٥', widgetDatesLine(widgetArabic));

check(
  'the snapshot carries exactly the keys the native side decodes',
  Object.keys(JSON.parse(JSON.stringify(widgetArabic))).sort().join(',') ===
    ['version', 'name', 'daysSinceText', 'daysSinceLabel', 'rememberedText', 'hijriText', 'gregorianText', 'theme', 'updatedAt'].sort().join(','),
  Object.keys(widgetArabic).join(','),
);

// ── Who to reach, and why the app exists ──────────────────────────────────
check('WhatsApp opens the username link', SUPPORT_LINKS.whatsapp === 'https://wa.me/ahmdgbr', SUPPORT_LINKS.whatsapp);
check('calling uses the full number with its country code', SUPPORT_LINKS.call === 'tel:+201120223494', SUPPORT_LINKS.call);
check('email opens a mail draft', SUPPORT_LINKS.email === 'mailto:ahmdgabrr@gmail.com', SUPPORT_LINKS.email);
check('LinkedIn points at the profile', SUPPORT_LINKS.linkedin === 'https://www.linkedin.com/in/dvgabr', SUPPORT_LINKS.linkedin);
check('every contact is reachable from the one place', Object.keys(SUPPORT_LINKS).length === 4);
check(
  'the dedication keeps his words and her name',
  DEDICATION === 'صدقة جارية عن أمي وحبيبة قلبي إحسان محمد إبراهيم، رحمها الله وأسكنها فسيح جناته.',
  DEDICATION,
);
check('the dedication is not paraphrased', DEDICATION.includes('صدقة جارية') && DEDICATION.includes('حبيبة قلبي'));
check('the WhatsApp handle is the one he gave', SUPPORT_CONTACTS.whatsappHandle === 'ahmdgbr');

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
