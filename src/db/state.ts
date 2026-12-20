import type { SQLiteDatabase } from 'expo-sqlite';

import { withScalarDefaults, type PersistedScalars } from '../store/defaults';
import type {
  Letter,
  Memorial,
  SadaqahEntry,
  SadaqahGoal,
  SadaqahKind,
  SadaqahPeriod,
  TasbihCount,
} from '../store/types';
import { readSetting, writeSetting } from './settings';

/**
 * The user's own state, stored in the database.
 *
 * Everything that used to be a blob in AsyncStorage lives here now: memorials,
 * letters, giving entries, the tasbih counters, the remembered days, and one
 * small JSON row for the rest (profile, theme, notification settings, digits,
 * backup date). The store in memory is a hydrated copy of these rows, not a
 * second source of truth.
 *
 * The two shapes are kept close to the store's so a save is a straight write
 * and a load is a straight read, with no mapping layer to drift.
 */

export const LEGACY_STATE_MARKER = 'legacy_state_imported';

export interface PersistedAppState extends PersistedScalars {
  memorials: Memorial[];
  letters: Letter[];
  sadaqah: SadaqahEntry[];
  sadaqahGoals: SadaqahGoal[];
  tasbihByMemorial: Record<string, TasbihCount>;
  remembranceDays: Record<string, string[]>;
  /** Memorial id -> the duas kept on that memorial's page. */
  duaFavorites: Record<string, string[]>;
}

const SELECT_MEMORIALS = `SELECT id, name, relationship, gender, date_of_death, created_at
  FROM memorials ORDER BY position ASC, created_at ASC`;
const INSERT_MEMORIAL = `INSERT OR REPLACE INTO memorials
  (id, name, relationship, gender, date_of_death, created_at, position)
  VALUES (?, ?, ?, ?, ?, ?, ?)`;
const SELECT_LETTERS = `SELECT id, memorial_id, title, body, created_at FROM letters
  ORDER BY created_at DESC`;
const INSERT_LETTER = `INSERT OR REPLACE INTO letters (id, memorial_id, title, body, created_at)
  VALUES (?, ?, ?, ?, ?)`;
const SELECT_SADAQAH = `SELECT id, memorial_id, kind, note, juz, amount, created_at FROM sadaqah
  ORDER BY created_at DESC`;
const INSERT_SADAQAH = `INSERT OR REPLACE INTO sadaqah
  (id, memorial_id, kind, note, juz, amount, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`;
const SELECT_GOALS = `SELECT id, memorial_id, kind, target, period, created_at
  FROM sadaqah_goals ORDER BY created_at ASC`;
const INSERT_GOAL = `INSERT OR REPLACE INTO sadaqah_goals
  (id, memorial_id, kind, target, period, created_at) VALUES (?, ?, ?, ?, ?, ?)`;
const SELECT_TASBIH = `SELECT memorial_id, session, overall FROM tasbih`;
const INSERT_TASBIH = `INSERT OR REPLACE INTO tasbih (memorial_id, session, overall)
  VALUES (?, ?, ?)`;
const SELECT_FAVORITES = `SELECT memorial_id, dua_id FROM dua_favorites
  ORDER BY memorial_id ASC, dua_id ASC`;
const INSERT_FAVORITE = `INSERT OR REPLACE INTO dua_favorites (memorial_id, dua_id)
  VALUES (?, ?)`;
const SELECT_DAYS = `SELECT memorial_id, day FROM remembrance_days`;
const INSERT_DAY = `INSERT OR REPLACE INTO remembrance_days (memorial_id, day) VALUES (?, ?)`;
const SELECT_APP_STATE = `SELECT json FROM app_state WHERE id = 1`;
const UPSERT_APP_STATE = `INSERT OR REPLACE INTO app_state (id, json) VALUES (1, ?)`;

/**
 * Everything the database holds, as one object, or null when nothing has been
 * written yet (a first launch).
 */
