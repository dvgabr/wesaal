import { Target, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { SADAQAH_KINDS, type SadaqahEntry, type SadaqahGoal, type SadaqahKind, type SadaqahPeriod } from '../store/types';
import { colors, fonts, themedStyles, activeTextDirection} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { goalLine, goalProgress, periodLabel } from '../utils/sadaqah';
import { Card } from './Card';
import { Chip } from './Chip';
import { Field } from './Field';
import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';

interface SadaqahGoalsProps {
  goals: SadaqahGoal[];
  /** Every entry of this memorial; progress is counted from them. */
  entries: SadaqahEntry[];
  onAdd: (input: { kind: SadaqahKind; target: number; period: SadaqahPeriod }) => void;
  onDelete: (id: string) => void;
}

const PERIODS: { key: SadaqahPeriod; label: string }[] = [
  { key: 'week', label: 'كل أسبوع' },
  { key: 'month', label: 'كل شهر' },
];

/**
 * «أهداف الصدقة»: what the user means to give for this person, and how far
 * they have come this week or this month.
 *
 * A goal is a promise to themselves, so it is counted, never scored: the bar
 * fills from the same entries the log below holds, and giving more than the
 * goal just fills it.
 */
export function SadaqahGoals({ goals, entries, onAdd, onDelete }: SadaqahGoalsProps) {
  const format = useDigits();
  const [kind, setKind] = useState<SadaqahKind>('water');
  const [period, setPeriod] = useState<SadaqahPeriod>('week');
  const [target, setTarget] = useState('');
  const [open, setOpen] = useState(false);

  const parsed = Number(target.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))));
  const canSave = Number.isFinite(parsed) && parsed > 0;

  const save = () => {
    if (!canSave) return;
    tapFeedback();
    onAdd({ kind, target: parsed, period });
    setTarget('');
    setOpen(false);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>أهداف الصدقة</Text>
          <Text style={styles.hint}>
            {goals.length === 0
              ? 'حدّد هدفًا صغيرًا يتكرر، والتقدّم بيتحسب لوحده من اللي بتسجله.'
              : 'التقدّم بيتحسب من السجل تحت، من غير ما تسجّل حاجة مرتين.'}
          </Text>
        </View>
        <Target size={18} color={colors.accent} strokeWidth={1.8} />
      </View>

      {goals.map((goal) => {
        const progress = goalProgress(goal, entries);
        const label = SADAQAH_KINDS.find((item) => item.key === goal.kind)?.label ?? '';
        return (
          <View key={goal.id} style={styles.goal}>
            <View style={styles.goalRow}>
              <Text style={styles.goalTitle}>
                {label} · {periodLabel(goal)}
              </Text>
              <View style={styles.goalActions}>
                <Text style={[styles.goalValue, progress.done && styles.goalDone]}>
                  {goalLine(goal, progress, format)}
                </Text>
                <PressableScale
                  onPress={() => {
                    tapFeedback();
                    onDelete(goal.id);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`حذف هدف ${label}`}
                >
                  <Trash2 size={14} color={colors.danger} strokeWidth={1.9} />
                </PressableScale>
              </View>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  progress.done && styles.fillDone,
                  { width: `${Math.round(progress.ratio * 100)}%` },
                ]}
              />
            </View>
          </View>
        );
      })}

      {open ? (
        <View style={styles.composer}>
          <Text style={styles.label}>نوع الصدقة</Text>
          <View style={styles.chips}>
            {SADAQAH_KINDS.map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                compact
                selected={kind === item.key}
                onPress={() => setKind(item.key)}
              />
            ))}
          </View>
          <Text style={styles.label}>كل قد إيه؟</Text>
          <View style={styles.chips}>
            {PERIODS.map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                compact
                selected={period === item.key}
                onPress={() => setPeriod(item.key)}
              />
            ))}
          </View>
          <Field
            label={kind === 'money' ? 'المبلغ' : 'عدد المرات'}
            value={target}
            onChangeText={setTarget}
            placeholder={kind === 'money' ? '500' : '3'}
            keyboardType="numeric"
            maxLength={7}
          />
          <PrimaryButton label="احفظ الهدف" onPress={save} disabled={!canSave} />
        </View>
      ) : (
        <PressableScale
          onPress={() => {
            tapFeedback();
            setOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="هدف صدقة جديد"
          style={styles.addButton}
        >
          <Text style={styles.addLabel}>هدف جديد</Text>
        </PressableScale>
      )}
    </Card>
  );
}

const styles = themedStyles((c) => ({
  card: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  headerText: { flex: 1, gap: 4 },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: 'right',
    writingDirection: activeTextDirection(),
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: 'right',
    writingDirection: activeTextDirection(),
  },
  goal: { gap: 6 },
  goalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  goalActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalTitle: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  goalValue: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  goalDone: { color: c.accentText },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: c.tile,
    overflow: 'hidden',
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  fillDone: { backgroundColor: c.accent },
  composer: { gap: 10 },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.textSecondary,
    textAlign: 'right',
    writingDirection: activeTextDirection(),
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
