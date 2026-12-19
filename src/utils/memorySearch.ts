/**
 * Finding a memory again, and seeing them month by month.
 *
 * Arabic is searched the way it is written loosely: the same word arrives with
 * or without its diacritics, with أ or ا, with ى or ي, with ة or ه. Typing
 * «عيد» should find «العيد», and typing «فاطمه» should find «فاطمة», so the
 * text and the query are both folded to one shape before they are compared.
 *
 * Nothing here needs React Native, so the folding, the grouping and the wording
 * are all tested without a device.
 */
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;

/** One folded shape for a word, used on both the text and the query. */
export function normalizeArabic(text: string): string {
  return text
    .replace(TASHKEEL, '')
    .replace(TATWEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Whether a memory holds the query, in its title, its words, or its tag. */
export function memoryMatches(
  memory: { title: string; body: string; tag?: string },
  query: string,
): boolean {
  const needle = normalizeArabic(query);
  if (!needle) return true;
  const haystack = normalizeArabic(`${memory.title} ${memory.body} ${memory.tag ?? ''}`);
  return haystack.includes(needle);
}

/** The memories that match, in the order they were given. An empty query keeps all. */
export function searchMemories<T extends { title: string; body: string; tag?: string }>(
  memories: T[],
  query: string,
): T[] {
  if (!normalizeArabic(query)) return memories;
  return memories.filter((memory) => memoryMatches(memory, query));
}

/** `2026-12` for a memory written in December 2026, read from its own date. */
export function monthKey(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}`;
}

const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

/** «ديسمبر 2026», the heading a month's memories sit under. */
const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function monthLabel(createdAt: string, language: 'ar' | 'en' = 'ar'): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  const months = language === 'en' ? EN_MONTHS : AR_MONTHS;
  return `${months[date.getMonth()] ?? ''} ${date.getFullYear()}`;
}

/** «3 ذكريات فيها «عيد»» / «مفيش ذكرى فيها «كذا»». */
export function memorySearchLine(
  count: number,
  query: string,
  language: 'ar' | 'en' = 'ar',
): string {
  const word = query.trim();
  if (!word) return '';
  if (language === 'en') {
    if (count === 0) return `No memory mentions “${word}”`;
    if (count === 1) return `One memory mentions “${word}”`;
    return `${count} memories mention “${word}”`;
  }
  if (count === 0) return `مفيش ذكرى فيها «${word}»`;
  if (count === 1) return `ذكرى واحدة فيها «${word}»`;
  if (count === 2) return `ذكرتان فيهما «${word}»`;
  if (count <= 10) return `${count} ذكريات فيها «${word}»`;
  return `${count} ذكرى فيها «${word}»`;
}
