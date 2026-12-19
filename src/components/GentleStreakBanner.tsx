import { StyleSheet, Text, View } from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { useTranslation } from '../i18n/useTranslation';

import {themedStyles, fonts, radii, activeTextDirection, activeTextAlign} from '../theme';
import { dayCountPhrase } from '../utils/remembrance';
import { Card } from './Card';

interface GentleStreakBannerProps {
  name: string;
  /** Days this month on which something was done for this person. */
  days: number;
  month: string;
}

/**
 * A count that can only encourage. It never says «انقطعت» and never resets to
 * zero with a warning: a quiet month simply reads as a quiet month.
 */
export function GentleStreakBanner({ name, days, month }: GentleStreakBannerProps) {
  const format = useDigits();
  const { t, language } = useTranslation();
  const empty = days === 0;

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.label}>{t('streak.label', { month })}</Text>
          <Text style={styles.value}>
            {empty
              ? t('streak.empty', { name, month })
              : format(
                  t('streak.count', {
                    name,
                    days: dayCountPhrase(days, language),
                  }),
                )}
          </Text>
        </View>
        <View style={[styles.counter, empty && styles.counterEmpty]}>
          <Text style={[styles.count, empty && styles.countEmpty]}>{format(days)}</Text>
        </View>
      </View>
      <Text style={styles.hint}>
        {t('streak.note')}
      </Text>
    </Card>
  );
}

const styles = themedStyles((c) => ({
  card: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, gap: 2 },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  value: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 24,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  counter: {
    minWidth: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterEmpty: { backgroundColor: c.tile, borderColor: c.border },
  count: {
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
  },
  countEmpty: { color: c.textMuted },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 17,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
