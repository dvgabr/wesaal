import { addDays, addMinutes, parseISO, setHours, setMinutes, setSeconds } from 'date-fns';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  pickReminderCopy,
  reminderTitle,
  renderCustomLine,
  renderReminderCopy,
  type ReminderLanguage,
} from '../data/notificationCopy';
import type { Memorial, NotificationSettings } from '../store/types';
import { anniversaryLabel, nextAnniversaries } from './anniversary';
import { backupReminderLine, daysSinceBackup } from './backupSchedule';
import { dailyReminderTimes } from './reminderSchedule';
import type { Gender } from './text';

export const REMINDER_CHANNEL_ID = 'dhikra-reminders';
const KIND_PREFIX = 'dhikra';

/** How many inactivity reminders to leave queued ahead of the next app open. */
const QUEUED_REMINDERS = 6;

const isSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export type NotificationPermission = NotificationSettings['permission'];

export function configureNotifications(): void {
  if (!isSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureAndroidChannel(language: ReminderLanguage = 'ar'): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: language === 'en' ? 'Wesaal reminders' : 'تذكيرات وصال',
    importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    vibrationPattern: [0, 120],
    lightColor: '#C8A97E',
  });
}

export async function getPermissionState(): Promise<NotificationPermission> {
  if (!isSupported) return 'unavailable';
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return 'granted';
    return settings.canAskAgain ? 'unknown' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function requestPermission(): Promise<NotificationPermission> {
  if (!isSupported) return 'unavailable';
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return 'granted';
    if (!existing.canAskAgain) return 'denied';
    const asked = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: false },
    });
    return asked.granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function cancelInactivityReminders(): Promise<number> {
  if (!isSupported) return 0;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const ours = scheduled.filter((request) =>
      String(request.content.data?.kind ?? '').startsWith(KIND_PREFIX),
    );
    await Promise.all(
      ours.map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
    );
    return ours.length;
  } catch {
    return 0;
  }
}

export async function getScheduledReminderCount(): Promise<number> {
  if (!isSupported) return 0;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.filter((request) =>
      String(request.content.data?.kind ?? '').startsWith(KIND_PREFIX),
    ).length;
  } catch {
    return 0;
  }
}

/** Quiet hours move a late fire to the first quiet-free hour, never drop it. */
export function respectQuietHours(
  date: Date,
  quiet: NotificationSettings['quietHours'],
): Date {
  if (!quiet.enabled) return date;
  const hour = date.getHours();
  const { fromHour, toHour } = quiet;
  const insideQuiet =
    fromHour === toHour
      ? false
      : fromHour > toHour
        ? hour >= fromHour || hour < toHour
        : hour >= fromHour && hour < toHour;
  if (!insideQuiet) return date;

  const shifted = setSeconds(setMinutes(setHours(date, toHour), 5), 0);
  return shifted.getTime() <= date.getTime() ? addDays(shifted, 1) : shifted;
}

export interface SyncContext {
  userName: string;
  userGender: Gender;
  memorial: Memorial;
  settings: NotificationSettings;
  history: string[];
  /** Every memorial the user keeps; the anniversaries are queued for each. */
  memorials?: Memorial[];
  /** When the user last took a backup; absent or null when they never have. */
  lastBackupAt?: string | null;
  /** The app's language: reminders are written in it. */
  language?: ReminderLanguage;
}

export interface SyncResult {
  scheduled: number;
  permission: NotificationPermission;
  usedIds: string[];
}

function atHour(date: Date, hour: number, minute = 0): Date {
  return setSeconds(setMinutes(setHours(date, hour), minute), 0);
}

/**
 * Cancels this app's queued reminders and lays down a fresh set: the
 * inactivity sequence, the Hijri anniversary, and the user's own Friday time.
 * Returns the copy ids it used so the pool does not repeat them.
 */
