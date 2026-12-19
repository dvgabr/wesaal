import { useEffect, useState } from 'react';
import {Text, View} from 'react-native';

import { useDigits } from '../hooks/useDigits';
import {themedStyles, fonts} from '../theme';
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
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const elapsed = getElapsedBreakdown(dateOfDeath, now);

  const cells: Cell[] = [
    { label: 'سنة', value: elapsed.years },
    { label: 'شهر', value: elapsed.months },
    { label: 'يوم', value: elapsed.days },
    { label: 'ساعة', value: elapsed.hours },
    { label: 'دقيقة', value: elapsed.minutes },
    { label: 'ثانية', value: elapsed.seconds },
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
        {elapsed.isFuture
          ? 'التاريخ المختار بعد اليوم.'
          : 'مدة واحدة متصلة من تاريخ الوفاة. الساعات والدقائق والثواني من بداية اليوم الجاري.'}
      </Text>
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  cell: {
    flex: 1,
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontFamily: fonts.bold,
    lineHeight: 30,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 2,
  },
}));
