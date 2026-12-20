/**
 * Validation for anything that arrives from a backup file.
 *
 * A restore replaces live data, so it is all-or-nothing: every field is checked
 * first, and a single bad entry rejects the whole file. Nothing is merged
 * halfway, and a file that merely looks like a backup cannot overwrite a
 * working install.
 */
import { MAX_CUSTOM_LINE } from '../data/notificationCopy';
import { readCurrency } from './currency';
import { normalizeTags } from './memoryTags';
import { withNotificationDefaults } from '../store/defaults';
import type { Language, StringKey } from '../i18n/strings';
import { translate } from '../i18n/strings';
import type {
  Gender,
  HajjRecord,
  Khatma,
  Letter,
  Memorial,
  Memory,
  MemoryTag,
  SadaqahEntry,
  SadaqahGoal,
  SadaqahKind,
  SadaqahPeriod,
  TasbihCount,
  ThemeName,
} from '../store/types';

export const BACKUP_APP_TAG = 'dhikra';
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupState {
  onboardingCompleted: boolean;
  user: { name: string; gender: Gender } | null;
  memorials: Memorial[];
  activeMemorialId: string | null;
  tasbihByMemorial: Record<string, TasbihCount>;
  memories: Memory[];
  letters: Letter[];
  sadaqah: SadaqahEntry[];
  /** Giving goals; absent from files written before them. */
  sadaqahGoals: SadaqahGoal[];
  /** Qur'an khatmas; absent from files written before them. */
  khatmas: Khatma[];
  /** Hajj and Umrah records; absent from files written before them. */
  hajjRecords: HajjRecord[];
  /** Memorial id -> the duas kept on that memorial's page. */
  duaFavorites: Record<string, string[]>;
  readTotal: number;
  readById: Record<string, number>;
  notifications: {
    enabled: boolean;
    thresholdDays: number;
    permission: 'unknown' | 'granted' | 'denied' | 'unavailable';
    /** Absent from files written before the daily reminder existed. */
    dailyReminder: { enabled: boolean; count: number };
    /** The user's own reminder line; empty means the app's pool. */
    customLine: string;
    /** Absent from files written before the yearly reminder's calendar choice. */
    quietHours?: { enabled: boolean; fromHour: number; toHour: number };
    fridayReminder?: { enabled: boolean; hour: number; minute: number };
    anniversaryEnabled?: boolean;
    anniversaryCalendar?: 'hijri' | 'gregorian' | 'both';
    hijriOffsetDays?: -1 | 0 | 1;
  };
  theme: ThemeName;
  language: Language;
  lastOpenedAt: string | null;
  /** Photos embedded with their memory; absent from files written before them. */
  photos?: BackupPhoto[];
  /** When the user last made a backup; absent from older files. */
  lastBackupAt?: string | null;
  /** Arabic-Indic digits on screen; absent from older files, where it was off. */
  arabicDigits?: boolean;
  /** The currency amounts are printed in. Optional in older files. */
  currency?: string;
  /** Memorial id -> local days (yyyy-mm-dd). Optional in older files. */
  remembranceDays: Record<string, string[]>;
}

export interface BackupPhoto {
  memoryId: string;
  mime: string;
  /** The file's bytes, base64. */
  data: string;
}

export interface BackupPayload {
  app: typeof BACKUP_APP_TAG;
  schemaVersion: number;
  exportedAt: string;
  state: BackupState;
}


/** At most this many photos, each at most this many base64 characters. */
const MAX_BACKUP_PHOTOS = 200;
const MAX_PHOTO_DATA_CHARS = 4_000_000;

/**
 * A photo entry is kept only when it has everything needed to write the file
 * back: which memory it belongs to, its type, and its bytes. Anything else is
 * dropped instead of failing the whole restore, because a missing picture must
 * not cost the user their words.
 */
function readPhotos(raw: unknown): BackupPhoto[] {
  if (!Array.isArray(raw)) return [];
  const photos: BackupPhoto[] = [];
  for (const entry of raw.slice(0, MAX_BACKUP_PHOTOS)) {
    if (!isObject(entry)) continue;
    const memoryId = entry.memoryId;
    const mime = entry.mime;
    const data = entry.data;
    if (!isString(memoryId) || !isString(mime) || !isString(data)) continue;
    if (!data || data.length > MAX_PHOTO_DATA_CHARS) continue;
    photos.push({ memoryId, mime, data });
  }
  return photos;
}

export type ValidationResult =
  | { ok: true; value: BackupPayload }
  | { ok: false; errors: string[] };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_HAJJ_NOTES = 300;
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isGender = (value: unknown): value is Gender => value === 'male' || value === 'female';
const isDateString = (value: unknown): value is string =>
  isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);

