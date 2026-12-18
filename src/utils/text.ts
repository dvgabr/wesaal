export type Gender = 'male' | 'female';

/**
 * Arabic is a gendered language: every supplication for the deceased needs the
 * right pronoun (له / لها) and every verb addressed to the user needs the right
 * ending (ادعُ / ادعي). Dua templates carry tokens, and this is the single place
 * that resolves them, so a copy is never half-masculine.
 */
const TOKENS: Record<string, Record<Gender, string>> = {
  hu: { male: 'ه', female: 'ها' },
  himHer: { male: 'له', female: 'لها' },
  huwa: { male: 'هو', female: 'هي' },
  who: { male: 'الذي', female: 'التي' },
  was: { male: 'كان', female: 'كانت' },
  hisHerName: { male: 'اسمه', female: 'اسمها' },
};

const TOKEN_ORDER = ['himHer', 'hisHerName', 'huwa', 'who', 'was', 'hu'] as const;

export function genderize(text: string, gender: Gender, name?: string): string {
  let out = text;
  if (name) out = out.split('{name}').join(name);
  for (const token of TOKEN_ORDER) {
    const values = TOKENS[token];
    if (!values) continue;
    out = out.split(`{${token}}`).join(values[gender]);
  }
  return out;
}

/** Drops any unresolved token so raw braces can never reach the screen. */
export function stripTokens(text: string): string {
  return text.replace(/\{[a-zA-Z]+\}/g, '');
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.max(0, Math.floor(value)).toLocaleString('en-US');
}

export function pluralizeDays(count: number): string {
  if (count === 1) return 'يوم';
  if (count === 2) return 'يومين';
  if (count >= 3 && count <= 10) return 'أيام';
  return 'يوماً';
}
