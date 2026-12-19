import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { createJSONStorage, persist } from 'zustand/middleware';

import {
  readMemoriesForBackup,
  readPhotosForBackup,
  writeMemoriesFromBackup,
  writePhotosFromBackup,
} from '../db/backup';
import { getDb } from '../db/index';
import { ROTATING_DUAS } from '../data/duas';
import { genderForRelationship } from '../data/relationships';
import { validateBackupPayload, type BackupPayload } from '../utils/backupSchema';
import { withToday } from '../utils/remembrance';
import { LEGACY_STORAGE_KEY, STORAGE_KEY, migrateLegacyState } from './migrate';
import {
  DEFAULT_BIOMETRICS,
  DEFAULT_NOTIFICATIONS,
  withBiometricDefaults,
  withNotificationDefaults,
} from './notificationDefaults';
import type {
  BiometricSettings,
  Letter,
  Memorial,
  Memory,
  NotificationSettings,
  SadaqahEntry,
  SadaqahKind,
  TasbihCount,
  ThemeName,
  UserProfile,
} from './types';

export const DUA_ROTATION_MS = 30 * 60 * 1000;

export interface MemorialState {
  hasHydrated: boolean;
  onboardingCompleted: boolean;
  user: UserProfile | null;
  memorials: Memorial[];
  activeMemorialId: string | null;
  tasbihByMemorial: Record<string, TasbihCount>;
  /**
   * Legacy only: the memories a pre-SQL install still has in AsyncStorage.
   * The database is the source of truth now (see src/db), and the one-time
   * import in src/db/legacy-import.ts empties this array once it has run.
   */
  memories: Memory[];
  letters: Letter[];
  sadaqah: SadaqahEntry[];
  favorites: string[];
  readTotal: number;
  readById: Record<string, number>;
  dua: { index: number; rotatedAt: number };
  notifications: NotificationSettings;
  theme: ThemeName;
  biometrics: BiometricSettings;
  recentMessageIds: string[];
  lastOpenedAt: string | null;
  /** When the user last made an encrypted backup; null until they do. */
  lastBackupAt: string | null;
  /** Show figures as ٠١٢٣ rather than 0123. Display only; nothing is stored differently. */
  arabicDigits: boolean;
  /** Memorial id -> local days (yyyy-mm-dd) on which something was done for them. */
  remembranceDays: Record<string, string[]>;

  completeOnboarding: (input: { user: UserProfile; memorial: Omit<Memorial, 'id' | 'createdAt'> }) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  addMemorial: (input: Omit<Memorial, 'id' | 'createdAt'>) => string;
  updateMemorial: (id: string, patch: Partial<Omit<Memorial, 'id'>>) => void;
  deleteMemorial: (id: string) => void;
  setActiveMemorial: (id: string) => void;
  incrementTasbih: () => void;
  resetSessionTasbih: () => void;
  addLetter: (input: { title: string; body: string }) => void;
  deleteLetter: (id: string) => void;
  addSadaqah: (input: { kind: SadaqahKind; note?: string; juz?: number; amount?: number }) => void;
  deleteSadaqah: (id: string) => void;
  toggleFavorite: (duaId: string) => void;
  markDuaRead: (duaId: string) => void;
  rotateDua: (force?: boolean) => void;
  setTheme: (theme: ThemeName) => void;
  setNotifications: (patch: Partial<NotificationSettings>) => void;
  setBiometrics: (patch: Partial<BiometricSettings>) => void;
  rememberMessage: (id: string) => void;
  noteRemembrance: () => void;
  markOpened: () => void;
  markBackupDone: () => void;
  setArabicDigits: (arabicDigits: boolean) => void;
  restoreFromBackup: (payload: unknown) => Promise<{ ok: boolean; errors: string[] }>;
  exportPayload: () => Promise<BackupPayload>;
  resetEverything: () => void;
}

const createId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

// One copy of the defaults, in `notificationDefaults`, because the same values
// are what repairs a saved object that predates a setting.
const initialNotifications = DEFAULT_NOTIFICATIONS;
const initialBiometrics = DEFAULT_BIOMETRICS;

