/**
 * When a backup is due.
 *
 * A user who has never backed up is due now, not in a month: the reminder
 * exists to start the habit, and an empty history is the strongest reason for
 * one. The cadence is theirs to choose — a week, a fortnight, a month, three
 * months — and the arithmetic is here rather than in a screen so it is tested.
 */
import { formatAmountlessDate, wholeDays } from './backupName';

export type BackupCadence = 7 | 14 | 30 | 90;

export const BACKUP_CADENCES: { days: BackupCadence; label: string }[] = [
  { days: 7, label: 'كل أسبوع' },
  { days: 14, label: 'كل أسبوعين' },
  { days: 30, label: 'كل شهر' },
  { days: 90, label: 'كل ٣ شهور' },
];

export const DEFAULT_BACKUP_CADENCE: BackupCadence = 30;

const DAY_MS = 86_400_000;

export function isBackupCadence(value: unknown): value is BackupCadence {
  return value === 7 || value === 14 || value === 30 || value === 90;
}

/** The moment the next backup is due; null when there has never been one. */
export function backupDueAt(
  lastBackupAt: string | null | undefined,
  cadenceDays: number = DEFAULT_BACKUP_CADENCE,
): Date | null {
  if (!lastBackupAt) return null;
  const last = new Date(lastBackupAt);
  if (Number.isNaN(last.getTime())) return null;
  return new Date(last.getTime() + cadenceDays * DAY_MS);
}

/** True when a backup is due: never made one, or the gap has passed. */
export function isBackupDue(
  now: Date,
  lastBackupAt: string | null | undefined,
  cadenceDays: number = DEFAULT_BACKUP_CADENCE,
): boolean {
  const due = backupDueAt(lastBackupAt, cadenceDays);
  if (!due) return true;
  return due.getTime() <= now.getTime();
}

/** Whole days since the last backup, or null when there has never been one. */
export function daysSinceBackup(
  now: Date,
  lastBackupAt: string | null | undefined,
): number | null {
  if (!lastBackupAt) return null;
  const last = new Date(lastBackupAt);
  if (Number.isNaN(last.getTime())) return null;
  return wholeDays(now.getTime() - last.getTime());
}

/** What the reminder says, in the words the rest of the app uses. */
export function backupReminderLine(days: number | null, cadenceDays: number): string {
  if (days === null) return 'لسه ما عملتش نسخة احتياطية. خد نسخة النهاردة.';
  if (days >= cadenceDays) return `بقالك ${formatAmountlessDate(days)} من غير نسخة احتياطية.`;
  return `فاضل ${formatAmountlessDate(Math.max(0, cadenceDays - days))} على ميعاد النسخة.`;
}
