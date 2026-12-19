/**
 * The anniversary, in both calendars.
 *
 * A death date is one Gregorian day, but the day it comes back around is a
 * choice: the same Gregorian date, the same Hijri date, or both. These checks
 * pin the arithmetic — next occurrence, a leap day, the Hijri day shift, and the
 * one-reminder case when both calendars land together.
 *
 * Run with: npx tsx tests/anniversary.test.ts
 */
import {
  ANNIVERSARY_CALENDARS,
  anniversaryLabel,
  getNextGregorianAnniversary,
  getNextHijriAnniversaryShifted,
  nextAnniversaries,
} from '../src/utils/anniversary';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const passing = day(2024, 11, 29);

const before = getNextGregorianAnniversary(passing, day(2026, 11, 1));
check('the Gregorian anniversary is this year when it has not passed', before?.date.getFullYear() === 2026 && before?.date.getMonth() === 10 && before?.date.getDate() === 29);
check('and it counts the days to it', before?.daysAway === 28, String(before?.daysAway));

const later = getNextGregorianAnniversary(passing, day(2026, 12, 1));
check('once it has passed the next one is a year out', later?.date.getFullYear() === 2027 && later?.daysAway === 363, String(later?.daysAway));

const after = getNextGregorianAnniversary(passing, day(2026, 12, 30));
check('it rolls to next year once it has passed', after?.date.getFullYear() === 2027 && after?.date.getMonth() === 10 && after?.date.getDate() === 29);

const today = getNextGregorianAnniversary(passing, day(2026, 11, 29));
check('on the day itself the count is zero', today?.daysAway === 0);

const leap = getNextGregorianAnniversary(day(2024, 2, 29), day(2027, 1, 1));
check('a 29 February passing falls on 28 February in a common year', leap?.date.getMonth() === 1 && leap?.date.getDate() === 28, leap?.date.toDateString());
const leapYear = getNextGregorianAnniversary(day(2024, 2, 29), day(2027, 6, 1));
check('and on the 29th again in a leap year', leapYear?.date.getMonth() === 1 && leapYear?.date.getDate() === 29);

check('an unusable date gives nothing', getNextGregorianAnniversary(new Date('nope'), day(2026, 1, 1)) === null);

const hijri = getNextHijriAnniversaryShifted(passing, day(2026, 12, 1));
check('a Hijri anniversary is found', hijri !== null && hijri.kind === 'hijri');
check('and it is within a Hijri year', (hijri?.daysAway ?? 999) <= 355);
const shifted = getNextHijriAnniversaryShifted(passing, day(2026, 12, 1), 1);
check('the day shift moves the Hijri date', shifted !== null && (shifted.daysAway !== hijri?.daysAway || shifted.date.getTime() !== hijri?.date.getTime()));

const onlyHijri = nextAnniversaries('hijri', passing, day(2026, 12, 1));
check('choosing Hijri gives one anniversary', onlyHijri.length === 1 && onlyHijri[0]?.kind === 'hijri');
const onlyGregorian = nextAnniversaries('gregorian', passing, day(2026, 12, 1));
check('choosing Gregorian gives one anniversary', onlyGregorian.length === 1 && onlyGregorian[0]?.kind === 'gregorian');
const both = nextAnniversaries('both', passing, day(2026, 12, 1));
check('choosing both gives at most two', both.length >= 1 && both.length <= 2);
check('and they are soonest first', both.length < 2 || (both[0]?.daysAway ?? 0) <= (both[1]?.daysAway ?? 0));
check('a same-day pair is not returned twice', new Set(both.map((item) => item.daysAway)).size === both.length);

check('every calendar choice has a label', ANNIVERSARY_CALENDARS.length === 3 && ANNIVERSARY_CALENDARS.every((entry) => entry.label.length > 0));
check('the two kinds read differently', anniversaryLabel('hijri') !== anniversaryLabel('gregorian'));
check('and both are named in Arabic', /الهجرية/.test(anniversaryLabel('hijri')) && /الميلادية/.test(anniversaryLabel('gregorian')));

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
