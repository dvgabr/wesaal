/**
 * The user's own state, in the database.
 *
 * Memorials, letters, givings, the tasbih counters and the remembered days used
 * to live as one blob in AsyncStorage. They are rows now, and this checks the
 * three things that matter: the migration makes the tables, a save is read back
 * exactly, and an older install's blob is imported once and never twice.
 *
 * Runs on node:sqlite with an in-memory database, against the real migrations
 * and the real state module, so there is no second copy of the schema.
 *
 * Run with: node --experimental-sqlite --import tsx tests/state.test.ts
 */
import { DatabaseSync } from 'node:sqlite';

import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '../src/db/migrate';
import { LATEST_VERSION } from '../src/db/schema';
import {
  LEGACY_STATE_MARKER,
  importLegacyAppState,
  loadAppState,
  saveAppState,
  type PersistedAppState,
} from '../src/db/state';
import { readSetting } from '../src/db/settings';
import { USER_TABLES } from '../src/db/tables';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

/** The expo-sqlite async surface, over node:sqlite. */
class TestDb {
  readonly raw: DatabaseSync;

  constructor() {
    this.raw = new DatabaseSync(':memory:');
    this.raw.exec('PRAGMA foreign_keys = ON');
  }

  async execAsync(sql: string): Promise<void> {
    this.raw.exec(sql);
  }

  async runAsync(sql: string, ...params: any[]): Promise<unknown> {
    return this.raw.prepare(sql).run(...params);
  }

  async getAllAsync(sql: string, ...params: any[]): Promise<any[]> {
    return this.raw.prepare(sql).all(...params);
  }

  async getFirstAsync(sql: string, ...params: any[]): Promise<any | null> {
    return this.raw.prepare(sql).get(...params) ?? null;
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    this.raw.exec('BEGIN');
    try {
      await task();
      this.raw.exec('COMMIT');
    } catch (error) {
      this.raw.exec('ROLLBACK');
      throw error;
    }
  }
}

const handle = (db: TestDb) => db as unknown as SQLiteDatabase;

function state(overrides: Partial<PersistedAppState> = {}): PersistedAppState {
  return {
    onboardingCompleted: true,
    user: { name: 'أحمد', gender: 'male' },
    memorials: [
      { id: 'm1', name: 'فاطمة', relationship: 'أم', gender: 'female', dateOfDeath: '2024-11-29', createdAt: '2024-12-01T10:00:00.000Z' },
      { id: 'm2', name: 'حسن', relationship: 'أب', gender: 'male', dateOfDeath: '2019-03-02', createdAt: '2024-12-02T10:00:00.000Z' },
    ],
    activeMemorialId: 'm1',
    tasbihByMemorial: { m1: { session: 3, overall: 112 }, m2: { session: 0, overall: 7 } },
    letters: [
      { id: 'l1', memorialId: 'm1', title: 'خطاب', body: 'وحشتيني.', createdAt: '2026-12-10T09:00:00.000Z' },
    ],
    sadaqah: [
      { id: 's1', memorialId: 'm1', kind: 'money', note: 'عن روحها', amount: 150, createdAt: '2026-12-10T10:00:00.000Z' },
      { id: 's2', memorialId: 'm2', kind: 'quran', note: '', juz: 2, createdAt: '2026-12-11T10:00:00.000Z' },
    ],
    sadaqahGoals: [
      { id: 'g1', memorialId: 'm1', kind: 'water', target: 3, period: 'week', createdAt: '2026-12-01T09:00:00.000Z' },
      { id: 'g2', memorialId: 'm2', kind: 'money', target: 500, period: 'month', createdAt: '2026-12-02T09:00:00.000Z' },
    ],
    duaFavorites: { m1: ['dua_1'], m2: ['dua_2', 'dua_3'] },
    readTotal: 4,
    readById: { dua_1: 2 },
    dua: { index: 3, rotatedAt: 1700000000000 },
    notifications: {
      enabled: true,
      thresholdDays: 3,
      permission: 'granted',
      quietHours: { enabled: true, fromHour: 22, toHour: 8 },
      fridayReminder: { enabled: true, hour: 16, minute: 30 },
      anniversaryEnabled: false,
      anniversaryCalendar: 'hijri',
      hijriOffsetDays: 0,
      backupReminder: { enabled: true, everyDays: 30 },
      dailyReminder: { enabled: true, count: 8 },
      customLine: 'اللهم ارحمها',
    },
    theme: 'night',
    biometrics: { enabled: true, unavailable: false },
    recentMessageIds: ['d1'],
    lastOpenedAt: '2026-12-19T08:00:00.000Z',
    lastBackupAt: '2026-12-18T08:00:00.000Z',
    arabicDigits: true,
    currency: 'EGP',
    language: 'ar',
    khatmas: [],
    hajjRecords: [
      {
        id: 'hj1',
        memorialId: 'm1',
        kind: 'hajj',
        date: '2025-05-18',
        notes: 'حجّ عنها',
        createdAt: '2026-12-10T11:00:00.000Z',
      },
    ],
    remembranceDays: { m1: ['2026-12-01', '2026-12-05'], m2: ['2026-12-03'] },
    ...overrides,
  };
}

