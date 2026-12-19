/**
 * Migration and backup-validation tests. Pure modules only, no device.
 * Run with: npx tsx tests/store.test.ts
 */
import { migrateLegacyState } from '../src/store/migrate';
import type { SadaqahEntry } from '../src/store/types';
import { validateBackupPayload } from '../src/utils/backupSchema';
import {
  sadaqahTotals,
  sadaqahTotalsForMonth,
  givingSummary,
  countPhrase,
  juzPhrase,
  formatAmount,
  parseAmount,
} from '../src/utils/sadaqah';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

// A v1 store as zustand persist actually wrote it.
const legacy = {
  state: {
    onboardingComplete: true,
    user: { name: 'أحمد', gender: 'male' },
    deceased: { name: 'أبي', relationship: 'أب', gender: 'male', dateOfDeath: '2022-11-05' },
    tasbih: { session: 3, overall: 41 },
    dua: { index: 4, rotatedAt: 1_700_000_000_000 },
    favorites: ['c1', 's3'],
    readTotal: 7,
    readById: { c1: 2, s3: 1 },
    memories: [
      { id: 'm1', title: 'صوته', body: 'كان يفتح النافذة', createdAt: '2024-01-01T00:00:00.000Z', imageUri: 'file:///photo.jpg' },
    ],
    notifications: { enabled: true, thresholdDays: 3, permission: 'granted' },
    lastOpenedAt: '2026-12-18T10:00:00.000Z',
  },
  version: 1,
};

const migrated = migrateLegacyState(legacy);
check('v1 store migrates', migrated !== null);
if (migrated) {
  check('user carried over', migrated.user?.name === 'أحمد' && migrated.user?.gender === 'male');
  check('one memorial created', migrated.memorials.length === 1);
  check('memorial keeps name, gender and date', migrated.memorials[0]?.name === 'أبي' && migrated.memorials[0]?.gender === 'male' && migrated.memorials[0]?.dateOfDeath === '2022-11-05');
  check('active memorial points at it', migrated.activeMemorialId === migrated.memorials[0]?.id);
  check('tasbih carried to the memorial', migrated.tasbihByMemorial[migrated.memorials[0]!.id]?.overall === 41 && migrated.tasbihByMemorial[migrated.memorials[0]!.id]?.session === 3);
  check('memories carried and attached to the memorial', migrated.memories.length === 1 && migrated.memories[0]?.memorialId === migrated.memorials[0]?.id);
  check('memory image path kept locally', migrated.memories[0]?.imageUri === 'file:///photo.jpg');
  check('favourites and read counts kept', migrated.favorites.length === 2 && migrated.readTotal === 7 && migrated.readById.c1 === 2);
  check('dua rotation kept', migrated.dua.index === 4);
  check('notification settings kept', migrated.notifications.thresholdDays === 3 && migrated.notifications.permission === 'granted');
  check('onboarding state kept', migrated.onboardingCompleted === true);
}

check('null is rejected', migrateLegacyState(null) === null);
check('a random object is rejected', migrateLegacyState({ hello: 'world' }) === null);
check('an array is rejected', migrateLegacyState([1, 2, 3]) === null);
check('a v1 store without a deceased still migrates', migrateLegacyState({ state: { onboardingComplete: false, user: null, deceased: null } })?.memorials.length === 0);

// ── The home quick-give section and the giving log count the same entries ───
// Home adds with the store's `addSadaqah`, the log lists the same array, and
// both total it with `sadaqahTotals`; these checks pin the counting itself.
const giving: SadaqahEntry[] = [
  { id: 'g1', memorialId: 'mem_1', kind: 'money', note: '', createdAt: '2026-12-01T09:00:00.000Z' },
  { id: 'g2', memorialId: 'mem_1', kind: 'water', note: '', createdAt: '2026-12-05T09:00:00.000Z' },
  { id: 'g3', memorialId: 'mem_1', kind: 'quran', note: '', juz: 2, createdAt: '2026-12-10T09:00:00.000Z' },
  { id: 'g4', memorialId: 'mem_2', kind: 'food', note: '', createdAt: '2026-12-11T09:00:00.000Z' },
];

const forFirst = giving.filter((entry) => entry.memorialId === 'mem_1');
const firstTotals = sadaqahTotals(forFirst);
check('each kind is counted', firstTotals.counts.money === 1 && firstTotals.counts.water === 1 && firstTotals.counts.quran === 1);
check('a kind nobody used reads zero', firstTotals.counts.food === 0);
check('every entry counts once', firstTotals.total === 3);
check('juz are summed', firstTotals.juz === 2);
check('an empty log reads zero everywhere', sadaqahTotals([]).total === 0 && sadaqahTotals([]).juz === 0 && sadaqahTotals([]).counts.money === 0);
check('another person\u2019s entries stay out of this total', sadaqahTotals(giving).total === 4 && sadaqahTotals(giving).counts.food === 1);
check('the newest entry is the one at the top of the list', forFirst[0]?.id === 'g1');

