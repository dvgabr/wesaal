/**
 * When the daily reminders land.
 *
 * A single hour is not enough: the user chooses how many times a day, with a
 * floor of five, and the app spreads them evenly across the hours he is awake
 * instead of stacking them on one clock time. "Awake" is the complement of his
 * own quiet hours, so a reminder never lands inside them.
 *
 * The count is kept inside MIN..MAX. The floor is his: fewer than five is not
 * what he asked for. The ceiling is the app's: past twelve the gap between two
 * reminders falls under about an hour on a normal waking day, which stops
 * being a gentle nudge and starts being noise, and every daily reminder is one
 * OS-held trigger, so the ceiling also keeps the app far inside the platform's
 * pending-notification limit.
 */
import { hourLabel } from './clock';

export const MIN_DAILY_COUNT = 5;
export const MAX_DAILY_COUNT = 12;

/** The hours the user chose to keep quiet. */
export interface QuietHoursSetting {
  enabled: boolean;
  fromHour: number;
  toHour: number;
}

export interface ReminderTime {
  hour: number;
  minute: number;
}

/** A count the schedule can use: whole, and inside the floor and the ceiling. */
export function clampDailyCount(count: number): number {
  if (!Number.isFinite(count)) return MIN_DAILY_COUNT;
  return Math.min(MAX_DAILY_COUNT, Math.max(MIN_DAILY_COUNT, Math.round(count)));
}

/** The waking window in minutes from midnight; `end` may pass 1440 when it wraps. */
export function wakingWindow(quiet: QuietHoursSetting): { start: number; end: number } {
  if (!quiet.enabled) return { start: 7 * 60, end: 23 * 60 };
  const start = Math.min(23, Math.max(0, Math.round(quiet.toHour))) * 60;
  let end = Math.min(23, Math.max(0, Math.round(quiet.fromHour))) * 60;
  // Quiet hours from 22 to 8 mean awake from 8 to 22; from 1 to 6, awake from
  // 6 to 1 the next morning. The window is always the longer, awake side.
  if (end <= start) end += 24 * 60;
  if (end - start < 60) return { start: 7 * 60, end: 23 * 60 };
  return { start, end };
}

/**
 * `count` times, evenly spaced: each one sits in the middle of its own slice of
 * the waking window, so the first is not on the window's edge and the last is
 * not on its other edge. Rounded to five minutes, because a reminder at 9:37
 * reads like a machine wrote it.
 */
export function dailyReminderTimes(count: number, quiet: QuietHoursSetting): ReminderTime[] {
  const total = clampDailyCount(count);
  const { start, end } = wakingWindow(quiet);
  const span = end - start;
  const times: ReminderTime[] = [];
  const seen = new Set<number>();
  for (let index = 0; index < total; index += 1) {
    const centre = start + (span * (index + 0.5)) / total;
    const rounded = Math.round(centre / 5) * 5;
    const minuteOfDay = ((rounded % 1440) + 1440) % 1440;
    if (seen.has(minuteOfDay)) continue;
    seen.add(minuteOfDay);
    times.push({ hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 });
  }
  return times;
}

/** «8:30 م», or «9 ص» when it lands on the hour. */
export function timeLabel(hour: number, minute: number): string {
  const rounded = Math.min(59, Math.max(0, Math.round(minute)));
  if (rounded === 0) return hourLabel(hour);
  const h = ((Math.round(hour) % 24) + 24) % 24;
  const period = h < 12 ? 'ص' : 'م';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:${`${rounded}`.padStart(2, '0')} ${period}`;
}

/** The whole day as one line, in the order it will arrive. */
export function dailyTimesLine(times: ReminderTime[]): string {
  return times.map((time) => timeLabel(time.hour, time.minute)).join(' · ');
}
