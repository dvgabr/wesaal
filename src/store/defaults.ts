/**
 * Every default the app ships with, and the one function that repairs a saved
 * copy of the user's state.
 *
 * The store is persisted shallowly: a saved object replaces the default object
 * whole. A store written before a setting existed therefore comes back missing
 * that setting, and any screen that reads it throws on `undefined`. That has
 * now happened twice on the settings screen: a missing `dailyReminder.count`,
 * and a missing `backupReminder.everyDays` on a device whose saved settings
 * predate the backup cadence.
 *
 * So the defaults and the repair live in one file, and every entry point calls
 * it: the database read, the AsyncStorage import, a backup restore, and a
 * settings patch. Screens read a complete object and never guard for a group
 * that might not be there.
 *
 * `withScalarDefaults` is exhaustive by construction — it names every field of
 * the saved state, and `tests/settingsFields.test.ts` fails when a settings
 * section reads something it does not cover.
 */
import type { Language } from '../i18n/strings';
import { DEFAULT_CURRENCY, readCurrency, type CurrencyCode } from '../utils/currency';
import { clampDailyCount, MIN_DAILY_COUNT } from '../utils/reminderSchedule';
import { DEFAULT_BACKUP_CADENCE, isBackupCadence } from '../utils/backupSchedule';
import type {
  BiometricSettings,
  HajjRecord,
  Khatma,
  NotificationSettings,
  SettingsScrollState,
  ThemeName,
  UserProfile,
} from './types';

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  enabled: true,
  thresholdDays: 2,
  permission: 'unknown',
  quietHours: { enabled: true, fromHour: 22, toHour: 8 },
  fridayReminder: { enabled: false, hour: 16, minute: 30 },
  anniversaryEnabled: true,
  anniversaryCalendar: 'hijri',
  hijriOffsetDays: 0,
  // On by default: a backup the user never takes is the one thing this app
  // cannot recover from.
  backupReminder: { enabled: true, everyDays: DEFAULT_BACKUP_CADENCE },
  // Off by default: a daily reminder is a promise the app keeps every day, and
  // the user turns it on deliberately.
  dailyReminder: { enabled: false, count: MIN_DAILY_COUNT },
  customLine: '',
};

export const DEFAULT_BIOMETRICS: BiometricSettings = { enabled: false, unavailable: false };

/**
 * The half of the saved state that lives in the `app_state` JSON row rather
 * than in a table. The tables carry the memorials and what hangs off them.
 */
export interface PersistedScalars {
  onboardingCompleted: boolean;
  user: UserProfile | null;
  activeMemorialId: string | null;
  /** Device-level reading history, not a property of a memorial. */
  readTotal: number;
  readById: Record<string, number>;
  dua: { index: number; rotatedAt: number };
  notifications: NotificationSettings;
  theme: ThemeName;
  /** The language the app speaks; what the user wrote is never translated. */
  language: Language;
  currency: CurrencyCode;
  biometrics: BiometricSettings;
  recentMessageIds: string[];
  lastOpenedAt: string | null;
  lastBackupAt: string | null;
  arabicDigits: boolean;
  /** Qur'an khatmas, per memorial; a small list, kept with the rest of the state. */
  khatmas: Khatma[];
  /** Hajj and Umrah performed for a memorial; a short list, like the khatmas. */
  hajjRecords: HajjRecord[];
  /** UI display preferences */
  settings: SettingsScrollState;
}

/** What a first launch has before anything is saved. */
export const DEFAULT_SCALARS: PersistedScalars = {
  onboardingCompleted: false,
  user: null,
  activeMemorialId: null,
  readTotal: 0,
  readById: {},
  dua: { index: 0, rotatedAt: 0 },
  notifications: DEFAULT_NOTIFICATIONS,
  theme: 'light',
  language: 'ar',
  currency: DEFAULT_CURRENCY,
  biometrics: DEFAULT_BIOMETRICS,
  recentMessageIds: [],
  lastOpenedAt: null,
  lastBackupAt: null,
  arabicDigits: false,
  khatmas: [],
  hajjRecords: [],
  settings: {
    showSadaqahGoals: true,
    showKhatmaCard: true,
    showHajjCard: true,
  },
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A day the app itself wrote: YYYY-MM-DD. */
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** A note is a note, not a letter; the same ceiling the backup puts on one. */
export const MAX_HAJJ_NOTES = 300;

const number = (input: unknown, fallback: number): number =>
  typeof input === 'number' && Number.isFinite(input) ? input : fallback;

const flag = (input: unknown, fallback: boolean): boolean =>
  typeof input === 'boolean' ? input : fallback;

const text = (input: unknown): string | null => (typeof input === 'string' ? input : null);

const clockHour = (input: unknown, fallback: number): number =>
  typeof input === 'number' && Number.isInteger(input) && input >= 0 && input <= 23
    ? input
    : fallback;

const clockMinute = (input: unknown, fallback: number): number =>
  typeof input === 'number' && Number.isInteger(input) && input >= 0 && input <= 59
    ? input
    : fallback;

const readCounts = (input: unknown): Record<string, number> => {
  if (!isObject(input)) return {};
  const counts: Record<string, number> = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'number' && Number.isFinite(value)) counts[key] = value;
  }
  return counts;
};