async function run() {
  // ── the migration ────────────────────────────────────────────────────────
  const db = new TestDb();
  await migrate(handle(db));

  const tables = (await db.getAllAsync("SELECT name FROM sqlite_master WHERE type = 'table'"))
    .map((row: any) => row.name);
  for (const table of ['memorials', 'letters', 'sadaqah', 'sadaqah_goals', 'tasbih', 'remembrance_days', 'dua_favorites', 'app_state']) {
    check(`the migration creates ${table}`, tables.includes(table));
  }
  const version = (await db.getFirstAsync('PRAGMA user_version')) as { user_version: number };
  check('the file is at the latest version', version.user_version === LATEST_VERSION, String(version.user_version));
  check('nothing has been written yet', (await loadAppState(handle(db))) === null);

  // ── a save is read back whole ────────────────────────────────────────────
  const first = state();
  await saveAppState(handle(db), first);
  const loaded = await loadAppState(handle(db));
  check('a saved state loads back', loaded !== null);
  check('both memorials come back, in order', loaded?.memorials.map((m) => m.id).join(',') === 'm1,m2');
  check('the memorial keeps its fields', loaded?.memorials[0]?.relationship === 'أم' && loaded?.memorials[0]?.dateOfDeath === '2024-11-29' && loaded?.memorials[0]?.gender === 'female');
  check('the letter comes back', loaded?.letters.length === 1 && loaded?.letters[0]?.body === 'وحشتيني.');
  check('both givings come back with their own detail', loaded?.sadaqah.length === 2 && loaded?.sadaqah.some((s) => s.amount === 150) && loaded?.sadaqah.some((s) => s.juz === 2));
  check('the tasbih counters come back per memorial', loaded?.tasbihByMemorial.m1?.overall === 112 && loaded?.tasbihByMemorial.m2?.session === 0);
  check('the remembered days come back per memorial', loaded?.remembranceDays.m1?.length === 2 && loaded?.remembranceDays.m2?.[0] === '2026-12-03');
  check(
    'the hajj record comes back with its day and its notes',
    loaded?.hajjRecords.length === 1 &&
      loaded?.hajjRecords[0]?.kind === 'hajj' &&
      loaded?.hajjRecords[0]?.date === '2025-05-18' &&
      loaded?.hajjRecords[0]?.notes === 'حجّ عنها',
  );
  check('giving goals come back per memorial', loaded?.sadaqahGoals.length === 2 && loaded?.sadaqahGoals[1]?.target === 500 && loaded?.sadaqahGoals[0]?.period === 'week');
  check('each memorial keeps its own favourite duas', loaded?.duaFavorites.m1?.join() === 'dua_1' && loaded?.duaFavorites.m2?.join() === 'dua_2,dua_3');
  check('the profile and theme come back', loaded?.user?.name === 'أحمد' && loaded?.theme === 'night');
  check('the digits choice comes back', loaded?.arabicDigits === true);
  check('the notification settings come back whole', loaded?.notifications.dailyReminder.count === 8 && loaded?.notifications.quietHours.toHour === 8 && loaded?.notifications.customLine === 'اللهم ارحمها');
  check('the lock settings come back', loaded?.biometrics.enabled === true);
  check('the dua rotation comes back', loaded?.dua.index === 3 && loaded?.dua.rotatedAt === 1700000000000);
  check('the backup date comes back', loaded?.lastBackupAt === '2026-12-18T08:00:00.000Z');

  // ── a second save replaces, never duplicates ─────────────────────────────
  await saveAppState(handle(db), {
    ...first,
    memorials: first.memorials.slice(0, 1),
    letters: first.letters,
    sadaqah: first.sadaqah.filter((entry) => entry.memorialId === 'm1'),
    sadaqahGoals: first.sadaqahGoals.filter((goal) => goal.memorialId === 'm1'),
    tasbihByMemorial: { m1: first.tasbihByMemorial.m1! },
    remembranceDays: { m1: first.remembranceDays.m1! },
    // The favourites of a memorial that is gone go with it, so only m1's stay.
    duaFavorites: { m1: first.duaFavorites.m1 ?? [] },
  });
  const afterReplace = await loadAppState(handle(db));
  const memorialRows = await db.getAllAsync('SELECT id FROM memorials');
  check('saving again replaces the rows instead of adding them', memorialRows.length === 1);
  check('and the loaded state follows', afterReplace?.memorials.length === 1);

  // ── children go with their memorial ──────────────────────────────────────
  const orphanDb = new TestDb();
  await migrate(handle(orphanDb));
  await saveAppState(handle(orphanDb), state());
  await orphanDb.runAsync("DELETE FROM memorials WHERE id = 'm1'");
  const letters = await orphanDb.getAllAsync('SELECT id FROM letters');
  const givings = await orphanDb.getAllAsync('SELECT id FROM sadaqah');
  const counters = await orphanDb.getAllAsync('SELECT memorial_id FROM tasbih');
  const days = await orphanDb.getAllAsync('SELECT memorial_id FROM remembrance_days');
  const favs = await orphanDb.getAllAsync('SELECT memorial_id FROM dua_favorites');
  const goals = await orphanDb.getAllAsync('SELECT memorial_id FROM sadaqah_goals');
  check('deleting a memorial takes its letters', letters.length === 0);
  check('and its givings', givings.length === 1 && givings[0].id === 's2');
  check('and its tasbih counter', counters.length === 1 && counters[0].memorial_id === 'm2');
  check('and its remembered days', days.length === 1 && days[0].memorial_id === 'm2');
  check('and its favourite duas', favs.length === 2 && favs.every((row: any) => row.memorial_id === 'm2'));
  check('and its giving goals', goals.length === 1 && goals[0].memorial_id === 'm2');

  // ── an old global favourites list still lands ────────────────────────────
  // A row written before v3 kept one list for the whole app. It is read once
  // and given to every memorial, so no favourite the user had is lost.
  const oldDb = new TestDb();
  await migrate(handle(oldDb));
  await saveAppState(handle(oldDb), state({ duaFavorites: {} }));
  const row = (await oldDb.getFirstAsync('SELECT json FROM app_state WHERE id = 1')) as { json: string };
  const written = JSON.parse(row.json);
  written.favorites = ['dua_7', 5, 'dua_7'];
  await oldDb.runAsync('UPDATE app_state SET json = ? WHERE id = 1', JSON.stringify(written));
  const carried = await loadAppState(handle(oldDb));
  check('an old global list goes to every memorial', carried?.duaFavorites.m1?.join() === 'dua_7' && carried?.duaFavorites.m2?.join() === 'dua_7');
  check('and the old key does not travel on into the state', !Object.prototype.hasOwnProperty.call(carried, 'favorites'));
  check('and the reading history stays whole, not per memorial', carried?.readTotal === 4 && carried?.readById.dua_1 === 2);

  // ── the one-time import of an older install ──────────────────────────────
  const legacyDb = new TestDb();
  await migrate(handle(legacyDb));
  const imported = await importLegacyAppState(handle(legacyDb), state());
  check('an older install is imported', imported.imported === true);
  check('and the marker is left behind', (await readSetting(handle(legacyDb), LEGACY_STATE_MARKER)) !== null);
  const importedState = await loadAppState(handle(legacyDb));
  check('the import carries the memorials', importedState?.memorials.length === 2);
  check('and the letters and givings', importedState?.letters.length === 1 && importedState?.sadaqah.length === 2);

  const again = await importLegacyAppState(handle(legacyDb), state({ memorials: [], letters: [], sadaqah: [] }));
  check('a second launch imports nothing', again.imported === false);
  const stillThere = await loadAppState(handle(legacyDb));
  check('and the state is untouched', stillThere?.memorials.length === 2);

  // A database that already holds memorials is never overwritten, even when
  // the marker is missing (a restored file, a reinstall).
  const filledDb = new TestDb();
  await migrate(handle(filledDb));
  const oneMemorial = state();
  await saveAppState(handle(filledDb), {
    ...oneMemorial,
    memorials: [oneMemorial.memorials[0]!],
    sadaqah: oneMemorial.sadaqah.filter((entry) => entry.memorialId === 'm1'),
    sadaqahGoals: oneMemorial.sadaqahGoals.filter((goal) => goal.memorialId === 'm1'),
    tasbihByMemorial: { m1: oneMemorial.tasbihByMemorial.m1! },
    remembranceDays: { m1: oneMemorial.remembranceDays.m1! },
    duaFavorites: { m1: oneMemorial.duaFavorites.m1 ?? [] },
  });
  const refused = await importLegacyAppState(handle(filledDb), state());
  const kept = await loadAppState(handle(filledDb));
  check('an import never overwrites a database that has memorials', refused.imported === false && kept?.memorials.length === 1);

  // A launch with nothing saved still marks the import as done, so the app does
  // not look again on every start.
  const emptyDb = new TestDb();
  await migrate(handle(emptyDb));
  const nothing = await importLegacyAppState(handle(emptyDb), null);
  check('nothing to import is not an error', nothing.imported === false);
  check('and it is not looked for twice', (await readSetting(handle(emptyDb), LEGACY_STATE_MARKER)) !== null);

  // ── what a backup covers ─────────────────────────────────────────────────
  for (const table of ['memorials', 'letters', 'sadaqah', 'sadaqah_goals', 'tasbih', 'remembrance_days', 'dua_favorites', 'app_state']) {
    check(`${table} is part of the user's data`, (USER_TABLES as readonly string[]).includes(table));
  }
  check('children are listed before their parent', USER_TABLES.indexOf('letters') < USER_TABLES.indexOf('memorials'));
}

run().then(() => {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log('FAIL:', failure);
  if (failures.length > 0) process.exit(1);
});