export async function loadAppState(db: SQLiteDatabase): Promise<PersistedAppState | null> {
  const json = await db.getFirstAsync<{ json: string }>(SELECT_APP_STATE);
  if (!json) return null;

  const stored = JSON.parse(json.json) as Record<string, unknown>;
  // A row written before favourites were per memorial still carries one list
  // here: it is read once, and the repaired object below leaves it out so it
  // never travels on into a save.
  const legacyFavorites = stored.favorites;
  const scalars = withScalarDefaults(stored);
  const memorialRows = await db.getAllAsync<{
    id: string;
    name: string;
    relationship: string | null;
    gender: string;
    date_of_death: string | null;
    created_at: string;
  }>(SELECT_MEMORIALS);
  const letterRows = await db.getAllAsync<{
    id: string;
    memorial_id: string;
    title: string;
    body: string;
    created_at: string;
  }>(SELECT_LETTERS);
  const sadaqahRows = await db.getAllAsync<{
    id: string;
    memorial_id: string;
    kind: string;
    note: string;
    juz: number | null;
    amount: number | null;
    created_at: string;
  }>(SELECT_SADAQAH);
  const goalRows = await db.getAllAsync<{
    id: string;
    memorial_id: string;
    kind: string;
    target: number;
    period: string;
    created_at: string;
  }>(SELECT_GOALS);
  const tasbihRows = await db.getAllAsync<{
    memorial_id: string;
    session: number;
    overall: number;
  }>(SELECT_TASBIH);
  const dayRows = await db.getAllAsync<{ memorial_id: string; day: string }>(SELECT_DAYS);
  const favoriteRows = await db.getAllAsync<{ memorial_id: string; dua_id: string }>(
    SELECT_FAVORITES,
  );

  const tasbihByMemorial: Record<string, TasbihCount> = {};
  for (const row of tasbihRows) {
    tasbihByMemorial[row.memorial_id] = { session: row.session, overall: row.overall };
  }
  const remembranceDays: Record<string, string[]> = {};
  for (const row of dayRows) {
    remembranceDays[row.memorial_id] = [...(remembranceDays[row.memorial_id] ?? []), row.day];
  }
  const duaFavorites: Record<string, string[]> = {};
  for (const row of favoriteRows) {
    duaFavorites[row.memorial_id] = [...(duaFavorites[row.memorial_id] ?? []), row.dua_id];
  }

  const memorials: Memorial[] = memorialRows.map((row) => ({
    id: row.id,
    name: row.name,
    relationship: row.relationship ?? '',
    gender: row.gender === 'female' ? 'female' : 'male',
    dateOfDeath: row.date_of_death ?? '',
    createdAt: row.created_at,
  }));

  // A row written before favourites were per memorial still carries one list
  // inside the JSON. It goes to every memorial once, which is exactly what the
  // app was showing then; the next save writes the rows and stops reading it.
  if (favoriteRows.length === 0 && Array.isArray(legacyFavorites)) {
    // One id per dua, whatever the old list held: the table's key would refuse
    // a repeat anyway.
    const carried = [...new Set(legacyFavorites.filter((id): id is string => typeof id === 'string'))];
    for (const memorial of memorials) {
      if (carried.length > 0) duaFavorites[memorial.id] = [...carried];
    }
  }

  return {
    ...scalars,
    memorials,
    letters: letterRows.map((row) => ({
      id: row.id,
      memorialId: row.memorial_id,
      title: row.title,
      body: row.body,
      createdAt: row.created_at,
    })),
    sadaqahGoals: goalRows.map((row) => ({
      id: row.id,
      memorialId: row.memorial_id,
      kind: row.kind as SadaqahKind,
      target: row.target,
      period: (row.period === 'month' ? 'month' : 'week') as SadaqahPeriod,
      createdAt: row.created_at,
    })),
    sadaqah: sadaqahRows.map((row) => ({
      id: row.id,
      memorialId: row.memorial_id,
      kind: row.kind as SadaqahKind,
      note: row.note,
      juz: row.juz ?? undefined,
      amount: row.amount ?? undefined,
      createdAt: row.created_at,
    })),
    tasbihByMemorial,
    remembranceDays,
    duaFavorites,
  };
}

/**
 * Writes the whole state in one transaction.
 *
 * The rows are few (memorials, letters, givings, days) and the file is local,
 * so replacing them wholesale is both simpler and safer than diffing: there is
 * no window in which half an edit is on disk, and no bookkeeping that can drift
 * from the store.
 */
