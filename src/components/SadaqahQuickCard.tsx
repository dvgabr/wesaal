import { BookOpen, ChevronLeft, Droplets, HandCoins, Plus, UtensilsCrossed } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SADAQAH_KINDS, type SadaqahEntry, type SadaqahKind } from '../store/types';
import { themedStyles, colors, fonts, radii, activeTextDirection, activeTextAlign} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { useDigits } from '../hooks/useDigits';
import type { StringKey } from '../i18n/strings';
import { useTranslation } from '../i18n/useTranslation';
import { sadaqahTotals, formatAmount } from '../utils/sadaqah';
import { Card } from './Card';
import { PressableScale } from './PressableScale';

const ICONS: Record<SadaqahKind, typeof HandCoins> = {
  money: HandCoins,
  water: Droplets,
  food: UtensilsCrossed,
  quran: BookOpen,
};

interface SadaqahQuickCardProps {
  entries: SadaqahEntry[];
  onAdd: (kind: SadaqahKind) => void;
  onOpenLog: () => void;
}

/**
 * What has been given so far, and one tap to add more.
 *
 * It reads the same entries and the same store action as the giving log, so a
 * quick add here appears there immediately, and nothing is counted twice.
 */
export function SadaqahQuickCard({ entries, onAdd, onOpenLog }: SadaqahQuickCardProps) {
  const format = useDigits();
  const { t, language } = useTranslation();
  const kindLabel = (key: SadaqahKind) => t(`kind.${key}` as StringKey);
  /** Four buttons share one row, so the quick add says the kind in one word. */
  const quickLabel = (key: SadaqahKind) => t(`quick.${key}` as StringKey);
  const totals = sadaqahTotals(entries);
  const [note, setNote] = useState<string | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (noteTimer.current) clearTimeout(noteTimer.current);
    },
    [],
  );

  const record = (kind: SadaqahKind) => {
    tapFeedback();
    onAdd(kind);
    setNote(t('log.saved', { label: kindLabel(kind) }));
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), 2600);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('quick.title')}</Text>
        <PressableScale
          onPress={onOpenLog}
          haptic
          accessibilityRole="button"
          accessibilityLabel={t('quick.openLog')}
          scaleTo={0.94}
        >
          <View style={styles.logLink}>
            <Text style={styles.logLabel}>{t('quick.allLog')}</Text>
            <ChevronLeft size={14} color={colors.primary} strokeWidth={2.1} />
          </View>
        </PressableScale>
      </View>

      <View style={styles.totals}>
        {SADAQAH_KINDS.map((kind) => {
          const Icon = ICONS[kind.key];
          return (
            <View key={kind.key} style={styles.totalCell}>
              <Icon size={15} color={colors.primary} strokeWidth={1.8} />
              <Text style={styles.totalValue}>{format(totals.counts[kind.key])}</Text>
              <Text style={styles.totalLabel}>{kindLabel(kind.key)}</Text>
            </View>
          );
        })}
      </View>

      {totals.juz > 0 || totals.amount > 0 ? (
        <Text style={styles.juz}>
          {[
            totals.juz > 0 ? t('log.juzRead', { count: format(totals.juz) }) : null,
            totals.amount > 0 ? t('log.amounts', { amount: format(formatAmount(totals.amount, language)) }) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      ) : null}

      <View style={styles.quickRow}>
        {SADAQAH_KINDS.map((kind) => {
          return (
            <PressableScale
              key={kind.key}
              haptic
              onPress={() => record(kind.key)}
              accessibilityRole="button"
              accessibilityLabel={t('quick.addKind', { label: kindLabel(kind.key) })}
              style={styles.quickPressable}
            >
              <View style={styles.quick}>
                <Plus size={13} color={colors.primary} strokeWidth={2.2} />
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {quickLabel(kind.key)}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>

      <Text style={note ? styles.noteDone : styles.note}>
        {note ??
          (totals.total === 0
            ? t('quick.empty')
            : t('quick.total', { count: format(totals.total) }))}
      </Text>
    </Card>
  );
}

const styles = themedStyles((c) => ({
  card: { gap: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  logLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  logLabel: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.primary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  totals: { flexDirection: 'row', gap: 8 },
  totalCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingVertical: 9,
  },
  totalValue: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 24,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  totalLabel: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  juz: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickPressable: { flex: 1 },
  quick: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    backgroundColor: c.primaryFaint,
    paddingVertical: 9,
    paddingHorizontal: 2,
  },
  quickLabel: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.primary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  note: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  noteDone: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.primary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
