import * as ImagePicker from 'expo-image-picker';
import { Image as ImageIcon, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MEMORY_TAGS, type Memory, type MemoryTag } from '../store/types';
import {themedStyles, colors, fonts, radii, rtl} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from './Chip';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { PrimaryButton } from './PrimaryButton';

interface MemoryModalProps {
  visible: boolean;
  memory: Memory | null;
  onClose: () => void;
  onSave: (input: { title: string; body: string; tag: MemoryTag; imageUri?: string | null }) => void;
  onDelete: (id: string) => void;
}

export function MemoryModal({ visible, memory, onClose, onSave, onDelete }: MemoryModalProps) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [tag, setTag] = useState<MemoryTag>('other');

  useEffect(() => {
    if (!visible) return;
    setTitle(memory?.title ?? '');
    setBody(memory?.body ?? '');
    setImageUri(memory?.imageUri ?? null);
    setTag(memory?.tag ?? 'other');
  }, [visible, memory]);

  const canSave = title.trim().length > 0 || body.trim().length > 0;

  const pickImage = async () => {
    tapFeedback();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });
      const asset = result.canceled ? null : result.assets[0];
      if (asset) setImageUri(asset.uri);
    } catch {
      // A missing photo picker never blocks saving the written memory.
    }
  };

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
              // The web build renders the sheet inside the tab screen, so the
              // tab bar still sits on top of it; native covers the full screen.
              { paddingBottom: Math.max(insets.bottom, 18) + (Platform.OS === 'web' ? 76 : 0) },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{memory ? 'تعديل الذكرى' : 'ذكرى جديدة'}</Text>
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
                label="العنوان"
                value={title}
                onChangeText={setTitle}
                placeholder="مثال: صوته في صباح العيد"
                maxLength={80}
              />
              <View style={styles.tagBlock}>
                <Text style={styles.tagLabel}>التصنيف</Text>
                <View style={styles.tagChips}>
                  {MEMORY_TAGS.map((item) => (
                    <Chip
                      key={item.key}
                      label={item.label}
                      compact
                      selected={tag === item.key}
                      onPress={() => setTag(item.key)}
                    />
                  ))}
                </View>
              </View>

              <Field
                label="الذكرى"
                value={body}
                onChangeText={setBody}
                placeholder="اكتب ما تحب أن يبقى…"
                multiline
                maxLength={2000}
              />

              {imageUri ? (
                <View style={styles.imageWrap}>
                  <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
                  <Pressable
                    style={styles.removeImage}
                    onPress={() => setImageUri(null)}
                    accessibilityRole="button"
                    accessibilityLabel="إزالة الصورة"
                  >
                    <X size={14} color={colors.white} strokeWidth={2.2} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  style={styles.imagePicker}
                  onPress={pickImage}
                  accessibilityRole="button"
                  accessibilityLabel="إضافة صورة"
                >
                  <ImageIcon size={18} color={colors.primary} strokeWidth={1.8} />
                  <Text style={styles.imagePickerLabel}>إضافة صورة (اختياري)</Text>
                </Pressable>
              )}

            </ScrollView>

            <View style={styles.footer}>
              <PrimaryButton
                label="حفظ الذكرى"
                onPress={() => onSave({ title, body, tag, imageUri })}
                disabled={!canSave}
              />
              {memory ? (
                <Pressable
                  style={styles.deleteRow}
                  onPress={() => onDelete(memory.id)}
                  accessibilityRole="button"
                  accessibilityLabel="حذف الذكرى"
                >
                  <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
                  <Text style={styles.deleteLabel}>حذف الذكرى</Text>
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
  sheetWrap: {
    width: '100%',
    ...rtl,
  },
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
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: 'rtl',
  },
  form: {
    gap: 14,
    paddingBottom: 8,
  },
  tagBlock: { gap: 8 },
  tagLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  tagChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  imageWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: c.tile,
  },
  removeImage: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(30, 41, 38, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  imagePickerLabel: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.primary,
    writingDirection: 'rtl',
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  deleteLabel: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.danger,
    writingDirection: 'rtl',
  },
}));
