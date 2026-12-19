/**
 * The six cells are one duration, cut apart. These assertions pin the cut
 * points: the hour/minute/second handover, the day and month carries,
 * month-end clamping, both daylight-saving days, and the future guard.
 */
import { hourLabel } from '../src/utils/clock';
import {
  MAX_DAILY_COUNT,
  MIN_DAILY_COUNT,
  clampDailyCount,
  dailyReminderTimes,
  dailyTimesLine,
  timeLabel,
  wakingWindow,
} from '../src/utils/reminderSchedule';
import { calendarDaysBetween, getElapsedBreakdown, startOfLocalDay } from '../src/utils/time';

let passed = 0;
let failed = 0;

function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed += 1;
  } else {
    failed += 1;
    console.error(`FAIL ${name}\n  expected ${JSON.stringify(expected)}\n  actual   ${JSON.stringify(actual)}`);
  }
}

const parts = (dateOfDeath: string, now: string) => {
  const e = getElapsedBreakdown(dateOfDeath, new Date(now));
  return [e.years, e.months, e.days, e.hours, e.minutes, e.seconds];
};

// the anchor is local midnight of the chosen day
check('no time at the anchor', parts('2024-01-01', '2024-01-01T00:00:00'), [0, 0, 0, 0, 0, 0]);
check('one second in', parts('2024-01-01', '2024-01-01T00:00:01'), [0, 0, 0, 0, 0, 1]);
check('hours and minutes of the clock', parts('2024-01-01', '2024-01-01T02:05:30'), [0, 0, 0, 2, 5, 30]);
check('the last second of a day', parts('2024-01-01', '2024-01-01T23:59:59'), [0, 0, 0, 23, 59, 59]);

// second carries into minute, minute into hour, hour into day
check('fifty-nine seconds is still no minute', parts('2024-01-01', '2024-01-01T00:00:59'), [0, 0, 0, 0, 0, 59]);
check('sixty seconds become a minute', parts('2024-01-01', '2024-01-01T00:01:00'), [0, 0, 0, 0, 1, 0]);
check('fifty-nine minutes is still no hour', parts('2024-01-01', '2024-01-01T00:59:59'), [0, 0, 0, 0, 59, 59]);
check('sixty minutes become an hour', parts('2024-01-01', '2024-01-01T01:00:00'), [0, 0, 0, 1, 0, 0]);
check('twenty-three hours is still today', parts('2024-01-01', '2024-01-01T23:00:00'), [0, 0, 0, 23, 0, 0]);
check('the hour carries into the next day', parts('2024-01-01', '2024-01-02T00:00:00'), [0, 0, 1, 0, 0, 0]);

// days are days, never weeks, and they carry into months
check('one day', parts('2024-01-01', '2024-01-02T00:00:00'), [0, 0, 1, 0, 0, 0]);
check('seven days stay seven days', parts('2024-01-01', '2024-01-08T00:00:00'), [0, 0, 7, 0, 0, 0]);
check('twenty-one days stay days', parts('2024-01-01', '2024-01-22T00:00:00'), [0, 0, 21, 0, 0, 0]);
check('thirty days still belong to the month', parts('2024-01-01', '2024-01-31T23:59:59'), [0, 0, 30, 23, 59, 59]);
check('the day carries into the next month', parts('2024-01-01', '2024-02-01T00:00:00'), [0, 1, 0, 0, 0, 0]);
check('month end clamps to a shorter month', parts('2023-01-31', '2023-03-01T00:00:00'), [0, 1, 1, 0, 0, 0]);
check('leap day anchor clamps to 28 February', parts('2024-02-29', '2025-03-01T00:00:00'), [1, 0, 1, 0, 0, 0]);

