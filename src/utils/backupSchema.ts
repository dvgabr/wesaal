/**
 * Validation for anything that arrives from a backup file.
 *
 * A restore replaces live data, so it is all-or-nothing: every field is checked
 * first, and a single bad entry rejects the whole file. Nothing is merged
 * halfway, and a file that merely looks like a backup cannot overwrite a
 * working install.
 */
import { MAX_CUSTOM_LINE } from '../data/notificationCopy';
import { MIN_DAILY_COUNT, clampDailyCount } from './reminderSchedule';
import { readCurrency } from './currency';
import { DEFAULT_NOTIFICATIONS } from '../store/notificationDefaults';
import type {
  Gender,
  Letter,
  Memorial,
  Memory,
  MemoryTag,
  SadaqahEntry,
  SadaqahKind,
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

/** The quiet hours, from a file that may not have them. */
function readQuietHours(raw: unknown): { enabled: boolean; fromHour: number; toHour: number } {
  const value = isObject(raw) ? raw : {};
  const hour = (input: unknown, fallback: number): number =>
    isFiniteNumber(input) && input >= 0 && input <= 23 ? Math.round(input) : fallback;
  return {
    enabled: value.enabled !== false,
    fromHour: hour(value.fromHour, DEFAULT_NOTIFICATIONS.quietHours.fromHour),
    toHour: hour(value.toHour, DEFAULT_NOTIFICATIONS.quietHours.toHour),
  };
}

/** The Friday reminder, from a file that may not have it. */
function readFridayReminder(raw: unknown): { enabled: boolean; hour: number; minute: number } {
  const value = isObject(raw) ? raw : {};
  const hour = (input: unknown, fallback: number): number =>
    isFiniteNumber(input) && input >= 0 && input <= 23 ? Math.round(input) : fallback;
  const minute = (input: unknown, fallback: number): number =>
    isFiniteNumber(input) && input >= 0 && input <= 59 ? Math.round(input) : fallback;
  return {
    enabled: value.enabled === true,
    hour: hour(value.hour, DEFAULT_NOTIFICATIONS.fridayReminder.hour),
    minute: minute(value.minute, DEFAULT_NOTIFICATIONS.fridayReminder.minute),
  };
}

/** Which calendar the yearly reminder follows; an unknown value is the default. */
function readAnniversaryCalendar(raw: unknown): 'hijri' | 'gregorian' | 'both' {
  return raw === 'gregorian' || raw === 'both' || raw === 'hijri'
    ? raw
    : DEFAULT_NOTIFICATIONS.anniversaryCalendar;
}

/** The Hijri day shift; anything but a real day either way is the computed day. */
function readHijriOffset(raw: unknown): -1 | 0 | 1 {
  return raw === 1 || raw === -1 ? raw : 0;
}

/** A stored or restored daily reminder, clamped to a real clock time. */
export function readDailyReminder(raw: unknown): { enabled: boolean; count: number } {
  const value = isObject(raw) ? raw : {};
  // A file from before the count existed carries `hour`/`minute` instead, and
  // restores at the floor rather than at zero reminders.
  const count = isFiniteNumber(value.count) ? clampDailyCount(value.count) : MIN_DAILY_COUNT;
  return { enabled: value.enabled === true, count };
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
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isGender = (value: unknown): value is Gender => value === 'male' || value === 'female';
const isDateString = (value: unknown): value is string =>
  isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);

const MEMORY_TAGS: MemoryTag[] = ['moment', 'advice', 'food', 'photo', 'other'];
const SADAQAH_KINDS: SadaqahKind[] = ['money', 'water', 'food', 'quran'];

function checkMemorial(raw: unknown, index: number, errors: string[]): Memorial | null {
  if (!isObject(raw)) {
    errors.push(`السجل رقم ${index + 1} ليس صالحًا.`);
    return null;
  }
  if (!isString(raw.id) || raw.id.length === 0) errors.push(`السجل رقم ${index + 1}: معرّف مفقود.`);
  if (!isString(raw.name) || raw.name.trim().length === 0)
    errors.push(`السجل رقم ${index + 1}: الاسم مفقود.`);
  if (!isGender(raw.gender)) errors.push(`السجل رقم ${index + 1}: الجنس غير معروف.`);
  if (!isDateString(raw.dateOfDeath))
    errors.push(`السجل رقم ${index + 1}: تاريخ الوفاة غير صالح.`);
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

export function validateBackupPayload(raw: unknown): ValidationResult {
  const errors: string[] = [];

  if (!isObject(raw)) return { ok: false, errors: ['الملف لا يحتوي بيانات صالحة.'] };
  if (raw.app !== BACKUP_APP_TAG) return { ok: false, errors: ['هذا الملف ليس نسخة من وصال.'] };
  if (raw.schemaVersion !== BACKUP_SCHEMA_VERSION)
    return { ok: false, errors: ['إصدار النسخة الاحتياطية غير مدعوم.'] };
  if (!isObject(raw.state)) return { ok: false, errors: ['الملف ناقص: لا توجد بيانات.'] };

  const state = raw.state;

  const memorials: Memorial[] = [];
  if (!Array.isArray(state.memorials) || state.memorials.length === 0) {
    errors.push('النسخة لا تحتوي أي سجل.');
  } else {
    state.memorials.forEach((entry, index) => {
      const memorial = checkMemorial(entry, index, errors);
      if (memorial) memorials.push(memorial);
    });
  }

  const ids = new Set(memorials.map((memorial) => memorial.id));
  if (ids.size !== memorials.length) errors.push('معرّفات السجلات مكرّرة.');

  const activeMemorialId = isString(state.activeMemorialId) ? state.activeMemorialId : null;
  if (activeMemorialId && !ids.has(activeMemorialId)) {
    errors.push('السجل النشط غير موجود في الملف.');
  }

  const memories: Memory[] = [];
  if (state.memories !== undefined) {
    if (!Array.isArray(state.memories)) {
      errors.push('قائمة الذكريات غير صالحة.');
    } else {
      state.memories.forEach((entry, index) => {
        if (!isObject(entry) || !isString(entry.id) || !isString(entry.memorialId)) {
          errors.push(`الذكرى رقم ${index + 1} غير صالحة.`);
          return;
        }
        if (!ids.has(entry.memorialId)) {
          errors.push(`الذكرى رقم ${index + 1} تشير إلى سجل غير موجود.`);
          return;
        }
        if (!isString(entry.title) || !isString(entry.body)) {
          errors.push(`الذكرى رقم ${index + 1} ناقصة.`);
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
        });
      });
    }
  }

  const letters: Letter[] = [];
  if (Array.isArray(state.letters)) {
    state.letters.forEach((entry, index) => {
      if (!isObject(entry) || !isString(entry.id) || !isString(entry.memorialId) || !ids.has(entry.memorialId)) {
        errors.push(`الرسالة رقم ${index + 1} غير صالحة.`);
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
        errors.push(`سجل الصدقة رقم ${index + 1} غير صالح.`);
        return;
      }
      if (!SADAQAH_KINDS.includes(entry.kind as SadaqahKind)) {
        errors.push(`سجل الصدقة رقم ${index + 1}: النوع غير معروف.`);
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
      errors.push('عدادات التسبيح غير صالحة.');
    } else {
      for (const [memorialId, value] of Object.entries(state.tasbihByMemorial)) {
        if (!ids.has(memorialId)) continue;
        if (!isObject(value) || !isFiniteNumber(value.session) || !isFiniteNumber(value.overall)) {
          errors.push('عداد تسبيح غير صالح.');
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
    errors.push('بيانات المستخدم غير صالحة.');
  }

  const remembranceDays: Record<string, string[]> = {};
  if (isObject(state.remembranceDays)) {
    for (const [memorialId, value] of Object.entries(state.remembranceDays)) {
      if (!Array.isArray(value) || value.some((day) => !isString(day) || !DAY_PATTERN.test(day))) {
        errors.push('سجل أيام التذكّر غير صالح.');
        continue;
      }
      remembranceDays[memorialId] = [...new Set(value as string[])].sort().reverse().slice(0, 400);
    }
  }

  // Favourites are per memorial. A file written before that carries one flat
  // list instead; it goes to every memorial in the file, which is what the app
  // was showing when it was written.
  const duaFavorites: Record<string, string[]> = {};
  if (isObject(state.duaFavorites)) {
    for (const [memorialId, value] of Object.entries(state.duaFavorites)) {
      if (!Array.isArray(value) || value.some((id) => !isString(id))) {
        errors.push('قائمة المفضلة غير صالحة.');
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

  const notifications = isObject(state.notifications) ? state.notifications : {};
  const permission = notifications.permission;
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
        duaFavorites,
        readTotal: isFiniteNumber(state.readTotal) ? state.readTotal : 0,
        readById: isObject(state.readById)
          ? Object.fromEntries(
              Object.entries(state.readById).filter(([, value]) => isFiniteNumber(value)),
            ) as Record<string, number>
          : {},
        notifications: {
          enabled: notifications.enabled !== false,
          thresholdDays: isFiniteNumber(notifications.thresholdDays)
            ? notifications.thresholdDays
            : 2,
          permission:
            permission === 'granted' || permission === 'denied' || permission === 'unavailable'
              ? permission
              : 'unknown',
          // A file from before the daily reminder has neither field: it restores
          // with the reminder off and no custom line, which is what that install
          // was actually doing.
          dailyReminder: readDailyReminder(notifications.dailyReminder),
          customLine: isString(notifications.customLine)
            ? notifications.customLine.slice(0, MAX_CUSTOM_LINE)
            : '',
          // The rest of the settings travel too, so a restore brings back the
          // quiet hours, the Friday time and the anniversary's calendar rather
          // than silently resetting them. A file from before them keeps the
          // defaults, which is what that install was doing anyway.
          quietHours: readQuietHours(notifications.quietHours),
          fridayReminder: readFridayReminder(notifications.fridayReminder),
          anniversaryEnabled: notifications.anniversaryEnabled !== false,
          anniversaryCalendar: readAnniversaryCalendar(notifications.anniversaryCalendar),
          hijriOffsetDays: readHijriOffset(notifications.hijriOffsetDays),
        },
        theme,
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
