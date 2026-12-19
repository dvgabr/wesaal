import { useMemorialStore } from '../store/useMemorialStore';
import { getDb } from './index';
import { importLegacyMemories } from './legacy-import';

let ready: Promise<void> | null = null;

/**
 * Opens the database, migrates it, and carries the old memories across — once.
 *
 * Everything that touches memories awaits this first, so a screen can never
 * query a half-migrated file and the import can never run twice. The promise is
 * shared: the first caller does the work, the rest wait for it. A failure
 * clears the cache so the next attempt is a real retry, and the legacy copy in
 * AsyncStorage is left untouched, so nothing is lost when the database cannot
 * be opened.
 */
export function ensureMemoriesReady(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const db = await getDb();
      const legacy = useMemorialStore.getState().memories;
      const result = await importLegacyMemories(db, legacy);
      if (result.status === 'imported') {
        // The database is the source of truth from here on. The copy in the
        // store is cleared so the same memories are not imported, backed up or
        // counted twice.
        useMemorialStore.setState({ memories: [] });
      }
    })().catch((error: unknown) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

/** For tests and for "start over": forget the cached readiness. */
export function resetMemoriesBootstrap(): void {
  ready = null;
}
