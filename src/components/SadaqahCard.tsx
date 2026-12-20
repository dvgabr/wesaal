import { format, parseISO } from 'date-fns';
import { dateLocale } from '../utils/dateLocale';
import {
  BookOpen,
  Droplets,
  HandCoins,
  Minus,
  Plus,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SADAQAH_KINDS, type SadaqahEntry, type SadaqahKind } from '../store/types';
import { useDigits } from '../hooks/useDigits';
import type { StringKey } from '../i18n/strings';
import { useTranslation } from '../i18n/useTranslation';
import {
  formatAmount,
  givingSummary,
  parseAmount,
  sadaqahTotals,
  sadaqahTotalsForMonth,
} from '../utils/sadaqah';
import {themedStyles, colors, fonts, activeTextDirection, activeTextAlign} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { Card } from './Card';
import { TranslatedText } from './TranslatedText';
import { Field } from './Field';
import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';

const ICONS: Record<SadaqahKind, typeof HandCoins> = {
  money: HandCoins,
  water: Droplets,
  food: UtensilsCrossed,
  quran: BookOpen,
};

/** A whole Qur'an is thirty juz, so the stepper cannot go past one khatma. */
const MAX_JUZ = 30;

export interface SadaqahDraft {
  kind: SadaqahKind;
  note?: string;
  juz?: number;
  amount?: number;
}

interface SadaqahCardProps {
  entries: SadaqahEntry[];
  onAdd: (draft: SadaqahDraft) => void;
  onDelete: (id: string) => void;
}

function formatDay(iso: string, language: 'ar' | 'en'): string {
  const parsed = parseISO(iso);
  return Number.isNaN(parsed.getTime())
    ? ''
    : format(parsed, 'd MMMM yyyy', { locale: dateLocale(language) });
}

/**
 * A quiet giving log: record what you did today, and see what has been given
 * in this memorial's name. Nothing is scored.
 *
 * The composer is here rather than on the home card because this is where the
 * detail belongs: how many juz were read, how much was given, and a line about
 * it. The home card stays a single tap. Both write the same store action, so
 * an entry made in either place is the same entry.
 */
