/**
 * The repair that runs when saved settings come back into the store.
 *
 * A store written before a setting existed must not lose that setting: the
 * settings screen read `notifications.dailyReminder.count` on a rehydrated
 * object that had no `dailyReminder` and the whole screen crashed. These checks
 * are the shapes a real saved store can take, including the one that crashed.
 *
 * Run with: npx tsx tests/defaults.test.ts
 */
import {
  DEFAULT_BIOMETRICS,
  DEFAULT_NOTIFICATIONS,
  withBiometricDefaults,
  withNotificationDefaults,
} from '../src/store/notificationDefaults';
import { MAX_DAILY_COUNT, MIN_DAILY_COUNT } from '../src/utils/reminderSchedule';
import type { NotificationSettings } from '../src/store/types';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

// Exactly what his device had saved: every group the app had at the time, and
// no daily reminder, because the app did not have one when the store was written.
const savedBeforeDailyReminder = {
  enabled: true,
  thresholdDays: 2,
  permission: 'granted' as const,
  quietHours: { enabled: true, fromHour: 22, toHour: 8 },
  fridayReminder: { enabled: true, hour: 16, minute: 30 },
  anniversaryEnabled: true,
  customLine: '',
};

const repaired = withNotificationDefaults(savedBeforeDailyReminder);

check('a saved object with no daily reminder gets the default group', typeof repaired.dailyReminder === 'object' && repaired.dailyReminder !== null);
check('the repaired count is a real number', Number.isFinite(repaired.dailyReminder.count));
check('and it is the floor, not zero', repaired.dailyReminder.count === MIN_DAILY_COUNT);
check('the repaired reminder starts off, as a fresh install does', repaired.dailyReminder.enabled === false);
check('every setting the user had is kept', repaired.enabled === true && repaired.thresholdDays === 2 && repaired.permission === 'granted');
check('nested groups the user had are kept whole', repaired.quietHours.fromHour === 22 && repaired.fridayReminder.hour === 16 && repaired.fridayReminder.minute === 30);
check('the result carries every key a screen may read', Object.keys(repaired).length === Object.keys(DEFAULT_NOTIFICATIONS).length);

// The exact expression that threw before the fix.
const countThatThrew = () => repaired.dailyReminder.count;
check('reading the count no longer throws', (() => { try { countThatThrew(); return true; } catch { return false; } })());

const kept = withNotificationDefaults({ ...savedBeforeDailyReminder, dailyReminder: { enabled: true, count: 8 } });
check('a count the user chose is kept', kept.dailyReminder.count === 8 && kept.dailyReminder.enabled === true);

const clampedLow = withNotificationDefaults({ dailyReminder: { enabled: true, count: 0 } });
check('a stored zero is clamped up to the floor', clampedLow.dailyReminder.count === MIN_DAILY_COUNT);
const clampedHigh = withNotificationDefaults({ dailyReminder: { enabled: true, count: 5000 } });
check('a stored number beyond the ceiling is clamped down', clampedHigh.dailyReminder.count === MAX_DAILY_COUNT);
const brokenCount = withNotificationDefaults({ dailyReminder: { enabled: true, count: Number.NaN } });
check('a broken count falls back to the floor', brokenCount.dailyReminder.count === MIN_DAILY_COUNT);

const notAnObject = withNotificationDefaults({ ...savedBeforeDailyReminder, dailyReminder: 'every day' as unknown as NotificationSettings['dailyReminder'] });
check('a daily reminder that is not an object falls back to the default group', notAnObject.dailyReminder.count === MIN_DAILY_COUNT);

const partialHours = withNotificationDefaults({ quietHours: { fromHour: 21 } as unknown as NotificationSettings['quietHours'] });
check('a half-written quiet hours keeps the field it has', partialHours.quietHours.fromHour === 21);
check('and fills the one it lost', partialHours.quietHours.toHour === DEFAULT_NOTIFICATIONS.quietHours.toHour);

const badPermission = withNotificationDefaults({ permission: 'maybe' as unknown as NotificationSettings['permission'] });
check('an unknown permission reads as unknown', badPermission.permission === 'unknown');

check('nothing saved at all is the defaults', JSON.stringify(withNotificationDefaults(null)) === JSON.stringify(DEFAULT_NOTIFICATIONS));
check('undefined is the defaults too', JSON.stringify(withNotificationDefaults(undefined)) === JSON.stringify(DEFAULT_NOTIFICATIONS));
check('an empty object is the defaults', JSON.stringify(withNotificationDefaults({})) === JSON.stringify(DEFAULT_NOTIFICATIONS));

const withLine = withNotificationDefaults({ customLine: 'اللهم ارحمها' });
check('the user\u2019s own reminder line is kept', withLine.customLine === 'اللهم ارحمها');

check('the lock settings default when nothing is saved', JSON.stringify(withBiometricDefaults(undefined)) === JSON.stringify(DEFAULT_BIOMETRICS));
check('and keep what the user set', withBiometricDefaults({ enabled: true }).enabled === true && withBiometricDefaults({ enabled: true }).unavailable === false);

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
