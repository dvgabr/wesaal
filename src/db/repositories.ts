import type { SQLiteDatabase } from 'expo-sqlite';

import type { Memory, MemoryTag } from '../store/types';
import { memoryNaturalKeyParts } from './natural-keys';
import {
  COUNT_MEMORIES_FOR_MEMORIAL,
  DELETE_ALL_MEMORIES,
  DELETE_MEMORIES_FOR_MEMORIAL,
  DELETE_MEMORY,
  INSERT_MEMORY,
  INSERT_MEMORY_IF_ABSENT,
  SELECT_ALL_MEMORIES,
  SELECT_MEMORIES_FOR_MEMORIAL,
  SELECT_MEMORIES_IN_RANGE,
  SELECT_MEMORY_BY_ID,
  SELECT_MEMORY_ID_BY_NATURAL_KEY,
  UPDATE_MEMORY,
} from './queries';

/**
 * One function per operation, raw SQL each.
 *
 * Nothing here caches: the database is the source of truth for memories, and a
 * screen that wants them asks for them.
 */

export type MemoryRow = {
  id: string;
  memorial_id: string;
  title: string;
  body: string;
  tag: string;
  image_uri: string | null;
  created_at: string;
};

const TAGS: MemoryTag[] = ['moment', 'advice', 'food', 'photo', 'other'];

/** A row becomes the shape the screens, the store and the backup already use. */
export function rowToMemory(row: MemoryRow): Memory {
  const tag = TAGS.includes(row.tag as MemoryTag) ? (row.tag as MemoryTag) : 'other';
  return {
    id: row.id,
    memorialId: row.memorial_id,
    title: row.title,
    body: row.body,
    tag,
    imageUri: row.image_uri,
    createdAt: row.created_at,
  };
}

function createMemoryId(): string {
  return `mem_item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function bindMemory(memory: Memory): [string, string, string, string, string, string | null, string] {
  return [
    memory.id,
    memory.memorialId,
    memory.title,
    memory.body,
    memory.tag,
    memory.imageUri ?? null,
    memory.createdAt,
  ];
}

export async function listMemoriesForMemorial(
  db: SQLiteDatabase,
  memorialId: string,
): Promise<Memory[]> {
  const rows = await db.getAllAsync<MemoryRow>(SELECT_MEMORIES_FOR_MEMORIAL, memorialId);
  return rows.map(rowToMemory);
}

export async function listAllMemories(db: SQLiteDatabase): Promise<Memory[]> {
  const rows = await db.getAllAsync<MemoryRow>(SELECT_ALL_MEMORIES);
  return rows.map(rowToMemory);
}

/** A closed range, newest first: `from` inclusive, `to` exclusive. */
export async function listMemoriesInRange(
  db: SQLiteDatabase,
  from: string,
  to: string,
): Promise<Memory[]> {
  const rows = await db.getAllAsync<MemoryRow>(SELECT_MEMORIES_IN_RANGE, from, to);
  return rows.map(rowToMemory);
}

export async function countMemoriesForMemorial(
  db: SQLiteDatabase,
  memorialId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(COUNT_MEMORIES_FOR_MEMORIAL, memorialId);
  return row?.count ?? 0;
}

export async function getMemory(db: SQLiteDatabase, id: string): Promise<Memory | null> {
  const row = await db.getFirstAsync<MemoryRow>(SELECT_MEMORY_BY_ID, id);
  return row ? rowToMemory(row) : null;
}

export async function addMemory(
  db: SQLiteDatabase,
  input: {
    memorialId: string;
    title: string;
    body: string;
    tag?: MemoryTag;
    imageUri?: string | null;
  },
): Promise<Memory> {
  const memory: Memory = {
    id: createMemoryId(),
    memorialId: input.memorialId,
    title: input.title.trim(),
    body: input.body.trim(),
    tag: input.tag ?? 'other',
    imageUri: input.imageUri ?? null,
    createdAt: new Date().toISOString(),
  };
  await db.runAsync(INSERT_MEMORY, ...bindMemory(memory));
  return memory;
}

export async function updateMemory(
  db: SQLiteDatabase,
  id: string,
  patch: Partial<Pick<Memory, 'title' | 'body' | 'tag' | 'imageUri'>>,
): Promise<void> {
  const current = await getMemory(db, id);
  if (!current) return;
  const next: Memory = {
    ...current,
    ...patch,
    title: patch.title !== undefined ? patch.title.trim() : current.title,
    body: patch.body !== undefined ? patch.body.trim() : current.body,
  };
  await db.runAsync(UPDATE_MEMORY, next.title, next.body, next.tag, next.imageUri ?? null, next.id);
}

export async function deleteMemory(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(DELETE_MEMORY, id);
}

export async function deleteMemoriesForMemorial(
  db: SQLiteDatabase,
  memorialId: string,
): Promise<void> {
  await db.runAsync(DELETE_MEMORIES_FOR_MEMORIAL, memorialId);
}

/**
 * Writes a list of memories over the whole table, in one transaction.
 *
 * Used by a restore, where the file is the new truth: the old rows go first so
 * the result is exactly the file, not the file merged with what was here.
 */
export async function replaceAllMemories(db: SQLiteDatabase, memories: Memory[]): Promise<number> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(DELETE_ALL_MEMORIES);
    for (const memory of memories) {
      await db.runAsync(INSERT_MEMORY, ...bindMemory(memory));
    }
  });
  return memories.length;
}

/**
 * Inserts what is not there yet and leaves what is.
 *
 * Safe to run any number of times: the primary key is the memory's own id, and
 * a memory that already exists under a different id but the same memorial,
 * time and title is recognised by its natural key and skipped. Returns how many
 * rows it actually added.
 */
export async function importMemoriesIfAbsent(
  db: SQLiteDatabase,
  memories: Memory[],
): Promise<number> {
  let added = 0;
  await db.withTransactionAsync(async () => {
    for (const memory of memories) {
      const existing = await db.getFirstAsync<{ id: string }>(
        SELECT_MEMORY_ID_BY_NATURAL_KEY,
        ...memoryNaturalKeyParts(memory),
      );
      if (existing) continue;
      await db.runAsync(INSERT_MEMORY_IF_ABSENT, ...bindMemory(memory));
      added += 1;
    }
  });
  return added;
}

/** Empties the memories table; used by "start over". */
export async function eraseAllMemories(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(DELETE_ALL_MEMORIES);
}