export function SadaqahCard({ entries, onAdd, onDelete }: SadaqahCardProps) {
  const format = useDigits();
  const { t, language } = useTranslation();
  const kindLabel = (key: SadaqahKind) => t(`kind.${key}` as StringKey);
  const totals = sadaqahTotals(entries);
  const counts = SADAQAH_KINDS.map((kind) => ({ ...kind, count: totals.counts[kind.key] }));
  // What this month holds, next to what the whole log holds: the log is a
  // record, and a record is more useful with a period on it.
  const monthTotals = sadaqahTotalsForMonth(entries);
  const monthLine =
    monthTotals.total > 0
      ? t('log.thisMonth', { summary: givingSummary(monthTotals, language) })
      : t('log.noMonth');

  const [kind, setKind] = useState<SadaqahKind>('money');
  const [juz, setJuz] = useState(1);
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  const amount = parseAmount(amountText);
  const canSave = kind !== 'money' || amountText.trim().length === 0 || amount !== undefined;

  const record = () => {
    if (!canSave) return;
    tapFeedback();
    onAdd({
      kind,
      note,
      juz: kind === 'quran' ? juz : undefined,
      amount: kind === 'money' ? amount : undefined,
    });
    setSaved(t('log.saved', { label: kindLabel(kind) }));
    setAmountText('');
    setNote('');
    setJuz(1);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(null), 2800);
  };

  return (
    <View style={styles.wrapper}>
      <Card style={styles.summary}>
        <Text style={styles.summaryTitle}>{t('log.title')}</Text>
        <View style={styles.summaryRow}>
          {counts.map((item) => {
            const Icon = ICONS[item.key];
            return (
              <View key={item.key} style={styles.summaryCell}>
                <Icon size={16} color={colors.primary} strokeWidth={1.8} />
                <Text style={styles.summaryValue}>{format(item.count)}</Text>
                <Text style={styles.summaryLabel}>{kindLabel(item.key)}</Text>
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
        <View style={styles.summaryDivider} />
        <Text style={styles.monthLine}>{monthLine}</Text>
      </Card>

      <Card style={styles.addCard}>
        <Text style={styles.addTitle}>{t('log.addTitle')}</Text>

        <View style={styles.kinds}>
          {SADAQAH_KINDS.map((item) => {
            const Icon = ICONS[item.key];
            const active = item.key === kind;
            return (
              <PressableScale
                key={item.key}
                haptic
                onPress={() => {
                  setKind(item.key);
                  setSaved(null);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t('log.kindA11y', { label: kindLabel(item.key) })}
                style={styles.kindPressable}
              >
                <View style={[styles.kind, active && styles.kindActive]}>
                  <Icon
                    size={16}
                    color={active ? colors.primary : colors.textSecondary}
                    strokeWidth={1.8}
                  />
                  <Text style={[styles.kindLabel, !active && styles.kindLabelIdle]}>
                    {kindLabel(item.key)}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </View>

        {kind === 'quran' ? (
          <View style={styles.detail}>
            <View style={styles.detailText}>
              <Text style={styles.detailLabel}>{t('log.juzLabel')}</Text>
              <Text style={styles.detailHint}>{t('log.juzHint')}</Text>
            </View>
            <View style={styles.stepper}>
              <PressableScale
                haptic
                onPress={() => setJuz((value) => Math.max(1, value - 1))}
                accessibilityRole="button"
                accessibilityLabel={t('log.juzLess')}
                scaleTo={0.9}
              >
                <View style={styles.stepButton}>
                  <Minus size={14} color={colors.primary} strokeWidth={2.2} />
                </View>
              </PressableScale>
              <Text style={styles.stepValue}>{juz}</Text>
              <PressableScale
                haptic
                onPress={() => setJuz((value) => Math.min(MAX_JUZ, value + 1))}
                accessibilityRole="button"
                accessibilityLabel={t('log.juzMore')}
                scaleTo={0.9}
              >
                <View style={styles.stepButton}>
                  <Plus size={14} color={colors.primary} strokeWidth={2.2} />
                </View>
              </PressableScale>
            </View>
          </View>
        ) : null}

        {kind === 'money' ? (
          <Field
            label={t('log.amountLabel')}
            value={amountText}
            onChangeText={setAmountText}
            placeholder={t('log.amountPlaceholder')}
            keyboardType="decimal-pad"
            maxLength={9}
            helper={amountText.length > 0 && amount === undefined ? t('log.amountHelper') : undefined}
          />
        ) : null}

        <Field
          label={t('log.noteLabel')}
          value={note}
          onChangeText={setNote}
          placeholder={t('log.notePlaceholder')}
          maxLength={120}
        />

        <PrimaryButton label={t('log.save')} onPress={record} disabled={!canSave} />
        {saved ? <TranslatedText style={styles.saved} text={saved} /> : null}
      </Card>

      {entries.length === 0 ? (
        <Card style={styles.empty}>
          <Text style={styles.emptyTitle}>{t('log.emptyTitle')}</Text>
          <Text style={styles.emptyHint}>
            {t('log.emptyHint')}
          </Text>
        </Card>
      ) : (
        entries.map((entry) => {
          const Icon = ICONS[entry.kind];
          const label = kindLabel(entry.kind);
          const detail = [
            entry.juz
              ? `${entry.juz} ${entry.juz === 1 ? t('log.juzOne') : t('log.juzMany')}`
              : null,
            entry.amount ? format(formatAmount(entry.amount, language)) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <Card key={entry.id} style={styles.entry}>
              <View style={styles.entryIcon}>
                <Icon size={15} color={colors.primary} strokeWidth={1.8} />
              </View>
              <View style={styles.entryBody}>
                <Text style={styles.entryTitle}>{detail ? `${label} · ${detail}` : label}</Text>
                <Text style={styles.entryDate}>{format(formatDay(entry.createdAt, language))}</Text>
                {entry.note ? <Text style={styles.entryNote}>{entry.note}</Text> : null}
              </View>
              <PressableScale
                onPress={() => onDelete(entry.id)}
                accessibilityRole="button"
                accessibilityLabel={t('log.deleteA11y')}
                scaleTo={0.9}
              >
                <Trash2 size={15} color={colors.textMuted} strokeWidth={1.8} />
              </PressableScale>
            </Card>
          );
        })
      )}
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: { gap: 10 },
  summary: { gap: 12 },
  summaryTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingVertical: 10,
  },
  summaryValue: {
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textSecondary,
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
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.divider,
    marginVertical: 2,
  },
  monthLine: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  addCard: { gap: 10 },
  addTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  kinds: { flexDirection: 'row', gap: 8 },
  kindPressable: { flex: 1 },
  kind: {
    alignItems: 'center',
    gap: 4,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    backgroundColor: c.surface,
    paddingVertical: 10,
  },
  kindActive: { backgroundColor: c.primaryFaint, borderColor: c.primarySoft },
  kindLabel: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
  kindLabelIdle: { fontFamily: fonts.medium, color: c.textSecondary },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailText: { flex: 1, gap: 2 },
  detailLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  detailHint: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
  },
  stepValue: {
    minWidth: 34,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    writingDirection: activeTextDirection(),
  },
  saved: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.primary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  entryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryBody: { flex: 1, gap: 1 },
  entryTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  entryDate: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  entryNote: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
    marginTop: 2,
  },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  emptyTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  emptyHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    paddingHorizontal: 14,
  },
}));
