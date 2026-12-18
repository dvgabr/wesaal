/**
 * Brings a v1 install forward without losing anything.
 *
 * v1 held one deceased profile inline and a single tasbih counter. v2 holds a
 * list of memorials, an active one, and a counter per memorial. Anything the
 * v1 file cannot express is dropped rather than guessed, and a file that is
 * not recognisably a v1 store returns null so the caller keeps its own state.
 */
import type { Gender, Memorial, Memory, MemoryTag, SadaqahKind, TasbihCount } from './types';

export const LEGACY_STORAGE_KEY = 'dhikra-store-v1';
export const STORAGE_KEY = 'memorial-app-storage-v2';

export interface MigratedState {
  onboardingCompleted: boolean;
  user: { name: string; gender: Gender } | null;
  memorials: Memorial[];
  activeMemorialId: string | null;
  tasbihByMemorial: Record<string, TasbihCount>;
  memories: Memory[];
  favorites: string[];
  readTotal: number;
  readById: Record<string, number>;
  dua: { index: number; rotatedAt: number };
  notifications: {
    enabled: boolean;
    thresholdDays: number;
    permission: 'unknown' | 'granted' | 'denied' | 'unavailable';
  };
  lastOpenedAt: string | null;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asString = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

const asNumber = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const asGender = (value: unknown): Gender => (value === 'female' ? 'female' : 'male');

const asMemoryTag = (value: unknown): MemoryTag =>
  value === 'moment' || value === 'advice' || value === 'food' || value === 'photo'
    ? value
    : 'other';

/** Accepts the wrapped `{ state, version }` shape that zustand persist writes. */
export function migrateLegacyState(legacy: unknown): MigratedState | null {
  if (!isObject(legacy)) return null;
  const state = isObject(legacy.state) ? legacy.state : legacy;
  if (!isObject(state)) return null;

  const legacyDeceased = isObject(state.deceased) ? state.deceased : null;
  const legacyUser = isObject(state.user) ? state.user : null;

  const looksLikeV1 =
    'onboardingComplete' in state || legacyDeceased !== null || legacyUser !== null;
  if (!looksLikeV1) return null;

  const memorialId = 'm_legacy_1';
  const memorials: Memorial[] = [];

  if (legacyDeceased) {
    const name = asString(legacyDeceased.name);
    const dateOfDeath = asString(legacyDeceased.dateOfDeath);
    if (name || dateOfDeath) {
      memorials.push({
        id: memorialId,
        name,
        relationship: asString(legacyDeceased.relationship),
        gender: asGender(legacyDeceased.gender),
        dateOfDeath,
        createdAt: asString(state.lastOpenedAt) || new Date().toISOString(),
      });
    }
  }

  const legacyTasbih = isObject(state.tasbih) ? state.tasbih : {};
  const tasbihByMemorial: Record<string, TasbihCount> = {};
  if (memorials.length > 0) {
    tasbihByMemorial[memorialId] = {
      session: asNumber(legacyTasbih.session),
      overall: asNumber(legacyTasbih.overall),
    };
  }

  const memories: Memory[] = Array.isArray(state.memories)
    ? state.memories.filter(isObject).map((memory, index) => ({
        id: asString(memory.id, `migrated_memory_${index}`),
        memorialId,
        title: asString(memory.title),
        body: asString(memory.body),
        createdAt: asString(memory.createdAt) || new Date().toISOString(),
        tag: asMemoryTag(memory.tag),
        imageUri: typeof memory.imageUri === 'string' ? memory.imageUri : null,
      }))
    : [];

  const legacyNotifications = isObject(state.notifications) ? state.notifications : {};
  const permission = asString(legacyNotifications.permission, 'unknown');

  return {
    onboardingCompleted: state.onboardingComplete === true,
    user: legacyUser
      ? { name: asString(legacyUser.name), gender: asGender(legacyUser.gender) }
      : null,
    memorials,
    activeMemorialId: memorials[0]?.id ?? null,
    tasbihByMemorial,
    memories,
    favorites: Array.isArray(state.favorites)
      ? state.favorites.filter((id): id is string => typeof id === 'string')
      : [],
    readTotal: asNumber(state.readTotal),
    readById: isObject(state.readById)
      ? Object.fromEntries(
          Object.entries(state.readById)
            .filter(([, value]) => typeof value === 'number')
            .map(([key, value]) => [key, asNumber(value)]),
        )
      : {},
    dua: isObject(state.dua)
      ? { index: asNumber(state.dua.index), rotatedAt: asNumber(state.dua.rotatedAt) }
      : { index: 0, rotatedAt: 0 },
    notifications: {
      enabled: legacyNotifications.enabled !== false,
      thresholdDays: asNumber(legacyNotifications.thresholdDays, 2),
      permission:
        permission === 'granted' || permission === 'denied' || permission === 'unavailable'
          ? permission
          : 'unknown',
    },
    lastOpenedAt: typeof state.lastOpenedAt === 'string' ? state.lastOpenedAt : null,
  };
}

export type { SadaqahKind };