export async function saveAppState(
  db: SQLiteDatabase,
  state: PersistedAppState,
): Promise<void> {
  const scalars: PersistedScalars = {
    onboardingCompleted: state.onboardingCompleted,
    user: state.user,
    activeMemorialId: state.activeMemorialId,
    readTotal: state.readTotal,
    readById: state.readById,
    dua: state.dua,
    notifications: state.notifications,
    settings: state.settings,
    theme: state.theme,
    language: state.language,
    currency: state.currency,
    biometrics: state.biometrics,
    recentMessageIds: state.recentMessageIds,
    lastOpenedAt: state.lastOpenedAt,
    lastBackupAt: state.lastBackupAt,
    arabicDigits: state.arabicDigits,
    khatmas: state.khatmas,
    hajjRecords: state.hajjRecords,
  };

  await db.withTransactionAsync(async () => {
    // Children first, then parents, so a foreign key never points at a row
    // that has already gone.
    await db.execAsync('DELETE FROM letters');
    await db.execAsync('DELETE FROM sadaqah');
    await db.execAsync('DELETE FROM sadaqah_goals');
    await db.execAsync('DELETE FROM tasbih');
    await db.execAsync('DELETE FROM remembrance_days');
    await db.execAsync('DELETE FROM dua_favorites');
    await db.execAsync('DELETE FROM memorials');

    for (const [index, memorial] of state.memorials.entries()) {
      await db.runAsync(
        INSERT_MEMORIAL,
        memorial.id,
        memorial.name,
        memorial.relationship ?? '',
        memorial.gender ?? 'male',
        memorial.dateOfDeath ?? '',
        memorial.createdAt,
        index,
      );
    }
    for (const letter of state.letters) {
      await db.runAsync(
        INSERT_LETTER,
        letter.id,
        letter.memorialId,
        letter.title,
        letter.body,
        letter.createdAt,
      );
    }
    for (const entry of state.sadaqah) {
      await db.runAsync(
        INSERT_SADAQAH,
        entry.id,
        entry.memorialId,
        entry.kind,
        entry.note,
        entry.juz ?? null,
        entry.amount ?? null,
        entry.createdAt,
      );
    }
    for (const goal of state.sadaqahGoals) {
      await db.runAsync(
        INSERT_GOAL,
        goal.id,
        goal.memorialId,
        goal.kind,
        goal.target,
        goal.period,
        goal.createdAt,
      );
    }
    for (const [memorialId, count] of Object.entries(state.tasbihByMemorial)) {
      await db.runAsync(INSERT_TASBIH, memorialId, count.session, count.overall);
    }
    for (const [memorialId, days] of Object.entries(state.remembranceDays)) {
      for (const day of days) {
        await db.runAsync(INSERT_DAY, memorialId, day);
      }
    }
    for (const [memorialId, duas] of Object.entries(state.duaFavorites)) {
      for (const duaId of duas) {
        await db.runAsync(INSERT_FAVORITE, memorialId, duaId);
      }
    }

    await db.runAsync(UPSERT_APP_STATE, JSON.stringify(scalars));
  });
}

/**
 * The one-time import of a state that used to live in AsyncStorage.
 *
 * Runs once: the marker row short-circuits every later launch. A database that
 * already holds memorials is left alone even without the marker, so a restore
 * or a reinstall can never be overwritten by a stale copy in AsyncStorage.
 */
export async function importLegacyAppState(
  db: SQLiteDatabase,
  legacy: PersistedAppState | null,
): Promise<{ imported: boolean }> {
  const marker = await readSetting(db, LEGACY_STATE_MARKER);
  if (marker) return { imported: false };
  if (legacy) {
    const existing = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM memorials',
    );
    if ((existing?.count ?? 0) === 0) {
      await saveAppState(db, legacy);
      await writeSetting(
        db,
        LEGACY_STATE_MARKER,
        JSON.stringify({ at: new Date().toISOString(), imported: true }),
      );
      return { imported: true };
    }
  }
  await writeSetting(
    db,
    LEGACY_STATE_MARKER,
    JSON.stringify({ at: new Date().toISOString(), imported: false }),
  );
  return { imported: false };
}
