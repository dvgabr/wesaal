/**
 * Hajj and Umrah recorded for a memorial.
 *
 * A record is written once and read back as it was written, so the checks are
 * about two things: the words the app counts them in, and what happens to a
 * saved state that carries something broken.
 *
 * Run with: npx tsx tests/hajj.test.ts
 */
import { DEFAULT_SCALARS, withScalarDefaults } from '../src/store/defaults';
import type { HajjRecord } from '../src/store/types';
import {
  hajjCountLabel,
  hajjCounts,
  hajjDayLabel,
  hajjKindLabel,
  hajjSummary,
  sortHajjRecords,
} from '../src/utils/hajj';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const record = (overrides: Partial<HajjRecord> = {}): HajjRecord => ({
  id: 'h1',
  memorialId: 'm1',
  kind: 'hajj',
  date: '2026-05-18',
  notes: '',
  createdAt: '2026-05-18T09:00:00.000Z',
  ...overrides,
});

const plain = (value: number | string) => String(value);

// ── the words ────────────────────────────────────────────────────────────
check('a hajj is a حجة', hajjKindLabel('hajj') === 'حجة');
check('an umrah is an عمرة', hajjKindLabel('umrah') === 'عمرة');
check('one hajj reads «حجة واحدة»', hajjCountLabel(1, 'hajj', plain) === 'حجة واحدة');
check('two read «حجتان»', hajjCountLabel(2, 'hajj', plain) === 'حجتان');
check('three read «3 حجج»', hajjCountLabel(3, 'hajj', plain) === '3 حجج');
check('ten read «10 حجج»', hajjCountLabel(10, 'hajj', plain) === '10 حجج');
check('eleven read «11 حجة»', hajjCountLabel(11, 'hajj', plain) === '11 حجة');
check('one umrah reads «عمرة واحدة»', hajjCountLabel(1, 'umrah', plain) === 'عمرة واحدة');
check('two umrahs read «عمرتان»', hajjCountLabel(2, 'umrah', plain) === 'عمرتان');
check('four umrahs read «4 عمرات»', hajjCountLabel(4, 'umrah', plain) === '4 عمرات');
check('twelve umrahs read «12 عمرة»', hajjCountLabel(12, 'umrah', plain) === '12 عمرة');
// The number goes through the app's own digits, not through String().
check(
  'the count uses the app digits',
  hajjCountLabel(3, 'hajj', (value) => `«${value}»`) === '«3» حجج',
);

// ── the counts and the summary ───────────────────────────────────────────
check('no records is no summary', hajjSummary([], plain) === '');
check(
  'the counts are per kind',
  hajjCounts([record(), record({ id: 'h2' }), record({ id: 'h3', kind: 'umrah' })]).hajj === 2 &&
    hajjCounts([record(), record({ id: 'h3', kind: 'umrah' })]).umrah === 1,
);
check(
  'a mixed pair reads both, in order',
  hajjSummary([record(), record({ id: 'h2', kind: 'umrah' })], plain) === 'حجة واحدة · عمرة واحدة',
);
check(
  'only the kinds that exist are named',
  hajjSummary([record({ id: 'h1', kind: 'umrah' }), record({ id: 'h2', kind: 'umrah' })], plain) ===
    'عمرتان',
);

// ── the order ────────────────────────────────────────────────────────────
const sorted = sortHajjRecords([
  record({ id: 'old', date: '2024-01-02' }),
  record({ id: 'new', date: '2026-09-01' }),
  record({ id: 'mid', date: '2025-03-03' }),
]);
check('newest day first', sorted.map((item) => item.id).join(',') === 'new,mid,old');
const sameDay = sortHajjRecords([
  record({ id: 'written-first', createdAt: '2026-01-01T00:00:00.000Z' }),
  record({ id: 'written-later', createdAt: '2026-01-02T00:00:00.000Z' }),
]);
check('the same day falls back to when it was written', sameDay[0]?.id === 'written-later');
check('sorting leaves the list it was given alone', sorted.length === 3);

// ── the day as a line ────────────────────────────────────────────────────
check('the day is written out in full', hajjDayLabel('2026-05-18', plain) === '18 مايو 2026');
check(
  'and in the user’s digits when the app is set to them',
  hajjDayLabel('2026-05-18', (value) => `«${value}»`) === '«18 مايو 2026»',
);
check('a day that will not parse is shown as it is', hajjDayLabel('not-a-day', plain) === 'not-a-day');

// ── a saved state ────────────────────────────────────────────────────────
check('a first launch has no records', DEFAULT_SCALARS.hajjRecords.length === 0);
const repaired = withScalarDefaults({
  hajjRecords: [
    record({ id: 'keep' }),
    record({ id: 'keep-too', kind: 'umrah', notes: 'العمرة كانت في رمضان' }),
    { id: 'no-kind', memorialId: 'm1', date: '2026-05-18' },
    { id: 'bad-kind', memorialId: 'm1', kind: 'visit', date: '2026-05-18' },
    { id: 'bad-date', memorialId: 'm1', kind: 'hajj', date: '18/05/2026' },
    { memorialId: 'm1', kind: 'hajj', date: '2026-05-18' },
    'not an object',
  ],
});
check('the two good records survive', repaired.hajjRecords.length === 2);
check('their fields come back whole', repaired.hajjRecords[1]?.notes === 'العمرة كانت في رمضان');
check(
  'an unknown kind, a broken day and a missing id are all dropped',
  repaired.hajjRecords.every((item) => item.kind === 'hajj' || item.kind === 'umrah') &&
    repaired.hajjRecords.every((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date)) &&
    repaired.hajjRecords.every((item) => typeof item.id === 'string' && item.id.length > 0),
);
const longNote = withScalarDefaults({
  hajjRecords: [record({ notes: 'ط'.repeat(400) })],
});
check('a note longer than the ceiling is cut', longNote.hajjRecords[0]?.notes.length === 300);
check('a state from before them comes back with none', withScalarDefaults({}).hajjRecords.length === 0);
check(
  'a state whose list is not a list comes back with none',
  withScalarDefaults({ hajjRecords: 'x' }).hajjRecords.length === 0,
);

if (failures.length > 0) {
  console.log(`\n${failures.length} failed:`);
  for (const failure of failures) console.log(`  ✗ ${failure}`);
}
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length > 0 ? 1 : 0);