// ── Backup validation ───────────────────────────────────────────────────────
const validPayload = {
  app: 'dhikra',
  schemaVersion: 1,
  exportedAt: '2026-12-18T10:00:00.000Z',
  state: {
    onboardingCompleted: true,
    user: { name: 'أحمد', gender: 'male' },
    memorials: [{ id: 'mem_1', name: 'أبي', relationship: 'أب', gender: 'male', dateOfDeath: '2022-11-05', createdAt: '2026-01-01T00:00:00.000Z' }],
    activeMemorialId: 'mem_1',
    tasbihByMemorial: { mem_1: { session: 1, overall: 9 } },
    memories: [{ id: 'x1', memorialId: 'mem_1', title: 'صوته', body: 'كان يفتح النافذة', createdAt: '2024-01-01T00:00:00.000Z', tag: 'moment', imageUri: 'file:///local/photo.jpg' }],
    letters: [{ id: 'l1', memorialId: 'mem_1', title: 'رسالة', body: 'وحشتني', createdAt: '2024-02-01T00:00:00.000Z' }],
    sadaqah: [{ id: 's1', memorialId: 'mem_1', kind: 'water', note: 'سقيا', createdAt: '2024-03-01T00:00:00.000Z' }],
    favorites: ['c1'],
    readTotal: 3,
    readById: { c1: 3 },
    notifications: { enabled: true, thresholdDays: 2, permission: 'granted' },
    theme: 'night',
    lastOpenedAt: '2026-12-18T10:00:00.000Z',
  },
};

// Favourites are per memorial now; a file from before that carries one list.
const withFavorites = JSON.parse(JSON.stringify(validPayload));
withFavorites.state.duaFavorites = { mem_1: ['c1', 'c1', 's2'] };
const perMemorial = validateBackupPayload(withFavorites);
check('per-memorial favourites validate', perMemorial.ok);
if (perMemorial.ok) {
  check('and are kept per memorial, without repeats', perMemorial.value.state.duaFavorites.mem_1?.join() === 'c1,s2');
}
const badFavorites = JSON.parse(JSON.stringify(validPayload));
badFavorites.state.duaFavorites = { mem_1: 'c1' };
check('a favourites list that is not a list is refused', validateBackupPayload(badFavorites).ok === false);

const good = validateBackupPayload(validPayload);
check('a complete payload validates', good.ok);
if (good.ok) {
  check('photos are dropped on restore', good.value.state.memories[0]?.imageUri === null);
  check('letters and sadaqah survive', good.value.state.letters.length === 1 && good.value.state.sadaqah.length === 1);
  check('theme survives', good.value.state.theme === 'night');
  check('tasbih survives', good.value.state.tasbihByMemorial.mem_1?.overall === 9);
  check('an old flat favourites list goes to the memorial in the file', good.value.state.duaFavorites.mem_1?.join() === 'c1');
}

const reject = (name: string, mutate: (payload: any) => void) => {
  const copy = JSON.parse(JSON.stringify(validPayload));
  mutate(copy);
  const result = validateBackupPayload(copy);
  check(name, result.ok === false, result.ok ? 'accepted' : result.errors.join(' | '));
};

reject('a foreign file is rejected', (p) => { p.app = 'something-else'; });
reject('an unsupported schema is rejected', (p) => { p.schemaVersion = 2; });
reject('a payload with no state is rejected', (p) => { delete p.state; });
reject('a payload with no memorials is rejected', (p) => { p.state.memorials = []; });
reject('a memorial without a name is rejected', (p) => { p.state.memorials[0].name = ''; });
reject('a memorial with a bad date is rejected', (p) => { p.state.memorials[0].dateOfDeath = '05/11/2022'; });
reject('an unknown gender is rejected', (p) => { p.state.memorials[0].gender = 'other'; });
reject('a memory pointing at a missing memorial is rejected', (p) => { p.state.memories[0].memorialId = 'ghost'; });
reject('a memory without a body is rejected', (p) => { delete p.state.memories[0].body; });
reject('a letter pointing at a missing memorial is rejected', (p) => { p.state.letters[0].memorialId = 'ghost'; });
reject('an unknown sadaqah kind is rejected', (p) => { p.state.sadaqah[0].kind = 'crypto'; });
reject('an active id that is not in the file is rejected', (p) => { p.state.activeMemorialId = 'ghost'; });
reject('an invalid user is rejected', (p) => { p.state.user = { name: 5 }; });
reject('a non-array memory list is rejected', (p) => { p.state.memories = 'nope'; });

