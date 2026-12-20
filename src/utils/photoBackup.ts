/**
 * The photos a memory carries, and whether a backup is overdue.
 *
 * The backup used to drop photos: the file carried the words and nothing else.
 * Photos now travel inside the same encrypted file, as base64 next to the
 * memory they belong to, so one restore brings back the picture as well as the
 * text. Two ceilings keep that honest — a phone photo is a few megabytes and
 * base64 makes it bigger, so one very large photo is left out rather than
 * producing a file no one can share, and the whole set stops at a size a
 * messaging app will still carry.
 *
 * Kept free of React Native and of the file system, so the arithmetic and the
 * wording can be tested without a device.
 */
import { translate, type Language } from '../i18n/strings';

/** One photo's bytes, before base64: about a 2 MB picture. */
export const MAX_PHOTO_BYTES = 2_000_000;

/** Every photo in one backup, before base64: about 20 MB of pictures. */
export const MAX_PHOTOS_TOTAL_BYTES = 20_000_000;

/** How long a backup stays "recent" before the app says something. */
export const BACKUP_NUDGE_DAYS = 30;

export interface PhotoCandidate {
  memoryId: string;
  size: number;
}

export interface PhotoPlan {
  /** The photos that will be embedded, in the order they were read. */
  included: PhotoCandidate[];
  /** The ones left out, so the app can say how many and not pretend. */
  skipped: PhotoCandidate[];
  totalBytes: number;
}

/**
 * Which photos fit. A photo over the single-photo ceiling is skipped; the rest
 * are taken in order until the set ceiling is reached, so a backup always
 * carries as many as it can rather than all-or-nothing.
 */
export function planPhotoBackup(candidates: PhotoCandidate[]): PhotoPlan {
  const included: PhotoCandidate[] = [];
  const skipped: PhotoCandidate[] = [];
  let totalBytes = 0;

  for (const candidate of candidates) {
    const size = Number.isFinite(candidate.size) ? Math.max(0, Math.round(candidate.size)) : 0;
    const tooBig = size > MAX_PHOTO_BYTES;
    const wouldPass = totalBytes + size > MAX_PHOTOS_TOTAL_BYTES;
    if (tooBig || wouldPass) {
      skipped.push(candidate);
      continue;
    }
    included.push(candidate);
    totalBytes += size;
  }

  return { included, skipped, totalBytes };
}

/** «7 صور في النسخة، و2 كبيرة أوي فاتت» — or nothing at all when there are none. */
export function photoPlanLine(plan: PhotoPlan): string {
  const count = plan.included.length;
  if (count === 0 && plan.skipped.length === 0) return '';
  const included = count === 1 ? 'صورة واحدة في النسخة' : count === 2 ? 'صورتان في النسخة' : `${count} صور في النسخة`;
  if (plan.skipped.length === 0) return included;
  const skipped = plan.skipped.length === 1 ? 'وصورة كبيرة أوي فاتت' : `و${plan.skipped.length} صور كبيرة أوي فاتت`;
  return count === 0 ? `${skipped.replace('و', '')}` : `${included}، ${skipped}`;
}

/** Whole days since the last backup; null when there has never been one. */
export function backupAgeDays(lastBackupAt: string | null | undefined, now: Date = new Date()): number | null {
  if (!lastBackupAt) return null;
  const then = new Date(lastBackupAt);
  if (Number.isNaN(then.getTime())) return null;
  const days = Math.floor((now.getTime() - then.getTime()) / 86_400_000);
  return days < 0 ? 0 : days;
}

/** «آخر نسخة احتياطية: النهاردة» / «إمبارح» / «قبل 12 يوم» / «لسه ما عملتش نسخة». */
export function backupAgeLabel(
  lastBackupAt: string | null | undefined,
  now: Date = new Date(),
  language: Language = 'ar',
): string {
  const days = backupAgeDays(lastBackupAt, now);
  if (days === null) return translate(language, 'backup.ageNever');
  if (days === 0) return translate(language, 'backup.ageToday');
  if (days === 1) return translate(language, 'backup.ageYesterday');
  if (days === 2) return translate(language, 'backup.ageTwo');
  if (days <= 10) return translate(language, 'backup.ageDays', { days });
  return translate(language, 'backup.ageOne', { days });
}

/**
 * Whether the app should say something. Never backed up, or a month gone by:
 * a phone that is lost takes the memories with it, and the words in the app
 * are the only copy.
 */
export function needsBackupNudge(lastBackupAt: string | null | undefined, now: Date = new Date()): boolean {
  const days = backupAgeDays(lastBackupAt, now);
  return days === null || days >= BACKUP_NUDGE_DAYS;
}

/** The one sentence the nudge says, in the app's own voice. */
export function backupNudgeLine(
  lastBackupAt: string | null | undefined,
  now: Date = new Date(),
  language: Language = 'ar',
): string {
  const days = backupAgeDays(lastBackupAt, now);
  if (days === null) return translate(language, 'backup.nudgeNever');
  if (days >= BACKUP_NUDGE_DAYS) return translate(language, 'backup.nudgeDays', { days });
  return '';
}
