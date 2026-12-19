import { useCallback, useEffect, useRef, useState } from 'react';

import { ensureMemoriesReady } from '../db/bootstrap';
import { getDb } from '../db/index';
import {
  addMemory as addMemoryRow,
  deleteMemory as deleteMemoryRow,
  listMemoriesForMemorial,
  updateMemory as updateMemoryRow,
} from '../db/repositories';
import { useMemorialStore } from '../store/useMemorialStore';
import type { Memory, MemoryTag } from '../store/types';

export interface UseMemoriesResult {
  memories: Memory[];
  /** False until the first read lands, so the screen never flashes "empty". */
  ready: boolean;
  error: string | null;
  add: (input: { title: string; body: string; tag: MemoryTag; imageUri?: string | null }) => Promise<void>;
  update: (id: string, patch: Partial<Pick<Memory, 'title' | 'body' | 'tag' | 'imageUri'>>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

/**
 * The memories of one memorial, read from the database.
 *
 * The screen keeps its shape: a list, an add, an edit and a delete. What
 * changed is underneath — the rows come from SQLite instead of the store, so a
 * memory written today survives a reinstall of the app's JSON state and can be
 * queried by date later.
 */
export function useMemories(memorialId: string | null): UseMemoriesResult {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const load = useCallback(async () => {
    if (!memorialId) {
      if (alive.current) {
        setMemories([]);
        setReady(true);
      }
      return;
    }
    try {
      await ensureMemoriesReady();
      const rows = await listMemoriesForMemorial(await getDb(), memorialId);
      if (!alive.current) return;
      setMemories(rows);
      setError(null);
    } catch {
      if (!alive.current) return;
      setMemories([]);
      setError('تعذّر فتح ذكريات هذا الجهاز. أعد فتح التطبيق.');
    } finally {
      if (alive.current) setReady(true);
    }
  }, [memorialId]);

  useEffect(() => {
    setReady(false);
    void load();
  }, [load]);

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  const add = useCallback<UseMemoriesResult['add']>(
    async (input) => {
      if (!memorialId) return;
      await ensureMemoriesReady();
      await addMemoryRow(await getDb(), { memorialId, ...input });
      // A memory written today is a day the person was remembered.
      useMemorialStore.getState().noteRemembrance();
      await load();
    },
    [memorialId, load],
  );

  const update = useCallback<UseMemoriesResult['update']>(
    async (id, patch) => {
      await ensureMemoriesReady();
      await updateMemoryRow(await getDb(), id, patch);
      await load();
    },
    [load],
  );

  const remove = useCallback<UseMemoriesResult['remove']>(
    async (id) => {
      await ensureMemoriesReady();
      await deleteMemoryRow(await getDb(), id);
      await load();
    },
    [load],
  );

  return { memories, ready, error, add, update, remove, refresh };
}