const emptyState = {
  hasHydrated: false,
  onboardingCompleted: false,
  user: null,
  memorials: [] as Memorial[],
  activeMemorialId: null,
  tasbihByMemorial: {} as Record<string, TasbihCount>,
  memories: [] as Memory[],
  letters: [] as Letter[],
  sadaqah: [] as SadaqahEntry[],
  favorites: [] as string[],
  readTotal: 0,
  readById: {} as Record<string, number>,
  dua: { index: 0, rotatedAt: 0 },
  notifications: initialNotifications,
  theme: 'light' as ThemeName,
  biometrics: initialBiometrics,
  recentMessageIds: [] as string[],
  lastOpenedAt: null as string | null,
  lastBackupAt: null as string | null,
  arabicDigits: false,
  remembranceDays: {} as Record<string, string[]>,
};

function activeMemorialOf(state: Pick<MemorialState, 'memorials' | 'activeMemorialId'>): Memorial | null {
  const { memorials, activeMemorialId } = state;
  return memorials.find((memorial) => memorial.id === activeMemorialId) ?? memorials[0] ?? null;
}

/** Marks today as remembered for one memorial, without touching other days. */
function rememberedToday(
  state: MemorialState,
  memorialId: string,
): Record<string, string[]> {
  const current = state.remembranceDays[memorialId] ?? [];
  const next = withToday(current);
  if (next === current) return state.remembranceDays;
  return { ...state.remembranceDays, [memorialId]: next };
}

