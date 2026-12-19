import type { SQLiteDatabase } from 'expo-sqlite';

import { SELECT_ALL_SETTINGS, SELECT_SETTING, UPSERT_SETTING } from './queries';

/** Settings are a plain key/value table, read as a partial object. */
export async function readSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(SELECT_SETTING, key);
  return row?.value ?? null;
}

export async function writeSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(UPSERT_SETTING, key, value);
}

export async function readAllSettings(db: SQLiteDatabase): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(SELECT_ALL_SETTINGS);
  const out: Record<string, string> = {};
  for (const row of rows) out[row.key] = row.value;
  return out;
}

/** The marker the one-time import writes, so it never runs twice. */
export const LEGACY_MEMORIES_MARKER = 'legacy_memories_imported';
