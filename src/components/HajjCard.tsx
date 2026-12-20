import { MapPin, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { useTranslation } from '../i18n/useTranslation';
import type { HajjKind, HajjRecord } from '../store/types';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { HAJJ_KINDS, hajjDayLabel, hajjKindLabel, sortHajjRecords } from '../utils/hajj';
import { toDateKey } from '../utils/time';
import { Card } from './Card';
import { Chip } from './Chip';
import { DateField } from './DateField';
import { Field } from './Field';
import { PrimaryButton } from './PrimaryButton';
import { PressableScale } from './PressableScale';

interface HajjCardProps {
  records: HajjRecord[];
  onAdd: (input: { kind: HajjKind; date: string; notes: string }) => void;
  onDelete: (id: string) => void;
}

/**
 * «الحج والعمرة»: what was performed for this memorial, and when.
 *
 * The record is written once and read back as it was written: a kind, the day,
 * and whatever the user wanted kept with it. There is no count to keep in step
 * and nothing is derived, so a record cannot disagree with itself.
 */
export function HajjCard({ records, onAdd, onDelete }: HajjCardProps) {
  const format = useDigits();
  const { t, language } = useTranslation();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<HajjKind>('hajj');
  const [date, setDate] = useState(toDateKey(new Date()));
  const [notes, setNotes] = useState('');

  const ordered = sortHajjRecords(records);
  const canSave = date.length > 0;

  const save = () => {
    if (!canSave) return;
    tapFeedback();
    onAdd({ kind, date, notes });
    setNotes('');
    setKind('hajj');
    setDate(toDateKey(new Date()));
    setOpen(false);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{t('hajj.title')}</Text>
          <Text style={styles.hint}>
            {records.length === 0
              ? t('hajj.hintEmpty')
              : t('hajj.hintList')}
          </Text>
        </View>
        <MapPin size={18} color={colors.accent} strokeWidth={1.8} />
      </View>

      {ordered.map((record) => (
        <View key={record.id} style={styles.record}>
          <View style={styles.row}>
            <View style={styles.recordHead}>
              <Text style={styles.kind}>{hajjKindLabel(record.kind, language)}</Text>
              <Text style={styles.date}>{hajjDayLabel(record.date, format, language)}</Text>
            </View>
            <PressableScale
              onPress={() => {
                tapFeedback();
                onDelete(record.id);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('hajj.deleteA11y', { kind: hajjKindLabel(record.kind, language) })}
              style={styles.deleteButton}
            >
              <Trash2 size={14} color={colors.danger} strokeWidth={1.9} />
            </PressableScale>
          </View>
          {record.notes.trim() ? <Text style={styles.notes}>{record.notes}</Text> : null}
        </View>
      ))}

      {open ? (
        <View style={styles.composer}>
          <Text style={styles.label}>{t('hajj.whatLabel')}</Text>
          <View style={styles.chips}>
            {HAJJ_KINDS.map((item) => (
              <Chip
                key={item.key}
                label={item.key === 'hajj' ? t('hajj.kindHajj') : t('hajj.kindUmrah')}
                compact
                selected={kind === item.key}
                onPress={() => setKind(item.key)}
              />
            ))}
          </View>
          <DateField label={t('hajj.date')} value={date} onChange={setDate} maximumDate={new Date()} />
          <Field
            label={t('hajj.notes')}
            value={notes}
            onChangeText={setNotes}
            placeholder={t('hajj.notesPlaceholder')}
            multiline
            maxLength={300}
          />
          <PrimaryButton label={t('hajj.save')} onPress={save} disabled={!canSave} />
        </View>
      ) : (
        <PressableScale
          onPress={() => {
            tapFeedback();
            setOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('hajj.addA11y')}
          style={styles.addButton}
        >
          <Text style={styles.addLabel}>{t('hajj.add')}</Text>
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
  record: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  recordHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  deleteButton: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  kind: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  date: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  notes: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  composer: { gap: 10 },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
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