export async function syncMemorialNotifications(context: SyncContext): Promise<SyncResult> {
  const language = context.language ?? 'ar';
  if (!isSupported) return { scheduled: 0, permission: 'unavailable', usedIds: [] };

  const permission = await getPermissionState();
  if (permission !== 'granted') return { scheduled: 0, permission, usedIds: [] };

  try {
    await ensureAndroidChannel();
    await cancelInactivityReminders();

    const now = new Date();
    const { settings, memorial, userName, userGender } = context;
    const history = [...context.history];
    const usedIds: string[] = [];
    let scheduled = 0;

    const queue = async (title: string, body: string, fireAt: Date, kind: string, data: Record<string, unknown>) => {
      if (fireAt.getTime() <= now.getTime()) return;
      await Notifications.scheduleNotificationAsync({
        content: { title, body, sound: false, data: { kind, ...data } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          channelId: REMINDER_CHANNEL_ID,
        },
      });
      scheduled += 1;
    };

    // Inactivity sequence.
    for (let step = 1; step <= QUEUED_REMINDERS; step += 1) {
      const days = settings.thresholdDays * step;
      const copy = pickReminderCopy(history, 'any', language);
      history.unshift(copy.id);
      usedIds.push(copy.id);
      const body = renderReminderCopy(copy, {
        language,
        userName,
        userGender,
        deceasedGender: memorial.gender,
        days,
      });
      const fireAt = respectQuietHours(atHour(addDays(now, days), 10), settings.quietHours);
      await queue(
        reminderTitle('inactivity', memorial.name, userName, language),
        body,
        fireAt,
        `${KIND_PREFIX}-inactivity`,
        { days },
      );
    }

    // The yearly anniversary, for every memorial the user keeps — not only the
    // one that happens to be open. Each is reminded in whichever calendar the
    // user chose; with «الاتنين» and the two dates landing on the same day,
    // `nextAnniversaries` returns one.
    if (settings.anniversaryEnabled) {
      for (const person of context.memorials?.length ? context.memorials : [memorial]) {
        const passing = parseISO(person.dateOfDeath);
        const anniversaries = nextAnniversaries(
          settings.anniversaryCalendar,
          passing,
          now,
          settings.hijriOffsetDays,
        );
        for (const anniversary of anniversaries) {
          if (anniversary.daysAway <= 0) continue;
          const copy = pickReminderCopy(history, 'anniversary', language);
          history.unshift(copy.id);
          usedIds.push(copy.id);
          const body = renderReminderCopy(copy, {
        language,
            userName,
            userGender,
            deceasedGender: person.gender,
            days: anniversary.daysAway,
          });
          const fireAt = respectQuietHours(atHour(anniversary.date, 10), settings.quietHours);
          await queue(
            `${reminderTitle('anniversary', person.name, userName, language)} · ${anniversaryLabel(anniversary.kind)}`,
            body,
            fireAt,
            `${KIND_PREFIX}-anniversary-${anniversary.kind}-${person.id}`,
            { hijri: anniversary.hijri, memorialId: person.id },
          );
        }
      }
    }

    // Every day, at an hour the user picked. A daily trigger is held by the OS,
    // so it keeps arriving without the app being opened — which the six queued
    // inactivity reminders cannot do once they run out.
    if (settings.dailyReminder.enabled) {
      const custom = settings.customLine.trim();
      let body: string;
      if (custom) {
        body = renderCustomLine(custom, { userName, name: memorial.name });
      } else {
        const copy = pickReminderCopy(history, 'any', language);
        history.unshift(copy.id);
        usedIds.push(copy.id);
        body = renderReminderCopy(copy, {
        language,
          userName,
          userGender,
          deceasedGender: memorial.gender,
          days: 0,
        });
      }
      // Several times a day, spread across the hours he is awake: one OS-held
      // daily trigger per time, so they keep arriving without the app opening.
      const times = dailyReminderTimes(settings.dailyReminder.count, settings.quietHours);
      for (const [index, time] of times.entries()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: reminderTitle('daily', memorial.name, userName, language),
            body,
            sound: false,
            data: { kind: `${KIND_PREFIX}-daily`, slot: index },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: time.hour,
            minute: time.minute,
            channelId: REMINDER_CHANNEL_ID,
          },
        });
        scheduled += 1;
      }
    }

    // Friday: a time the user sets themselves; the app never computes prayer times.
    if (settings.fridayReminder.enabled) {
      const nextFriday = new Date(now);
      const daysUntilFriday = (5 - nextFriday.getDay() + 7) % 7 || 7;
      const friday = addDays(nextFriday, daysUntilFriday);
      const fireAt = atHour(friday, settings.fridayReminder.hour, settings.fridayReminder.minute);
      const copy = pickReminderCopy(history, 'friday', language);
      history.unshift(copy.id);
      usedIds.push(copy.id);
      const body = renderReminderCopy(copy, {
        language,
        userName,
        userGender,
        deceasedGender: memorial.gender,
        days: daysUntilFriday,
      });
      await queue(reminderTitle('friday', memorial.name, userName, language), body, fireAt, `${KIND_PREFIX}-friday`, {});
    }

    // The backup nudge, on the cadence the user chose. It is queued like the
    // rest: a date, not a repeating trigger, because the due date moves every
    // time a backup is actually taken.
    if (settings.backupReminder.enabled) {
      const days = daysSinceBackup(now, context.lastBackupAt ?? null);
      const due =
        days === null
          ? atHour(addDays(now, 1), 10)
          : atHour(addDays(now, Math.max(0, settings.backupReminder.everyDays - days)), 10);
      await queue(
        language === 'en' ? 'Wesaal · backup' : 'وصال · نسخة احتياطية',
        backupReminderLine(days, settings.backupReminder.everyDays),
        due,
        `${KIND_PREFIX}-backup`,
        { days },
      );
    }

    return { scheduled, permission, usedIds };
  } catch {
    return { scheduled: 0, permission, usedIds: [] };
  }
}

