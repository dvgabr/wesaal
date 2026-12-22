import * as ImagePicker from 'expo-image-picker';
import { Heart, Image as ImageIcon, Plus, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MEMORY_TAGS, type Memory, type MemoryTag } from '../store/types';
import {themedStyles, colors, fonts, radii, rtl,  } from '../theme';
import { tapFeedback } from '../utils/haptics';
import { MAX_TAGS_PER_MEMORY, normalizeTag, normalizeTags } from '../utils/memoryTags';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from './Chip';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';
import { VoiceNote } from './VoiceNote';
import { useTranslation } from '../i18n/useTranslation';
import type { StringKey } from '../i18n/strings';

interface MemoryModalProps {
  visible: boolean;
  memory: Memory | null;
  onClose: () => void;
  onSave: (input: {
    title: string;
    body: string;
    tag: MemoryTag;
    imageUri?: string | null;
    favorite?: boolean;
    customTags?: string[];
    audioUri?: string | null;
    audioMs?: number | null;
  }) => void;
  onDelete: (id: string) => void;
}

export function MemoryModal({ visible, memory, onClose, onSave, onDelete }: MemoryModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [tag, setTag] = useState<MemoryTag>('other');
  const [favorite, setFavorite] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [audio, setAudio] = useState<{ uri: string | null; durationMs: number | null }>({
    uri: null,
    durationMs: null,
  });

  useEffect(() => {
    if (!visible) return;
    setTitle(memory?.title ?? '');
    setBody(memory?.body ?? '');
    setImageUri(memory?.imageUri ?? null);
    setTag(memory?.tag ?? 'other');
    setFavorite(memory?.favorite === true);
    setTags(normalizeTags(memory?.customTags ?? []));
    setTagDraft('');
    setAudio({ uri: memory?.audioUri ?? null, durationMs: memory?.audioMs ?? null });
  }, [visible, memory]);

  const addTag = () => {
    const tag = normalizeTag(tagDraft);
    if (tag.length === 0) return;
    tapFeedback();
    setTags((current) => normalizeTags([...current, tag]));
    setTagDraft('');
  };

  const removeTag = (value: string) => {
    tapFeedback();
    setTags((current) => current.filter((entry) => entry !== value));
  };

  const canSave = title.trim().length > 0 || body.trim().length > 0;

  const pickImage = async () => {
    tapFeedback();
    // The picker opens over the sheet: dismiss the keyboard first, or the
    // picker comes up behind it and the form stays half-covered on return.
    Keyboard.dismiss();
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
          // Inside a Modal the window is not resized on Android, so the
          // keyboard only moves the sheet if we pad for it on both platforms.
          behavior="padding"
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
              <Text style={styles.title}>{memory ? t('memoryModal.titleEdit') : t('memoryModal.titleNew')}</Text>
              <IconButton
                accessibilityLabel={t('memoryModal.close')}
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
              // Keep the field being typed in above the keyboard, and let a
              // drag put the keyboard away without losing the sheet.
              automaticallyAdjustKeyboardInsets
              keyboardDismissMode="on-drag"
            >
              <Field
                label={t('memoryModal.titleLabel')}
                value={title}
                onChangeText={setTitle}
                placeholder={t('memoryModal.titlePlaceholder')}
                maxLength={80}
              />
              <View style={styles.tagBlock}>
                <Text style={styles.tagLabel}>{t('memoryModal.tagsLabel')}</Text>
                <View style={styles.tagChips}>
                  {MEMORY_TAGS.map((item) => (
                    <Chip
                      key={item.key}
                      label={t(`memoryTag.${item.key}` as StringKey)}
                      compact
                      selected={tag === item.key}
                      onPress={() => setTag(item.key)}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.tagBlock}>
                <Text style={styles.tagLabel}>{t('memoryModal.yourTags')}</Text>
                {tags.length > 0 ? (
                  <View style={styles.tagChips}>
                    {tags.map((entry) => (
                      <PressableScale
                        key={entry}
                        onPress={() => removeTag(entry)}
                        accessibilityRole="button"
                        accessibilityLabel={t('memoryModal.removeTag', { tag: entry })}
                        style={styles.tagPill}
                      >
                        <View style={styles.tagPillRow}>
                          <Text style={styles.tagPillText}>{entry}</Text>
                          <X size={11} color={colors.textSecondary} strokeWidth={2.2} />
                        </View>
                      </PressableScale>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.tagHint}>{t('memoryModal.tagHint')}</Text>
                )}
                {tags.length < MAX_TAGS_PER_MEMORY ? (
                  <View style={styles.tagEditor}>
                    <TextInput
                      value={tagDraft}
                      onChangeText={setTagDraft}
                      placeholder={t('memoryModal.newTagPlaceholder')}
                      placeholderTextColor={colors.textMuted}
                      maxLength={24}
                      onSubmitEditing={addTag}
                      style={styles.tagInput}
                      accessibilityLabel={t('memoryModal.newTag')}
                    />
                    <Pressable
                      onPress={addTag}
                      accessibilityRole="button"
                      accessibilityLabel={t('memoryModal.addTag')}
                      style={styles.tagAdd}
                    >
                      <Plus size={16} color={colors.primary} strokeWidth={2.2} />
                    </Pressable>
                  </View>
                ) : null}
              </View>

              <VoiceNote
                uri={audio.uri}
                durationMs={audio.durationMs}
                onChange={(next) => setAudio(next)}
              />

              <Pressable
                onPress={() => {
                  tapFeedback();
                  setFavorite((current) => !current);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked: favorite }}
                accessibilityLabel={t('memoryModal.favorite')}
                style={styles.favoriteRow}
              >
                <Heart
                  size={17}
                  color={favorite ? colors.accent : colors.textMuted}
                  fill={favorite ? colors.accent : 'transparent'}
                  strokeWidth={1.9}
                />
                <Text style={styles.favoriteLabel}>
                  {favorite ? t('memoryModal.favorite') : t('memoryModal.addFavorite')}
                </Text>
              </Pressable>

              <Field
                label={t('memoryModal.bodyLabel')}
                value={body}
                onChangeText={setBody}
                placeholder={t('memoryModal.bodyPlaceholder')}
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
                    accessibilityLabel={t('memoryModal.removePhoto')}
                  >
                    <X size={14} color={colors.white} strokeWidth={2.2} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  style={styles.imagePicker}
                  onPress={pickImage}
                  accessibilityRole="button"
                  accessibilityLabel={t('memoryModal.addPhoto')}
                >
                  <ImageIcon size={18} color={colors.primary} strokeWidth={1.8} />
                  <Text style={styles.imagePickerLabel}>{t('memoryModal.addPhotoLabel')}</Text>
                </Pressable>
              )}

            </ScrollView>

            <View style={styles.footer}>
              <PrimaryButton
                label={t('memoryModal.save')}
                onPress={() =>
                  onSave({
                    title,
                    body,
                    tag,
                    imageUri,
                    favorite,
                    customTags: tags,
                    audioUri: audio.uri,
                    audioMs: audio.durationMs,
                  })
                }
                disabled={!canSave}
              />
              {memory ? (
                <Pressable
                  style={styles.deleteRow}
                  onPress={() => onDelete(memory.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t('memoryModal.delete')}
                >
                  <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
                  <Text style={styles.deleteLabel}>{t('memoryModal.delete')}</Text>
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
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    ...rtl,
  },
  sheet: {
    ...rtl,
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    // The wrap is now the space left above the keyboard, so the sheet may use
    // all of it: the header and the save button stay put and the form scrolls.
    flexShrink: 1,
    maxHeight: '100%',
  },
  // The form keeps a floor height. Without it the padded wrapper squeezes the
  // list to nothing when the keyboard opens and the fields disappear, leaving
  // only the header and the save button.
  // The form keeps a floor height. Without it the padded wrapper squeezes the
  // list to nothing when the keyboard opens and the fields disappear, leaving
  // only the header and the save button.
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 200 },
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
    
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    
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
    
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.primary,
    
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  deleteLabel: {
    
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.danger,
    
  },
  tagHint: {
    
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textMuted,
    
  },
  tagPill: {
    backgroundColor: c.tile,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tagPillText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    
  },
  tagEditor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagInput: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    paddingHorizontal: 12,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: c.text,
    
  },
  tagAdd: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
  },
  favoriteLabel: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.textSecondary,
    
  },
}));
