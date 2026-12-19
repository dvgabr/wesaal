import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RELATIONSHIPS } from '../data/relationships';
import { genderFromRelationship } from '../store/useMemorialStore';
import type { Gender, Memorial } from '../store/types';
import {themedStyles, colors, fonts, radii, rtl, activeTextDirection, activeTextAlign} from '../theme';
import { formatHijri, hijriCalendar } from '../utils/hijri';
import { DateField } from './DateField';
import { Dropdown } from './Dropdown';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { PrimaryButton } from './PrimaryButton';
import { SegmentedControl } from './SegmentedControl';

export interface MemorialDraft {
  name: string;
  relationship: string;
  gender: Gender;
  dateOfDeath: string;
}

interface AddMemorialModalProps {
  visible: boolean;
  memorial: Memorial | null;
  onClose: () => void;
  onSave: (draft: MemorialDraft) => void;
  onDelete?: (id: string) => void;
  /** False when this is the only memorial: the app needs one to show a name. */
  canDelete?: boolean;
}

const GENDER_SEGMENTS: { key: Gender; label: string }[] = [
  { key: 'male', label: 'ذكر' },
  { key: 'female', label: 'أنثى' },
];

export function AddMemorialModal({
  visible,
  memorial,
  onClose,
  onSave,
  onDelete,
  canDelete = true,
}: AddMemorialModalProps) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('أب');
  const [gender, setGender] = useState<Gender>('male');
  const [dateOfDeath, setDateOfDeath] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(memorial?.name ?? '');
    setRelationship(memorial?.relationship ?? 'أب');
    setGender(memorial?.gender ?? 'male');
    setDateOfDeath(memorial?.dateOfDeath ?? '');
  }, [visible, memorial]);

  const hijri = useMemo(() => {
    if (!dateOfDeath) return null;
    const parsed = parseISO(dateOfDeath);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      readable: formatHijri(parsed),
      gregorian: format(parsed, 'd MMMM yyyy', { locale: ar }),
    };
  }, [dateOfDeath]);

  const canSave = name.trim().length > 0 && Boolean(dateOfDeath);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          // A dismiss target for a finger, not a control: a screen reader
          // reaches the sheet's own close button instead of a second,
          // invisible «إغلاق» that covers the whole screen.
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrap}
        >
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{memorial ? 'تعديل السجل' : 'من تحب أن تتذكّر؟'}</Text>
              <IconButton
                accessibilityLabel="إغلاق"
                onPress={onClose}
                size={34}
                icon={<X size={16} color={colors.textSecondary} strokeWidth={2} />}
              />
            </View>

            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
            >
              <Field
                label="الاسم الذي تحب أن تراه"
                value={name}
                onChangeText={setName}
                placeholder="مثال: أبي، جدتي، محمد"
                maxLength={30}
              />

              <Dropdown
                label="صلة القرابة"
                accessibilityLabel="صلة القرابة"
                value={relationship}
                options={RELATIONSHIPS.map((item) => ({ value: item.label, label: item.label }))}
                onChange={(label) => {
                  setRelationship(label);
                  setGender(genderFromRelationship(label, gender));
                }}
              />

              <View style={styles.block}>
                <Text style={styles.blockLabel}>الصيغة المناسبة</Text>
                <SegmentedControl
                  segments={GENDER_SEGMENTS}
                  value={gender}
                  onChange={setGender}
                  accessibilityLabel="الصيغة المناسبة"
                />
                <Text style={styles.blockHint}>
                  تتحدّد من صلة القرابة، ويمكنك تغييرها إن أردت صيغة أخرى.
                </Text>
              </View>

              <DateField
                label="تاريخ الوفاة"
                value={dateOfDeath}
                onChange={setDateOfDeath}
                maximumDate={new Date()}
              />

              {hijri ? (
                <View style={styles.hijri}>
                  <Text style={styles.hijriValue}>
                    <Text style={styles.hijriLabel}>الموافق هجريًا: </Text>
                    {hijri.readable}
                  </Text>
                  {hijriCalendar() === 'arithmetic' ? (
                    <Text style={styles.hijriNote}>
                      هجري تقريبي على هذا الجهاز، قد يفرق يومًا عن تقويم أم القرى.
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.footer}>
              <PrimaryButton
                label={memorial ? 'حفظ التعديل' : 'إضافة السجل'}
                onPress={() => onSave({ name, relationship, gender, dateOfDeath })}
                disabled={!canSave}
              />
              {memorial && onDelete && canDelete ? (
                <Pressable
                  style={styles.deleteRow}
                  onPress={() => onDelete(memorial.id)}
                  accessibilityRole="button"
                  accessibilityLabel="حذف السجل"
                >
                  <Text style={styles.deleteLabel}>حذف السجل</Text>
                </Pressable>
              ) : memorial && onDelete ? (
                <Text style={styles.deleteHint}>
                  هذا هو السجل الوحيد. أضف سجلًا آخر قبل حذفه.
                </Text>
              ) : null}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = themedStyles((c) => ({
  // Sheets live outside `Screen`, so they carry the direction themselves.
  overlay: {
    flex: 1,
    ...rtl,
    backgroundColor: 'rgba(30, 41, 38, 0.32)',
    justifyContent: 'flex-end',
  },
  sheetWrap: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  sheet: {
    ...rtl,
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 8,
    maxHeight: '92%',
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  form: { gap: 12, paddingBottom: 6 },
  block: { gap: 8 },
  blockLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  blockHint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  hijri: { gap: 1, backgroundColor: c.tile, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  hijriLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 22,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  hijriValue: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    lineHeight: 22,
    color: c.primary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  hijriNote: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
    marginTop: 2,
  },
  footer: {
    paddingTop: 12,
    gap: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
  deleteRow: { alignItems: 'center', paddingVertical: 8 },
  deleteHint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    paddingVertical: 6,
  },
  deleteLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.danger,
    writingDirection: activeTextDirection(),
  },
}));
