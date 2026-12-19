/**
 * The settings screen on a store from the first release.
 *
 * Twice now a group added after the normaliser was written crashed the settings
 * screen on a saved store: first `dailyReminder.count`, then
 * `backupReminder.everyDays`. Both were a field read straight off a saved
 * object that predated it. So this boots the store from a blob holding only
 * what the first release wrote, and then checks every field the settings
 * screen reads today — notifications and each of their groups, quiet hours,
 * the Friday time, the anniversary's calendar and day shift, the backup
 * cadence, the currency, the digits choice and the lock.
 *
 * The field list is read from the settings components themselves, so a section
 * that starts reading a new group fails this test until the normaliser covers
 * it.
 *
 * Run with: node --experimental-sqlite --import tsx tests/settingsFields.test.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '../src/db/migrate';
import { loadAppState } from '../src/db/state';
import {
  DEFAULT_BIOMETRICS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_SCALARS,
  withScalarDefaults,
} from '../src/store/defaults';
import { validateBackupPayload } from '../src/utils/backupSchema';
import { DEFAULT_BACKUP_CADENCE } from '../src/utils/backupSchedule';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

/**
 * A saved state exactly as the first release wrote one: no quiet hours, no
 * Friday time, no anniversary, no backup cadence, no daily reminder, no custom
 * line, no currency, no digits choice and no lock settings.
 */
const FIRST_RELEASE = {
  onboardingCompleted: true,
  user: { name: 'أحمد', gender: 'male' },
  memorials: [
    {
      id: 'm1',
      name: 'فاطمة',
      relationship: 'أم',
      gender: 'female',
      dateOfDeath: '2024-11-29',
      createdAt: '2024-12-01T10:00:00.000Z',
    },
  ],
  activeMemorialId: 'm1',
  tasbihByMemorial: { m1: { session: 1, overall: 9 } },
  memories: [],
  letters: [],
  sadaqah: [],
  favorites: ['c1'],
  readTotal: 3,
  readById: { c1: 2 },
  dua: { index: 2, rotatedAt: 1_700_000_000_000 },
  notifications: { enabled: true, thresholdDays: 3, permission: 'granted' },
  theme: 'light',
  lastOpenedAt: '2026-12-18T10:00:00.000Z',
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

/**
 * Every `notifications.<group>` and `notifications.<group>.<field>` the
 * settings screen reads, taken from its own source.
 */
function readsFromSettingsSources(): { group: string; field?: string }[] {
  const dir = join(process.cwd(), 'src', 'components', 'settings');
  const files = [
    ...readdirSync(dir)
      .filter((name) => name.endsWith('.tsx'))
      .map((name) => join(dir, name)),
    join(process.cwd(), 'app', 'settings.tsx'),
  ];
  const reads = new Map<string, { group: string; field?: string }>();
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/\bnotifications\.([a-zA-Z]+)(?:\.([a-zA-Z]+))?/g)) {
      const [, group = '', field = ''] = match;
      reads.set(`${group}.${field ?? ''}`, { group, field });
    }
  }
  return [...reads.values()];
}