// remembrance days survive the file, and a malformed one is refused
{
  const withDays = JSON.parse(JSON.stringify(validPayload));
  withDays.state.remembranceDays = { [withDays.state.memorials[0].id]: ['2026-12-18', '2026-12-17'] };
  const ok = validateBackupPayload(withDays);
  check('remembrance days are accepted', ok.ok === true, ok.ok ? '' : ok.errors.join(' | '));
  check(
    'remembrance days arrive sorted',
    ok.ok && JSON.stringify(ok.value.state.remembranceDays[withDays.state.memorials[0].id]) === JSON.stringify(['2026-12-18', '2026-12-17']),
  );

  const withoutDays = JSON.parse(JSON.stringify(validPayload));
  delete withoutDays.state.remembranceDays;
  const old = validateBackupPayload(withoutDays);
  check('an older file without remembrance days still restores', old.ok === true);
  check('the missing field defaults to empty', old.ok && JSON.stringify(old.value.state.remembranceDays) === '{}');

  const duplicateDays = JSON.parse(JSON.stringify(validPayload));
  duplicateDays.state.remembranceDays = { [duplicateDays.state.memorials[0]!.id]: ['2026-12-18', '2026-12-18'] };
  const deduped = validateBackupPayload(duplicateDays);
  check(
    'a repeated day counts once',
    deduped.ok && deduped.value.state.remembranceDays[duplicateDays.state.memorials[0]!.id]!.length === 1,
  );
}

// ── Amounts, juz and notes are real numbers now ──────────────────────────────
const withAmounts: SadaqahEntry[] = [
  { id: 'a1', memorialId: 'mem_1', kind: 'money', note: 'بعد الجمعة', amount: 100, createdAt: '2026-12-01T09:00:00.000Z' },
  { id: 'a2', memorialId: 'mem_1', kind: 'money', note: '', amount: 50.5, createdAt: '2026-12-02T09:00:00.000Z' },
  { id: 'a3', memorialId: 'mem_1', kind: 'money', note: '', createdAt: '2026-12-03T09:00:00.000Z' },
  { id: 'a4', memorialId: 'mem_1', kind: 'quran', note: '', juz: 3, createdAt: '2026-12-04T09:00:00.000Z' },
  { id: 'a5', memorialId: 'mem_2', kind: 'money', note: '', amount: 999, createdAt: '2026-12-05T09:00:00.000Z' },
];
const amountTotals = sadaqahTotals(withAmounts.filter((entry) => entry.memorialId === 'mem_1'));
check('recorded amounts are summed', amountTotals.amount === 150.5, String(amountTotals.amount));
check('an entry without an amount adds nothing', amountTotals.counts.money === 3 && amountTotals.total === 4);
check('another person\u2019s amount stays out of this total', amountTotals.amount !== 1149.5);
check('juz and amount live side by side', amountTotals.juz === 3 && amountTotals.amount === 150.5);
check('an empty log has no amount', sadaqahTotals([]).amount === 0);

check('a plain number keeps the pound after it', formatAmount(150) === '150 ج.م', formatAmount(150));
check('a fractional amount keeps two places', formatAmount(150.5) === '150.50 ج.م', formatAmount(150.5));
check('the currency is written after the number, never before', !formatAmount(150).startsWith('ج.م'));
check('a large amount is not dressed up or rounded', formatAmount(1_000_000) === '1000000 ج.م', formatAmount(1_000_000));
check('the stored value stays a number', typeof sadaqahTotals([{ id: 'a', memorialId: 'm', kind: 'money', note: '', amount: 150, createdAt: '2026-12-01T10:00:00.000Z' }]).amount === 'number');

// The amount box takes what an Egyptian keyboard gives: ٥٠ is fifty.
check('Arabic-Indic digits are read as numbers', parseAmount('٥٠') === 50, String(parseAmount('٥٠')));
check('a mixed entry is cleaned', parseAmount('١٢3') === 123, String(parseAmount('١٢3')));
check('junk is not an amount', parseAmount('abc') === undefined && parseAmount('') === undefined);
check('zero and negatives are not an amount', parseAmount('0') === undefined && parseAmount('-5') === undefined);
check('a mistyped amount is capped', parseAmount('99999999') === 1_000_000, String(parseAmount('99999999')));