const MEMORY_TAGS: MemoryTag[] = ['moment', 'advice', 'food', 'photo', 'other'];
const SADAQAH_KINDS: SadaqahKind[] = ['money', 'water', 'food', 'quran'];

/** One sentence in the language the screen is speaking. */
type Translate = (key: StringKey, vars?: Record<string, string | number>) => string;

function checkMemorial(
  raw: unknown,
  index: number,
  errors: string[],
  t: Translate,
): Memorial | null {
  if (!isObject(raw)) {
    errors.push(t('backupError.memorialInvalid', { index: index + 1 }));
    return null;
  }
  if (!isString(raw.id) || raw.id.length === 0) errors.push(t('backupError.memorialNoId', { index: index + 1 }));
  if (!isString(raw.name) || raw.name.trim().length === 0)
    errors.push(t('backupError.memorialNoName', { index: index + 1 }));
  if (!isGender(raw.gender)) errors.push(t('backupError.memorialBadGender', { index: index + 1 }));
  if (!isDateString(raw.dateOfDeath))
    errors.push(t('backupError.memorialBadDate', { index: index + 1 }));
  if (errors.length > 0) return null;

  return {
    id: raw.id as string,
    name: (raw.name as string).trim(),
    relationship: isString(raw.relationship) ? raw.relationship : '',
    gender: raw.gender as Gender,
    dateOfDeath: raw.dateOfDeath as string,
    createdAt: isString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
  };
}

