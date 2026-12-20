import { format, parseISO } from 'date-fns';
import { dateLocale } from '../utils/dateLocale';
import {Text, View} from 'react-native';

import type { Letter } from '../store/types';
import {themedStyles, fonts, activeTextDirection, activeTextAlign} from '../theme';
import { Card } from './Card';
import { PressableScale } from './PressableScale';
import { useTranslation } from '../i18n/useTranslation';

interface UnsentLetterCardProps {
  letter: Letter;
  onPress: () => void;
}

function formatDay(iso: string, language: 'ar' | 'en'): string {
  const parsed = parseISO(iso);
  return Number.isNaN(parsed.getTime())
    ? ''
    : format(parsed, 'd MMMM yyyy', { locale: dateLocale(language) });
}

/**
 * A letter that was never sent, kept as written. It is deliberately not
 * shareable: the point is that it stays here.
 */
export function UnsentLetterCard({ letter, onPress }: UnsentLetterCardProps) {
  const { t, language } = useTranslation();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      accessibilityRole="button"
      accessibilityLabel={letter.title || t('ui.letter')}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {letter.title || t('ui.letterUntitled')}
          </Text>
          <Text style={styles.date}>{formatDay(letter.createdAt, language)}</Text>
        </View>
        <Text style={styles.badge}>{t('ui.letterBadge')}</Text>
        <Text style={styles.body} numberOfLines={5}>
          {letter.body}
        </Text>
      </Card>
    </PressableScale>
  );
}

const styles = themedStyles((c) => ({
  card: { gap: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 26,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  date: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  badge: {
    textAlign: activeTextAlign(),
    alignSelf: 'flex-start',
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.accentText,
    backgroundColor: c.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    overflow: 'hidden',
    writingDirection: activeTextDirection(),
  },
  body: {
    fontFamily: fonts.dua,
    fontSize: 15,
    lineHeight: 28,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
