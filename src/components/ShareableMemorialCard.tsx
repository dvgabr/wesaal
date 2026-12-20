import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Check, Copy, Share2, Smartphone, Square, X, type LucideIcon } from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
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
import {
  DEFAULT_CARD_FIELDS,
  MEMORIAL_CARD_DUAS,
  MEMORIAL_CARD_FIELDS,
  cardDuaText,
  composeMemorialCard,
  type MemorialCardDua,
  type MemorialCardField,
} from '../utils/memorialCard';
import { SHARE_COPYRIGHT, SHARE_SLOGAN, shareText } from '../utils/share';
import { CARD_THEMES } from './ShareableDuaCard';
import {
  CARD_FAMILIES,
  CardTypeControls,
  DEFAULT_CARD_TYPE,
  fitChosenSize,
  type CardTypeOptions,
} from './cardTypeControls';
import { PrimaryButton } from './PrimaryButton';
import { PressableScale } from './PressableScale';

interface ShareableMemorialCardProps {
  visible: boolean;
  name: string;
  relationship?: string;
  /** The date of passing, already written the way the app writes dates. */
  passingLabel?: string;
  /** The same day in Hijri, already written. */
  hijriLabel?: string;
  /** Whole days since the passing. */
  daysSince: number;
  /** The prayer the card carries when «دعاء اليوم» is chosen. */
  duaText?: string;
  /** The memorial's gender, so «دعاء الرحمة» follows the person it is for. */
  gender?: 'male' | 'female';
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
 * The card as a picture: the name, whatever the user left switched on, and the
 * prayer. It is drawn once, at the size of the preview, and the capture takes
 * that same view up to the size it is shared at — so what is on screen is what
 * leaves the phone.
 */
function MemorialCardView({
  card,
  palette,
  width,
  height,
  cardRef,
  typeOptions,
}: {
  card: ReturnType<typeof composeMemorialCard>;
  palette: (typeof CARD_THEMES)[CardThemeKey];
  width: number;
  height: number;
  cardRef: React.RefObject<ComponentRef<typeof View> | null>;
  typeOptions?: CardTypeOptions;
}) {
  // One scale for the whole card, taken from the width it is drawn at.
  const s = width / 360;
  const cardType = typeOptions ?? DEFAULT_CARD_TYPE;
  const duaSize = fitChosenSize({
    text: card.dua ?? '',
    contentWidth: width - 64 * s,
    available: Math.max(0, height - 260 * s),
    lineHeight: cardType.lineHeight,
    wanted: cardType.size,
  });

  return (
    <View
      ref={cardRef}
      collapsable={false}
      style={[
        styles.captureCard,
        { width, height, backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      <View
        style={[
          styles.captureInner,
          { borderColor: palette.border, paddingHorizontal: 22 * s, paddingVertical: 24 * s },
        ]}
      >
        <View style={styles.cardTop}>
          <Text
            style={[styles.cardHeading, { color: palette.text, fontSize: 27 * s, lineHeight: 38 * s }]}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {card.heading}
          </Text>
          {card.lines.map((line) => (
            <Text
              key={line}
              style={[styles.cardLine, { color: palette.muted, fontSize: 12.5 * s, lineHeight: 20 * s }]}
            >
              {line}
            </Text>
          ))}
        </View>

        {card.dua ? (
          <View style={styles.cardMiddle}>
            <View style={[styles.rule, { backgroundColor: palette.accent }]} />
            <Text
              style={[
                styles.cardDua,
                {
                  color: palette.text,
                  fontSize: duaSize,
                  lineHeight: Math.round(duaSize * cardType.lineHeight * 10) / 10,
                  fontFamily: CARD_FAMILIES[cardType.family],
                  textAlign: cardType.align,
                },
              ]}
              numberOfLines={8}
              adjustsFontSizeToFit
            >
              {card.dua}
            </Text>
            <View style={[styles.rule, { backgroundColor: palette.accent }]} />
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <Text style={[styles.cardBrand, { color: palette.accent, fontSize: 13 * s }]}>وصال</Text>
          <Text style={[styles.cardSlogan, { color: palette.muted, fontSize: 9.5 * s }]}>
            {SHARE_SLOGAN}
          </Text>
          <Text style={[styles.cardCopyright, { color: palette.muted, fontSize: 7.5 * s }]}>
            {SHARE_COPYRIGHT}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * «كارت الذكرى»: the memorial as a picture the user makes themselves.
 *
 * The sheet is the app's own share sheet — the same order, the same controls,
 * the same two buttons — with the card's switches added as one more section.
 * Every fact on the card has its own switch, and the switch is the whole
 * permission model: what is off is not drawn, so it cannot be in the file. The
 * picture is captured on the phone and handed to the system's share sheet;
 * nothing is uploaded, and there is no account and no server anywhere in it.
 */
export function ShareableMemorialCard({
  visible,
  name,
  relationship,
  passingLabel,
  hijriLabel,
  daysSince,
  duaText,
  gender = 'male',
  onClose,
}: ShareableMemorialCardProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [fields, setFields] = useState<Record<MemorialCardField, boolean>>(DEFAULT_CARD_FIELDS);
  const [duaChoice, setDuaChoice] = useState<MemorialCardDua>('daily');
  const [themeKey, setThemeKey] = useState<CardThemeKey>('emerald');
  const [cardType, setCardType] = useState<CardTypeOptions>(DEFAULT_CARD_TYPE);
  const [ratioKey, setRatioKey] = useState<RatioKey>('square');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const ratio = RATIOS.find((item) => item.key === ratioKey) ?? (RATIOS[1] as RatioOption);
  const palette = CARD_THEMES[themeKey];
  // The chosen prayer, not the one the switch happens to allow: the switch
  // still decides whether a prayer is on the card at all.
  const chosenDua = cardDuaText(duaChoice, { daily: duaText, gender });
  const card = useMemo(
    () =>
      composeMemorialCard({
        name,
        relationship,
        passingLabel,
        hijriLabel,
        daysSince,
        duaText: chosenDua,
        fields,
      }),
    [name, relationship, passingLabel, hijriLabel, daysSince, chosenDua, fields],
  );

  const previewWidth = Math.min(ratio.previewWidth, windowWidth - 76);
  const previewHeight = Math.round(previewWidth / ratio.aspect);
  const canCapture = Platform.OS !== 'web';

  const toggle = (key: MemorialCardField) => {
    successFeedback();
    setStatus(null);
    setFields((current) => ({ ...current, [key]: !current[key] }));
  };

  /** The card as plain text, for a device or a browser that cannot take a picture. */
  const cardAsText = [card.heading, ...card.lines, card.dua, `${SHARE_SLOGAN} · ${SHARE_COPYRIGHT}`]
    .filter(Boolean)
    .join('\n\n');

  const handleCopy = async () => {
    await Clipboard.setStringAsync(cardAsText);
    successFeedback();
    setCopied(true);
    setStatus('تم نسخ نص الكارت.');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShareImage = async () => {
    setStatus(null);
    if (!canCapture) {
      const shared = await shareText(cardAsText);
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
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'مشاركة كارت الذكرى' });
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
              <Text style={styles.title}>كارت الذكرى</Text>
              <Text style={styles.subtitle}>اختار المقاس واللون والدعاء، وحدّد اللي يظهر في الكارت</Text>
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
            <MemorialCardView
              typeOptions={cardType}
              card={card}
              palette={palette}
              width={previewWidth}
              height={previewHeight}
              cardRef={cardRef}
            />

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

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>الدعاء</Text>
              <View style={styles.options}>
                {MEMORIAL_CARD_DUAS.map((item) => {
                  const active = item.key === duaChoice;
                  return (
                    <PressableScale
                      key={item.key}
                      onPress={() => {
                        setDuaChoice(item.key);
                        setStatus(null);
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={item.label}
                    >
                      <View style={[styles.option, active && styles.optionActive]}>
                        <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                          {item.label}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>اللي يظهر في الكارت</Text>
              <View style={styles.options}>
                {MEMORIAL_CARD_FIELDS.map((field) => {
                  const active = fields[field.key];
                  return (
                    <PressableScale
                      key={field.key}
                      onPress={() => toggle(field.key)}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={field.label}
                    >
                      <View style={[styles.option, active && styles.optionActive]}>
                        <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                          {field.label}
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
                  icon={<Share2 size={16} color={colors.onPrimary} strokeWidth={1.9} />}
                />
              </View>
            </View>
            {status ? <Text style={styles.status}>{status}</Text> : null}
            {!canCapture ? (
              <Text style={styles.hint}>الصورة تُجهَّز من التطبيق على الموبايل.</Text>
            ) : null}
            <Text style={styles.hint}>
              الصورة بتتعمل على جهازك وبس. مفيش حساب ولا سيرفر، واللي مفتاحه مقفول فوق مش بيترسم في
              الكارت أصلاً.
            </Text>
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
  captureCard: {
    alignSelf: 'center',
    borderRadius: 26,
    overflow: 'hidden',
  },
  captureInner: {
    flex: 1,
    borderWidth: 1.4,
    borderRadius: 18,
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  cardTop: { alignSelf: 'stretch', alignItems: 'center', gap: 2 },
  cardHeading: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    writingDirection: 'rtl',
  },
  cardLine: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  cardMiddle: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  rule: { height: 1, opacity: 0.9, alignSelf: 'stretch' },
  cardDua: {
    textAlign: 'center',
    fontFamily: fonts.medium,
    writingDirection: 'rtl',
  },
  cardFooter: { alignItems: 'center' },
  cardBrand: { textAlign: 'center', fontFamily: fonts.bold, writingDirection: 'rtl' },
  cardSlogan: { textAlign: 'center', fontFamily: fonts.regular, writingDirection: 'rtl' },
  cardCopyright: { textAlign: 'center', fontFamily: fonts.regular, writingDirection: 'rtl' },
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
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  optionLabelActive: { fontFamily: fonts.semibold, color: c.white },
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
