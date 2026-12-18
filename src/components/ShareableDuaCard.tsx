import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Check, Copy, Share2, X } from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { SHARE_CARDS } from '../data/duas';
import { colors, fonts, radii, rtl, themedStyles } from '../theme';
import { successFeedback } from '../utils/haptics';
import { SHARE_BRAND, SHARE_COPYRIGHT, composeShareText, shareText } from '../utils/share';
import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';

interface ShareableDuaCardProps {
  visible: boolean;
  text: string;
  name: string;
  source?: string;
  dateLabel: string;
  onClose: () => void;
}

const BRAND = SHARE_BRAND;
const COPYRIGHT = SHARE_COPYRIGHT;

/**
 * A dua as something you can hand over: copied as text, or drawn as a card
 * and shared as a picture.
 *
 * Besides the dua the screen opened with, the sheet offers the general cards
 * (لأمي، لأبي، لأخي، لأختي) so a prayer can be sent for anyone, not only for
 * the memorial stored on this device. Every version carries the app's own
 * copyright, so a shared card is always traceable back to Wesaal.
 *
 * The capture needs a real device; on the web the card still previews and the
 * button shares the text instead, saying so plainly.
 */
export function ShareableDuaCard({
  visible,
  text,
  name,
  source,
  dateLabel,
  onClose,
}: ShareableDuaCardProps) {
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [choice, setChoice] = useState<string>('current');
  const canCapture = Platform.OS !== 'web';

  const options = useMemo(
    () => [
      { id: 'current', label: 'الدعاء الحالي' },
      ...SHARE_CARDS.map((card) => ({ id: card.id, label: card.label })),
    ],
    [],
  );

  const chosen = SHARE_CARDS.find((card) => card.id === choice) ?? null;
  const cardText = chosen ? chosen.text : text;
  const cardName = chosen ? '' : name;
  const cardSource = chosen ? undefined : source;
  const cardDate = chosen ? '' : dateLabel;

  const plainText = composeShareText(cardText, cardSource);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(plainText);
    successFeedback();
    setStatus('تم نسخ الدعاء.');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShareImage = async () => {
    setStatus(null);
    if (!canCapture) {
      const shared = await shareText(plainText);
      setStatus(
        shared
          ? 'مشاركة الصورة تعمل على الموبايل، وهنا تمت مشاركة النص.'
          : 'مشاركة الصورة تعمل على الموبايل. النص جاهز من زر النسخ.',
      );
      return;
    }
    try {
      setBusy(true);
      const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'مشاركة الدعاء' });
      setStatus('تم تجهيز الصورة.');
    } catch {
      setStatus('تعذّر تجهيز الصورة. جرّب نسخ النص.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, rtl]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="إغلاق" />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>مشاركة الدعاء</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="إغلاق"
              style={styles.close}
            >
              <X size={16} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
          <View ref={cardRef} collapsable={false} style={[styles.card, rtl]}>
            <Text style={styles.cardLabel}>{cardName ? 'في ذكرى' : 'دعاء'}</Text>
            {cardName ? <Text style={styles.cardName}>{cardName}</Text> : null}
            <Text style={styles.cardDua}>{cardText}</Text>
            {cardSource ? <Text style={styles.cardSource}>{cardSource}</Text> : null}
            <View style={styles.cardFooter}>
              {cardDate ? <Text style={styles.cardDate}>{cardDate}</Text> : null}
              <View style={styles.brandBlock}>
                <Text style={styles.cardBrand}>{BRAND}</Text>
                <Text style={styles.cardCopyright}>{COPYRIGHT}</Text>
              </View>
            </View>
          </View>

          <View style={styles.options}>
            {options.map((option) => {
              const active = option.id === choice;
              return (
                <PressableScale
                  key={option.id}
                  onPress={() => {
                    setChoice(option.id);
                    setStatus(null);
                  }}
                  haptic
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={option.label}
                >
                  <View style={[styles.option, active && styles.optionActive]}>
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                      {option.label}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>

          <View style={styles.actions}>
            <View style={styles.actionRow}>
              <PressableScale
                onPress={() => void handleCopy()}
                haptic
                accessibilityRole="button"
                accessibilityLabel="نسخ النص"
                style={styles.actionButton}
              >
                <View style={styles.quietButton}>
                  {copied ? (
                    <Check size={16} color={colors.primary} strokeWidth={2.1} />
                  ) : (
                    <Copy size={16} color={colors.primary} strokeWidth={1.9} />
                  )}
                  <Text style={styles.quietLabel}>نسخ النص</Text>
                </View>
              </PressableScale>
            </View>
            <View style={styles.actionRow}>
              <PrimaryButton
                label={busy ? 'جارٍ التجهيز…' : canCapture ? 'مشاركة كصورة' : 'مشاركة النص'}
                onPress={() => void handleShareImage()}
                disabled={busy}
                icon={<Share2 size={16} color={colors.white} strokeWidth={1.9} />}
              />
            </View>
          </View>
          {status ? <Text style={styles.status}>{status}</Text> : null}
          {!canCapture ? (
            <Text style={styles.hint}>الصورة تُجهَّز من التطبيق على الموبايل.</Text>
          ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles((c) => ({
  overlay: { flex: 1, backgroundColor: 'rgba(17, 22, 20, 0.42)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
    maxHeight: '92%',
  },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyContent: { gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.text,
    writingDirection: 'rtl',
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    padding: 22,
    gap: 6,
  },
  cardLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  cardName: {
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 30,
    color: c.primary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  cardDua: {
    fontFamily: fonts.dua,
    fontSize: 19,
    lineHeight: 34,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 4,
  },
  cardSource: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
  cardDate: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  brandBlock: { alignItems: 'flex-end', gap: 1 },
  cardBrand: {
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 20,
    color: c.accent,
    writingDirection: 'rtl',
  },
  cardCopyright: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  optionActive: { backgroundColor: c.primary, borderColor: c.primary },
  optionLabel: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  optionLabelActive: { fontFamily: fonts.semibold, color: c.white },
  actions: { flexDirection: 'row', gap: 8 },
  actionRow: { flex: 1 },
  actionButton: { width: '100%' },
  quietButton: {
    height: 54,
    borderRadius: radii.pill,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quietLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.primary,
    writingDirection: 'rtl',
  },
  status: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
}));
