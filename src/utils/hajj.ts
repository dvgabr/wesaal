/**
 * Hajj and Umrah recorded for a memorial.
 *
 * A record is a fact the user wrote down, so nothing here is stored twice: the
 * order they are shown in, how many of each there are, and the words the counts
 * are written in all come from the records themselves.
 */
import { format as formatDate, parseISO } from 'date-fns';
import { dateLocale } from './dateLocale';

import type { HajjKind, HajjRecord } from '../store/types';

export const HAJJ_KINDS: { key: HajjKind; label: string }[] = [
  { key: 'hajj', label: 'حج' },
  { key: 'umrah', label: 'عمرة' },
];

/** «حجة» or «عمرة»: the one word a record is named by. */
export function hajjKindLabel(kind: HajjKind, language: 'ar' | 'en' = 'ar'): string {
  if (language === 'en') return kind === 'hajj' ? 'Hajj' : 'Umrah';
  return kind === 'hajj' ? 'حجة' : 'عمرة';
}

/** Newest first: the day it was performed, then when it was written down. */
export function sortHajjRecords(records: HajjRecord[]): HajjRecord[] {
  return [...records].sort((a, b) =>
    a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date),
  );
}

/** «١٩ ديسمبر ٢٠٢٦», in the user's own digits; the raw day if it will not parse. */
export function hajjDayLabel(
  value: string,
  digits: (input: number | string) => string,
  language: 'ar' | 'en' = 'ar',
): string {
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return digits(formatDate(parsed, 'd MMMM yyyy', { locale: dateLocale(language) }));
}

export interface HajjCounts {
  hajj: number;
  umrah: number;
}

export function hajjCounts(records: HajjRecord[]): HajjCounts {
  return {
    hajj: records.filter((record) => record.kind === 'hajj').length,
    umrah: records.filter((record) => record.kind === 'umrah').length,
  };
}

/**
 * «حجة واحدة»، «حجتان»، «٣ حجج»، «١١ حجة».
 *
 * Arabic counts a thing by how many of it there are, so the noun changes with
 * the number; the number itself goes through the app's own digits.
 */
export function hajjCountLabel(
  count: number,
  kind: HajjKind,
  format: (value: number | string) => string,
): string {
  if (count === 1) return kind === 'hajj' ? 'حجة واحدة' : 'عمرة واحدة';
  if (count === 2) return kind === 'hajj' ? 'حجتان' : 'عمرتان';
  const few = count >= 3 && count <= 10;
  const noun = kind === 'hajj' ? (few ? 'حجج' : 'حجة') : few ? 'عمرات' : 'عمرة';
  return `${format(count)} ${noun}`;
}

/** «حجة واحدة · عمرتان»، or nothing at all when there are no records. */
export function hajjSummary(
  records: HajjRecord[],
  format: (value: number | string) => string,
): string {
  const counts = hajjCounts(records);
  const parts: string[] = [];
  if (counts.hajj > 0) parts.push(hajjCountLabel(counts.hajj, 'hajj', format));
  if (counts.umrah > 0) parts.push(hajjCountLabel(counts.umrah, 'umrah', format));
  return parts.join(' · ');
}
