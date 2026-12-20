import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Check, Copy, Share2, Smartphone, Square, X, type LucideIcon } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radii, rtl, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { successFeedback } from '../utils/haptics';
import { shareText } from '../utils/share';
import {
  MAX_TEXT_CARD,
  canShareCardText,
  cardTextAsPlainText,
  cardTextTitle,
  normalizeCardText,
} from '../utils/textCard';
import { CARD_THEMES, DuaShareCard } from './ShareableDuaCard';
import {
  CardTypeControls,
  DEFAULT_CARD_TYPE,
  type CardTypeOptions,
} from './cardTypeControls';
import { Field } from './Field';
import { PrimaryButton } from './PrimaryButton';
import { PressableScale } from './PressableScale';

interface ShareableFreeTextCardProps {
  visible: boolean;
  onClose: () => void;
}

type RatioKey = 'story' | 'square';

interface RatioOption {
  key: RatioKey;
  label: string;
  hint: string;
  icon: LucideIcon;
  aspect: number;
  outputWidth: number;
  outputHeight: number;
  previewWidth: number;
}

const RATIOS: RatioOption[] = [
  {
    key: 'story',
    label: 'ستوري',
    hint: '٩:١٦ · حجم الحالة',
    icon: Smartphone,
    aspect: 9 / 16,
    outputWidth: 1080,
    outputHeight: 1920,
    previewWidth: 226,
  },
  {
    key: 'square',
    label: 'مربع',
    hint: '١:١ · منشور',
    icon: Square,
    aspect: 1,
    outputWidth: 1080,
    outputHeight: 1080,
    previewWidth: 268,
  },
];

type CardThemeKey = keyof typeof CARD_THEMES;
const CARD_THEME_KEYS = Object.keys(CARD_THEMES) as CardThemeKey[];

/**
 * «كارت من نص»: the same card the app already makes for a prayer, with the
 * prayer replaced by whatever the user writes or pastes.
 *
 * Nothing is tied to a memorial here — no name, no date, no prayer of the
 * app's own — so the sheet is the text and the look, and the picture carries
 * exactly what was typed. Same layout, same sizes and the same two buttons as
 * the other share sheets, and it works with no account and no server: the
 * picture is captured on the phone.
 */