/** The khatmas a saved state carries, or none. A broken entry is dropped. */
const readKhatmas = (input: unknown): Khatma[] => {
  if (!Array.isArray(input)) return [];
  const khatmas: Khatma[] = [];
  for (const entry of input) {
    if (!isObject(entry)) continue;
    if (typeof entry.id !== 'string' || typeof entry.memorialId !== 'string') continue;
    const targetJuz = number(entry.targetJuz, 30);
    khatmas.push({
      id: entry.id,
      memorialId: entry.memorialId,
      title: typeof entry.title === 'string' ? entry.title : '',
      targetJuz: Math.min(30, Math.max(1, Math.round(targetJuz))),
      juz: Array.isArray(entry.juz)
        ? [
            ...new Set(
              entry.juz.filter((juz): juz is number => Number.isInteger(juz) && juz >= 1 && juz <= 30),
            ),
          ].sort((a, b) => a - b)
        : [],
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date(0).toISOString(),
    });
  }
  return khatmas;
};

/** The hajj and umrah records a saved state carries, or none. A broken entry is dropped. */
const readHajjRecords = (input: unknown): HajjRecord[] => {
  if (!Array.isArray(input)) return [];
  const records: HajjRecord[] = [];
  for (const entry of input) {
    if (!isObject(entry)) continue;
    if (typeof entry.id !== 'string' || typeof entry.memorialId !== 'string') continue;
    if (entry.kind !== 'hajj' && entry.kind !== 'umrah') continue;
    if (typeof entry.date !== 'string' || !DAY_PATTERN.test(entry.date)) continue;
    records.push({
      id: entry.id,
      memorialId: entry.memorialId,
      kind: entry.kind,
      date: entry.date,
      notes: typeof entry.notes === 'string' ? entry.notes.slice(0, MAX_HAJJ_NOTES) : '',
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date(0).toISOString(),
    });
  }
  return records;
};

const readUser = (input: unknown): UserProfile | null => {
  if (!isObject(input) || typeof input.name !== 'string') return null;
  return { name: input.name, gender: input.gender === 'female' ? 'female' : 'male' };
};

/**
 * A saved settings object over the defaults, group by group.
 *
 * A value the user actually chose always wins. A group that is missing, not an
 * object, or missing one of its own fields falls back to the default for just
 * that field, so a half-written object cannot leave a hole a screen can fall
 * into. The daily count is clamped on the way in, because a stored 0 or a
 * broken number would otherwise reach the scheduler.
 */
export function withNotificationDefaults(saved: unknown): NotificationSettings {
  const value: Record<string, unknown> = isObject(saved) ? saved : {};
  const quietHours: Record<string, unknown> = isObject(value.quietHours) ? value.quietHours : {};
  const fridayReminder: Record<string, unknown> = isObject(value.fridayReminder)
    ? value.fridayReminder
    : {};
  const dailyReminder: Record<string, unknown> = isObject(value.dailyReminder)
    ? value.dailyReminder
    : {};
  const backupReminder: Record<string, unknown> = isObject(value.backupReminder)
    ? value.backupReminder
    : {};

  const permission =
    value.permission === 'granted' || value.permission === 'denied' || value.permission === 'unavailable'
      ? value.permission
      : DEFAULT_NOTIFICATIONS.permission;

  return {
    enabled: flag(value.enabled, DEFAULT_NOTIFICATIONS.enabled),
    thresholdDays: number(value.thresholdDays, DEFAULT_NOTIFICATIONS.thresholdDays),
    permission,
    quietHours: {
      enabled: flag(quietHours.enabled, DEFAULT_NOTIFICATIONS.quietHours.enabled),
      fromHour: clockHour(quietHours.fromHour, DEFAULT_NOTIFICATIONS.quietHours.fromHour),
      toHour: clockHour(quietHours.toHour, DEFAULT_NOTIFICATIONS.quietHours.toHour),
    },
    fridayReminder: {
      enabled: flag(fridayReminder.enabled, DEFAULT_NOTIFICATIONS.fridayReminder.enabled),
      hour: clockHour(fridayReminder.hour, DEFAULT_NOTIFICATIONS.fridayReminder.hour),
      minute: clockMinute(fridayReminder.minute, DEFAULT_NOTIFICATIONS.fridayReminder.minute),
    },
    anniversaryEnabled: flag(value.anniversaryEnabled, DEFAULT_NOTIFICATIONS.anniversaryEnabled),
    anniversaryCalendar:
      value.anniversaryCalendar === 'gregorian' ||
      value.anniversaryCalendar === 'both' ||
      value.anniversaryCalendar === 'hijri'
        ? value.anniversaryCalendar
        : DEFAULT_NOTIFICATIONS.anniversaryCalendar,
    hijriOffsetDays:
      value.hijriOffsetDays === 1 || value.hijriOffsetDays === -1 ? value.hijriOffsetDays : 0,
    backupReminder: {
      enabled: flag(backupReminder.enabled, DEFAULT_NOTIFICATIONS.backupReminder.enabled),
      everyDays: isBackupCadence(backupReminder.everyDays)
        ? backupReminder.everyDays
        : DEFAULT_BACKUP_CADENCE,
    },
    dailyReminder: {
      enabled: flag(dailyReminder.enabled, DEFAULT_NOTIFICATIONS.dailyReminder.enabled),
      count: clampDailyCount(number(dailyReminder.count, DEFAULT_NOTIFICATIONS.dailyReminder.count)),
    },
    customLine: typeof value.customLine === 'string' ? value.customLine : DEFAULT_NOTIFICATIONS.customLine,
  };
}

