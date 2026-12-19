/**
 * The memorial itself as something you can hand over: the name, how long it
 * has been, the date of passing in both calendars, and — when it is close —
 * the Hijri anniversary leading the text.
 *
 * Kept free of React Native, the same way shareText.ts is, so the wording can
 * be tested without a device. Nothing here invents a fact: a missing date
 * simply drops its line instead of printing an empty label.
 */
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

import { HIJRI_MONTHS, type HijriParts } from './hijri';
import { dayCountLabel } from './remembrance';
import { SHARE_BRAND, SHARE_COPYRIGHT, relationshipWithPronoun } from './shareText';
import { genderize, type Gender } from './text';

export interface MemorialShareInput {
  name: string;
  /** «أم», «أخت»… said with the speaker's own pronoun: «أمي فاطمة». */
  relationship?: string | null;
  /** The memorial's gender, so the mercy line follows the person it is for. */
  gender: Gender;
  /** Whole days since the passing, as the home counter counts them. */
  daysSince: number;
  /** ISO `yyyy-mm-dd` of the passing, read from the open memorial. */
  dateOfDeath?: string | null;
  /** The same date in Hijri, when the app could read it. */
  hijri?: HijriParts | null;
  /** The next Hijri anniversary, when the app already knows it. */
  anniversary?: { daysAway: number; hijri: HijriParts } | null;
}

/**
 * How many days before the Hijri anniversary the share starts leading with it.
 * The same week the home badge uses, so the text and the badge agree.
 */
export const ANNIVERSARY_LEAD_DAYS = 7;

/** `dd/mm/yyyy` read from the ISO string, so no time zone moves the day. */
function gregorianDate(iso?: string | null): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || !month || !day) return '';
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'd MMMM yyyy', { locale: ar });
}

/** «١٢ رجب ١٤٤٦ هـ» — the day, the month by name, and the Hijri year. */
export function hijriLabel(parts?: HijriParts | null): string {
  if (!parts) return '';
  const month = HIJRI_MONTHS[parts.month - 1] ?? '';
  if (!month) return '';
  return `${parts.day} ${month} ${parts.year} هـ`;
}

/**
 * The whole text, one thought per paragraph:
 * the opening (plain, or the anniversary when it is this week), how long it
 * has been, the date of passing, a short mercy line for the person, and the
 * app's mark so text that travels keeps its source.
 */
export function composeMemorialShare(input: MemorialShareInput): string {
  const name = input.name.trim();
  const anniversary = input.anniversary;
  const daysAway = anniversary?.daysAway ?? null;
  // «أمي فاطمة» when the relationship is known, the name alone when it is not.
  const subject = [relationshipWithPronoun(input.relationship), name].filter(Boolean).join(' ');

  const opening =
    daysAway === 0
      ? `اليوم ذكرى رحيل ${subject}.`
      : daysAway !== null && daysAway > 0 && daysAway <= ANNIVERSARY_LEAD_DAYS
        ? `باقي ${dayCountLabel(daysAway)} على ذكرى رحيل ${subject}.`
        : `في ذكرى ${subject}.`;

  const elapsed =
    input.daysSince >= 1 ? `مضى على الرحيل ${dayCountLabel(input.daysSince)}.` : '';

  const passing = [gregorianDate(input.dateOfDeath), hijriLabel(input.hijri)]
    .filter(Boolean)
    .join(' — ');
  const passingLine = passing ? `الرحيل: ${passing}` : '';

  const mercy = genderize(
    'اللهم ارحم{hu} واغفر {himHer} واجعل قبر{hu} روضة من رياض الجنة.',
    input.gender,
  );

  return [opening, elapsed, passingLine, mercy, `${SHARE_BRAND} · ${SHARE_COPYRIGHT}`]
    .filter((line) => Boolean(line))
    .join('\n\n');
}

/**
 * WhatsApp's own scheme, so the app opens WhatsApp instead of a browser. The
 * text travels as one encoded parameter: newlines become %0A and the Arabic
 * arrives as UTF-8.
 */
export function whatsappDeepLink(text: string): string {
  return `whatsapp://send?text=${encodeURIComponent(text)}`;
}

/** The same share as a link: the web build, and the fallback when the app is absent. */
export function whatsappWebUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