export function ShareableFreeTextCard({ visible, onClose }: ShareableFreeTextCardProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [themeKey, setThemeKey] = useState<CardThemeKey>('emerald');
  const [cardType, setCardType] = useState<CardTypeOptions>(DEFAULT_CARD_TYPE);
  const [ratioKey, setRatioKey] = useState<RatioKey>('square');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const ratio = RATIOS.find((item) => item.key === ratioKey) ?? (RATIOS[1] as RatioOption);
  const palette = CARD_THEMES[themeKey];
  const body = normalizeCardText(text);
  const ready = canShareCardText(text);
  const plain = cardTextAsPlainText(title, text);

  const previewWidth = Math.min(ratio.previewWidth, windowWidth - 76);
  const previewHeight = Math.round(previewWidth / ratio.aspect);
  const canCapture = Platform.OS !== 'web';

  const handleCopy = async () => {
    if (!ready) return;
    await Clipboard.setStringAsync(plain);
    successFeedback();
    setCopied(true);
    setStatus('تم نسخ النص.');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (!ready) return;
    setStatus(null);
    if (!canCapture) {
      const shared = await shareText(plain);
      setStatus(
        shared
          ? 'مشاركة الصورة تُجهَّز من التطبيق على الموبايل، وهنا تمت مشاركة النص.'
          : 'مشاركة الصورة تُجهَّز من التطبيق على الموبايل. النص جاهز من زر النسخ.',
      );
      return;
    }
    try {
      setBusy(true);
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
        width: ratio.outputWidth,
        height: ratio.outputHeight,
      });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'مشاركة الكارت' });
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
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        />
        <View
          style={[
            styles.sheet,
            rtl,
            { paddingBottom: Math.max(insets.bottom, 24) + (Platform.OS === 'web' ? 76 : 0) },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>كارت من نص</Text>
              <Text style={styles.subtitle}>اكتب أو الصق النص، واختار المقاس واللون، وشاركه صورة</Text>
            </View>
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
            <View ref={cardRef} collapsable={false}>
              <DuaShareCard
                typeOptions={cardType}
                title={cardTextTitle(title)}
                text={body || 'اكتب النص هنا…'}
                palette={palette}
                width={previewWidth}
                height={previewHeight}
                compact={ratioKey === 'square'}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>النص</Text>
              <Field
                label=""
                value={text}
                onChangeText={(value) => {
                  setText(value);
                  setStatus(null);
                }}
                placeholder="اكتب دعاءً أو رسالة تحب تبعتها كصورة"
                multiline
                maxLength={MAX_TEXT_CARD}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>العنوان (اختياري)</Text>
              <Field
                label=""
                value={title}
                onChangeText={setTitle}
                placeholder="مثلًا: دعاء لأمي"
                maxLength={60}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>المقاس</Text>
              <View style={styles.ratioRow}>
                {RATIOS.map((item) => {
                  const active = item.key === ratioKey;
                  const Icon = item.icon;
                  return (
                    <PressableScale
                      key={item.key}
                      onPress={() => {
                        setRatioKey(item.key);
                        setStatus(null);
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${item.label} ${item.hint}`}
                      style={styles.ratioPressable}
                    >
                      <View style={[styles.ratioCard, active && styles.ratioCardActive]}>
                        <Icon
                          size={18}
                          color={active ? colors.primary : colors.textSecondary}
                          strokeWidth={1.9}
                        />
                        <Text style={[styles.ratioLabel, active && styles.ratioLabelActive]}>
                          {item.label}
                        </Text>
                        <Text style={styles.ratioHint}>{item.hint}</Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <CardTypeControls
                value={cardType}
                onChange={setCardType}
                onInteract={() => setStatus(null)}
              />

              <Text style={styles.sectionLabel}>اللون</Text>
              <View style={styles.themeRow}>
                {CARD_THEME_KEYS.map((key) => {
                  const item = CARD_THEMES[key];
                  const active = key === themeKey;
                  return (
                    <PressableScale
                      key={key}
                      onPress={() => {
                        setThemeKey(key);
                        setStatus(null);
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`لون ${item.label}`}
                      style={styles.themePressable}
                    >
                      <View style={[styles.themeItem, active && styles.themeItemActive]}>
                        <View
                          style={[
                            styles.swatch,
                            { backgroundColor: item.background, borderColor: item.border },
                          ]}
                        >
                          <View style={[styles.swatchDot, { backgroundColor: item.accent }]} />
                        </View>
                        <Text style={[styles.themeLabel, active && styles.themeLabelActive]}>
                          {item.label}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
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
                  <View style={[styles.quietButton, !ready && styles.quietButtonOff]}>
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
                  onPress={() => void handleShare()}
                  disabled={busy || !ready}
                  icon={<Share2 size={16} color={colors.onPrimary} strokeWidth={1.9} />}
                />
              </View>
            </View>
            {status ? <Text style={styles.status}>{status}</Text> : null}
            {!ready ? <Text style={styles.hint}>اكتب حاجة الأول، وبعدها الزرار بيفتح.</Text> : null}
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
  overlay: {
    flex: 1,
    ...rtl,
    backgroundColor: 'rgba(17, 22, 20, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    ...rtl,
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
    maxHeight: '94%',
  },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyContent: { gap: 16, alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: { flex: 1, gap: 2 },
  title: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  subtitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { width: '100%', gap: 8 },
  sectionLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  ratioRow: { flexDirection: 'row', gap: 8 },
  ratioPressable: { flex: 1 },
  ratioCard: {
    alignItems: 'center',
    gap: 3,
    borderRadius: 14,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    paddingVertical: 11,
    paddingHorizontal: 6,
  },
  ratioCardActive: { backgroundColor: c.primaryFaint, borderColor: c.primarySoft },
  ratioLabel: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  ratioLabelActive: { color: c.primary },
  ratioHint: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 15,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  themeRow: { flexDirection: 'row', gap: 6 },
  themePressable: { flex: 1 },
  themeItem: {
    alignItems: 'center',
    gap: 5,
    borderRadius: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  themeItemActive: { borderColor: c.primarySoft, backgroundColor: c.primaryFaint },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: { width: 9, height: 9, borderRadius: 5 },
  themeLabel: {
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  themeLabelActive: { fontFamily: fonts.semibold, color: c.primary },
  actions: { flexDirection: 'row', gap: 8, width: '100%' },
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
  quietButtonOff: { opacity: 0.5 },
  quietLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
  status: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
}));
