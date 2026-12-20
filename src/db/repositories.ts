import type { SQLiteDatabase } from 'expo-sqlite';

import type { Memory, MemoryTag } from '../store/types';
import { memoryNaturalKeyParts } from './natural-keys';
import {
  COUNT_MEMORIES_FOR_MEMORIAL,
  DELETE_ALL_MEMORIES,
  DELETE_MEMORIES_FOR_MEMORIAL,
  DELETE_MEMORY,
  DELETE_MEMORY_TAGS,
  INSERT_MEMORY,
  INSERT_MEMORY_IF_ABSENT,
  INSERT_MEMORY_TAG,
  SELECT_ALL_MEMORIES,
  SELECT_ALL_MEMORY_TAGS,
  SELECT_MEMORIES_FOR_MEMORIAL,
  SELECT_MEMORIES_IN_RANGE,
  SELECT_MEMORY_BY_ID,
  SELECT_MEMORY_ID_BY_NATURAL_KEY,
  SELECT_MEMORY_TAGS_FOR_MEMORIAL,
  UPDATE_MEMORY,
  UPDATE_MEMORY_FAVORITE,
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
  favorite: number;
  audio_uri: string | null;
  audio_ms: number | null;
  created_at: string;
};

export type MemoryTagRow = { memory_id: string; tag: string };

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
    favorite: row.favorite === 1,
    customTags: [],
    audioUri: row.audio_uri,
    audioMs: row.audio_ms,
    createdAt: row.created_at,
  };
}

/**
 * The tags of a set of memories, hung on the rows they belong to.
 *
 * One read for the whole list, so a screen never asks the database once per
 * card. A memory with no tags keeps an empty list rather than no field, so a
 * screen can map over it without a guard.
 */
function attachTags(memories: Memory[], rows: MemoryTagRow[]): Memory[] {
  if (rows.length === 0) return memories;
  const byMemory = new Map<string, string[]>();
  for (const row of rows) {
    byMemory.set(row.memory_id, [...(byMemory.get(row.memory_id) ?? []), row.tag]);
  }
  return memories.map((memory) => ({
    ...memory,
    customTags: byMemory.get(memory.id) ?? [],
  }));
}

function createMemoryId(): string {
  return `mem_item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function bindMemory(
  memory: Memory,
): [string, string, string, string, string, string | null, number, string | null, number | null, string] {
  return [
    memory.id,
    memory.memorialId,
    memory.title,
    memory.body,
    memory.tag,
    memory.imageUri ?? null,
    memory.favorite ? 1 : 0,
    memory.audioUri ?? null,
    memory.audioMs ?? null,
    memory.createdAt,
  ];
}

export async function listMemoriesForMemorial(
  db: SQLiteDatabase,
  memorialId: string,
): Promise<Memory[]> {
  const rows = await db.getAllAsync<MemoryRow>(SELECT_MEMORIES_FOR_MEMORIAL, memorialId);
  const tags = await db.getAllAsync<MemoryTagRow>(SELECT_MEMORY_TAGS_FOR_MEMORIAL, memorialId);
  return attachTags(rows.map(rowToMemory), tags);
}

export async function listAllMemories(db: SQLiteDatabase): Promise<Memory[]> {
  const rows = await db.getAllAsync<MemoryRow>(SELECT_ALL_MEMORIES);
  const tags = await db.getAllAsync<MemoryTagRow>(SELECT_ALL_MEMORY_TAGS);
  return attachTags(rows.map(rowToMemory), tags);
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
  if (!row) return null;
  const tags = await db.getAllAsync<MemoryTagRow>(
    'SELECT memory_id, tag FROM memory_tags WHERE memory_id = ? ORDER BY tag ASC',
    id,
  );
  return attachTags([rowToMemory(row)], tags)[0] ?? null;
}

/** Replaces a memory's tags with exactly this list. */
export async function setMemoryTags(
  db: SQLiteDatabase,
  id: string,
  tags: string[],
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(DELETE_MEMORY_TAGS, id);
    for (const tag of tags) {
      await db.runAsync(INSERT_MEMORY_TAG, id, tag);
    }
  });
}

/** Marks one memory as a favourite, or takes the mark off. */
export async function setMemoryFavorite(
  db: SQLiteDatabase,
  id: string,
  favorite: boolean,
): Promise<void> {
  await db.runAsync(UPDATE_MEMORY_FAVORITE, favorite ? 1 : 0, id);
}

export async function addMemory(
  db: SQLiteDatabase,
  input: {
    memorialId: string;
    title: string;
    body: string;
    tag?: MemoryTag;
    imageUri?: string | null;
    favorite?: boolean;
    customTags?: string[];
    audioUri?: string | null;
    audioMs?: number | null;
  },
): Promise<Memory> {
  const memory: Memory = {
    id: createMemoryId(),
    memorialId: input.memorialId,
    title: input.title.trim(),
    body: input.body.trim(),
    tag: input.tag ?? 'other',
    imageUri: input.imageUri ?? null,
    favorite: input.favorite === true,
    customTags: input.customTags ?? [],
    audioUri: input.audioUri ?? null,
    audioMs: input.audioMs ?? null,
    createdAt: new Date().toISOString(),
  };
  await db.withTransactionAsync(async () => {
    await db.runAsync(INSERT_MEMORY, ...bindMemory(memory));
    for (const tag of memory.customTags ?? []) {
      await db.runAsync(INSERT_MEMORY_TAG, memory.id, tag);
    }
  });
  return memory;
}

export async function updateMemory(
  db: SQLiteDatabase,
  id: string,
  patch: Partial<
    Pick<
      Memory,
      'title' | 'body' | 'tag' | 'imageUri' | 'favorite' | 'customTags' | 'audioUri' | 'audioMs'
    >
  >,
): Promise<void> {
  const current = await getMemory(db, id);
  if (!current) return;
  const next: Memory = {
    ...current,
    ...patch,
    title: patch.title !== undefined ? patch.title.trim() : current.title,
    body: patch.body !== undefined ? patch.body.trim() : current.body,
  };
  await db.runAsync(
    UPDATE_MEMORY,
    next.title,
    next.body,
    next.tag,
    next.imageUri ?? null,
    next.favorite ? 1 : 0,
    next.audioUri ?? null,
    next.audioMs ?? null,
    next.id,
  );
  // The tags are their own rows: only touched when the caller sent them.
  if (patch.customTags !== undefined) await setMemoryTags(db, id, patch.customTags);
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
      for (const tag of memory.customTags ?? []) {
        await db.runAsync(INSERT_MEMORY_TAG, memory.id, tag);
      }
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
      const result = await db.runAsync(INSERT_MEMORY_IF_ABSENT, ...bindMemory(memory));
      // The tags came with the memory, so they are written with it. Without
      // this a phone that already had memories lost every tag it had typed on
      // the one-time import, and the tag filter had nothing to show.
      if (result.changes > 0) {
        for (const tag of memory.customTags ?? []) {
          await db.runAsync(INSERT_MEMORY_TAG, memory.id, tag);
        }
      }
      added += 1;
    }
  });
  return added;
}

/** Empties the memories table; used by "start over". */
export async function eraseAllMemories(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(DELETE_ALL_MEMORIES);
}
