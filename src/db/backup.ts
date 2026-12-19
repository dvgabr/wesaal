import type { SQLiteDatabase } from 'expo-sqlite';

import type { Memory } from '../store/types';
import { listAllMemories, replaceAllMemories } from './repositories';
import { USER_TABLES } from './tables';

/**
 * The database side of the backup.
 *
 * The file's shape and its validation live in `src/utils/backupSchema.ts`, which
 * has not changed: a backup is still the same encrypted JSON a previous version
 * of the app wrote, so an old file still restores. What changed is where the
 * memories come from and go to.
 */

/** Every memory, exactly as the backup file carries them (photos dropped). */
export async function readMemoriesForBackup(db: SQLiteDatabase): Promise<Memory[]> {
  const memories = await listAllMemories(db);
  return memories.map((memory) => ({ ...memory, imageUri: null }));
}

/** A restore replaces the table with the file's list, in one transaction. */
export async function writeMemoriesFromBackup(
  db: SQLiteDatabase,
  memories: Memory[],
): Promise<number> {
  return replaceAllMemories(db, memories);
}

/**
 * Empties every table the user's own data lives in, in reverse dependency
 * order, using the one list the schema declares.
 */
export async function eraseUserTables(db: SQLiteDatabase): Promise<void> {
  const ordered = [...USER_TABLES].reverse();
  await db.withTransactionAsync(async () => {
    for (const table of ordered) {
      await db.execAsync(`DELETE FROM ${table}`);
    }
  });
}
