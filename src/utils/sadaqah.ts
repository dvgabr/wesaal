import type { SadaqahEntry, SadaqahKind } from '../store/types';

export interface SadaqahTotals {
  /** How many entries of each kind, so a kind nobody used still reads 0. */
  counts: Record<SadaqahKind, number>;
  total: number;
  juz: number;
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

  for (const entry of entries) {
    if (!(entry.kind in counts)) continue;
    counts[entry.kind] += 1;
    total += 1;
    juz += entry.juz ?? 0;
  }

  return { counts, total, juz };
}