export const useMemorialStore = create<MemorialState>()(
  persist(
    (set, get) => ({
      ...emptyState,

      completeOnboarding: ({ user, memorial }) => {
        const id = createId('mem');
        set((state) => ({
          user,
          memorials: [{ ...memorial, id, createdAt: new Date().toISOString() }],
          activeMemorialId: id,
          tasbihByMemorial: { [id]: { session: 0, overall: 0 } },
          onboardingCompleted: true,
          dua: { index: 0, rotatedAt: Date.now() },
          lastOpenedAt: new Date().toISOString(),
        }));
      },

      updateUser: (patch) =>
        set((state) => (state.user ? { user: { ...state.user, ...patch } } : state)),

      addMemorial: (input) => {
        const id = createId('mem');
        set((state) => ({
          memorials: [...state.memorials, { ...input, id, createdAt: new Date().toISOString() }],
          tasbihByMemorial: { ...state.tasbihByMemorial, [id]: { session: 0, overall: 0 } },
          activeMemorialId: state.activeMemorialId ?? id,
        }));
        return id;
      },

      updateMemorial: (id, patch) =>
        set((state) => ({
          memorials: state.memorials.map((memorial) =>
            memorial.id === id ? { ...memorial, ...patch } : memorial,
          ),
        })),

      deleteMemorial: (id) =>
        set((state) => {
          const memorials = state.memorials.filter((memorial) => memorial.id !== id);
          const tasbihByMemorial = { ...state.tasbihByMemorial };
          delete tasbihByMemorial[id];
          const remembranceDays = { ...state.remembranceDays };
          delete remembranceDays[id];
          return {
            memorials,
            tasbihByMemorial,
            remembranceDays,
            memories: state.memories.filter((memory) => memory.memorialId !== id),
            letters: state.letters.filter((letter) => letter.memorialId !== id),
            sadaqah: state.sadaqah.filter((entry) => entry.memorialId !== id),
            activeMemorialId:
              state.activeMemorialId === id ? memorials[0]?.id ?? null : state.activeMemorialId,
          };
        }),

      setActiveMemorial: (id) =>
        set((state) =>
          state.memorials.some((memorial) => memorial.id === id)
            ? { activeMemorialId: id }
            : state,
        ),

      incrementTasbih: () =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          const current = state.tasbihByMemorial[memorial.id] ?? { session: 0, overall: 0 };
          return {
            tasbihByMemorial: {
              ...state.tasbihByMemorial,
              [memorial.id]: { session: current.session + 1, overall: current.overall + 1 },
            },
            remembranceDays: rememberedToday(state, memorial.id),
          };
        }),

      resetSessionTasbih: () =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          const current = state.tasbihByMemorial[memorial.id] ?? { session: 0, overall: 0 };
          return {
            tasbihByMemorial: {
              ...state.tasbihByMemorial,
              [memorial.id]: { ...current, session: 0 },
            },
          };
        }),

      addLetter: ({ title, body }) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          return {
            letters: [
              {
                id: createId('letter'),
                memorialId: memorial.id,
                title: title.trim(),
                body: body.trim(),
                createdAt: new Date().toISOString(),
              },
              ...state.letters,
            ],
            remembranceDays: rememberedToday(state, memorial.id),
          };
        }),

      deleteLetter: (id) =>
        set((state) => ({ letters: state.letters.filter((letter) => letter.id !== id) })),

      addSadaqah: ({ kind, note = '', juz, amount }) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;

          const entry: SadaqahEntry = {
            id: createId('sadaqah'),
            memorialId: memorial.id,
            kind,
            note: note.trim(),
            createdAt: new Date().toISOString(),
          };

          // Only the kind that has the detail keeps it: a juz count on a water
          // entry would be a number nothing asked for. A Qur'an entry always
          // carries at least one juz, so «أجزاء مقروءة» can actually count.
          if (kind === 'quran') {
            const count = Number.isFinite(juz) ? Math.round(juz as number) : 1;
            entry.juz = Math.min(30, Math.max(1, count));
          }
          if (kind === 'money' && Number.isFinite(amount) && (amount as number) > 0) {
            entry.amount = Math.round((amount as number) * 100) / 100;
          }

          return {
            sadaqah: [entry, ...state.sadaqah],
            remembranceDays: rememberedToday(state, memorial.id),
          };
        }),

      deleteSadaqah: (id) =>
        set((state) => ({ sadaqah: state.sadaqah.filter((entry) => entry.id !== id) })),

      toggleFavorite: (duaId) =>
        set((state) => ({
          favorites: state.favorites.includes(duaId)
            ? state.favorites.filter((id) => id !== duaId)
            : [...state.favorites, duaId],
        })),

      markDuaRead: (duaId) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          return {
            readTotal: state.readTotal + 1,
            readById: { ...state.readById, [duaId]: (state.readById[duaId] ?? 0) + 1 },
            remembranceDays: memorial
              ? rememberedToday(state, memorial.id)
              : state.remembranceDays,
          };
        }),

      rotateDua: (force = false) =>
        set((state) => {
          if (!force && Date.now() - state.dua.rotatedAt < DUA_ROTATION_MS) return state;
          return {
            dua: {
              index: (state.dua.index + 1) % ROTATING_DUAS.length,
              rotatedAt: Date.now(),
            },
          };
        }),

      setTheme: (theme) => set({ theme }),

      setNotifications: (patch) =>
        set((state) => ({
          notifications: withNotificationDefaults({ ...state.notifications, ...patch }),
        })),

      setBiometrics: (patch) =>
        set((state) => ({ biometrics: withBiometricDefaults({ ...state.biometrics, ...patch }) })),

      rememberMessage: (id) =>
        set((state) => ({
          recentMessageIds: [id, ...state.recentMessageIds.filter((seen) => seen !== id)].slice(0, 20),
        })),

      noteRemembrance: () =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          return { remembranceDays: rememberedToday(state, memorial.id) };
        }),

      markOpened: () => set({ lastOpenedAt: new Date().toISOString() }),

      markBackupDone: () => set({ lastBackupAt: new Date().toISOString() }),

      setArabicDigits: (arabicDigits) => set({ arabicDigits }),

      exportPayload: async () => {
        const state = get();
        // Memories live in SQLite now, so the file is built from the database
        // rather than from the store. Photos are still left out, as before.
        const db = await getDb();
        const memories = await readMemoriesForBackup(db);
        // The pictures travel in the same encrypted file, as far as they fit.
        const { photos } = await readPhotosForBackup(db);
        return {
          app: 'dhikra',
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          state: {
            onboardingCompleted: state.onboardingCompleted,
            user: state.user,
            memorials: state.memorials,
            activeMemorialId: state.activeMemorialId,
            tasbihByMemorial: state.tasbihByMemorial,
            memories,
            letters: state.letters,
            sadaqah: state.sadaqah,
            favorites: state.favorites,
            readTotal: state.readTotal,
            readById: state.readById,
            notifications: {
              enabled: state.notifications.enabled,
              thresholdDays: state.notifications.thresholdDays,
              permission: state.notifications.permission,
              dailyReminder: state.notifications.dailyReminder,
              customLine: state.notifications.customLine,
            },
            theme: state.theme,
            lastOpenedAt: state.lastOpenedAt,
            remembranceDays: state.remembranceDays,
            photos,
            lastBackupAt: state.lastBackupAt,
            arabicDigits: state.arabicDigits,
          },
        } as BackupPayload;
      },

      restoreFromBackup: async (payload) => {
        const result = validateBackupPayload(payload);
        if (!result.ok) return { ok: false, errors: result.errors };

        // The memories are written first: if the database refuses the file, the
        // store is left exactly as it was instead of half-restored.
        try {
          const db = await getDb();
          await writeMemoriesFromBackup(db, result.value.state.memories);
          // The photos come back with the words; a file without them restores
          // exactly as it used to.
          await writePhotosFromBackup(db, result.value.state.photos ?? []);
        } catch {
          return { ok: false, errors: ['تعذّر حفظ الذكريات في قاعدة البيانات.'] };
        }

        set({
          onboardingCompleted: result.value.state.onboardingCompleted,
          user: result.value.state.user,
          memorials: result.value.state.memorials,
          activeMemorialId: result.value.state.activeMemorialId,
          tasbihByMemorial: result.value.state.tasbihByMemorial,
          memories: [],
          letters: result.value.state.letters,
          sadaqah: result.value.state.sadaqah,
          favorites: result.value.state.favorites,
          readTotal: result.value.state.readTotal,
          readById: result.value.state.readById,
          notifications: withNotificationDefaults({
            ...get().notifications,
            ...result.value.state.notifications,
          }),
          theme: result.value.state.theme,
          lastOpenedAt: result.value.state.lastOpenedAt,
          lastBackupAt: result.value.state.lastBackupAt ?? null,
          arabicDigits: result.value.state.arabicDigits ?? false,
          remembranceDays: result.value.state.remembranceDays,
        });
        return { ok: true, errors: [] };
      },

      resetEverything: () => set({ ...emptyState, hasHydrated: true }),
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      /**
       * Zustand's default merge is one shallow spread: a saved `notifications`
       * object replaces the default one whole. A store written before the daily
       * reminder existed therefore rehydrated with no `dailyReminder` at all,
       * and the settings screen threw on `notifications.dailyReminder.count`.
       * Merging group by group keeps a setting the user never touched at its
       * default instead of deleting it.
       */
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<MemorialState>;
        return {
          ...current,
          ...saved,
          notifications: withNotificationDefaults(saved.notifications),
          biometrics: withBiometricDefaults(saved.biometrics),
          dua: { ...current.dua, ...(saved.dua ?? {}) },
          // Hydration finishes after the merge, and only then does the app draw.
          hasHydrated: current.hasHydrated,
        };
      },
      partialize: (state) => {
        const { hasHydrated, ...rest } = state;
        void hasHydrated;
        return rest;
      },
      onRehydrateStorage: () => (state) => {
        state?.markOpened();
        useMemorialStore.setState({ hasHydrated: true });
        void importLegacyState();
      },
    },
  ),
);