// a full year is a year, not eleven months and thirty days
check('eleven months thirty days is not yet a year', parts('2023-01-01', '2023-12-31T23:59:59'), [0, 11, 30, 23, 59, 59]);
check('exactly one year', parts('2023-01-01', '2024-01-01T00:00:00'), [1, 0, 0, 0, 0, 0]);
check('one year and a month', parts('2023-01-01', '2024-02-01T00:00:00'), [1, 1, 0, 0, 0, 0]);
check('years and months then days', parts('2022-06-14', '2026-12-18T00:00:00'), [4, 6, 4, 0, 0, 0]);

// a daylight-saving day is still one day, and the clock cells are elapsed time
check('calendar days ignore the 23-hour day', calendarDaysBetween(new Date(2024, 3, 25), new Date(2024, 3, 27)), 2);
check('two days across the spring change', parts('2024-04-25', '2024-04-27T00:00:00'), [0, 0, 2, 0, 0, 0]);

const clockPart = (now: Date): number => {
  const e = getElapsedBreakdown('2024-01-01', now);
  return e.hours * 3600 + e.minutes * 60 + e.seconds;
};
const sinceMidnight = (now: Date): number =>
  Math.floor((now.getTime() - startOfLocalDay(now).getTime()) / 1000);
/** How many hours this local calendar day really holds: 23, 24 or 25. */
const hoursInDay = (day: Date): number => {
  const start = startOfLocalDay(day).getTime();
  return Math.round((startOfLocalDay(new Date(start + 25 * 3_600_000)).getTime() - start) / 3_600_000);
};

check('the clock cells are exact at noon', clockPart(new Date(2024, 5, 10, 12, 34, 56)), 12 * 3600 + 34 * 60 + 56);
check(
  'the clock cells are exact on the spring-forward day',
  clockPart(new Date(2024, 3, 26, 23, 0, 0)),
  sinceMidnight(new Date(2024, 3, 26, 23, 0, 0)),
);

// every quarter hour of a fall-back day is its exact elapsed time: the repeated
// hour keeps counting forward instead of starting over
const fallBackStart = startOfLocalDay(new Date(2024, 9, 31));
let exactEveryQuarterHour = true;
let previous = -1;
let alwaysForward = true;
for (let step = 0; step < 22 * 4; step += 1) {
  const value = clockPart(new Date(fallBackStart.getTime() + step * 15 * 60_000));
  if (value !== step * 900) exactEveryQuarterHour = false;
  if (value <= previous) alwaysForward = false;
  previous = value;
}
check('every quarter hour of a fall-back day is exact', exactEveryQuarterHour, true);
check('the clock part never repeats across a fall-back day', alwaysForward, true);

// the hour before midnight still advances by an hour, even where the clock repeats it
const longDayHours = hoursInDay(new Date(2024, 9, 31));
const lastHour = new Date(fallBackStart.getTime() + (longDayHours - 2) * 3_600_000 + 30 * 60_000);
check('the repeated hour still advances by an hour', clockPart(new Date(lastHour.getTime() + 3_600_000)) - clockPart(lastHour), 3600);
check(
  'the last second of a local day stops one hour short of its length',
  getElapsedBreakdown('2024-01-01', new Date(fallBackStart.getTime() + (longDayHours * 3600 - 1) * 1000)).hours,
  longDayHours - 1,
);

// future and invalid input stay quiet
check('a future date reports itself', getElapsedBreakdown('2030-01-01', new Date('2026-01-01T00:00:00')).isFuture, true);
check('a future date holds zeros', parts('2030-01-01', '2026-01-01T00:00:00'), [0, 0, 0, 0, 0, 0]);
check('an empty date is not valid', getElapsedBreakdown('', new Date()).isValid, false);
check('a broken date is not valid', getElapsedBreakdown('not-a-date', new Date()).isValid, false);
check('midnight starts an ordinary day', startOfLocalDay(new Date('2024-06-10T12:34:56')).getHours(), 0);
check('the anchor day starts at midnight', startOfLocalDay(new Date('2024-06-10T12:34:56')).getMinutes(), 0);

// totals stay available for anything that wants them
const totals = getElapsedBreakdown('2024-01-01', new Date('2024-01-11T00:30:00'));
check('total days', totals.totalDays, 10);
check('total seconds', totals.totalSeconds, 10 * 86_400 + 1800);

