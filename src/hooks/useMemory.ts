/**
 * One memory, for the screen that reads it on its own.
 *
 * The list keeps its own hook (`useMemories`); this one is for a single row,
 * opened by id, so the reading screen does not have to load every memory of the
 * person just to show one.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { ensureMemoriesReady } from '../db/bootstrap';
import { getDb } from '../db/index';
import { deleteMemory, getMemory, updateMemory } from '../db/repositories';
import { removeAudioFile } from '../utils/audio';
import type { Memory } from '../store/types';

export interface UseMemoryResult {
  memory: Memory | null;
  /** False until the first read lands, so the screen never flashes "missing". */
  ready: boolean;
  error: string | null;
  update: (
    patch: Partial<
      Pick<
        Memory,
        'title' | 'body' | 'tag' | 'imageUri' | 'favorite' | 'customTags' | 'audioUri' | 'audioMs'
      >
    >,
  ) => Promise<void>;
  remove: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useMemory(id: string | null): UseMemoryResult {
  const [memory, setMemory] = useState<Memory | null>(null);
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
    if (!id) {
      if (alive.current) {
        setMemory(null);
        setReady(true);
      }
      return;
    }
    try {
      await ensureMemoriesReady();
      const row = await getMemory(await getDb(), id);
      if (!alive.current) return;
      setMemory(row);
      setError(null);
    } catch {
      if (!alive.current) return;
      setMemory(null);
      setError('تعذّر فتح الذكرى. أعد فتح التطبيق.');
    } finally {
      if (alive.current) setReady(true);
    }
  }, [id]);

  useEffect(() => {
    setReady(false);
    void load();
  }, [load]);

  const update = useCallback<UseMemoryResult['update']>(
    async (patch) => {
      if (!id) return;
      await ensureMemoriesReady();
      await updateMemory(await getDb(), id, patch);
      await load();
    },
    [id, load],
  );

  const remove = useCallback<UseMemoryResult['remove']>(async () => {
    if (!id) return;
    await ensureMemoriesReady();
    const db = await getDb();
    // The recording is a file of its own; the row is only a pointer to it.
    const existing = await getMemory(db, id);
    await deleteMemory(db, id);
    await removeAudioFile(existing?.audioUri);
    if (alive.current) setMemory(null);
  }, [id]);

  return { memory, ready, error, update, remove, refresh: load };
}