async function run() {
  const reads = readsFromSettingsSources();
  check('the settings sources were found and read', reads.length > 8, `${reads.length} reads`);

  // ── the normaliser covers every field the saved state has ────────────────
  const booted = withScalarDefaults(FIRST_RELEASE);
  for (const key of Object.keys(DEFAULT_SCALARS)) {
    check(`${key} is filled in`, (booted as unknown as Record<string, unknown>)[key] !== undefined);
  }
  check(
    'the saved choices that did exist are kept',
    booted.notifications.thresholdDays === 3 &&
      booted.notifications.permission === 'granted' &&
      booted.readTotal === 3 &&
      booted.dua.index === 2 &&
      booted.lastOpenedAt === '2026-12-18T10:00:00.000Z',
  );
  // Every group the first release did not have comes back as the app default,
  // field by field, so a new group added to the defaults is covered here too.
  const saved = new Set(['enabled', 'thresholdDays', 'permission']);
  for (const [key, value] of Object.entries(DEFAULT_NOTIFICATIONS)) {
    if (saved.has(key)) continue;
    check(
      `notifications.${key} comes back as the default`,
      JSON.stringify((booted.notifications as unknown as Record<string, unknown>)[key]) ===
        JSON.stringify(value),
    );
  }
  check(
    'the rest of the missing settings come back as the defaults',
    JSON.stringify(booted.biometrics) === JSON.stringify(DEFAULT_BIOMETRICS) &&
      booted.currency === DEFAULT_SCALARS.currency &&
      booted.arabicDigits === DEFAULT_SCALARS.arabicDigits &&
      booted.theme === DEFAULT_SCALARS.theme,
  );
  check('the backup cadence is there', booted.notifications.backupReminder.everyDays === DEFAULT_BACKUP_CADENCE);

  // ── every field the settings screen reads is there ───────────────────────
  const groups = new Set<string>();
  for (const { group, field } of reads) {
    groups.add(group);
    const value = (booted.notifications as unknown as Record<string, unknown>)[group];
    check(`notifications.${group} is there`, value !== undefined);
    if (field) {
      check(
        `notifications.${group}.${field} is there`,
        typeof value === 'object' && value !== null && (value as Record<string, unknown>)[field] !== undefined,
      );
    }
  }
  check('every notification group is covered', groups.size >= 8, `${groups.size} groups`);

  // The rest of the settings screen reads the state directly.
  for (const key of Object.keys(DEFAULT_SCALARS)) {
    check(`state.${key} is there for the settings screen`, (booted as unknown as Record<string, unknown>)[key] !== undefined);
  }

  // ── a backup file from the first release ─────────────────────────────────
  const payload = {
    app: 'dhikra',
    schemaVersion: 1,
    exportedAt: '2026-12-18T10:00:00.000Z',
    state: FIRST_RELEASE,
  };
  const restored = validateBackupPayload(payload);
  check('a first-release backup file still validates', restored.ok, restored.ok ? '' : restored.errors.join(' | '));
  if (restored.ok) {
    for (const { group, field } of reads) {
      const value = (restored.value.state.notifications as unknown as Record<string, unknown>)[group];
      check(`a restore fills notifications.${group}`, value !== undefined);
      if (field) {
        check(
          `a restore fills notifications.${group}.${field}`,
          typeof value === 'object' && value !== null && (value as Record<string, unknown>)[field] !== undefined,
        );
      }
    }
    check('and the currency and digits come back', restored.value.state.currency === DEFAULT_SCALARS.currency && restored.value.state.arabicDigits === false);
  }

  // ── and the path that actually crashed: the row read at launch ───────────
  const db = new TestDb();
  await migrate(db as unknown as SQLiteDatabase);
  await db.runAsync(
    `INSERT INTO memorials (id, name, relationship, gender, date_of_death, created_at, position)
     VALUES ('m1', 'فاطمة', 'أم', 'female', '2024-11-29', '2024-12-01T10:00:00.000Z', 0)`,
  );
  await db.runAsync('INSERT INTO app_state (id, json) VALUES (1, ?)', JSON.stringify(FIRST_RELEASE));
  const loaded = await loadAppState(db as unknown as SQLiteDatabase);
  check('a first-release row loads', loaded !== null);
  for (const { group, field } of reads) {
    const value = (loaded?.notifications as unknown as Record<string, unknown> | undefined)?.[group];
    check(`a launched store fills notifications.${group}`, value !== undefined);
    if (field) {
      check(
        `a launched store fills notifications.${group}.${field}`,
        typeof value === 'object' && value !== null && (value as Record<string, unknown>)[field] !== undefined,
      );
    }
  }
  check(
    'the settings screen has its backup cadence after a launch',
    loaded?.notifications.backupReminder.everyDays === DEFAULT_BACKUP_CADENCE,
  );
  check(
    'and the lock, the currency and the digits',
    loaded?.biometrics.unavailable === DEFAULT_BIOMETRICS.unavailable &&
      loaded?.currency === DEFAULT_SCALARS.currency &&
      loaded?.arabicDigits === false,
  );
  check('and the old favourites list still lands on the memorial', loaded?.duaFavorites.m1?.join() === 'c1');
}

run().then(() => {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log('FAIL:', failure);
  if (failures.length > 0) process.exit(1);
});
