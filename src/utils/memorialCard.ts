/**
 * What a memorial card says, and what it leaves out.
 *
 * The user decides which facts appear on the picture, so every line is built
 * from a switch and from data that may be missing: a field that is off, or a
 * fact the app does not have, drops its line instead of printing an empty
 * label. Nothing here invents a value, and nothing here reads a screen — the
 * card in the sheet and the captured image are painted from this one result.
 */
import { dayCountLabel } from './remembrance';
import { relationshipWithPronoun } from './shareText';
import type { Gender } from './text';

export type MemorialCardField = 'relationship' | 'passing' | 'elapsed' | 'dua';

export const MEMORIAL_CARD_FIELDS: { key: MemorialCardField; label: string }[] = [
  { key: 'relationship', label: 'درجة القرابة' },
  { key: 'passing', label: 'تاريخ الرحيل' },
  { key: 'elapsed', label: 'المدة' },
  { key: 'dua', label: 'دعاء' },
];

/**
 * What a card carries before the user changes anything: who the person was to
 * them, when they passed, and a prayer — the three things a card is for. The
 * elapsed counter starts off because it is the one line that dates the card.
 */
export const DEFAULT_CARD_FIELDS: Record<MemorialCardField, boolean> = {
  relationship: true,
  passing: true,
  elapsed: false,
  dua: true,
};

export interface MemorialCardInput {
  name: string;
  /** «أم», «أب»… empty when the user never wrote one. */
  relationship?: string | null;
  /** The date of passing, already written the way the app writes dates. */
  passingLabel?: string;
  /** The same day in Hijri, already written, or empty when it could not be read. */
  hijriLabel?: string;
  /** Whole days since the passing, as the home counter counts them. */
  daysSince: number;
  duaText?: string;
  fields: Record<MemorialCardField, boolean>;
}

export interface MemorialCard {
  heading: string;
  /** The lines under the name, in the order they are read. */
  lines: string[];
  /** The prayer, set apart from the lines; empty when it is switched off. */
  dua: string;
}

/** «في ذكرى فاطمة», or «في ذكرى» when the memorial has no name yet. */
export function cardHeading(name: string): string {
  const trimmed = name.trim();
  return trimmed ? `في ذكرى ${trimmed}` : 'في ذكرى';
}

/** «الرحيل: ٢٩ نوفمبر ٢٠٢٤ — ٢٦ جمادى الأولى ١٤٤٦ هـ», or just the one date there is. */
export function cardPassingLine(passingLabel?: string, hijriLabel?: string): string {
  const parts = [(passingLabel ?? '').trim(), (hijriLabel ?? '').trim()].filter(Boolean);
  return parts.length > 0 ? `الرحيل: ${parts.join(' — ')}` : '';
}

/** «مضى على الرحيل سنة و٢٠ يوم»; the day of the passing itself has no line. */
export function cardElapsedLine(daysSince: number): string {
  return daysSince >= 1 ? `مضى على الرحيل ${dayCountLabel(daysSince)}` : '';
}

export function composeMemorialCard(input: MemorialCardInput): MemorialCard {
  const lines: string[] = [];

  // «أمي», not «أم»: the card is the user's own words about their own person.
  const relationship = input.fields.relationship
    ? (relationshipWithPronoun(input.relationship) ?? '')
    : '';
  if (relationship) lines.push(relationship);

  const passing = input.fields.passing
    ? cardPassingLine(input.passingLabel, input.hijriLabel)
    : '';
  if (passing) lines.push(passing);

  const elapsed = input.fields.elapsed ? cardElapsedLine(input.daysSince) : '';
  if (elapsed) lines.push(elapsed);

  const dua = input.fields.dua ? (input.duaText ?? '').trim() : '';

  return { heading: cardHeading(input.name), lines, dua };
}

/** Which prayer a card carries, when the prayer switch is on. */
export type MemorialCardDua = 'daily' | 'mercy';

export const MEMORIAL_CARD_DUAS: { key: MemorialCardDua; label: string }[] = [
  { key: 'daily', label: 'دعاء اليوم' },
  { key: 'mercy', label: 'دعاء الرحمة' },
];

/**
 * «اللهم ارحمها واغفر لها واجعل قبرها روضة من رياض الجنة» for the person the
 * card is for: the same words the app's own share text uses, so the card and
 * the text never say the prayer differently.
 */
export const MERCY_DUA = {
  male: 'اللهم ارحمه واغفر له واجعل قبره روضة من رياض الجنة.',
  female: 'اللهم ارحمها واغفر لها واجعل قبرها روضة من رياض الجنة.',
} as const;

export function mercyDua(gender: Gender): string {
  return MERCY_DUA[gender];
}

/** The prayer the card carries for the chosen option; empty when there is none. */
export function cardDuaText(
  choice: MemorialCardDua,
  input: { daily?: string; gender: Gender },
): string {
  if (choice === 'mercy') return mercyDua(input.gender);
  return (input.daily ?? '').trim();
}

/** Every switch on, for a card that shows what the app knows and nothing else. */
export function allFieldsOff(): Record<MemorialCardField, boolean> {
  return { relationship: false, passing: false, elapsed: false, dua: false };
}
