/**
 * Reading the memories as a timeline.
 *
 * The list already carries a month header; this is the other half of browsing
 * by date — the years the user can jump to, and the direction the timeline is
 * read in. Nothing is stored: the years come from the memories themselves, so
 * there is no second list to keep in step.
 */
import type { Memory } from '../store/types';

export type TimelineDirection = 'newest' | 'oldest';

function timeOf(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** The years these memories fall in, newest first. */
export function yearsOf(memories: Memory[]): number[] {
  const years = new Set<number>();
  for (const memory of memories) {
    const time = timeOf(memory.createdAt);
    if (time > 0) years.add(new Date(time).getFullYear());
  }
  return [...years].sort((a, b) => b - a);
}

/** Only the memories of one year; `null` means every year. */
export function filterByYear(memories: Memory[], year: number | null): Memory[] {
  if (year === null) return memories;
  return memories.filter((memory) => {
    const time = timeOf(memory.createdAt);
    return time > 0 && new Date(time).getFullYear() === year;
  });
}

/** The same memories in the order the user chose to read them. */
export function sortByDate(memories: Memory[], order: TimelineDirection): Memory[] {
  const sorted = [...memories];
  sorted.sort((a, b) =>
    order === 'newest' ? timeOf(b.createdAt) - timeOf(a.createdAt) : timeOf(a.createdAt) - timeOf(b.createdAt),
  );
  return sorted;
}
