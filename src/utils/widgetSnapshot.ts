/**
 * What the home-screen widget shows, built where the app already knows the
 * answers.
 *
 * The widget is native on both platforms, and neither native side can format
 * Arabic: plural forms, the Hijri month names, the ٠١٢٣ digits, the Egyptian
 * month names. So every string is finished here — with the same functions the
 * app itself uses — and the widget only lays text out. One place to be right,
 * and nothing to keep in sync.
 *
 * Pure and free of React Native, so the wording is tested without a device.
 */
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

import type { ThemeName } from '../store/types';
import { formatDigits } from './digits';
import { formatHijri } from './hijri';
import { dayCountLabel, monthName } from './remembrance';

export const WIDGET_SNAPSHOT_VERSION = 1;

export interface WidgetSnapshot {
  version: number;
  name: string;
  /** «٣٥٤» — the big figure, in the digits the user chose. */
  daysSinceText: string;
  /** «يوم من الرحيل». */
  daysSinceLabel: string;
  /** «٤ أيام تذكّر في ديسمبر». */
  rememberedText: string;
  /** «٩ رجب ١٤٤٧ هـ», or empty when the memorial has no date. */
  hijriText: string;
  /** «٣٠ ديسمبر ٢٠٢٥», or empty when the memorial has no date. */
  gregorianText: string;
  /** The app's own light/night setting, not the phone's. */
  theme: ThemeName;
  updatedAt: string;
}

export interface WidgetSnapshotInput {
  name: string;
  /** Whole days since the passing. */
  daysSince: number;
  /** Days this month on which something was done for this person. */
  rememberedThisMonth: number;
  /** The date of passing, already parsed; null when the memorial has none. */
  passingDate: Date | null;
  theme: ThemeName;
  arabicDigits: boolean;
  now?: Date;
}

/** «٤ أيام تذكّر في ديسمبر», and a gentler line when the month is still empty. */
function rememberedLine(count: number, month: string, arabic: boolean): string {
  if (count <= 0) return formatDigits(`لسه ما تذكّرتش في ${month}`, arabic);
  return formatDigits(`${dayCountLabel(count)} تذكّر في ${month}`, arabic);
}

export function buildWidgetSnapshot(input: WidgetSnapshotInput): WidgetSnapshot {
  const now = input.now ?? new Date();
  const month = monthName(now);
  const passing = input.passingDate;

  return {
    version: WIDGET_SNAPSHOT_VERSION,
    name: input.name.trim(),
    daysSinceText: formatDigits(Math.max(0, Math.floor(input.daysSince)), input.arabicDigits),
    daysSinceLabel: 'يوم من الرحيل',
    rememberedText: rememberedLine(input.rememberedThisMonth, month, input.arabicDigits),
    hijriText: passing ? formatDigits(`${formatHijri(passing)} هـ`, input.arabicDigits) : '',
    gregorianText: passing
      ? formatDigits(format(passing, 'd MMMM yyyy', { locale: ar }), input.arabicDigits)
      : '',
    theme: input.theme,
    updatedAt: now.toISOString(),
  };
}

/** The one line the medium widget prints under the rule, or '' when undated. */
export function widgetDatesLine(snapshot: WidgetSnapshot): string {
  return [snapshot.hijriText, snapshot.gregorianText].filter(Boolean).join(' · ');
}
