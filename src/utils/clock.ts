/**
 * Times as they are said in Egypt, on a 12-hour clock.
 *
 * The store keeps every hour as 24-hour (`hour: 20`), which is what the
 * notification trigger needs; only the label is 12-hour. «12 ص» is midnight and
 * «12 م» is noon, so no hour reads «0».
 */
export function hourLabel(hour24: number, language: 'ar' | 'en' = 'ar'): string {
  const hour = ((Math.round(hour24) % 24) + 24) % 24;
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  if (language === 'en') return `${twelve} ${hour < 12 ? 'AM' : 'PM'}`;
  const period = hour < 12 ? 'ص' : 'م';
  return `${twelve} ${period}`;
}