export function validateBackupPayload(raw: unknown, language: Language = 'ar'): ValidationResult {
  const errors: string[] = [];
  // The file is checked in the language the reader will see the refusal in.
  const t: Translate = (key, vars) => translate(language, key, vars);

  if (!isObject(raw)) return { ok: false, errors: [t('backupError.notAnObject')] };
  if (raw.app !== BACKUP_APP_TAG) return { ok: false, errors: [t('backupError.notWesaal')] };
  if (raw.schemaVersion !== BACKUP_SCHEMA_VERSION)
    return { ok: false, errors: [t('backupError.badVersion')] };
  if (!isObject(raw.state)) return { ok: false, errors: [t('backupError.noState')] };

  const state = raw.state;

  const memorials: Memorial[] = [];
  if (!Array.isArray(state.memorials) || state.memorials.length === 0) {
    errors.push(t('backupError.noMemorials'));
  } else {
    state.memorials.forEach((entry, index) => {
      const memorial = checkMemorial(entry, index, errors, t);
      if (memorial) memorials.push(memorial);
    });
  }

  const ids = new Set(memorials.map((memorial) => memorial.id));
  if (ids.size !== memorials.length) errors.push(t('backupError.duplicateIds'));

  const activeMemorialId = isString(state.activeMemorialId) ? state.activeMemorialId : null;
  if (activeMemorialId && !ids.has(activeMemorialId)) {
    errors.push(t('backupError.activeMissing'));
  }

  const memories: Memory[] = [];
  if (state.memories !== undefined) {
    if (!Array.isArray(state.memories)) {
      errors.push(t('backupError.memoriesInvalid'));
    } else {
      state.memories.forEach((entry, index) => {
        if (!isObject(entry) || !isString(entry.id) || !isString(entry.memorialId)) {
          errors.push(t('backupError.memoryInvalid', { index: index + 1 }));
          return;
        }
        if (!ids.has(entry.memorialId)) {
          errors.push(t('backupError.memoryOrphan', { index: index + 1 }));
          return;
        }
        if (!isString(entry.title) || !isString(entry.body)) {
          errors.push(t('backupError.memoryIncomplete', { index: index + 1 }));
          return;
        }
        memories.push({
          id: entry.id,
          memorialId: entry.memorialId,
          title: entry.title,
          body: entry.body,
          createdAt: isString(entry.createdAt) ? entry.createdAt : new Date().toISOString(),
          tag: MEMORY_TAGS.includes(entry.tag as MemoryTag) ? (entry.tag as MemoryTag) : 'other',
          // Photos are never part of a backup; a stale local path is dropped.
          imageUri: null,
          favorite: entry.favorite === true,
          // A recording is a file on the device, like a photo: a path from
          // another phone would point at nothing.
          audioUri: null,
          audioMs: null,
          // The user's own tags travel with the words; a file from before them
          // restores with none rather than with a broken list.
          customTags: Array.isArray(entry.customTags)
            ? normalizeTags(entry.customTags.filter((tag): tag is string => isString(tag)))
            : [],
        });
      });
    }
  }

  const letters: Letter[] = [];
  if (Array.isArray(state.letters)) {
    state.letters.forEach((entry, index) => {
      if (!isObject(entry) || !isString(entry.id) || !isString(entry.memorialId) || !ids.has(entry.memorialId)) {
        errors.push(t('backupError.letterInvalid', { index: index + 1 }));
        return;
      }
      letters.push({
        id: entry.id,
        memorialId: entry.memorialId,
        title: isString(entry.title) ? entry.title : '',
        body: isString(entry.body) ? entry.body : '',
        createdAt: isString(entry.createdAt) ? entry.createdAt : new Date().toISOString(),
      });
    });
  }

  const sadaqah: SadaqahEntry[] = [];
  if (Array.isArray(state.sadaqah)) {
    state.sadaqah.forEach((entry, index) => {
      if (!isObject(entry) || !isString(entry.id) || !isString(entry.memorialId) || !ids.has(entry.memorialId)) {
        errors.push(t('backupError.sadaqahInvalid', { index: index + 1 }));
        return;
      }
      if (!SADAQAH_KINDS.includes(entry.kind as SadaqahKind)) {
        errors.push(t('backupError.sadaqahBadKind', { index: index + 1 }));
        return;
      }
      sadaqah.push({
        id: entry.id,
        memorialId: entry.memorialId,
        kind: entry.kind as SadaqahKind,
        note: isString(entry.note) ? entry.note : '',
        juz: isFiniteNumber(entry.juz) ? entry.juz : undefined,
        amount: isFiniteNumber(entry.amount) ? entry.amount : undefined,
        createdAt: isString(entry.createdAt) ? entry.createdAt : new Date().toISOString(),
      });
    });
  }

  const tasbihByMemorial: Record<string, TasbihCount> = {};
  if (state.tasbihByMemorial !== undefined) {
    if (!isObject(state.tasbihByMemorial)) {
      errors.push(t('backupError.tasbihInvalid'));
    } else {
      for (const [memorialId, value] of Object.entries(state.tasbihByMemorial)) {
        if (!ids.has(memorialId)) continue;
        if (!isObject(value) || !isFiniteNumber(value.session) || !isFiniteNumber(value.overall)) {
          errors.push(t('backupError.tasbihEntryInvalid'));
          continue;
        }
        tasbihByMemorial[memorialId] = {
          session: Math.max(0, Math.floor(value.session)),
          overall: Math.max(0, Math.floor(value.overall)),
        };
      }
    }
  }
  for (const memorial of memorials) {
    if (!tasbihByMemorial[memorial.id]) tasbihByMemorial[memorial.id] = { session: 0, overall: 0 };
  }

  const user = isObject(state.user) && isString(state.user.name) && isGender(state.user.gender)
    ? { name: state.user.name, gender: state.user.gender }
    : null;
  if (state.user !== null && state.user !== undefined && user === null) {
    errors.push(t('backupError.userInvalid'));
  }

  const remembranceDays: Record<string, string[]> = {};
  if (isObject(state.remembranceDays)) {
    for (const [memorialId, value] of Object.entries(state.remembranceDays)) {
      if (!Array.isArray(value) || value.some((day) => !isString(day) || !DAY_PATTERN.test(day))) {
        errors.push(t('backupError.remembranceInvalid'));
        continue;
      }
      remembranceDays[memorialId] = [...new Set(value as string[])].sort().reverse().slice(0, 400);
    }
  }

  // Favourites are per memorial. A file written before that carries one flat
  // list instead; it goes to every memorial in the file, which is what the app
  // was showing when it was written.
  // Khatmas: thirty juz each, marked one at a time. A file from before them
  // restores with none.
  const readKhatmas = (input: unknown, known: Set<string>): Khatma[] => {
    if (!Array.isArray(input)) return [];
    const khatmas: Khatma[] = [];
    for (const entry of input) {
      if (
        !isObject(entry) ||
        !isString(entry.id) ||
        !isString(entry.memorialId) ||
        !known.has(entry.memorialId)
      ) {
        errors.push(t('backupError.khatmaInvalid'));
        continue;
      }
      const target = isFiniteNumber(entry.targetJuz) ? Math.round(entry.targetJuz) : 30;
      khatmas.push({
        id: entry.id,
        memorialId: entry.memorialId,
        title: isString(entry.title) ? entry.title.slice(0, 80) : '',
        targetJuz: Math.min(30, Math.max(1, target)),
        juz: Array.isArray(entry.juz)
          ? [
              ...new Set(
                entry.juz.filter(
                  (juz): juz is number => isFiniteNumber(juz) && Number.isInteger(juz) && juz >= 1 && juz <= 30,
                ),
              ),
            ].sort((a, b) => a - b)
          : [],
        createdAt: isString(entry.createdAt) ? entry.createdAt : new Date().toISOString(),
      });
    }
    return khatmas;
  };

  // Hajj and Umrah: the day has to be a day the app could have written, and
  // the record has to point at a memorial the file actually carries.
  const readHajjRecords = (input: unknown, known: Set<string>): HajjRecord[] => {
    if (!Array.isArray(input)) return [];
    const records: HajjRecord[] = [];
    for (const entry of input) {
      if (
        !isObject(entry) ||
        !isString(entry.id) ||
        !isString(entry.memorialId) ||
        !known.has(entry.memorialId) ||
        (entry.kind !== 'hajj' && entry.kind !== 'umrah') ||
        !isString(entry.date) ||
        !DAY_PATTERN.test(entry.date)
      ) {
        errors.push(t('backupError.hajjInvalid'));
        continue;
      }
      records.push({
        id: entry.id,
        memorialId: entry.memorialId,
        kind: entry.kind,
        date: entry.date,
        notes: isString(entry.notes) ? entry.notes.slice(0, MAX_HAJJ_NOTES) : '',
        createdAt: isString(entry.createdAt) ? entry.createdAt : new Date().toISOString(),
      });
    }
    return records;
  };

  // Giving goals: a file from before them restores with none rather than with
  // a broken list.
  const sadaqahGoals: SadaqahGoal[] = [];
  if (Array.isArray(state.sadaqahGoals)) {
    state.sadaqahGoals.forEach((entry, index) => {
      if (
        !isObject(entry) ||
        !isString(entry.id) ||
        !isString(entry.memorialId) ||
        !ids.has(entry.memorialId) ||
        !isFiniteNumber(entry.target) ||
        entry.target <= 0
      ) {
        errors.push(t('backupError.goalInvalid', { index: index + 1 }));
        return;
      }
      const period: SadaqahPeriod = entry.period === 'month' ? 'month' : 'week';
      sadaqahGoals.push({
        id: entry.id,
        memorialId: entry.memorialId,
        kind: (['money', 'water', 'food', 'quran'] as SadaqahKind[]).includes(entry.kind as SadaqahKind)
          ? (entry.kind as SadaqahKind)
          : 'money',
        target: entry.target,
        period,
        createdAt: isString(entry.createdAt) ? entry.createdAt : new Date().toISOString(),
      });
    });
  }

  const duaFavorites: Record<string, string[]> = {};
  if (isObject(state.duaFavorites)) {
    for (const [memorialId, value] of Object.entries(state.duaFavorites)) {
      if (!Array.isArray(value) || value.some((id) => !isString(id))) {
        errors.push(t('backupError.favoritesInvalid'));
        continue;
      }
      // A favourite belongs to a memorial in this file. One that names a
      // memorial the file does not have is dropped, not kept as a row that
      // nothing could ever show.
      if (!ids.has(memorialId)) continue;
      duaFavorites[memorialId] = [...new Set(value as string[])];
    }
  } else if (Array.isArray(state.favorites)) {
    const carried = [...new Set(state.favorites.filter((id): id is string => isString(id)))];
    for (const memorial of memorials) duaFavorites[memorial.id] = [...carried];
  }

  // The same normaliser a normal launch uses. A file written before a group
  // existed restores with the app's own defaults, not a second set invented
  // here, so the two can never drift.
  const notifications = withNotificationDefaults(state.notifications);
  const theme: ThemeName = state.theme === 'night' ? 'night' : 'light';

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      app: BACKUP_APP_TAG,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: isString(raw.exportedAt) ? raw.exportedAt : new Date().toISOString(),
      state: {
        onboardingCompleted: state.onboardingCompleted === true,
        user,
        memorials,
        activeMemorialId: activeMemorialId ?? memorials[0]?.id ?? null,
        tasbihByMemorial,
        memories,
        letters,
        sadaqah,
        sadaqahGoals,
        khatmas: readKhatmas(state.khatmas, ids),
        hajjRecords: readHajjRecords(state.hajjRecords, ids),
        duaFavorites,
        readTotal: isFiniteNumber(state.readTotal) ? state.readTotal : 0,
        readById: isObject(state.readById)
          ? Object.fromEntries(
              Object.entries(state.readById).filter(([, value]) => isFiniteNumber(value)),
            ) as Record<string, number>
          : {},
        // The settings travel whole, so a restore brings back the quiet hours,
        // the Friday time, the anniversary's calendar and the backup cadence
        // rather than silently resetting them.
        notifications: {
          ...notifications,
          customLine: notifications.customLine.slice(0, MAX_CUSTOM_LINE),
        },
        theme,
        language: state.language === 'en' ? 'en' : 'ar',
        lastOpenedAt: isString(state.lastOpenedAt) ? state.lastOpenedAt : null,
        remembranceDays,
        photos: readPhotos(state.photos),
        lastBackupAt: isString(state.lastBackupAt) ? state.lastBackupAt : null,
        arabicDigits: state.arabicDigits === true,
        currency: readCurrency(state.currency),
      },
    },
  };
}