export function useActiveMemorial(): Memorial | null {
  return useMemorialStore((state) => activeMemorialOf(state));
}

const EMPTY_TASBIH: TasbihCount = { session: 0, overall: 0 };

export function useActiveTasbih(): TasbihCount {
  return useMemorialStore((state) => {
    const memorial = activeMemorialOf(state);
    return (memorial && state.tasbihByMemorial[memorial.id]) || EMPTY_TASBIH;
  });
}

/**
 * If this is the first launch on v2 and a v1 store exists, carry it over once
 * and leave the old key in place rather than deleting someone's history.
 */
export async function importLegacyState(): Promise<boolean> {
  const current = useMemorialStore.getState();
  if (current.memorials.length > 0) return false;

  try {
    const legacyRaw = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return false;
    const migrated = migrateLegacyState(JSON.parse(legacyRaw));
    if (!migrated) return false;

    useMemorialStore.setState({
      onboardingCompleted: migrated.onboardingCompleted,
      user: migrated.user,
      memorials: migrated.memorials,
      activeMemorialId: migrated.activeMemorialId,
      tasbihByMemorial: migrated.tasbihByMemorial,
      memories: migrated.memories,
      favorites: migrated.favorites,
      readTotal: migrated.readTotal,
      readById: migrated.readById,
      dua: migrated.dua,
      notifications: withNotificationDefaults({
        ...useMemorialStore.getState().notifications,
        ...migrated.notifications,
      }),
      lastOpenedAt: migrated.lastOpenedAt,
      remembranceDays: {},
      hasHydrated: true,
    });
    return true;
  } catch {
    return false;
  }
}

/** The relationship chips still decide the pronoun, with a manual override. */
export function genderFromRelationship(relationship: string, fallback: 'male' | 'female') {
  return genderForRelationship(relationship) ?? fallback;
}
