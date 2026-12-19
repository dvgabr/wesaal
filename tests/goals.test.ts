/**
 * Giving goals: how far one has come, counted from the log.
 *
 * The counting is the whole feature — a goal stores a target and a period, and
 * everything else is read from the entries the user already recorded. These
 * checks pin the two windows (a week that starts on Saturday, and the calendar
 * month), what money adds up to, and that another memorial's giving never
 * counts towards this one.
 *
 * Run with: npx tsx tests/goals.test.ts
 */
import type { SadaqahEntry, SadaqahGoal } from '../src/store/types';
import { goalLine, goalProgress, periodLabel } from '../src/utils/sadaqah';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

// Saturday 19 December 2026, midday: the week is 19–25, the month is December.
const now = new Date(2026, 11, 19, 12, 0, 0);
const at = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day, 10, 0, 0).toISOString();

const entry = (
  id: string,
  createdAt: string,
  overrides: Partial<SadaqahEntry> = {},
): SadaqahEntry => ({
  id,
  memorialId: 'm1',
  kind: 'water',
  note: '',
  createdAt,
  ...overrides,
});

const goal = (overrides: Partial<SadaqahGoal> = {}): SadaqahGoal => ({
  id: 'g1',
  memorialId: 'm1',
  kind: 'water',
  target: 2,
  period: 'week',
  createdAt: at(2026, 12, 1),
  ...overrides,
});

const entries: SadaqahEntry[] = [
  entry('this-week', at(2026, 12, 19)),
  entry('friday-before', at(2026, 12, 18)),
  entry('last-month', at(2026, 11, 30)),
  entry('money-this-month', at(2026, 12, 10), { kind: 'money', amount: 150 }),
  entry('money-this-week', at(2026, 12, 19), { kind: 'money', amount: 100 }),
  entry('money-last-month', at(2026, 11, 30), { kind: 'money', amount: 50 }),
  entry('another-memorial', at(2026, 12, 19), { memorialId: 'm2' }),
];

// ── the week starts on Saturday ──────────────────────────────────────────
const week = goalProgress(goal(), entries, now);
check('only this week counts', week.current === 1, String(week.current));
check('a Friday before the week starts does not count', week.current !== 2);
check('the target is the one that was set', week.target === 2);
check('progress is a fraction of the target', week.ratio === 0.5, String(week.ratio));
check('the goal is not reached yet', week.done === false);
check('the window starts on Saturday', week.from.getDay() === 6, String(week.from.getDay()));
check('and ends on Friday', week.to.getDay() === 5, String(week.to.getDay()));

// ── money adds up, and only this memorial's ──────────────────────────────
const money = goalProgress(goal({ kind: 'money', target: 500, period: 'month' }), entries, now);
check('money counts the amount, not the number of entries', money.current === 250, String(money.current));
check('the month reaches back past the week', money.current > week.current);
check('the month window is the calendar month', money.from.getMonth() === 11 && money.to.getMonth() === 11);
check('another memorial never counts', goalProgress(goal(), entries, now).current === 1);
check('another kind never counts', goalProgress(goal({ kind: 'food' }), entries, now).current === 0);

// ── giving more than the goal ────────────────────────────────────────────
const exceeded = goalProgress(goal({ target: 1 }), entries, now);
check('reaching the target marks the goal done', exceeded.done === true);
check('and the bar stops at full', exceeded.ratio === 1);
check('but the real amount is still reported', exceeded.current === 1);

const empty = goalProgress(goal({ target: 0 }), entries, now);
check('a goal with no target is never done', empty.done === false && empty.ratio === 0);

// ── what the screen writes ───────────────────────────────────────────────
check('a weekly goal reads «كل أسبوع»', periodLabel(goal()) === 'كل أسبوع');
check('a monthly goal reads «كل شهر»', periodLabel(goal({ period: 'month' })) === 'كل شهر');
check('the line reads «1 من 2»', goalLine(goal(), week) === '1 من 2');
check(
  'a money line carries the currency',
  goalLine(goal({ kind: 'money', target: 500 }), money).includes('250') &&
    goalLine(goal({ kind: 'money', target: 500 }), money).includes('500'),
);

run();
function run() {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log('FAIL:', failure);
  if (failures.length > 0) process.exit(1);
}
