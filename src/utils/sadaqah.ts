import { endOfMonth, endOfWeek, startOfMonth, startOfWeek } from 'date-fns';

import type { SadaqahEntry, SadaqahGoal, SadaqahKind } from '../store/types';
import { currencyLabel } from './currency';

export interface SadaqahTotals {
  /** How many entries of each kind, so a kind nobody used still reads 0. */
  counts: Record<SadaqahKind, number>;
  total: number;
  juz: number;
  /** The sum of the amounts that were recorded, in whatever the user counts in. */
  amount: number;
}

const EMPTY_COUNTS: Record<SadaqahKind, number> = { money: 0, water: 0, food: 0, quran: 0 };

/**
 * One place that counts what has been given.
 *
 * The home screen and the giving log both read the same list, so they count
 * with the same function; a second, slightly different tally is how the two
 * screens would drift apart.
 */
export function sadaqahTotals(entries: SadaqahEntry[]): SadaqahTotals {
  const counts: Record<SadaqahKind, number> = { ...EMPTY_COUNTS };
  let total = 0;
  let juz = 0;
  let amount = 0;

  for (const entry of entries) {
    if (!(entry.kind in counts)) continue;
    counts[entry.kind] += 1;
    total += 1;
    juz += entry.juz ?? 0;
    if (Number.isFinite(entry.amount) && (entry.amount as number) > 0) {
      amount += entry.amount as number;
    }
  }

  return { counts, total, juz, amount: Math.round(amount * 100) / 100 };
}

/**
 * The label for the Egyptian pound, which is the default choice. What is
 * actually printed comes from `currencyLabel()` — the user's own currency.
 */
export const CURRENCY_LABEL = 'ج.م';

/** A recorded amount, printed as a number with the currency after it: «150 ج.م». */
export function formatAmount(amount: number, language: 'ar' | 'en' = 'ar'): string {
  const rounded = Math.round(amount * 100) / 100;
  const number = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(2);
  return `${number} ${currencyLabel(undefined, language)}`;
}

/** A guard against a mistyped amount, not a limit on generosity. */
export const MAX_AMOUNT = 1_000_000;

/**
 * Arabic-Indic digits are what an Egyptian keyboard gives first, so both are
 * accepted and the value is stored as a plain number.
 */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (digit) => `${digit.charCodeAt(0) - 0x0660}`)
    .replace(/[\u06f0-\u06f9]/g, (digit) => `${digit.charCodeAt(0) - 0x06f0}`)
    .replace(/[^\d.]/g, '')
    .replace(/(\..*)\./g, '$1');
}

export function parseAmount(input: string): number | undefined {
  // A minus sign is never part of an amount, so it is refused rather than
  // silently dropped (which would turn «-5» into 5).
  if (input.trim().startsWith('-')) return undefined;
  const value = Number.parseFloat(normalizeDigits(input));
  if (!Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(MAX_AMOUNT, Math.round(value * 100) / 100);
}

/** The same totals, counting only the calendar month `now` falls in. */
export function sadaqahTotalsForMonth(
  entries: SadaqahEntry[],
  now: Date = new Date(),
): SadaqahTotals {
  const year = now.getFullYear();
  const month = now.getMonth();
  return sadaqahTotals(
    entries.filter((entry) => {
      const written = new Date(entry.createdAt);
      return (
        !Number.isNaN(written.getTime()) &&
        written.getFullYear() === year &&
        written.getMonth() === month
      );
    }),
  );
}

/** «صدقة واحدة»، «صدقتان»، «3 صدقات»، «12 صدقة». */
export function countPhrase(count: number, language: 'ar' | 'en' = 'ar'): string {
  if (language === 'en') return count === 1 ? 'one act of giving' : `${count} acts of giving`;
  if (count === 1) return 'صدقة واحدة';
  if (count === 2) return 'صدقتان';
  if (count >= 3 && count <= 10) return `${count} صدقات`;
  return `${count} صدقة`;
}

/** «جزء واحد»، «جزآن»، «3 أجزاء»، «12 جزءًا». */
export function juzPhrase(juz: number, language: 'ar' | 'en' = 'ar'): string {
  if (language === 'en') return juz === 1 ? 'one juz' : `${juz} juz`;
  if (juz === 1) return 'جزء واحد';
  if (juz === 2) return 'جزآن';
  if (juz >= 3 && juz <= 10) return `${juz} أجزاء`;
  return `${juz} جزءًا`;
}

/**
 * One line of what a set of totals adds up to, with only the parts that exist:
 * «3 صدقات · جزآن · 150». An empty set gives an empty string.
 */
export function givingSummary(totals: SadaqahTotals, language: 'ar' | 'en' = 'ar'): string {
  const parts: string[] = [];
  if (totals.total > 0) parts.push(countPhrase(totals.total, language));
  if (totals.juz > 0) parts.push(juzPhrase(totals.juz, language));
  if (totals.amount > 0) parts.push(formatAmount(totals.amount, language));
  return parts.join(' · ');
}

/** What a goal has reached so far, and the window it is counted in. */
export interface GoalProgress {
  /** Money goals: the sum given. Every other kind: how many entries. */
  current: number;
  target: number;
  /** 0 to 1, so a bar can be drawn from it. Giving more than the target does
   *  not overflow the bar. */
  ratio: number;
  done: boolean;
  from: Date;
  to: Date;
}

/**
 * How far a giving goal has come, counted from the log itself.
 *
 * The week starts on Saturday, which is how a week is counted here; the month
 * is the calendar month. A goal never stores a running total, so deleting an
 * entry takes the progress back with it.
 */
export function goalProgress(
  goal: SadaqahGoal,
  entries: SadaqahEntry[],
  now: Date = new Date(),
): GoalProgress {
  const from = goal.period === 'month' ? startOfMonth(now) : startOfWeek(now, { weekStartsOn: 6 });
  const to = goal.period === 'month' ? endOfMonth(now) : endOfWeek(now, { weekStartsOn: 6 });

  let current = 0;
  for (const entry of entries) {
    if (entry.memorialId !== goal.memorialId || entry.kind !== goal.kind) continue;
    const at = new Date(entry.createdAt);
    if (Number.isNaN(at.getTime()) || at < from || at > to) continue;
    current += goal.kind === 'money' ? entry.amount ?? 0 : 1;
  }
  current = Math.round(current * 100) / 100;
  const target = goal.target > 0 ? goal.target : 0;
  return {
    current,
    target,
    ratio: target > 0 ? Math.min(1, current / target) : 0,
    done: target > 0 && current >= target,
    from,
    to,
  };
}

/** «كل أسبوع» or «كل شهر». */
export function periodLabel(goal: SadaqahGoal, language: 'ar' | 'en' = 'ar'): string {
  if (language === 'en') return goal.period === 'month' ? 'every month' : 'every week';
  return goal.period === 'month' ? 'كل شهر' : 'كل أسبوع';
}

/** The goal as one line: «٢ من ٣» or «١٥٠ من ٥٠٠ ج.م». */
export function goalLine(
  goal: SadaqahGoal,
  progress: GoalProgress,
  format: (value: number | string) => string = String,
  language: 'ar' | 'en' = 'ar',
): string {
  const target = goal.kind === 'money' ? formatAmount(progress.target) : format(progress.target);
  const reached = goal.kind === 'money' ? formatAmount(progress.current) : format(progress.current);
  return language === 'en' ? `${reached} of ${target}` : `${reached} من ${target}`;
}