/** The same repair for the lock settings, which are also one saved object. */
export function withBiometricDefaults(saved: unknown): BiometricSettings {
  const value: Record<string, unknown> = isObject(saved) ? saved : {};
  return {
    enabled: typeof value.enabled === 'boolean' ? value.enabled : DEFAULT_BIOMETRICS.enabled,
    unavailable:
      typeof value.unavailable === 'boolean' ? value.unavailable : DEFAULT_BIOMETRICS.unavailable,
  };
}

/** The repair for the UI display preferences. */
export function withSettingsDefaults(saved: unknown): SettingsScrollState {
  const value: Record<string, unknown> = isObject(saved) ? saved : {};
  return {
    showSadaqahGoals:
      typeof value.showSadaqahGoals === 'boolean' ? value.showSadaqahGoals : DEFAULT_SCALARS.settings.showSadaqahGoals,
    showKhatmaCard:
      typeof value.showKhatmaCard === 'boolean' ? value.showKhatmaCard : DEFAULT_SCALARS.settings.showKhatmaCard,
    showHajjCard:
      typeof value.showHajjCard === 'boolean' ? value.showHajjCard : DEFAULT_SCALARS.settings.showHajjCard,
  };
}

/**
 * The whole saved state over the defaults: every field named, nothing assumed.
 *
 * This is the function a rehydrated store goes through, so a device whose
 * saved row predates the backup cadence, the currency, the anniversary or the
 * digits choice opens the settings screen instead of throwing on the first
 * group it reads.
 */
export function withScalarDefaults(saved: unknown): PersistedScalars {
  const value: Record<string, unknown> = isObject(saved) ? saved : {};
  const dua: Record<string, unknown> = isObject(value.dua) ? value.dua : {};
  return {
    onboardingCompleted: flag(value.onboardingCompleted, DEFAULT_SCALARS.onboardingCompleted),
    user: readUser(value.user),
    activeMemorialId: text(value.activeMemorialId),
    readTotal: number(value.readTotal, DEFAULT_SCALARS.readTotal),
    readById: readCounts(value.readById),
    dua: {
      index: number(dua.index, DEFAULT_SCALARS.dua.index),
      rotatedAt: number(dua.rotatedAt, DEFAULT_SCALARS.dua.rotatedAt),
    },
    notifications: withNotificationDefaults(value.notifications),
    settings: withSettingsDefaults(value.settings),
    theme: value.theme === 'night' ? 'night' : DEFAULT_SCALARS.theme,
    language: value.language === 'en' ? 'en' : DEFAULT_SCALARS.language,
    currency: readCurrency(value.currency),
    biometrics: withBiometricDefaults(value.biometrics),
    recentMessageIds: Array.isArray(value.recentMessageIds)
      ? value.recentMessageIds.filter((id): id is string => typeof id === 'string').slice(0, 20)
      : [],
    lastOpenedAt: text(value.lastOpenedAt),
    lastBackupAt: text(value.lastBackupAt),
    arabicDigits: flag(value.arabicDigits, DEFAULT_SCALARS.arabicDigits),
    khatmas: readKhatmas(value.khatmas),
    hajjRecords: readHajjRecords(value.hajjRecords),
  };
}
