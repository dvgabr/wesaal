import type { SQLiteDatabase } from 'expo-sqlite';

import type { Memory } from '../store/types';
import { importMemoriesIfAbsent } from './repositories';
import { LEGACY_MEMORIES_MARKER, readSetting, writeSetting } from './settings';

export interface LegacyImportResult {
  /** `already-imported` means the marker was there and nothing was touched. */
  status: 'already-imported' | 'imported';
  /** How many rows this run actually added. */
  inserted: number;
  /** How many memories the old store held, for the record. */
  seen: number;
}

/**
 * The one-time import of the memories that were already on the phone.
 *
 * Before this database existed, memories lived in the Zustand store, which
 * persists to AsyncStorage under `memorial-app-storage-v2`. An install that has
 * been in use for months has real memories in there, so they are carried over
 * once, on the first launch that opens the database.
 *
 * Safe to run twice, three ways:
 *  - the marker row in `settings` short-circuits every run after the first;
 *  - each insert is `INSERT OR IGNORE` on the memory's own id;
 *  - a memory that survived under a different id (a restore, a reinstall) is
 *    recognised by its natural key (memorial, time written, title) and skipped.
 *
 * So a crash between the insert and the marker costs one extra no-op pass on
 * the next launch, and never a duplicate row. An install with no memories
 * writes the marker too, so the check is a single row read from then on.
 */
export async function importLegacyMemories(
  db: SQLiteDatabase,
  legacy: Memory[],
): Promise<LegacyImportResult> {
  const marker = await readSetting(db, LEGACY_MEMORIES_MARKER);
  if (marker) return { status: 'already-imported', inserted: 0, seen: legacy.length };

  const inserted = await importMemoriesIfAbsent(db, legacy);
  await writeSetting(
    db,
    LEGACY_MEMORIES_MARKER,
    JSON.stringify({ at: new Date().toISOString(), inserted, seen: legacy.length }),
  );
  return { status: 'imported', inserted, seen: legacy.length };
}
