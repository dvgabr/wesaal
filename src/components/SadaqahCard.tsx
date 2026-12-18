import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { BookOpen, Droplets, HandCoins, Trash2, UtensilsCrossed } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { SADAQAH_KINDS, type SadaqahEntry, type SadaqahKind } from '../store/types';
import { sadaqahTotals } from '../utils/sadaqah';
import {themedStyles, colors, fonts} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { Card } from './Card';
import { PressableScale } from './PressableScale';

const ICONS: Record<SadaqahKind, typeof HandCoins> = {
  money: HandCoins,
  water: Droplets,
  food: UtensilsCrossed,
  quran: BookOpen,
};

interface SadaqahCardProps {
  entries: SadaqahEntry[];
  onAdd: (kind: SadaqahKind) => void;
  onDelete: (id: string) => void;
}

function formatDay(iso: string): string {
  const parsed = parseISO(iso);
  return Number.isNaN(parsed.getTime()) ? '' : format(parsed, 'd MMMM yyyy', { locale: ar });
}

/**
 * A quiet giving log: one tap records what you did today, and the summary
 * counts what has been given in this memorial's name. Nothing is scored.
 */
export function SadaqahCard({ entries, onAdd, onDelete }: SadaqahCardProps) {
  const totals = sadaqahTotals(entries);
  const counts = SADAQAH_KINDS.map((kind) => ({ ...kind, count: totals.counts[kind.key] }));
  const juzTotal = totals.juz;

  return (
    <View style={styles.wrapper}>
      <Card style={styles.summary}>
        <Text style={styles.summaryTitle}>ما أهديته حتى الآن</Text>
        <View style={styles.summaryRow}>
          {counts.map((item) => {
            const Icon = ICONS[item.key];
            return (
              <View key={item.key} style={styles.summaryCell}>
                <Icon size={16} color={colors.primary} strokeWidth={1.8} />
                <Text style={styles.summaryValue}>{item.count}</Text>
                <Text style={styles.summaryLabel}>{item.label}</Text>
              </View>
            );
          })}
        </View>
        {juzTotal > 0 ? (
          <Text style={styles.juz}>{`أجزاء مقروءة: ${juzTotal}`}</Text>
        ) : null}
      </Card>

      <Card style={styles.addCard}>
        <Text style={styles.addTitle}>أضف اليوم</Text>
        <View style={styles.kinds}>
          {SADAQAH_KINDS.map((kind) => {
            const Icon = ICONS[kind.key];
            return (
              <PressableScale
                key={kind.key}
                haptic
                onPress={() => {
                  tapFeedback();
                  onAdd(kind.key);
                }}
                accessibilityRole="button"
                accessibilityLabel={`تسجيل ${kind.label}`}
                style={styles.kindPressable}
              >
                <View style={styles.kind}>
                  <Icon size={16} color={colors.primary} strokeWidth={1.8} />
                  <Text style={styles.kindLabel}>{kind.label}</Text>
                </View>
              </PressableScale>
            );
          })}
        </View>
      </Card>

      {entries.length === 0 ? (
        <Card style={styles.empty}>
          <Text style={styles.emptyTitle}>لا يوجد شيء مسجّل بعد</Text>
          <Text style={styles.emptyHint}>
            سجّل صدقة صغيرة، أو سقيا ماء، أو جزءًا من القرآن، باسم من تحب.
          </Text>
        </Card>
      ) : (
        entries.map((entry) => {
          const Icon = ICONS[entry.kind];
          const label = SADAQAH_KINDS.find((kind) => kind.key === entry.kind)?.label ?? '';
          return (
            <Card key={entry.id} style={styles.entry}>
              <View style={styles.entryIcon}>
                <Icon size={15} color={colors.primary} strokeWidth={1.8} />
              </View>
              <View style={styles.entryBody}>
                <Text style={styles.entryTitle}>{label}</Text>
                <Text style={styles.entryDate}>{formatDay(entry.createdAt)}</Text>
              </View>
              <PressableScale
                onPress={() => onDelete(entry.id)}
                accessibilityRole="button"
                accessibilityLabel="حذف السجل"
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
    textAlign: 'right',
    writingDirection: 'rtl',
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
    writingDirection: 'rtl',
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
    writingDirection: 'rtl',
  },
  juz: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  addCard: { gap: 10 },
  addTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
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
  kindLabel: {
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: c.primary,
    writingDirection: 'rtl',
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
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  entryDate: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  emptyTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  emptyHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingHorizontal: 14,
  },
}));
