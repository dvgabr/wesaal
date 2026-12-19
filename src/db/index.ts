import * as SQLite from 'expo-sqlite';

import { migrate } from './migrate';

/** The file the app opens. One database, no per-screen connections. */
export const DATABASE_NAME = 'wesaal.db';

let opening: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * One connection, shared by every caller.
 *
 * The first caller opens and migrates; everyone after it awaits the same
 * promise, so a screen and the startup import can never race each other into
 * two half-migrated databases. A failure clears the cache so the next caller
 * tries again instead of inheriting a rejected promise forever.
 */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!opening) {
    opening = openWithRetry().catch((error: unknown) => {
      opening = null;
      throw error;
    });
  }
  return opening;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Open, then retry a few times with a short backoff.
 *
 * On the web the database lives in the origin private file system, and during a
 * reload the previous page can still hold the handle for a moment; on a device
 * the same happens when the app is killed mid-write. Four quick attempts ride
 * that out, and a real failure still surfaces.
 */
export async function openWithRetry(attempts = 4): Promise<SQLite.SQLiteDatabase> {
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await openOnce();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await delay(80 * attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('تعذّر فتح قاعدة البيانات.');
}

async function openOnce(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  try {
    // WAL is what keeps a read from blocking the write that follows it. It is
    // an optimisation, not a correctness requirement, so a platform that
    // refuses it (some web file systems) still gets a working database.
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch {
    // Keep the default journal; nothing else changes.
  }
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrate(db);
  return db;
}