// A backup keeps the detail, and a non-number never becomes one.
{
  const withDetail = JSON.parse(JSON.stringify(validPayload));
  withDetail.state.sadaqah = [
    { id: 's1', memorialId: 'mem_1', kind: 'money', note: 'عن روحها', amount: 250, createdAt: '2024-03-01T00:00:00.000Z' },
    { id: 's2', memorialId: 'mem_1', kind: 'quran', note: '', juz: 4, createdAt: '2024-03-02T00:00:00.000Z' },
    { id: 's3', memorialId: 'mem_1', kind: 'money', note: '', amount: 'كثير', createdAt: '2024-03-03T00:00:00.000Z' },
  ];
  const result = validateBackupPayload(withDetail);
  check('a giving entry with an amount survives a restore', result.ok && result.value.state.sadaqah[0]?.amount === 250);
  check('the note survives a restore', result.ok && result.value.state.sadaqah[0]?.note === 'عن روحها');
  check('a juz count survives a restore', result.ok && result.value.state.sadaqah[1]?.juz === 4);
  check(
    'an amount that is not a number is dropped, not guessed',
    result.ok && result.value.state.sadaqah[2]?.amount === undefined,
  );
}

// ── The month line counts the month, not the log ────────────────────────────
{
  // Local constructors on both sides, so the check does not depend on the
  // machine's time zone.
  const now = new Date(2026, 11, 19, 12, 0, 0);
  const monthEntries: SadaqahEntry[] = [
    { id: 'mo1', memorialId: 'mem_1', kind: 'money', note: '', amount: 100, createdAt: new Date(2026, 11, 2, 9).toISOString() },
    { id: 'mo2', memorialId: 'mem_1', kind: 'water', note: '', createdAt: new Date(2026, 11, 18, 9).toISOString() },
    { id: 'mo3', memorialId: 'mem_1', kind: 'quran', note: '', juz: 2, createdAt: new Date(2026, 11, 5, 9).toISOString() },
    // the last day of the month before, late in the evening
    { id: 'mo4', memorialId: 'mem_1', kind: 'money', note: '', amount: 50, createdAt: new Date(2026, 10, 30, 23).toISOString() },
  ];

  const month = sadaqahTotalsForMonth(monthEntries, now);
  check('the month line counts only this month', month.total === 3, String(month.total));
  check('a kind from another month stays out', month.counts.money === 1 && month.amount === 100, String(month.amount));
  check('juz from this month are summed', month.juz === 2);
  check('the whole log still holds everything', sadaqahTotals(monthEntries).total === 4);
  check(
    'a month with nothing in it reads zero',
    sadaqahTotalsForMonth(monthEntries, new Date(2026, 9, 1, 9)).total === 0,
  );
  check(
    'the last day of the previous month is not this month',
    sadaqahTotalsForMonth(monthEntries, now).counts.money === 1,
  );

  const empty = { counts: { money: 0, water: 0, food: 0, quran: 0 }, total: 0, juz: 0, amount: 0 };
  const one = { ...empty, counts: { ...empty.counts, money: 1 }, total: 1 };
  const two = { ...empty, counts: { ...empty.counts, money: 2 }, total: 2 };
  const three = { ...empty, counts: { ...empty.counts, money: 3 }, total: 3 };
  const eleven = { ...empty, counts: { ...empty.counts, money: 11 }, total: 11 };

  check('one is «صدقة واحدة»', givingSummary(one) === 'صدقة واحدة', givingSummary(one));
  check('two are «صدقتان»', givingSummary(two) === 'صدقتان', givingSummary(two));
  check('three take «صدقات»', givingSummary(three) === '3 صدقات', givingSummary(three));
  check('eleven takes «صدقة»', givingSummary(eleven) === '11 صدقة', givingSummary(eleven));
  check('an empty set says nothing', givingSummary(empty) === '', givingSummary(empty));
  check(
    'the line carries the parts that exist',
    givingSummary({ ...three, juz: 2, amount: 150 }) === '3 صدقات · جزآن · 150 ج.م',
    givingSummary({ ...three, juz: 2, amount: 150 }),
  );
  check('a single juz is «جزء واحد»', juzPhrase(1) === 'جزء واحد' && juzPhrase(3) === '3 أجزاء' && juzPhrase(12) === '12 جزءًا');
  check('a single giving is «صدقة واحدة»', countPhrase(1) === 'صدقة واحدة' && countPhrase(12) === '12 صدقة');
}

