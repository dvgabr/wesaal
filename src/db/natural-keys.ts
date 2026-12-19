import type { Memory } from '../store/types';

/**
 * The key that identifies a memory across devices.
 *
 * A memory's `id` is generated on the phone that wrote it, so two devices can
 * hold the same memory under different ids (a restore, a reinstall, a backup
 * brought over). The natural key is what the data itself says: which memorial
 * it belongs to, when it was written, and its title.
 */
export function memoryNaturalKey(memory: Pick<Memory, 'memorialId' | 'createdAt' | 'title'>): string {
  return `${memory.memorialId}\u0000${memory.createdAt}\u0000${memory.title}`;
}

/** The same key, in the order the SQL statement binds it. */
export function memoryNaturalKeyParts(
  memory: Pick<Memory, 'memorialId' | 'createdAt' | 'title'>,
): [string, string, string] {
  return [memory.memorialId, memory.createdAt, memory.title];
}
