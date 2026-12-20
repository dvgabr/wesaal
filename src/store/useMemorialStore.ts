import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';


import {
  readMemoriesForBackup,
  readPhotosForBackup,
  writeMemoriesFromBackup,
  writePhotosFromBackup,
} from '../db/backup';
import { getDb } from '../db/index';
import {
  importLegacyAppState,
  loadAppState,
  saveAppState,
  type PersistedAppState,
} from '../db/state';
import { importLegacyMemories } from '../db/legacy-import';
import { ROTATING_DUAS } from '../data/duas';
import { genderForRelationship } from '../data/relationships';
import type { Language } from '../i18n/strings';
import { DEFAULT_CURRENCY, isCurrencyCode, type CurrencyCode } from '../utils/currency';
import { validateBackupPayload, type BackupPayload } from '../utils/backupSchema';
import { withToday } from '../utils/remembrance';
import { LEGACY_STORAGE_KEY, STORAGE_KEY, migrateLegacyState } from './migrate';
import {
  DEFAULT_SCALARS,
  MAX_HAJJ_NOTES,
  withBiometricDefaults,
  withNotificationDefaults,
  withScalarDefaults,
  withSettingsDefaults,
} from './defaults';
import type {
  BiometricSettings,
  Letter,
  Memorial,
  Memory,
  NotificationSettings,
  HajjKind,
  HajjRecord,
  Khatma,
  SadaqahEntry,
  SadaqahGoal,
  SadaqahKind,
  SadaqahPeriod,
  SettingsScrollState,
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
  /** What the user means to give, per memorial; progress comes from `sadaqah`. */
  sadaqahGoals: SadaqahGoal[];
  /** Qur'an khatmas, one or more per memorial. */
  khatmas: Khatma[];
  /** Hajj and Umrah performed for a memorial, with the day and the user's notes. */
  hajjRecords: HajjRecord[];
  /**
   * Memorial id -> the duas kept on that memorial's page. A favourite belongs
   * to the person being remembered, not to the dua: the same text can be kept
   * for one and left alone for another.
   */
  duaFavorites: Record<string, string[]>;
  /** Device-level reading history, not a property of a memorial: kept whole. */
  readTotal: number;
  readById: Record<string, number>;
  dua: { index: number; rotatedAt: number };
  notifications: NotificationSettings;
  /** Which optional cards the home screen shows; one saved object, repaired on read. */
  settings: SettingsScrollState;
  theme: ThemeName;
  /** The language the app speaks; what the user wrote is never translated. */
  language: Language;
  /** The money amounts are printed in; the amounts themselves stay plain numbers. */
  currency: CurrencyCode;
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
  addSadaqahGoal: (input: { kind: SadaqahKind; target: number; period: SadaqahPeriod }) => void;
  deleteSadaqahGoal: (id: string) => void;
  addKhatma: (input: { title?: string; targetJuz?: number }) => void;
  deleteKhatma: (id: string) => void;
  /** Marks a juz read, or takes the mark off it. */
  toggleKhatmaJuz: (id: string, juz: number) => void;
  addHajjRecord: (input: { kind: HajjKind; date: string; notes?: string }) => void;
  deleteHajjRecord: (id: string) => void;
  toggleFavorite: (duaId: string) => void;
  markDuaRead: (duaId: string) => void;
  rotateDua: (force?: boolean) => void;
  setTheme: (theme: ThemeName) => void;
  setLanguage: (language: Language) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setNotifications: (patch: Partial<NotificationSettings>) => void;
  setSettings: (patch: Partial<SettingsScrollState>) => void;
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

/** The ids in a favourites list of unknown shape, and nothing else. */
function favoriteIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}

/**
 * The old global favourites list, given to every memorial once.
 *
 * Before v3 a dua was kept for the app rather than for a person, so there is no
 * record of which memorial each one belonged to. Copying the list to every
 * memorial keeps every favourite the user had; from then on each memorial
 * changes its own list, and the old one is never read again.
 */
function favoritesFor(memorials: Memorial[], legacy: string[]): Record<string, string[]> {
  if (legacy.length === 0) return {};
  const map: Record<string, string[]> = {};
  for (const memorial of memorials) map[memorial.id] = [...legacy];
  return map;
}

