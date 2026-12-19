import type { SQLiteDatabase } from 'expo-sqlite';

import type { BackupPhoto } from '../utils/backupSchema';
import { planPhotoBackup, type PhotoCandidate } from '../utils/photoBackup';
import { photoMimeFromUri, photoSize, readPhotoBase64, savePhotoBase64 } from '../utils/photoFiles';
import type { Memory } from '../store/types';
import { listAllMemories, replaceAllMemories, updateMemory } from './repositories';
import { USER_TABLES } from './tables';

/**
 * The database side of the backup.
 *
 * The file's shape and its validation live in `src/utils/backupSchema.ts`, which
 * has not changed: a backup is still the same encrypted JSON a previous version
 * of the app wrote, so an old file still restores. What changed is where the
 * memories come from and go to.
 */

/**
 * Every memory, with its words and the path of its photo. The path is kept here
 * because the photo travels with the file now; `readPhotosForBackup` reads the
 * bytes that go beside it.
 */
export async function readMemoriesForBackup(db: SQLiteDatabase): Promise<Memory[]> {
  return listAllMemories(db);
}

/**
 * The photos that fit in the file, as base64 next to their memory id.
 *
 * Sizes are read first, so a photo that cannot fit is never loaded into memory:
 * on a phone with a few hundred pictures that is the difference between a
 * backup and a crash.
 */
export async function readPhotosForBackup(db: SQLiteDatabase): Promise<{
  photos: BackupPhoto[];
  skipped: number;
}> {
  const memories = await listAllMemories(db);
  const withPhotos = memories.filter((memory) => Boolean(memory.imageUri));
  const candidates: PhotoCandidate[] = [];
  const uriByMemory = new Map<string, string>();
  for (const memory of withPhotos) {
    const uri = memory.imageUri as string;
    const size = await photoSize(uri);
    if (size === null) continue;
    uriByMemory.set(memory.id, uri);
    candidates.push({ memoryId: memory.id, size });
  }

  const plan = planPhotoBackup(candidates);
  const photos: BackupPhoto[] = [];
  for (const candidate of plan.included) {
    const uri = uriByMemory.get(candidate.memoryId);
    if (!uri) continue;
    const data = await readPhotoBase64(uri);
    if (!data) continue;
    photos.push({ memoryId: candidate.memoryId, mime: photoMimeFromUri(uri), data });
  }
  return { photos, skipped: plan.skipped.length };
}

/**
 * Writes the file's photos back into the app's own folder and points each
 * memory at its new path. A memory that is not in the file is left alone.
 */
export async function writePhotosFromBackup(
  db: SQLiteDatabase,
  photos: BackupPhoto[],
): Promise<number> {
  let written = 0;
  for (const photo of photos) {
    const uri = await savePhotoBase64(photo.memoryId, photo.mime, photo.data);
    if (!uri) continue;
    await updateMemory(db, photo.memoryId, { imageUri: uri });
    written += 1;
  }
  return written;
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
