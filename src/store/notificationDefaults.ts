/**
 * The settings the app ships with, and the one function that repairs a saved
 * copy of them.
 *
 * The store is persisted shallowly: a saved `notifications` object replaces the
 * default object whole. So a store written before a setting existed comes back
 * missing that setting, and any screen that reads it throws on `undefined` —
 * which is exactly what a missing `dailyReminder` did to the settings screen.
 *
 * Every place a saved, restored or patched settings object enters the store goes
 * through `withNotificationDefaults`, so a missing group is filled in at the
 * boundary instead of being guarded for at each screen.
 */
import { clampDailyCount, MIN_DAILY_COUNT } from '../utils/reminderSchedule';
import { DEFAULT_BACKUP_CADENCE, isBackupCadence } from '../utils/backupSchedule';
import type { BiometricSettings, NotificationSettings } from './types';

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

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A saved settings object over the defaults, group by group.
 *
 * A value the user actually chose always wins. A group that is missing, not an
 * object, or missing one of its own fields falls back to the default for just
 * that field, so a half-written object cannot leave a hole a screen can fall
 * into. The daily count is clamped on the way in, because a stored 0 or a
 * broken number would otherwise reach the scheduler.
 */
export function withNotificationDefaults(
  saved: Partial<NotificationSettings> | null | undefined,
): NotificationSettings {
  const value: Record<string, unknown> = isObject(saved) ? saved : {};
  const quietHours: Record<string, unknown> = isObject(value.quietHours) ? value.quietHours : {};
  const fridayReminder: Record<string, unknown> = isObject(value.fridayReminder)
    ? value.fridayReminder
    : {};
  const dailyReminder: Record<string, unknown> = isObject(value.dailyReminder)
    ? value.dailyReminder
    : {};

  const number = (input: unknown, fallback: number): number =>
    typeof input === 'number' && Number.isFinite(input) ? input : fallback;
  const flag = (input: unknown, fallback: boolean): boolean =>
    typeof input === 'boolean' ? input : fallback;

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
      fromHour: number(quietHours.fromHour, DEFAULT_NOTIFICATIONS.quietHours.fromHour),
      toHour: number(quietHours.toHour, DEFAULT_NOTIFICATIONS.quietHours.toHour),
    },
    fridayReminder: {
      enabled: flag(fridayReminder.enabled, DEFAULT_NOTIFICATIONS.fridayReminder.enabled),
      hour: number(fridayReminder.hour, DEFAULT_NOTIFICATIONS.fridayReminder.hour),
      minute: number(fridayReminder.minute, DEFAULT_NOTIFICATIONS.fridayReminder.minute),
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
      enabled: isObject(value.backupReminder) ? value.backupReminder.enabled !== false : true,
      everyDays: isObject(value.backupReminder) && isBackupCadence(value.backupReminder.everyDays)
        ? value.backupReminder.everyDays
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
export function withBiometricDefaults(
  saved: Partial<BiometricSettings> | null | undefined,
): BiometricSettings {
  const value: Record<string, unknown> = isObject(saved) ? saved : {};
  return {
    enabled: typeof value.enabled === 'boolean' ? value.enabled : DEFAULT_BIOMETRICS.enabled,
    unavailable:
      typeof value.unavailable === 'boolean' ? value.unavailable : DEFAULT_BIOMETRICS.unavailable,
  };
}
