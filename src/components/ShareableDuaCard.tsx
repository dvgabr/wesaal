import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import {
  Check,
  Copy,
  Share2,
  Smartphone,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { SHARE_CARDS } from '../data/duas';
import { colors, fonts, radii, rtl, themedStyles } from '../theme';
import { successFeedback } from '../utils/haptics';
import { SHARE_BRAND, SHARE_COPYRIGHT, SHARE_SLOGAN, composeShareText, shareText } from '../utils/share';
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
const SLOGAN = SHARE_SLOGAN;
const COPYRIGHT = SHARE_COPYRIGHT;
const APP_ICON = require('../../assets/icon.jpeg');

type RatioKey = 'story' | 'square';
type CardThemeKey = 'emerald' | 'ivory' | 'night' | 'gold';

interface RatioOption {
  id: RatioKey;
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
    id: 'story',
    label: 'ستوري',
    hint: '٩:١٦ · حجم الحالة',
    icon: Smartphone,
    aspect: 9 / 16,
    outputWidth: 1080,
    outputHeight: 1920,
    previewWidth: 252,
  },
  {
    id: 'square',
    label: 'مربع',
    hint: '١:١ · منشور',
    icon: Square,
    aspect: 1,
    outputWidth: 1080,
    outputHeight: 1080,
    previewWidth: 292,
  },
];

interface CardPalette {
  label: string;
  background: string;
  surface: string;
  border: string;
  text: string;
  accent: string;
  muted: string;
}

/**
 * The picture is independent of the app theme: a shared card should look the
 * same on every device, so the palette is chosen here and printed into the
 * capture instead of read from the active theme.
 */
const CARD_THEMES: Record<CardThemeKey, CardPalette> = {
  emerald: {
    label: 'زمردي',
    background: '#0B352C',
    surface: '#11463A',
    border: '#D9BE8F',
    text: '#F8F3E8',
    accent: '#E4C99C',
    muted: '#B8C9C1',
  },
  ivory: {
    label: 'ورقي',
    background: '#F1E7D5',
    surface: '#FCF8EF',
    border: '#C6A575',
    text: '#26302C',
    accent: '#A67B41',
    muted: '#7B7468',
  },
  night: {
    label: 'ليلي',
    background: '#101820',
    surface: '#17232E',
    border: '#2CC18F',
    text: '#F4F7F6',
    accent: '#2CC18F',
    muted: '#9FB1BE',
  },
  gold: {
    label: 'ذهبي',
    background: '#C9A97A',
    surface: '#D9BD95',
    border: '#5B4322',
    text: '#2B2114',
    accent: '#5B4322',
    muted: '#6E5B3F',
  },
};

const CARD_THEME_KEYS = Object.keys(CARD_THEMES) as CardThemeKey[];

/**
 * Pick the largest type size that keeps the whole prayer inside the card.
 *
 * The estimate is deliberate: a line can break a little earlier than the
 * average character width predicts, so the size is chosen with headroom and
 * the native `adjustsFontSizeToFit` still has a chance to shave the last few
 * points. On the web the computed size is what keeps the preview honest.
 */
function fitDuaType(input: {
  text: string;
  previewWidth: number;
  previewHeight: number;
  compact: boolean;
  hasSource: boolean;
  hasDate: boolean;
}): { fontSize: number; maxLines: number } {
  const { text, previewWidth, previewHeight, compact, hasSource, hasDate } = input;
  const outer = compact ? 16 : 18;
  const innerPadV = compact ? 20 : 32;
  const contentWidth = previewWidth - outer - (compact ? 28 : 36) - 2.8;
  const topHeight = compact ? 52 : 69;
  const bottomHeight =
    (hasDate ? (compact ? 15 : 19) : 0) + (compact ? 12 : 15);
  const middleChrome =
    (compact ? 8 : 12) +
    (compact ? 8 : 16) +
    1 +
    (hasSource ? (compact ? 13 : 16) : 0);
  const available = previewHeight - outer - innerPadV - topHeight - bottomHeight - middleChrome;
  const minimum = compact ? 8 : 11;
  const maximum = compact ? 30 : 38;
  const lineRatio = 1.58;
  if (available < 24) return { fontSize: minimum, maxLines: compact ? 8 : 10 };

  const paragraphs = text.split('\n');
  for (let size = maximum; size >= minimum; size -= 0.5) {
    const charsPerLine = Math.max(6, Math.floor(contentWidth / (size * 0.52)));
    const lines = paragraphs.reduce(
      (total, paragraph) => total + Math.max(1, Math.ceil(paragraph.length / charsPerLine)),
      0,
    );
    if (lines * size * lineRatio <= available) {
      return { fontSize: size, maxLines: lines + 2 };
    }
  }
  const charsPerLine = Math.max(6, Math.floor(contentWidth / (minimum * 0.52)));
  const lines = paragraphs.reduce(
    (total, paragraph) => total + Math.max(1, Math.ceil(paragraph.length / charsPerLine)),
    0,
  );
  return { fontSize: minimum, maxLines: lines + 2 };
}

