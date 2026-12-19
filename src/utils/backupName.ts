/**
 * The names a backup file takes, and the order its bytes are written in.
 *
 * A backup is the one file the user keeps after the phone is gone, so it is
 * written the safe way round: into a temporary name, and only renamed to the
 * real one once the whole file is on disk. An interrupted export leaves a
 * `.part` file that is deleted on the next attempt, never a truncated backup
 * that looks complete.
 */
const DAY_MS = 86_400_000;

/** «12 يوم» — the digits themselves are the caller's business. */
export function formatAmountlessDate(days: number): string {
  return `${Math.max(0, Math.round(days))} يوم`;
}

/** «wesaal-backup-2026-12-19.wbk» */
export function backupFileName(now: Date): string {
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `wesaal-backup-${year}-${month}-${day}.wbk`;
}

/** The name a file is written under until it is complete. */
export function partialFileName(finalName: string): string {
  return `${finalName}.part`;
}

export const BACKUP_SUFFIX = '.wbk';

/** How many backups to keep before the oldest is removed. */
export const KEEP_AUTO_BACKUPS = 3;

/**
 * Which files to delete to keep only the newest `keep` backups.
 *
 * Only files this app named are considered, and a `.part` file is never counted
 * as a backup: it is an interrupted write, and it is always removed.
 */
export function prunePlan(fileNames: string[], keep = KEEP_AUTO_BACKUPS): string[] {
  const partials = fileNames.filter((name) => name.endsWith(`${BACKUP_SUFFIX}.part`));
  const whole = fileNames
    .filter((name) => name.endsWith(BACKUP_SUFFIX) && !name.endsWith('.part'))
    .sort();
  const surplus = whole.slice(0, Math.max(0, whole.length - keep));
  return [...partials, ...surplus];
}

/** Whether two timestamps fall on the same local day, for "one backup a day". */
export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Whole days in a span, floored at zero. */
export function wholeDays(ms: number): number {
  return Math.max(0, Math.floor(ms / DAY_MS));
}
