/**
 * The same numbers, written the way the reader reads them.
 *
 * The app's figures are computed and stored as ordinary numbers; only their
 * shape on screen changes. «٠١٢٣» is what an Egyptian reads without a second
 * look, and it is a setting rather than a default because a form field that
 * accepts both must not look like it only accepts one.
 *
 * Kept free of React Native so the mapping is tested without a device.
 */
const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

/** Every Western digit in a string becomes its Arabic-Indic twin. */
export function toArabicDigits(text: string): string {
  return text.replace(/[0-9]/g, (digit) => ARABIC_INDIC[Number(digit)] ?? digit);
}

/** The same string back to Western digits, for anything that must parse. */
export function toWesternDigits(text: string): string {
  return text.replace(/[\u0660-\u0669]/g, (digit) => `${digit.charCodeAt(0) - 0x0660}`);
}

/** A number or a finished sentence, in whichever digits the user chose. */
export function formatDigits(value: string | number, arabic: boolean): string {
  const text = typeof value === 'number' ? `${value}` : value;
  return arabic ? toArabicDigits(text) : text;
}
