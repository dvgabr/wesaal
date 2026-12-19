import type { SadaqahEntry, SadaqahKind } from '../store/types';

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
 * The currency printed after an amount. Ahmed asked for the Egyptian pound,
 * written the way Egyptians write it: «ج.م» after the number, never before it.
 * The number itself is still stored plain, so a total stays a number.
 */
export const CURRENCY_LABEL = 'ج.م';

/** A recorded amount, printed as a number with the currency after it: «150 ج.م». */
export function formatAmount(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const number = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(2);
  return `${number} ${CURRENCY_LABEL}`;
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
export function countPhrase(count: number): string {
  if (count === 1) return 'صدقة واحدة';
  if (count === 2) return 'صدقتان';
  if (count >= 3 && count <= 10) return `${count} صدقات`;
  return `${count} صدقة`;
}

/** «جزء واحد»، «جزآن»، «3 أجزاء»، «12 جزءًا». */
export function juzPhrase(juz: number): string {
  if (juz === 1) return 'جزء واحد';
  if (juz === 2) return 'جزآن';
  if (juz >= 3 && juz <= 10) return `${juz} أجزاء`;
  return `${juz} جزءًا`;
}

/**
 * One line of what a set of totals adds up to, with only the parts that exist:
 * «3 صدقات · جزآن · 150». An empty set gives an empty string.
 */
export function givingSummary(totals: SadaqahTotals): string {
  const parts: string[] = [];
  if (totals.total > 0) parts.push(countPhrase(totals.total));
  if (totals.juz > 0) parts.push(juzPhrase(totals.juz));
  if (totals.amount > 0) parts.push(formatAmount(totals.amount));
  return parts.join(' · ');
}