// Every scalar comes from the one defaults object, so a field added there is
// a field a first launch has here too.
const emptyState = {
  hasHydrated: false,
  ...DEFAULT_SCALARS,
  memorials: [] as Memorial[],
  memories: [] as Memory[],
  letters: [] as Letter[],
  sadaqah: [] as SadaqahEntry[],
  sadaqahGoals: [] as SadaqahGoal[],
  khatmas: [] as Khatma[],
  hajjRecords: [] as HajjRecord[],
  tasbihByMemorial: {} as Record<string, TasbihCount>,
  duaFavorites: {} as Record<string, string[]>,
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
          const duaFavorites = { ...state.duaFavorites };
          delete duaFavorites[id];
          return {
            memorials,
            tasbihByMemorial,
            remembranceDays,
            duaFavorites,
            memories: state.memories.filter((memory) => memory.memorialId !== id),
            letters: state.letters.filter((letter) => letter.memorialId !== id),
            sadaqah: state.sadaqah.filter((entry) => entry.memorialId !== id),
            sadaqahGoals: state.sadaqahGoals.filter((goal) => goal.memorialId !== id),
            khatmas: state.khatmas.filter((khatma) => khatma.memorialId !== id),
            hajjRecords: state.hajjRecords.filter((record) => record.memorialId !== id),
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

      addSadaqahGoal: ({ kind, target, period }) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial || !Number.isFinite(target) || target <= 0) return state;
          return {
            sadaqahGoals: [
              ...state.sadaqahGoals,
              {
                id: createId('goal'),
                memorialId: memorial.id,
                kind,
                target: Math.round(target * 100) / 100,
                period,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),

      deleteSadaqahGoal: (id) =>
        set((state) => ({ sadaqahGoals: state.sadaqahGoals.filter((goal) => goal.id !== id) })),

      addKhatma: ({ title = '', targetJuz = 30 }) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          return {
            khatmas: [
              ...state.khatmas,
              {
                id: createId('khatma'),
                memorialId: memorial.id,
                title: title.trim(),
                targetJuz: Math.min(30, Math.max(1, Math.round(targetJuz))),
                juz: [],
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),

      deleteKhatma: (id) =>
        set((state) => ({ khatmas: state.khatmas.filter((khatma) => khatma.id !== id) })),

      toggleKhatmaJuz: (id, juz) =>
        set((state) => ({
          khatmas: state.khatmas.map((khatma) => {
            if (khatma.id !== id) return khatma;
            if (juz < 1 || juz > khatma.targetJuz) return khatma;
            const next = khatma.juz.includes(juz)
              ? khatma.juz.filter((done) => done !== juz)
              : [...khatma.juz, juz].sort((a, b) => a - b);
            return { ...khatma, juz: next };
          }),
        })),

      addHajjRecord: ({ kind, date, notes = '' }) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          return {
            hajjRecords: [
              ...state.hajjRecords,
              {
                id: createId('hajj'),
                memorialId: memorial.id,
                kind,
                date,
                notes: notes.trim().slice(0, MAX_HAJJ_NOTES),
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),

      deleteHajjRecord: (id) =>
        set((state) => ({ hajjRecords: state.hajjRecords.filter((record) => record.id !== id) })),

      toggleFavorite: (duaId) =>
        set((state) => {
          const memorial = activeMemorialOf(state);
          if (!memorial) return state;
          const current = state.duaFavorites[memorial.id] ?? [];
          const next = current.includes(duaId)
            ? current.filter((id) => id !== duaId)
            : [...current, duaId];
          return { duaFavorites: { ...state.duaFavorites, [memorial.id]: next } };
        }),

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

      setLanguage: (language) => set({ language }),

      setNotifications: (patch) =>
        set((state) => ({
          notifications: withNotificationDefaults({ ...state.notifications, ...patch }),
        })),

      setSettings: (patch) =>
        set((state) => ({
          settings: withSettingsDefaults({ ...state.settings, ...patch }),
        })),

      setCurrency: (currency) => set({ currency: isCurrencyCode(currency) ? currency : DEFAULT_CURRENCY }),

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
            sadaqahGoals: state.sadaqahGoals,
            khatmas: state.khatmas,
            hajjRecords: state.hajjRecords,
            duaFavorites: state.duaFavorites,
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
            language: state.language,
            lastOpenedAt: state.lastOpenedAt,
            remembranceDays: state.remembranceDays,
            photos,
            lastBackupAt: state.lastBackupAt,
            arabicDigits: state.arabicDigits,
            currency: state.currency,
          },
        } as BackupPayload;
      },

      restoreFromBackup: async (payload) => {
        const result = validateBackupPayload(payload, get().language);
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

        // The file has already been validated; this fills in any group it
        // predates, so the screens get the same complete object they get from
        // a normal launch.
        const restored = withScalarDefaults(result.value.state);
        set({
          onboardingCompleted: restored.onboardingCompleted,
          user: restored.user,
          memorials: result.value.state.memorials,
          activeMemorialId: result.value.state.activeMemorialId,
          tasbihByMemorial: result.value.state.tasbihByMemorial,
          memories: [],
          letters: result.value.state.letters,
          sadaqah: result.value.state.sadaqah,
          sadaqahGoals: result.value.state.sadaqahGoals,
          khatmas: restored.khatmas,
          hajjRecords: restored.hajjRecords,
          duaFavorites: result.value.state.duaFavorites,
          readTotal: restored.readTotal,
          readById: restored.readById,
          notifications: withNotificationDefaults({
            ...get().notifications,
            ...result.value.state.notifications,
          }),
          theme: restored.theme,
          language: restored.language,
          lastOpenedAt: restored.lastOpenedAt,
          lastBackupAt: restored.lastBackupAt,
          arabicDigits: restored.arabicDigits,
          currency: restored.currency,
          remembranceDays: result.value.state.remembranceDays,
        });
        // A restore is the one write that must not wait for the debounce: the
        // file it came from is about to stop being the copy that matters.
        await flushAppState().catch(() => undefined);
        return { ok: true, errors: [] };
      },

      resetEverything: () => set({ ...emptyState, hasHydrated: true }),
  }),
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

const NO_FAVORITES: string[] = [];

/** The duas kept on the open memorial's page. */
export function useDuaFavorites(): string[] {
  return useMemorialStore((state) => {
    const memorial = activeMemorialOf(state);
    return (memorial && state.duaFavorites[memorial.id]) || NO_FAVORITES;
  });
}

/** How many duas are kept across every memorial, for the settings summary. */
export function useTotalFavorites(): number {
  return useMemorialStore((state) => {
    let total = 0;
    for (const memorial of state.memorials) {
      total += state.duaFavorites[memorial.id]?.length ?? 0;
    }
    return total;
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
      duaFavorites: favoritesFor(migrated.memorials, migrated.favorites),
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

/* ── Persistence: the database is the source of truth ──────────────────────
 *
 * The store used to persist itself to AsyncStorage as one blob. It now keeps
 * nothing on disk: `hydrateStore` loads the rows once at launch, and every
 * change is written back to the same SQLite tables the memories already use.
 * The state in memory is a copy that screens read, never a second source.
 */

/** The part of the store the database holds, and nothing else. */
function snapshotOf(state: MemorialState): PersistedAppState {
  return {
    onboardingCompleted: state.onboardingCompleted,
    user: state.user,
    memorials: state.memorials,
    activeMemorialId: state.activeMemorialId,
    tasbihByMemorial: state.tasbihByMemorial,
    letters: state.letters,
    sadaqah: state.sadaqah,
    sadaqahGoals: state.sadaqahGoals,
    khatmas: state.khatmas,
    hajjRecords: state.hajjRecords,
    duaFavorites: state.duaFavorites,
    readTotal: state.readTotal,
    readById: state.readById,
    dua: state.dua,
    notifications: state.notifications,
    settings: state.settings,
    theme: state.theme,
    language: state.language,
    currency: state.currency,
    biometrics: state.biometrics,
    recentMessageIds: state.recentMessageIds,
    lastOpenedAt: state.lastOpenedAt,
    lastBackupAt: state.lastBackupAt,
    arabicDigits: state.arabicDigits,
    remembranceDays: state.remembranceDays,
  };
}

/**
 * Reads what an older install left in AsyncStorage, for the one-time import.
 *
 * The v2 blob is read as it was written; a v1 blob is converted by
 * `migrateLegacyState` first. Both are only ever read, never deleted: if the
 * import goes wrong the original is still there.
 */
async function readLegacySnapshot(): Promise<{
  state: PersistedAppState;
  memories: Memory[];
} | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        state?: Partial<PersistedAppState> & { memories?: Memory[]; favorites?: unknown };
      };
      const saved = parsed?.state;
      if (!saved) return null;
      // `favorites` is what the blob held before favourites were per memorial.
      const { memories, favorites, ...rest } = saved;
      return {
        // A saved blob can predate any setting; the one normaliser fills in
        // every group it is missing, so the imported state is complete.
        state: {
          ...withScalarDefaults(rest),
          memorials: rest.memorials ?? [],
          letters: rest.letters ?? [],
          sadaqah: rest.sadaqah ?? [],
          sadaqahGoals: rest.sadaqahGoals ?? [],
          khatmas: withScalarDefaults(rest).khatmas,
          hajjRecords: withScalarDefaults(rest).hajjRecords,
          tasbihByMemorial: rest.tasbihByMemorial ?? {},
          remembranceDays: rest.remembranceDays ?? {},
          duaFavorites:
            rest.duaFavorites ?? favoritesFor(rest.memorials ?? [], favoriteIds(favorites)),
        },
        memories: memories ?? [],
      };
    }

    const legacyRaw = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return null;
    const migrated = migrateLegacyState(JSON.parse(legacyRaw));
    if (!migrated) return null;
    return {
      state: {
        ...withScalarDefaults({
          onboardingCompleted: migrated.onboardingCompleted,
          user: migrated.user,
          activeMemorialId: migrated.activeMemorialId,
          readTotal: migrated.readTotal,
          readById: migrated.readById,
          dua: migrated.dua,
          notifications: migrated.notifications,
          lastOpenedAt: migrated.lastOpenedAt,
        }),
        memorials: migrated.memorials,
        letters: [],
        sadaqah: [],
        sadaqahGoals: [],
        tasbihByMemorial: migrated.tasbihByMemorial,
        remembranceDays: {},
        duaFavorites: favoritesFor(migrated.memorials, migrated.favorites),
      },
      memories: migrated.memories,
    };
  } catch {
    return null;
  }
}

// Nothing is written until a load has succeeded, so a database that cannot be
// read is never replaced by an empty one.
let persistenceEnabled = false;
let hydrating: Promise<void> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saving: Promise<void> | null = null;
let saveAgain = false;

/**
 * Writes the current state now. Calls that arrive while a write is in flight
 * are coalesced into one more write rather than queued one by one.
 */
export async function flushAppState(): Promise<void> {
  if (!persistenceEnabled) return;
  if (saving) {
    saveAgain = true;
    return saving;
  }
  const snapshot = snapshotOf(useMemorialStore.getState());
  saving = (async () => {
    const db = await getDb();
    await saveAppState(db, snapshot);
  })();
  try {
    await saving;
  } finally {
    saving = null;
    if (saveAgain) {
      saveAgain = false;
      await flushAppState();
    }
  }
}

function scheduleSave(): void {
  if (!persistenceEnabled) return;
  if (saveTimer) clearTimeout(saveTimer);
  // A tap that changes nothing but the session counter should not be a write
  // per tap; a short delay turns a burst into one.
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void flushAppState().catch(() => undefined);
  }, 400);
}

