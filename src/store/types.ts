export type Gender = 'male' | 'female';

export interface UserProfile {
  name: string;
  gender: Gender;
}

export interface Memorial {
  id: string;
  name: string;
  relationship: string;
  gender: Gender;
  /** ISO calendar date: yyyy-mm-dd */
  dateOfDeath: string;
  createdAt: string;
}

export type MemoryTag = 'moment' | 'advice' | 'food' | 'photo' | 'other';

export interface Memory {
  id: string;
  memorialId: string;
  title: string;
  body: string;
  createdAt: string;
  tag: MemoryTag;
  imageUri?: string | null;
  /** Kept closest, so the favourites list is a filter and not a copy. */
  favorite?: boolean;
  /** The user's own words for this memory, on top of the fixed category. */
  customTags?: string[];
  /** A voice note kept with the memory: the file on this device, and its length. */
  audioUri?: string | null;
  audioMs?: number | null;
}

export interface Letter {
  id: string;
  memorialId: string;
  title: string;
  body: string;
  createdAt: string;
}

export type SadaqahKind = 'money' | 'water' | 'food' | 'quran';

export interface SadaqahEntry {
  id: string;
  memorialId: string;
  kind: SadaqahKind;
  note: string;
  /** Qur'an only: how many juz were completed. */
  juz?: number;
  /**
   * Money only: how much was given, as a plain number. The number is stored
   * without a currency; the Egyptian pound («ج.م») is added when it is printed,
   * in `formatAmount`, so a total stays arithmetic instead of a string.
   */
  amount?: number;
  createdAt: string;
}

export type SadaqahPeriod = 'week' | 'month';

/**
 * A Qur'an khatma for one memorial: thirty juz, read for them.
 *
 * The juz are the record; the percentage is computed, never stored, so marking
 * and unmarking a juz is the whole edit.
 */
export interface Khatma {
  id: string;
  memorialId: string;
  title: string;
  /** How many juz this khatma is: a whole Qur'an is thirty. */
  targetJuz: number;
  /** The juz already read, 1-based, in order. */
  juz: number[];
  createdAt: string;
}

/** Hajj or Umrah, performed for one memorial. */
export type HajjKind = 'hajj' | 'umrah';

/**
 * One Hajj or Umrah done on someone's behalf.
 *
 * The record is what the user wrote down: which of the two, the day it was
 * performed, and their own notes. Nothing is derived from it, so it cannot
 * drift from a count kept somewhere else.
 */
export interface HajjRecord {
  id: string;
  memorialId: string;
  kind: HajjKind;
  /** The day it was performed, YYYY-MM-DD. */
  date: string;
  notes: string;
  createdAt: string;
}

/**
 * A giving goal for one memorial: «ماء كل أسبوع», «٣٠٠ ج.م كل شهر».
 *
 * The goal is a target, not a score: progress is counted from the same entries
 * the log holds, so recording a giving moves its goal without anything extra
 * being written.
 */
export interface SadaqahGoal {
  id: string;
  memorialId: string;
  kind: SadaqahKind;
  /** Money: how much. Every other kind: how many times. */
  target: number;
  period: SadaqahPeriod;
  createdAt: string;
}

export interface TasbihCount {
  session: number;
  overall: number;
}

export interface QuietHours {
  enabled: boolean;
  fromHour: number;
  toHour: number;
}

import type { AnniversaryCalendar, HijriOffset } from '../utils/anniversary';
import type { BackupCadence } from '../utils/backupSchedule';

export interface NotificationSettings {
  enabled: boolean;
  thresholdDays: number;
  permission: 'unknown' | 'granted' | 'denied' | 'unavailable';
  quietHours: QuietHours;
  /** A time the user sets themselves; the app never computes prayer times. */
  fridayReminder: { enabled: boolean; hour: number; minute: number };
  anniversaryEnabled: boolean;
  /** Which calendar the yearly reminder follows: Hijri, Gregorian, or both. */
  anniversaryCalendar: AnniversaryCalendar;
  /** A day either way, for a Hijri date that was seen a day earlier or later. */
  hijriOffsetDays: HijriOffset;
  /** A nudge when the last backup is older than the user's own cadence. */
  backupReminder: { enabled: boolean; everyDays: BackupCadence };
  /** One reminder every day at an hour the user picks. */
  /**
   * The daily reminder: how many times a day, never fewer than five. The times
   * themselves are derived from the quiet hours in `dailyReminderTimes`, not
   * stored, so changing the quiet hours moves them.
   */
  dailyReminder: { enabled: boolean; count: number };
  /**
   * The user's own reminder line. Empty means the app's own pool is used; when
   * it has something, it replaces the pool for the daily reminder only.
   */
  customLine: string;
}

export type ThemeName = 'light' | 'night';

export interface BiometricSettings {
  enabled: boolean;
  /** Set when the device has no usable biometrics, so the UI can explain it. */
  unavailable: boolean;
}

export interface SettingsScrollState {
  showSadaqahGoals: boolean;
  showKhatmaCard: boolean;
  showHajjCard: boolean;
}

export const MEMORY_TAGS: { key: MemoryTag; label: string }[] = [
  { key: 'moment', label: 'موقف مضحك' },
  { key: 'advice', label: 'نصيحة منه' },
  { key: 'food', label: 'أكلة بيحبها' },
  { key: 'photo', label: 'صورة قديمة' },
  { key: 'other', label: 'ذكرى' },
];

export const SADAQAH_KINDS: { key: SadaqahKind; label: string }[] = [
  { key: 'money', label: 'صدقة' },
  { key: 'water', label: 'سقيا ماء' },
  { key: 'food', label: 'إطعام' },
  { key: 'quran', label: 'ختمة قرآن' },
];
