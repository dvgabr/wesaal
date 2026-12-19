import { useEffect, useMemo } from 'react';

import { useActiveMemorial, useMemorialStore } from '../store/useMemorialStore';
import { daysThisMonth } from '../utils/remembrance';
import { calendarDaysBetween, parseDeathDate } from '../utils/time';
import { clearWidgetSnapshot, pushWidgetSnapshot } from '../utils/widgetBridge';
import { buildWidgetSnapshot } from '../utils/widgetSnapshot';

/**
 * Keeps the home-screen widget in step with the app.
 *
 * It re-runs only when something the widget shows changes: the open memorial,
 * its date, the days remembered this month, the theme, or the digits setting.
 * A build without the widget does nothing at all.
 */
export function useWidgetSync(): void {
  const memorial = useActiveMemorial();
  const theme = useMemorialStore((state) => state.theme);
  const arabicDigits = useMemorialStore((state) => state.arabicDigits);
  const days = useMemorialStore((state) =>
    memorial ? state.remembranceDays[memorial.id] : undefined,
  );

  const snapshot = useMemo(() => {
    if (!memorial) return null;
    const passingDate = parseDeathDate(memorial.dateOfDeath);
    return buildWidgetSnapshot({
      name: memorial.name,
      daysSince: passingDate ? calendarDaysBetween(passingDate, new Date()) : 0,
      rememberedThisMonth: daysThisMonth(days ?? []),
      passingDate,
      theme,
      arabicDigits,
    });
  }, [memorial, days, theme, arabicDigits]);

  useEffect(() => {
    if (!snapshot) {
      clearWidgetSnapshot();
      return;
    }
    pushWidgetSnapshot(snapshot);
  }, [snapshot]);
}
