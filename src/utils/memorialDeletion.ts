import { getDb } from '../db/index';
import { countMemoriesForMemorial, deleteMemoriesForMemorial } from '../db/repositories';

/**
 * The memories that belong to a memorial, for the confirmation message and for
 * the delete itself. A database that cannot be opened must never block deleting
 * a memorial from the store, so both helpers degrade to a no-op instead of
 * throwing in the middle of a user's decision.
 */
export async function countMemoriesOf(memorialId: string): Promise<number> {
  try {
    return await countMemoriesForMemorial(await getDb(), memorialId);
  } catch {
    return 0;
  }
}

export async function deleteMemoriesOf(memorialId: string): Promise<void> {
  try {
    await deleteMemoriesForMemorial(await getDb(), memorialId);
  } catch {
    // Nothing to do: the memorial itself is removed from the store, and the
    // rows stay orphaned until the database can be opened again.
  }
}