// one long span, read cell by cell
const now = new Date('2026-12-18T13:45:12');
const e = getElapsedBreakdown('2023-03-05', now);
check('a full reading of one span', [e.years, e.months, e.days, e.hours, e.minutes, e.seconds], [3, 9, 13, 13, 45, 12]);
check(
  'total seconds matches the anchor',
  e.totalSeconds,
  Math.floor((now.getTime() - startOfLocalDay(new Date(2023, 2, 5)).getTime()) / 1000),
);
check('seconds never reach a minute', e.seconds < 60, true);
check('minutes never reach an hour', e.minutes < 60, true);
check('hours never pass the day', e.hours <= 24, true);
check('days never reach a month', e.days <= 30, true);
check('months never reach a year', e.months < 12, true);

// ── The hour as it is said, while the store keeps 24-hour ─────────────────
check('midnight is twelve in the morning', hourLabel(0), '12 ص');
check('a morning hour says ص', hourLabel(7), '7 ص');
check('eleven in the morning is still ص', hourLabel(11), '11 ص');
check('noon is twelve in the afternoon', hourLabel(12), '12 م');
check('one in the afternoon drops the 13', hourLabel(13), '1 م');
check('eight in the evening is the daily reminder default', hourLabel(20), '8 م');
check('ten at night', hourLabel(22), '10 م');
check('the last hour of the day', hourLabel(23), '11 م');
check('an hour past midnight still reads as a clock', hourLabel(24), '12 ص');
check('no hour ever reads zero', [0, 1, 2, 12, 13, 23].map((hour) => hourLabel(hour)), ['12 ص', '1 ص', '2 ص', '12 م', '1 م', '11 م']);

// ── The daily reminders: a count, spread across the waking hours ──────────
const quiet = { enabled: true, fromHour: 22, toHour: 8 };
const fiveTimes = dailyReminderTimes(5, quiet);
check('five is the floor, so five come back', fiveTimes.length, MIN_DAILY_COUNT);
check('the count cannot go under five', clampDailyCount(4), 5);
check('the count cannot pass twelve', clampDailyCount(99), MAX_DAILY_COUNT);
check('a fractional count is rounded', clampDailyCount(7.6), 8);
check('no count at all still gives the floor', clampDailyCount(Number.NaN), 5);
check('the waking window is the complement of quiet hours', wakingWindow(quiet), { start: 480, end: 1320 });
check('quiet hours off fall back to 7 in the morning', wakingWindow({ enabled: false, fromHour: 22, toHour: 8 }), { start: 420, end: 1380 });
check(
  'no reminder lands inside quiet hours',
  fiveTimes.every((t) => t.hour * 60 + t.minute >= 480 && t.hour * 60 + t.minute < 1320),
  true,
);
check('the times arrive in order', fiveTimes.map((t) => t.hour * 60 + t.minute), [...fiveTimes.map((t) => t.hour * 60 + t.minute)].sort((a, b) => a - b));
check('asking for the ceiling gives twelve', dailyReminderTimes(12, quiet).length, 12);
check('twelve stay inside the waking hours too', dailyReminderTimes(12, quiet).every((t) => t.hour * 60 + t.minute >= 480 && t.hour * 60 + t.minute < 1320), true);
check('every time is on a five-minute mark', fiveTimes.every((t) => t.minute % 5 === 0), true);
check('an hour label keeps its ص or م', timeLabel(8, 0), '8 ص');
check('minutes are written after the hour', timeLabel(20, 30), '8:30 م');
check('a single-digit minute keeps its zero', timeLabel(0, 5), '12:05 ص');
check('noon with minutes', timeLabel(12, 45), '12:45 م');
check('the whole day reads as one line', dailyTimesLine([{ hour: 9, minute: 0 }, { hour: 13, minute: 30 }]), '9 ص · 1:30 م');

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
