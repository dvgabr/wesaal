/**
 * The money the app counts in.
 *
 * An amount is always stored as a plain number; only the label changes. Ahmed
 * asked for the Egyptian pound first — «ج.م» after the number, the way
 * Egyptians write it — and the choice lives in the store beside the theme, so
 * the giving screens and the backup file all agree on it.
 *
 * `formatAmount` reads the active currency the same way `colors` reads the
 * active palette: set once at the root, read wherever it is printed, so no
 * screen has to thread a currency through its props.
 */
export type CurrencyCode = 'EGP' | 'SAR' | 'AED' | 'KWD' | 'QAR' | 'JOD' | 'USD' | 'EUR' | 'GBP';

export interface Currency {
  code: CurrencyCode;
  /** Printed after the number, in Arabic. */
  label: string;
  /** The same label for an English screen: «E£» rather than «ج.م». */
  labelEn: string;
  /** What the picker calls it. */
  name: string;
}

const EGYPTIAN_POUND: Currency = {
  code: 'EGP',
  label: 'ج.م',
  labelEn: 'E£',
  name: 'الجنيه المصري',
};

export const CURRENCIES: readonly Currency[] = [
  EGYPTIAN_POUND,
  { code: 'SAR', label: 'ر.س', labelEn: 'SAR', name: 'الريال السعودي' },
  { code: 'AED', label: 'د.إ', labelEn: 'AED', name: 'الدرهم الإماراتي' },
  { code: 'KWD', label: 'د.ك', labelEn: 'KWD', name: 'الدينار الكويتي' },
  { code: 'QAR', label: 'ر.ق', labelEn: 'QAR', name: 'الريال القطري' },
  { code: 'JOD', label: 'د.أ', labelEn: 'JOD', name: 'الدينار الأردني' },
  { code: 'USD', label: '$', labelEn: '$', name: 'الدولار الأمريكي' },
  { code: 'EUR', label: '€', labelEn: '€', name: 'اليورو' },
  { code: 'GBP', label: '£', labelEn: '£', name: 'الجنيه الإسترليني' },
];

/** Egypt is the default: the app is written for an Egyptian reader. */
export const DEFAULT_CURRENCY: CurrencyCode = 'EGP';

let active: CurrencyCode = DEFAULT_CURRENCY;

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && CURRENCIES.some((currency) => currency.code === value);
}

/** Set once at the root; an unknown code falls back rather than printing nothing. */
export function setActiveCurrency(code: CurrencyCode | string | null | undefined): void {
  active = isCurrencyCode(code) ? code : DEFAULT_CURRENCY;
}

export function activeCurrencyCode(): CurrencyCode {
  return active;
}

export function currencyFor(code: CurrencyCode | string | null | undefined): Currency {
  return CURRENCIES.find((currency) => currency.code === code) ?? EGYPTIAN_POUND;
}

/** The label printed after an amount: «ج.م» by default. */
export function currencyLabel(
  code?: CurrencyCode | string | null,
  language: 'ar' | 'en' = 'ar',
): string {
  const currency = currencyFor(code ?? active);
  return language === 'en' ? currency.labelEn : currency.label;
}

/** What a backup file carries when the field is missing (files made before it). */
export function readCurrency(raw: unknown): CurrencyCode {
  return isCurrencyCode(raw) ? raw : DEFAULT_CURRENCY;
}