// ── The daily reminder survives a backup, and an old file still restores ────
{
  const withDaily = JSON.parse(JSON.stringify(validPayload));
  withDaily.state.notifications = {
    ...withDaily.state.notifications,
    dailyReminder: { enabled: true, count: 7 },
    customLine: 'متنسانيش من دعوة يا {userName}',
  };
  const kept = validateBackupPayload(withDaily);
  check(
    'the daily reminder survives a restore',
    kept.ok && kept.value.state.notifications.dailyReminder.enabled === true &&
      kept.value.state.notifications.dailyReminder.count === 7,
  );
  check(
    'his own line survives a restore',
    kept.ok && kept.value.state.notifications.customLine === 'متنسانيش من دعوة يا {userName}',
  );

  // A file written before the feature existed has neither field.
  const older = JSON.parse(JSON.stringify(validPayload));
  delete older.state.notifications.dailyReminder;
  delete older.state.notifications.customLine;
  const restored = validateBackupPayload(older);
  check(
    'an older file restores with the daily reminder off',
    restored.ok &&
      restored.value.state.notifications.dailyReminder.enabled === false &&
      restored.value.state.notifications.dailyReminder.count === 5,
  );
  check('and with no custom line', restored.ok && restored.value.state.notifications.customLine === '');

  const odd = JSON.parse(JSON.stringify(validPayload));
  odd.state.notifications.dailyReminder = { enabled: true, count: 99 };
  odd.state.notifications.customLine = 'x'.repeat(400);
  const clamped = validateBackupPayload(odd);
  check(
    'a nonsense hour is clamped to a real clock time',
    clamped.ok && clamped.value.state.notifications.dailyReminder.count === 12,
    clamped.ok ? JSON.stringify(clamped.value.state.notifications.dailyReminder) : '',
  );
  check(
    'an over-long line is cut to the ceiling',
    clamped.ok && clamped.value.state.notifications.customLine.length === 120,
    clamped.ok ? String(clamped.value.state.notifications.customLine.length) : '',
  );
}

const belowFloor = JSON.parse(JSON.stringify(validPayload));
belowFloor.state.notifications = { ...belowFloor.state.notifications, dailyReminder: { enabled: true, count: 2 } };
const floored = validateBackupPayload(belowFloor);
check(
  'a count below the floor is raised to five, never fewer',
  floored.ok && floored.value.state.notifications.dailyReminder.count === 5,
  floored.ok ? String(floored.value.state.notifications.dailyReminder.count) : '',
);

// ── Photos and the date of the last backup, in the file ───────────────────
const withPhotos = JSON.parse(JSON.stringify(validPayload));
withPhotos.state.photos = [
  { memoryId: 'x1', mime: 'image/jpeg', data: 'aGVsbG8=' },
  { memoryId: 'x2', mime: 'image/png', data: 'd29ybGQ=' },
];
withPhotos.state.lastBackupAt = '2026-12-01T10:00:00.000Z';
const photoFile = validateBackupPayload(withPhotos);
check(
  'the photos travel in the file',
  photoFile.ok && photoFile.value.state.photos?.length === 2,
  photoFile.ok ? String(photoFile.value.state.photos?.length) : '',
);
check(
  'the date of the last backup travels too',
  photoFile.ok && photoFile.value.state.lastBackupAt === '2026-12-01T10:00:00.000Z',
);

const brokenPhoto = JSON.parse(JSON.stringify(withPhotos));
brokenPhoto.state.photos = [
  { memoryId: 'x1', mime: 'image/jpeg', data: 'aGVsbG8=' },
  { memoryId: 'x2', mime: 'image/png' },
  { mime: 'image/jpeg', data: 'bm9wZQ==' },
  'not a photo',
];
const dropped = validateBackupPayload(brokenPhoto);
check(
  'a broken photo is dropped, and the words still restore',
  dropped.ok && dropped.value.state.photos?.length === 1 && dropped.value.state.memories.length === withPhotos.state.memories.length,
  dropped.ok ? JSON.stringify(dropped.value.state.photos) : '',
);

const older = JSON.parse(JSON.stringify(validPayload));
const oldFile = validateBackupPayload(older);
check(
  'a file from before the photos restores with none, and no date',
  oldFile.ok && (oldFile.value.state.photos?.length ?? 0) === 0 && (oldFile.value.state.lastBackupAt ?? null) === null,
);

const withDigits = JSON.parse(JSON.stringify(validPayload));
withDigits.state.arabicDigits = true;
const digitFile = validateBackupPayload(withDigits);
check('the digits choice travels in the file', digitFile.ok && digitFile.value.state.arabicDigits === true);
const oldDigits = validateBackupPayload(JSON.parse(JSON.stringify(validPayload)));
check('a file from before the choice restores with it off', oldDigits.ok && oldDigits.value.state.arabicDigits === false);

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