/**
 * Loads the database into the store, once.
 *
 * Order matters: the legacy copy is imported first, then the rows are read
 * back, so the first screen already shows what the user had. Every caller gets
 * the same promise, and a failure clears it so the next call retries.
 */
export function hydrateStore(): Promise<void> {
  if (hydrating) return hydrating;
  hydrating = (async () => {
    const legacy = await readLegacySnapshot();
    const db = await getDb();
    await importLegacyAppState(db, legacy?.state ?? null);
    // The words themselves are imported here too, in the same pass, so the
    // memories tab and the rest of the state arrive together.
    await importLegacyMemories(db, legacy?.memories ?? []);

    const loaded = await loadAppState(db);
    if (loaded) {
      useMemorialStore.setState({ ...loaded, memories: [], hasHydrated: true });
    } else {
      useMemorialStore.setState({ memories: [], hasHydrated: true });
    }
    useMemorialStore.getState().markOpened();
    persistenceEnabled = true;
    useMemorialStore.subscribe((state, previous) => {
      if (state === previous) return;
      scheduleSave();
    });
  })().catch((error: unknown) => {
    hydrating = null;
    // Boot rather than sit on the splash screen, but write nothing: a failed
    // read must not become a failed write over the user's data.
    useMemorialStore.setState({ hasHydrated: true });
    throw error;
  });
  return hydrating;
}

/** For tests: forget the cached hydration so the next call reloads. */
export function resetStoreHydration(): void {
  hydrating = null;
  persistenceEnabled = false;
}
