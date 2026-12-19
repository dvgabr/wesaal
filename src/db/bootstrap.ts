import { hydrateStore } from '../store/useMemorialStore';

let ready: Promise<void> | null = null;

/**
 * Opens the database, migrates it, and loads the user's state — once.
 *
 * Everything that touches memories awaits this first, so a screen can never
 * query a half-migrated file and the import can never run twice. Hydration
 * itself does the work (it reads the legacy copy in AsyncStorage, imports it,
 * and then loads the rows); this keeps the promise shared so a screen and the
 * root layout wait on the same one. A failure clears the cache so the next
 * attempt is a real retry, and the legacy copy is left untouched, so nothing is
 * lost when the database cannot be opened.
 */
export function ensureMemoriesReady(): Promise<void> {
  if (!ready) {
    ready = hydrateStore().catch((error: unknown) => {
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
