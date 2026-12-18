import { parseISO } from 'date-fns';

/**
 * One continuous duration, cut into the six cells the app shows.
 *
 * The date of passing is a calendar date, not a timestamp, so the count starts
 * at local midnight of that day. Every cell is a piece of the same span rather
 * than its own total: years first, then whole months, then the whole days left
 * over, then the elapsed time since local midnight of the current day, split
 * into hours, minutes and seconds. The day cell can therefore reach 30, and
 * the clock cells are a straight timestamp subtraction, so they only ever move
 * forward: hours run 0-23 on an ordinary day, 0-22 on the 23-hour day, and
 * 0-24 on the 25-hour day, where the repeated hour keeps counting instead of
 * starting over.
 */
export interface ElapsedBreakdown {
  years: number;
  months: number;
  /** Whole days left after the year and month carries; 0-30. */
  days: number;
  /** Whole hours since local midnight of the current day; 0-23, or 24 on a 25-hour day. */
  hours: number;
  /** Whole minutes left after the hours; 0-59. */
  minutes: number;
  /** Whole seconds left after the minutes; 0-59. */
  seconds: number;
  totalDays: number;
  totalSeconds: number;
  isFuture: boolean;
  isValid: boolean;
}

const EMPTY: ElapsedBreakdown = {
  years: 0,
  months: 0,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  totalDays: 0,
  totalSeconds: 0,
  isFuture: false,
  isValid: false,
};

export function parseDeathDate(dateOfDeath: string | null | undefined): Date | null {
  if (!dateOfDeath) return null;
  const parsed = parseISO(dateOfDeath);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Local midnight of a day: the anchor every part is measured from. */
export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Whole calendar days between two days, counted in UTC so a 23- or 25-hour day
 * still counts as one day.
 */
export function calendarDaysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** Adds months, keeping the day of month where that day exists. */
function addMonths(date: Date, months: number): Date {
  const year = date.getFullYear();
  const month = date.getMonth() + months;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(date.getDate(), lastDay));
}

export function getElapsedBreakdown(
  dateOfDeath: string | null | undefined,
  now: Date = new Date(),
): ElapsedBreakdown {
  const parsed = parseDeathDate(dateOfDeath);
  if (!parsed) return EMPTY;

  const anchor = startOfLocalDay(parsed);
  if (now.getTime() < anchor.getTime()) return { ...EMPTY, isValid: true, isFuture: true };

  // Years and months by calendar steps, clamped to real month lengths.
  let years = now.getFullYear() - anchor.getFullYear();
  let cursor = addMonths(anchor, years * 12);
  if (cursor.getTime() > now.getTime()) {
    years -= 1;
    cursor = addMonths(anchor, years * 12);
  }

  let months = 0;
  while (months < 11) {
    const next = addMonths(cursor, 1);
    if (next.getTime() > now.getTime()) break;
    cursor = next;
    months += 1;
  }

  // The days left after the month carry, then the elapsed time inside today.
  const days = Math.max(0, calendarDaysBetween(cursor, now));

  // Straight timestamp subtraction, so a repeated or skipped clock hour still
  // moves the cells in one direction.
  const today = startOfLocalDay(now);
  const msIntoDay = Math.max(0, now.getTime() - today.getTime());
  const hours = Math.floor(msIntoDay / 3_600_000);
  const minutes = Math.floor((msIntoDay % 3_600_000) / 60_000);
  const seconds = Math.floor((msIntoDay % 60_000) / 1000);

  return {
    years: Math.max(0, years),
    months,
    days,
    hours,
    minutes,
    seconds,
    totalDays: Math.max(0, calendarDaysBetween(anchor, now)),
    totalSeconds: Math.max(0, Math.floor((now.getTime() - anchor.getTime()) / 1000)),
    isFuture: false,
    isValid: true,
  };
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function daysBetween(from: Date, to: Date): number {
  return calendarDaysBetween(from, to);
}
