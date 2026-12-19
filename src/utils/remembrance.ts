/**
 * Days on which the user actually did something for someone they remember.
 *
 * A day counts once, however many duas or tasbih taps it holds, and nothing is
 * ever taken away for a quiet week: the month simply shows how many days were
 * remembered so far.
 */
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

/** Local calendar day as `yyyy-mm-dd`, so a day never splits at midnight UTC. */
export function dayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Adds today to the list once, newest first, and keeps a year of history. */
export function withToday(days: string[], date: Date = new Date()): string[] {
  const key = dayKey(date);
  if (days.includes(key)) return days;
  return [key, ...days].sort().reverse().slice(0, 400);
}

/** How many remembered days fall in the same month as `now`. */
export function daysThisMonth(days: string[], now: Date = new Date()): number {
  const prefix = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}`;
  return days.filter((day) => day.startsWith(prefix)).length;
}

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

export function monthName(now: Date = new Date(), language: 'ar' | 'en' = 'ar'): string {
  const months = language === 'en' ? EN_MONTHS : AR_MONTHS;
  return months[now.getMonth()] ?? '';
}

/**
 * «يوم واحد», «يومين», «٣ أيام», «١٢ يومًا» — counted the way Arabic counts
 * after «بعد» or «في», which is the only place the label is used.
 */
export function dayCountLabel(count: number, language: 'ar' | 'en' = 'ar'): string {
  if (language === 'en') return count === 1 ? 'one day' : `${count} days`;
  if (count === 1) return 'يوم واحد';
  if (count === 2) return 'يومين';
  if (count >= 3 && count <= 10) return `${count} أيام`;
  return `${count} يومًا`;
}

/** The same count as a phrase that follows a verb: «تذكّرت فاطمة في يومين». */
export function dayCountPhrase(count: number, language: 'ar' | 'en' = 'ar'): string {
  return language === 'en' ? dayCountLabel(count, 'en') : `في ${dayCountLabel(count)}`;
}
