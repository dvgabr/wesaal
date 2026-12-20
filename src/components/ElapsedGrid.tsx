import { useEffect, useState } from 'react';
import {Text, View} from 'react-native';

import { useTranslation } from '../i18n/useTranslation';
import { useDigits } from '../hooks/useDigits';
import {direction, radii, themedStyles, fonts, activeTextDirection} from '../theme';
import { getElapsedBreakdown } from '../utils/time';

interface ElapsedGridProps {
  dateOfDeath: string;
}

interface Cell {
  label: string;
  value: number;
}

function formatCellValue(value: number): string {
  // Plain digits, no grouping: keeps every cell the same width as it ticks.
  return `${Math.max(0, Math.floor(value))}`;
}

/**
 * Every cell now holds a small part of one span (two digits at most: days never
 * pass 30, hours never pass 24, minutes and seconds never pass 59), so the type
 * stays steady; the step-down stays as a guard for long text.
 */
function valueFontSize(value: number): number {
  const digits = formatCellValue(value).length;
  if (digits <= 4) return 21;
  if (digits <= 6) return 19;
  if (digits <= 8) return 17;
  return 15;
}

export function ElapsedGrid({ dateOfDeath }: ElapsedGridProps) {
  const format = useDigits();
  const { t } = useTranslation();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const elapsed = getElapsedBreakdown(dateOfDeath, now);

  const cells: Cell[] = [
    { label: t('elapsed.years'), value: elapsed.years },
    { label: t('elapsed.months'), value: elapsed.months },
    { label: t('elapsed.days'), value: elapsed.days },
    { label: t('elapsed.hours'), value: elapsed.hours },
    { label: t('elapsed.minutes'), value: elapsed.minutes },
    { label: t('elapsed.seconds'), value: elapsed.seconds },
  ];

  const rows = [cells.slice(0, 3), cells.slice(3, 6)];

  return (
    <View style={styles.wrapper}>
      {rows.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.row}>
          {row.map((cell) => (
            <View key={cell.label} style={styles.cell}>
              <Text
                style={[styles.value, { fontSize: valueFontSize(cell.value) }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.62}
              >
                {format(formatCellValue(cell.value))}
              </Text>
              <Text style={styles.label}>{cell.label}</Text>
            </View>
          ))}
        </View>
      ))}
      <Text style={styles.caption}>
        {elapsed.isFuture ? t('elapsed.future') : t('elapsed.note')}
      </Text>
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: {
    gap: 8,
  },
  row: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  cell: {
    flex: 1,
    backgroundColor:
      direction.tile === 'ink'
        ? c.counterFill
        : direction.tile === 'tint'
          ? c.primaryFaint
          : c.tile,
    borderRadius: direction.tile === 'ink' ? radii.md : 14,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontFamily: fonts.bold,
    lineHeight: 30,
    color: direction.tile === 'ink' ? c.counterInk : c.primary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: direction.tile === 'ink' ? c.counterInk : c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    marginTop: 2,
  },
}));
