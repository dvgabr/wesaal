/**
 * The day a passing comes back around, in the calendar the user thinks in.
 *
 * A death date is stored once, as a Gregorian day. From it there are two
 * anniversaries: the same Gregorian day each year, and the same Hijri day each
 * year — and in Egypt both are real, so which one the app reminds on is the
 * user's choice, not the app's.
 *
 * The Hijri calendar itself is not one calendar: Umm al-Qura and the arithmetic
 * tabular calendar can differ by a day, and a local sighting can differ by a day
 * again. `hijriOffsetDays` is that difference, said out loud, so a family whose
 * mosque was a day ahead can move the reminder with it.
 */
import { getNextHijriAnniversary, toHijriParts, type HijriParts } from './hijri';

export type AnniversaryCalendar = 'hijri' | 'gregorian' | 'both';

export const ANNIVERSARY_CALENDARS: { key: AnniversaryCalendar; label: string }[] = [
  { key: 'hijri', label: 'هجري' },
  { key: 'gregorian', label: 'ميلادي' },
  { key: 'both', label: 'الاتنين' },
];

/** The Hijri day can sit a day either side of the computed one. */
export type HijriOffset = -1 | 0 | 1;
export const HIJRI_OFFSETS: HijriOffset[] = [-1, 0, 1];

export interface Anniversary {
  /** 'hijri' or 'gregorian'. */
  kind: 'hijri' | 'gregorian';
  date: Date;
  /** Whole days from `from` to `date`; 0 means today. */
  daysAway: number;
  /** The Hijri day it falls on, for the wording. */
  hijri: HijriParts;
}

const DAY_MS = 86_400_000;

function startOfDayUTC(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function daysBetweenUTC(from: Date, to: Date): number {
  return Math.round((startOfDayUTC(to).getTime() - startOfDayUTC(from).getTime()) / DAY_MS);
}

/**
 * The next Gregorian anniversary: the same month and day, this year if it has
 * not passed, otherwise next year. A passing on 29 February falls on 28
 * February in a year without one, which is what a family would write.
 */
export function getNextGregorianAnniversary(
  dateOfDeath: Date,
  from: Date = new Date(),
): Anniversary | null {
  if (Number.isNaN(dateOfDeath.getTime())) return null;
  const month = dateOfDeath.getMonth();
  const day = dateOfDeath.getDate();

  for (let year = from.getFullYear(); year <= from.getFullYear() + 1; year += 1) {
    let candidate = new Date(year, month, day);
    // 29 February in a common year lands on 1 March; bring it back to the 28th.
    if (candidate.getMonth() !== month) candidate = new Date(year, month, day - 1);
    const daysAway = daysBetweenUTC(from, candidate);
    if (daysAway >= 0) {
      return { kind: 'gregorian', date: candidate, daysAway, hijri: toHijriParts(candidate) };
    }
  }
  return null;
}

/** The next Hijri anniversary, shifted by the user's day when they set one. */
export function getNextHijriAnniversaryShifted(
  dateOfDeath: Date,
  from: Date = new Date(),
  offsetDays: HijriOffset = 0,
): Anniversary | null {
  const shifted =
    offsetDays === 0 ? dateOfDeath : new Date(dateOfDeath.getTime() + offsetDays * DAY_MS);
  const next = getNextHijriAnniversary(shifted, from);
  if (!next) return null;
  return { kind: 'hijri', date: next.date, daysAway: next.daysAway, hijri: next.hijri };
}

/**
 * What the app should remind about, soonest first.
 *
 * With both calendars chosen and the two dates landing on the same day, one
 * anniversary is returned rather than two identical reminders.
 */
export function nextAnniversaries(
  calendar: AnniversaryCalendar,
  dateOfDeath: Date,
  from: Date = new Date(),
  hijriOffset: HijriOffset = 0,
): Anniversary[] {
  const found: Anniversary[] = [];
  if (calendar === 'hijri' || calendar === 'both') {
    const hijri = getNextHijriAnniversaryShifted(dateOfDeath, from, hijriOffset);
    if (hijri) found.push(hijri);
  }
  if (calendar === 'gregorian' || calendar === 'both') {
    const gregorian = getNextGregorianAnniversary(dateOfDeath, from);
    if (gregorian) found.push(gregorian);
  }
  found.sort((a, b) => a.daysAway - b.daysAway);
  const [first, second] = found;
  if (first && second && first.daysAway === second.daysAway) {
    // Same day: keep the Hijri one, which is the one the app leads with.
    return [found.find((item) => item.kind === 'hijri') ?? first];
  }
  return found;
}

/** «ذكرى الرحيل» or «ذكرى الرحيل الميلادية», for the reminder title. */
export function anniversaryLabel(kind: 'hijri' | 'gregorian'): string {
  return kind === 'hijri' ? 'ذكرى الرحيل الهجرية' : 'ذكرى الرحيل الميلادية';
}
