/**
 * Hijri dates, with an honest fallback.
 *
 * Preferred path: the platform's Umm al-Qura calendar through Intl. When the
 * runtime has no such calendar (some Hermes builds ship a reduced Intl), the
 * tabular arithmetic calendar is used instead, which can differ from Umm
 * al-Qura by a day. `hijriCalendar()` reports which one is in use so the UI
 * can say so instead of implying precision it does not have.
 */

export interface HijriParts {
  year: number;
  month: number;
  day: number;
}

export type HijriCalendar = 'umalqura' | 'arithmetic';

/** The same twelve months, named for a reader in English. */
export const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
];

export const HIJRI_MONTHS = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
] as const;

let cachedCalendar: HijriCalendar | null = null;

function intlHijri(date: Date): HijriParts | null {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
    const parts = formatter.formatToParts(date);
    const read = (type: string) => parts.find((part) => part.type === type)?.value;
    const day = Number(read('day'));
    const month = Number(read('month'));
    const year = Number((read('year') ?? '').replace(/[^0-9]/g, ''));
    if (!day || !month || !year) return null;
    return { year, month, day };
  } catch {
    return null;
  }
}

/** Kuwaiti algorithm: Gregorian to tabular Islamic. */
function arithmeticHijri(date: Date): HijriParts {
  const day0 = date.getUTCDate();
  const month0 = date.getUTCMonth() + 1;
  const year0 = date.getUTCFullYear();

  let m = month0;
  let y = year0;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  const jd =
    Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day0 + b - 1524;

  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;

  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return { year, month, day };
}

export function hijriCalendar(): HijriCalendar {
  if (cachedCalendar) return cachedCalendar;
  cachedCalendar = intlHijri(new Date()) ? 'umalqura' : 'arithmetic';
  return cachedCalendar;
}

export function toHijriParts(date: Date): HijriParts {
  return intlHijri(date) ?? arithmeticHijri(date);
}

export function formatHijri(date: Date, language: 'ar' | 'en' = 'ar'): string {
  const parts = toHijriParts(date);
  const months = language === 'en' ? HIJRI_MONTHS_EN : HIJRI_MONTHS;
  const monthName = months[parts.month - 1] ?? '';
  return `${parts.day} ${monthName} ${parts.year}`;
}

export interface HijriAnniversary {
  date: Date;
  daysAway: number;
  hijri: HijriParts;
}

/**
 * The next Gregorian date whose Hijri day and month match the death date,
 * searched forward one day at a time (a Hijri year is at most 355 days).
 */
export function getNextHijriAnniversary(
  dateOfDeath: Date,
  from: Date = new Date(),
): HijriAnniversary | null {
  if (Number.isNaN(dateOfDeath.getTime())) return null;
  const target = toHijriParts(dateOfDeath);

  const cursor = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
  );

  for (let offset = 0; offset <= 400; offset += 1) {
    const candidate = new Date(cursor.getTime() + offset * 86_400_000);
    const parts = toHijriParts(candidate);
    if (parts.day === target.day && parts.month === target.month) {
      return { date: candidate, daysAway: offset, hijri: parts };
    }
  }
  return null;
}
