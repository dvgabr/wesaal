import { BookOpen, Trash2 } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { useTranslation } from '../i18n/useTranslation';
import type { Khatma } from '../store/types';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { khatmaProgress, khatmaTitle } from '../utils/khatma';
import { Card } from './Card';
import { PressableScale } from './PressableScale';

interface KhatmaCardProps {
  khatmas: Khatma[];
  /** A date already written the way the app writes dates, for an unnamed khatma. */
  today: string;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onToggleJuz: (id: string, juz: number) => void;
}

/**
 * «ختمة القرآن»: one or more khatmas per memorial, thirty juz each.
 *
 * The grid is the whole interaction: tap a juz to mark it read, tap it again to
 * take the mark off. The bar and the percentage follow from the same numbers,
 * so nothing has to be kept in step by hand.
 */
export function KhatmaCard({ khatmas, today, onAdd, onDelete, onToggleJuz }: KhatmaCardProps) {
  const format = useDigits();
  const { t, language } = useTranslation();

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{t('khatma.title')}</Text>
          <Text style={styles.hint}>
            {khatmas.length === 0
              ? t('khatma.hintEmpty')
              : t('khatma.hintProgress')}
          </Text>
        </View>
        <BookOpen size={18} color={colors.accent} strokeWidth={1.8} />
      </View>

      {khatmas.map((khatma) => {
        const progress = khatmaProgress(khatma);
        return (
          <View key={khatma.id} style={styles.khatma}>
            <View style={styles.row}>
              <Text style={styles.khatmaTitle}>{khatmaTitle(khatma, today, language)}</Text>
              <View style={styles.actions}>
                <Text style={[styles.value, progress.complete && styles.done]}>
                  {/* An RLM keeps the sign after the number when the digits are
                      Western: without it the line reads «٪23». In English the
                      sign is the plain one and needs no mark. */}
                  {t('khatma.progress', {
                    done: format(progress.done),
                    total: format(progress.total),
                  })}{' '}
                  · {language === 'en' ? '' : '\u200F'}
                  {format(progress.percent)}
                  {language === 'en' ? '%' : '٪'}
                </Text>
                <PressableScale
                  onPress={() => {
                    tapFeedback();
                    onDelete(khatma.id);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('khatma.deleteA11y')}
                >
                  <Trash2 size={14} color={colors.danger} strokeWidth={1.9} />
                </PressableScale>
              </View>
            </View>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  progress.complete && styles.fillDone,
                  { width: `${progress.percent}%` },
                ]}
              />
            </View>

            <View style={styles.grid}>
              {Array.from({ length: progress.total }, (_, index) => index + 1).map((juz) => {
                const read = khatma.juz.includes(juz);
                return (
                  <PressableScale
                    key={juz}
                    onPress={() => {
                      tapFeedback();
                      onToggleJuz(khatma.id, juz);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: read }}
                    accessibilityLabel={read ? t('khatma.juzRead', { n: juz }) : t('khatma.juzA11y', { n: juz })}
                    style={[styles.cell, read && styles.cellRead]}
                  >
                    <Text style={[styles.cellText, read && styles.cellTextRead]}>{format(juz)}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>
        );
      })}

      <PressableScale
        onPress={() => {
          tapFeedback();
          onAdd();
        }}
        accessibilityRole="button"
        accessibilityLabel={t('khatma.addA11y')}
        style={styles.addButton}
      >
        <Text style={styles.addLabel}>{t('khatma.add')}</Text>
      </PressableScale>
    </Card>
  );
}

const styles = themedStyles((c) => ({
  card: { gap: 14 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  headerText: { flex: 1, gap: 4 },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  khatma: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  khatmaTitle: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  value: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  done: { color: c.accentText },
  track: { height: 6, borderRadius: 3, backgroundColor: c.tile, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  fillDone: { backgroundColor: c.accent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
  },
  cellRead: { backgroundColor: c.primary, borderColor: c.primary },
  cellText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 16,
    color: c.textSecondary,
  },
  cellTextRead: { color: c.white },
  addButton: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  addLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
}));
