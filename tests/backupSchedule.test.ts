/**
 * When a backup is due, and how its file is named and written.
 *
 * Two things a wrong answer would cost the user: a reminder that never comes
 * (so no backup exists when the phone dies), and a file that looks like a
 * backup but is a half-written one. Both are pure arithmetic and pure naming,
 * so both are checked here without a device.
 *
 * Run with: npx tsx tests/backupSchedule.test.ts
 */
import {
  BACKUP_SUFFIX,
  backupFileName,
  partialFileName,
  prunePlan,
  sameDay,
} from '../src/utils/backupName';
import {
  BACKUP_CADENCES,
  DEFAULT_BACKUP_CADENCE,
  backupDueAt,
  backupReminderLine,
  daysSinceBackup,
  isBackupCadence,
  isBackupDue,
} from '../src/utils/backupSchedule';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const now = new Date(2026, 11, 19, 9, 0, 0);
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();

check('the default cadence is a month', DEFAULT_BACKUP_CADENCE === 30);
check('four cadences are offered', BACKUP_CADENCES.length === 4 && BACKUP_CADENCES.every((entry) => entry.label.length > 0));
check('a real cadence is accepted', isBackupCadence(7) && isBackupCadence(90));
check('a nonsense cadence is refused', !isBackupCadence(0) && !isBackupCadence('30') && !isBackupCadence(365));

check('a user who never backed up is due now', isBackupDue(now, null, 30));
check('and the due date is unknown for them', backupDueAt(null, 30) === null);
check('a backup taken today is not due', !isBackupDue(now, daysAgo(0), 30));
check('one taken 10 days ago is not due on a monthly cadence', !isBackupDue(now, daysAgo(10), 30));
check('one taken 31 days ago is due', isBackupDue(now, daysAgo(31), 30));
check('on a weekly cadence, 8 days is due', isBackupDue(now, daysAgo(8), 7));
check('and 6 days is not', !isBackupDue(now, daysAgo(6), 7));
check('a broken date counts as never backed up', isBackupDue(now, 'not-a-date', 30));

const due = backupDueAt(daysAgo(10), 30);
check('the due date is the last backup plus the cadence', due !== null && Math.round((due.getTime() - new Date(daysAgo(10)).getTime()) / 86_400_000) === 30);

check('days since a backup is counted', daysSinceBackup(now, daysAgo(5)) === 5);
check('never backed up has no day count', daysSinceBackup(now, null) === null);
check('a clock that went backwards never reads negative', daysSinceBackup(now, daysAgo(-3)) === 0);

check('the line for a missing backup asks for one today', /النهاردة/.test(backupReminderLine(null, 30)));
check('the line for an overdue backup says how long', /31 يوم/.test(backupReminderLine(31, 30)));
check('the line for a fresh one says how long is left', /29 يوم/.test(backupReminderLine(1, 30)));

check('the file is named by day', backupFileName(now) === 'wesaal-backup-2026-12-19.wbk', backupFileName(now));
check('a single-digit month and day are padded', backupFileName(new Date(2026, 0, 5)) === 'wesaal-backup-2026-01-05.wbk');
check('the temporary name marks it as unfinished', partialFileName('a.wbk') === 'a.wbk.part');

check('an interrupted write is always removed', prunePlan(['a.wbk.part']).includes('a.wbk.part'));
check('three backups are kept', prunePlan(['a.wbk', 'b.wbk', 'c.wbk']).length === 0);
check('older ones are pruned first', prunePlan(['2026-12-01.wbk', '2026-12-10.wbk', '2026-12-15.wbk', '2026-12-19.wbk'], 3).join() === '2026-12-01.wbk');
check('a partial file is not counted as a backup', prunePlan(['2026-12-01.wbk.part', '2026-12-10.wbk', '2026-12-15.wbk', '2026-12-19.wbk'], 3).join() === '2026-12-01.wbk.part');
check('files this app did not name are left alone', prunePlan(['notes.txt', 'photo.jpg']).length === 0);
check('the suffix is what a backup ends with', BACKUP_SUFFIX === '.wbk');
check('two timestamps on the same day compare equal', sameDay(new Date(2026, 11, 19, 1), new Date(2026, 11, 19, 23)));
check('and two on different days do not', !sameDay(new Date(2026, 11, 19), new Date(2026, 11, 20)));

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
