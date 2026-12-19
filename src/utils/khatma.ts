/**
 * How far a khatma has come.
 *
 * Only the juz are stored; the count, the percentage and whether it is
 * complete are read from them, so marking and unmarking is the whole edit and
 * the two can never disagree.
 */
import type { Khatma } from '../store/types';

export interface KhatmaProgress {
  done: number;
  total: number;
  /** 0 to 100, rounded for the screen. */
  percent: number;
  complete: boolean;
}

export function khatmaProgress(khatma: Khatma): KhatmaProgress {
  const total = Math.min(30, Math.max(1, khatma.targetJuz));
  // A juz outside this khatma's own range does not count, however it got there.
  const done = new Set(khatma.juz.filter((juz) => juz >= 1 && juz <= total)).size;
  return {
    done,
    total,
    percent: Math.round((done / total) * 100),
    complete: done >= total,
  };
}

/** «ختمة فاطمة» or, when the user gave it no name, «ختمة ١٩ ديسمبر». */
export function khatmaTitle(
  khatma: Khatma,
  fallbackDate: string,
  language: 'ar' | 'en' = 'ar',
): string {
  const title = khatma.title.trim();
  if (title.length > 0) return title;
  return language === 'en' ? `Khatma ${fallbackDate}` : `ختمة ${fallbackDate}`;
}