/** Fires in a few seconds so the user can verify delivery end to end. */
export async function sendTestMemorialNotification(
  context: SyncContext,
): Promise<'scheduled' | 'denied' | 'unavailable'> {
  if (!isSupported) return 'unavailable';

  const permission = await getPermissionState();
  if (permission !== 'granted') return 'denied';
  const language = context.language ?? 'ar';

  try {
    await ensureAndroidChannel(language);
    const copy = pickReminderCopy(context.history, 'any', language);
    const body = renderReminderCopy(copy, {
        language,
        userName: context.userName,
      userGender: context.userGender,
      deceasedGender: context.memorial.gender,
      days: context.settings.thresholdDays,
    });
    await Notifications.scheduleNotificationAsync({
      content: {
        title: reminderTitle('test', context.memorial.name, context.userName, language),
        body,
        sound: false,
        data: { kind: `${KIND_PREFIX}-test` },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        repeats: false,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
    return 'scheduled';
  } catch {
    return 'unavailable';
  }
}

const PERMISSION_LABELS: Record<NotificationPermission, { ar: string; en: string }> = {
  granted: { ar: 'الإشعارات مسموحة', en: 'Notifications are allowed' },
  denied: { ar: 'الإشعارات مرفوضة من إعدادات الجهاز', en: 'Notifications are turned off in the device settings' },
  unknown: { ar: 'لم يُطلب الإذن بعد', en: 'Permission has not been asked for yet' },
  unavailable: { ar: 'الإشعارات تعمل على الموبايل فقط', en: 'Notifications work on mobile only' },
};

/** The permission line, in the app's language. */
export function permissionLabel(
  permission: NotificationPermission,
  language: ReminderLanguage = 'ar',
): string {
  return PERMISSION_LABELS[permission][language];
}

/** What the daily reminder would say right now, for the settings preview. */
export function previewDailyReminder(context: SyncContext): string {
  const language = context.language ?? 'ar';
  const custom = context.settings.customLine.trim();
  if (custom) return renderCustomLine(custom, { userName: context.userName, name: context.memorial.name });
  return renderReminderCopy(pickReminderCopy(context.history, 'any', language), {
    language,
    userName: context.userName,
    userGender: context.userGender,
    deceasedGender: context.memorial.gender,
    days: 0,
  });
}

/** Kept for callers that only need a preview line. */
export function previewReminder(context: SyncContext, days: number): string {
  const language = context.language ?? 'ar';
  const copy = pickReminderCopy(context.history, 'any', language);
  return renderReminderCopy(copy, {
        language,
    userName: context.userName,
    userGender: context.userGender,
    deceasedGender: context.memorial.gender,
    days,
  });
}

export { addMinutes };
