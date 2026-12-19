import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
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

import type { Letter } from '../store/types';
import {themedStyles, colors, fonts, radii, rtl, activeTextDirection, activeTextAlign} from '../theme';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { PrimaryButton } from './PrimaryButton';
import { useTranslation } from '../i18n/useTranslation';

interface LetterModalProps {
  visible: boolean;
  letter: Letter | null;
  onClose: () => void;
  onSave: (input: { title: string; body: string }) => void;
  onDelete: (id: string) => void;
}

export function LetterModal({ visible, letter, onClose, onSave, onDelete }: LetterModalProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    if (!visible) return;
    setTitle(letter?.title ?? '');
    setBody(letter?.body ?? '');
  }, [visible, letter]);

  const canSave = body.trim().length > 0;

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
              { paddingBottom: Math.max(insets.bottom, 18) + (Platform.OS === 'web' ? 76 : 0) },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{letter ? t('letter.titleEdit') : t('letter.titleNew')}</Text>
              <IconButton
                accessibilityLabel={t('letter.close')}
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
              <Text style={styles.hint}>
                {t('letter.hint')}
              </Text>
              <Field
                label={t('letter.titleLabel')}
                value={title}
                onChangeText={setTitle}
                placeholder={t('letter.titlePlaceholder')}
                maxLength={80}
              />
              <Field
                label={t('letter.bodyLabel')}
                value={body}
                onChangeText={setBody}
                placeholder={t('letter.bodyPlaceholder')}
                multiline
                maxLength={4000}
              />
            </ScrollView>

            <View style={styles.footer}>
              <PrimaryButton
                label={t('letter.save')}
                onPress={() => onSave({ title, body })}
                disabled={!canSave}
              />
              {letter ? (
                <Pressable
                  style={styles.deleteRow}
                  onPress={() => onDelete(letter.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t('letter.delete')}
                >
                  <Text style={styles.deleteLabel}>{t('letter.delete')}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = themedStyles((c) => ({
  overlay: {
    flex: 1,
    ...rtl,
    backgroundColor: 'rgba(30, 41, 38, 0.32)',
    justifyContent: 'flex-end',
  },
  sheetWrap: { width: '100%', ...rtl },
  sheet: {
    ...rtl,
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '92%',
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  footer: {
    paddingTop: 12,
    gap: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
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
    marginBottom: 14,
  },
  title: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  form: { gap: 14, paddingBottom: 8 },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  deleteRow: { alignItems: 'center', paddingVertical: 10 },
  deleteLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.danger,
    writingDirection: activeTextDirection(),
  },
}));
