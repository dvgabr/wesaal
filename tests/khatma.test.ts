/**
 * A Qur'an khatma: thirty juz, marked one at a time.
 *
 * The juz are the only thing stored, so the count, the percentage and the
 * «completed» state all come from them — and a saved state written by an older
 * build, or edited by hand, has to be repaired on the way in.
 *
 * Run with: npx tsx tests/khatma.test.ts
 */
import { DEFAULT_SCALARS, withScalarDefaults } from '../src/store/defaults';
import type { Khatma } from '../src/store/types';
import { khatmaProgress, khatmaTitle } from '../src/utils/khatma';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const khatma = (overrides: Partial<Khatma> = {}): Khatma => ({
  id: 'k1',
  memorialId: 'm1',
  title: '',
  targetJuz: 30,
  juz: [],
  createdAt: '2026-12-01T09:00:00.000Z',
  ...overrides,
});

// ── the percentage ───────────────────────────────────────────────────────
check('an empty khatma reads zero', khatmaProgress(khatma()).done === 0 && khatmaProgress(khatma()).percent === 0);
const seven = khatmaProgress(khatma({ juz: [1, 2, 3, 4, 5, 6, 7] }));
check('seven of thirty is seven', seven.done === 7 && seven.total === 30);
check('and reads as 23 per cent', seven.percent === 23, String(seven.percent));
check('and is not complete', seven.complete === false);
const all = khatmaProgress(khatma({ juz: Array.from({ length: 30 }, (_, index) => index + 1) }));
check('a full khatma is 100 per cent', all.percent === 100 && all.complete === true);
check('a repeated juz counts once', khatmaProgress(khatma({ juz: [1, 1, 1] })).done === 1);
check('a juz outside the Qur’an does not count', khatmaProgress(khatma({ juz: [0, 31] })).done === 0);
check('a shorter khatma is measured against itself', khatmaProgress(khatma({ targetJuz: 10, juz: [1, 2, 3, 4, 5] })).percent === 50);
check('a juz past a short khatma does not count', khatmaProgress(khatma({ targetJuz: 10, juz: [11] })).done === 0);

// ── the name ─────────────────────────────────────────────────────────────
check('a named khatma keeps its name', khatmaTitle(khatma({ title: 'ختمة رمضان' }), '19 ديسمبر') === 'ختمة رمضان');
check('an unnamed one is dated', khatmaTitle(khatma(), '19 ديسمبر') === 'ختمة 19 ديسمبر');

// ── a saved state that predates khatmas, or was edited by hand ───────────
check('a state with no khatmas gets an empty list', withScalarDefaults({}).khatmas.length === 0);
check('the defaults carry an empty list', DEFAULT_SCALARS.khatmas.length === 0);
const repaired = withScalarDefaults({
  khatmas: [
    { id: 'k1', memorialId: 'm1', title: 'ختمة', targetJuz: 99, juz: [3, 3, 0, 31], createdAt: '2026-12-01T09:00:00.000Z' },
    { id: 'k2', memorialId: 'm1', targetJuz: 30, juz: [1] },
    { id: 'broken' },
    'not a khatma',
  ],
});
check('a broken entry is dropped', repaired.khatmas.length === 2, String(repaired.khatmas.length));
check('the target is kept inside a Qur’an', repaired.khatmas[0]?.targetJuz === 30);
check('and the juz are cleaned and sorted', repaired.khatmas[0]?.juz.join(',') === '3');
check('a khatma without a title is still usable', repaired.khatmas[1]?.title === '');
check('and one without a date gets one', typeof repaired.khatmas[1]?.createdAt === 'string');

run();
function run() {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log('FAIL:', failure);
  if (failures.length > 0) process.exit(1);
}