/**
 * A dua as something you can hand over: copied as text, or drawn as a card
 * and shared as a picture.
 *
 * The picture comes in the two shapes people actually post: a 9:16 status and
 * a 1:1 square. The text is centred and sized to fit, the frame is printed
 * with the app name centred at the bottom, and four palettes keep a shared
 * card readable without depending on the app's own light or night theme.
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
  const [ratioKey, setRatioKey] = useState<RatioKey>('story');
  const [themeKey, setThemeKey] = useState<CardThemeKey>('emerald');
  const canCapture = Platform.OS !== 'web';
  const { width: windowWidth } = useWindowDimensions();

  const ratio = RATIOS.find((item) => item.id === ratioKey) ?? RATIOS[0]!;
  const palette = CARD_THEMES[themeKey];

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
  const previewWidth = Math.min(ratio.previewWidth, windowWidth - 76);
  const previewHeight = Math.round(previewWidth / ratio.aspect);
  const compact = ratioKey === 'square';
  const type = fitDuaType({
    text: cardText,
    previewWidth,
    previewHeight,
    compact,
    hasSource: Boolean(cardSource),
    hasDate: Boolean(cardDate),
  });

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
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
        width: ratio.outputWidth,
        height: ratio.outputHeight,
      });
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
        <View style={[styles.sheet, rtl]}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>مشاركة الدعاء</Text>
              <Text style={styles.subtitle}>اختر المقاس واللون، ثم شارك الصورة</Text>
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
            <View
              ref={cardRef}
              collapsable={false}
              style={[
                styles.captureCard,
                {
                  width: previewWidth,
                  height: previewHeight,
                  backgroundColor: palette.background,
                  padding: compact ? 8 : 9,
                },
              ]}
            >
              <View
                style={[
                  styles.captureInner,
                  compact && styles.captureInnerCompact,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View
                  style={[
                    styles.corner,
                    styles.cornerTopRight,
                    { borderColor: palette.border },
                  ]}
                />
                <View
                  style={[
                    styles.corner,
                    styles.cornerTopLeft,
                    { borderColor: palette.border },
                  ]}
                />
                <View
                  style={[
                    styles.corner,
                    styles.cornerBottomRight,
                    { borderColor: palette.border },
                  ]}
                />
                <View
                  style={[
                    styles.corner,
                    styles.cornerBottomLeft,
                    { borderColor: palette.border },
                  ]}
                />

                <View style={[styles.cardTop, compact && styles.cardTopCompact]}>
                  <View style={[styles.brandRow, compact && styles.brandRowCompact]}>
                    <View
                      style={[
                        styles.brandIconWrap,
                        compact && styles.brandIconWrapCompact,
                        { borderColor: palette.border },
                      ]}
                    >
                      <Image source={APP_ICON} style={styles.brandIcon} resizeMode="cover" />
                    </View>
                    <Text
                      style={[
                        styles.cardBrand,
                        compact && styles.cardBrandCompact,
                        { color: palette.accent },
                      ]}
                    >
                      {BRAND}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.brandSlogan,
                      compact && styles.brandSloganCompact,
                      { color: palette.accent },
                    ]}
                  >
                    {SLOGAN}
                  </Text>
                  <Text
                    style={[
                      styles.cardFor,
                      compact && styles.cardForCompact,
                      { color: palette.muted },
                    ]}
                    numberOfLines={1}
                  >
                    {cardName ? `دعاء لـ${cardName}` : 'دعاء'}
                  </Text>
                </View>

                <View style={[styles.cardMiddle, compact && styles.cardMiddleCompact]}>
                  <View
                    style={[
                      styles.rule,
                      compact && styles.ruleCompact,
                      { backgroundColor: palette.border },
                    ]}
                  />
                  <Text
                    style={[
                      styles.cardDua,
                      {
                        color: palette.text,
                        fontSize: type.fontSize,
                        lineHeight: Math.round(type.fontSize * 1.58),
                      },
                    ]}
                    numberOfLines={type.maxLines}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    allowFontScaling={false}
                  >
                    {cardText}
                  </Text>
                  {cardSource ? (
                    <Text
                      style={[
                        styles.cardSource,
                        compact && styles.cardSourceCompact,
                        { color: palette.muted },
                      ]}
                      numberOfLines={2}
                    >
                      {cardSource}
                    </Text>
                  ) : null}
                </View>

                <View style={[styles.cardBottom, compact && styles.cardBottomCompact]}>
                  {cardDate ? (
                    <Text
                      style={[
                        styles.cardDate,
                        compact && styles.cardDateCompact,
                        { color: palette.muted },
                      ]}
                      numberOfLines={1}
                    >
                      {cardDate}
                    </Text>
                  ) : null}
                  <Text
                    style={[
                      styles.cardCopyright,
                      compact && styles.cardCopyrightCompact,
                      { color: palette.muted },
                    ]}
                  >
                    {COPYRIGHT}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>المقاس</Text>
              <View style={styles.ratioRow}>
                {RATIOS.map((item) => {
                  const active = item.id === ratioKey;
                  const Icon = item.icon;
                  return (
                    <PressableScale
                      key={item.id}
                      onPress={() => {
                        setRatioKey(item.id);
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 22, 20, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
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
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.text,
    writingDirection: 'rtl',
  },
  subtitle: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textMuted,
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
  captureCard: {
    alignSelf: 'center',
    padding: 9,
    borderRadius: 26,
    overflow: 'hidden',
  },
  captureInner: {
    flex: 1,
    borderWidth: 1.4,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  captureInnerCompact: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  corner: {
    position: 'absolute',
    width: 14,
    height: 14,
  },
  cornerTopRight: {
    top: 6,
    right: 6,
    borderTopWidth: 1.4,
    borderRightWidth: 1.4,
    borderTopRightRadius: 4,
  },
  cornerTopLeft: {
    top: 6,
    left: 6,
    borderTopWidth: 1.4,
    borderLeftWidth: 1.4,
    borderTopLeftRadius: 4,
  },
  cornerBottomRight: {
    bottom: 6,
    right: 6,
    borderBottomWidth: 1.4,
    borderRightWidth: 1.4,
    borderBottomRightRadius: 4,
  },
  cornerBottomLeft: {
    bottom: 6,
    left: 6,
    borderBottomWidth: 1.4,
    borderLeftWidth: 1.4,
    borderBottomLeftRadius: 4,
  },
  cardTop: { alignSelf: 'stretch', alignItems: 'center', gap: 2 },
  cardTopCompact: { gap: 1 },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  brandRowCompact: { gap: 4 },
  brandSlogan: {
    textAlign: 'center',
    fontFamily: fonts.duaBold,
    fontSize: 11.5,
    lineHeight: 18,
    writingDirection: 'rtl',
  },
  brandSloganCompact: { fontSize: 9.5, lineHeight: 14 },
  brandIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIconWrapCompact: { width: 24, height: 24, borderRadius: 8 },
  brandIcon: {
    width: '100%',
    height: '100%',
    transform: [{ scale: 1.34 }],
  },
  cardBrand: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    writingDirection: 'rtl',
  },
  cardBrandCompact: { fontSize: 13, lineHeight: 20 },
  cardFor: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 9.5,
    lineHeight: 15,
    writingDirection: 'rtl',
  },
  cardForCompact: { fontSize: 8, lineHeight: 12 },
  cardMiddle: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  cardMiddleCompact: { gap: 4, paddingVertical: 2 },
  rule: {
    width: 42,
    height: 1,
    opacity: 0.7,
  },
  ruleCompact: { width: 28 },
  cardDua: {
    textAlign: 'center',
    fontFamily: fonts.dua,
    writingDirection: 'rtl',
  },
  cardSource: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 16,
    writingDirection: 'rtl',
  },
  cardSourceCompact: { fontSize: 8, lineHeight: 13 },
  cardBottom: { alignItems: 'center', gap: 4 },
  cardBottomCompact: { gap: 3 },
  cardDate: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 9,
    lineHeight: 15,
    writingDirection: 'rtl',
  },
  cardDateCompact: { fontSize: 8, lineHeight: 12 },
  cardCopyright: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 8.5,
    lineHeight: 15,
    writingDirection: 'rtl',
  },
  cardCopyrightCompact: { fontSize: 7.5, lineHeight: 12 },
  section: { width: '100%', gap: 8 },
  sectionLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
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
    writingDirection: 'rtl',
  },
  ratioLabelActive: { color: c.primary },
  ratioHint: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 15,
    color: c.textMuted,
    writingDirection: 'rtl',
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
    writingDirection: 'rtl',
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
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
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
