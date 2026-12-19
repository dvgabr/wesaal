import { useEffect, useState } from 'react';

import { getDb } from '../db/index';
import { countMemoriesForMemorial } from '../db/repositories';
import { useMemorialStore } from '../store/useMemorialStore';

/**
 * How much is written down for each memorial.
 *
 * The memories live in the database, so the dashboard cannot count them from
 * the store. This reads them once per set of memorials and keeps the counts in
 * one place, so every card on the dashboard is counted the same way.
 */
export function useMemorialStats(): Record<string, number> {
  const memorials = useMemorialStore((state) => state.memorials);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = await getDb();
        const entries = await Promise.all(
          memorials.map(
            async (memorial) =>
              [memorial.id, await countMemoriesForMemorial(db, memorial.id)] as const,
          ),
        );
        if (!cancelled) setCounts(Object.fromEntries(entries));
      } catch {
        // A dashboard count is not worth an error screen; the cards show zero.
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [memorials]);

  return counts;
}
