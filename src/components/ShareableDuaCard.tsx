import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import {
  Check,
  Copy,
  Minus,
  Plus,
  Share2,
  Smartphone,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SHARE_CARDS, formatDua } from '../data/duas';
import { colors, fonts, radii, rtl, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { successFeedback } from '../utils/haptics';
import {
  SHARE_COPYRIGHT,
  SHARE_SLOGAN,
  composeShareText,
  shareCardDate,
  shareCardHeading,
  shareCardShowsDate,
  shareText,
} from '../utils/share';
import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';
import { WesaalLogo } from './WesaalLogo';
import type { StringKey } from '../i18n/strings';
import { useTranslation } from '../i18n/useTranslation';

interface ShareableDuaCardProps {
  visible: boolean;
  text: string;
  name: string;
  /** The relationship of the person remembered: «أم», «أب»… */
  relationship?: string;
  /** The memorial's gender, so a general card follows the person it is for. */
  gender?: 'male' | 'female';
  /** ISO `yyyy-mm-dd` of the passing, read from the open memorial. */
  dateOfDeath?: string;
  source?: string;
  onClose: () => void;
}

const SLOGAN = SHARE_SLOGAN;
const COPYRIGHT = SHARE_COPYRIGHT;

type RatioKey = 'story' | 'square';
type CardThemeKey = 'emerald' | 'ivory' | 'night' | 'blue';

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

export interface CardPalette {
  label: string;
  /** One flat colour behind the whole card, with no gradient or second tone. */
  background: string;
  border: string;
  text: string;
  accent: string;
  muted: string;
}

/**
 * The picture is independent of the app theme: a shared card should look the
 * same on every device, so the palette is chosen here and printed into the
 * capture instead of read from the active theme.
 *
 * The emerald palette is the one in Ahmed's reference: deep green ground, gold
 * rule and mark, white text. Every palette uses a single solid background.
 */
export const CARD_THEMES: Record<CardThemeKey, CardPalette> = {
  emerald: {
    label: 'زمردي',
    background: '#336655',
    border: '#DDC798',
    text: '#FFFFFF',
    accent: '#DDC798',
    muted: '#D8E2DE',
  },
  ivory: {
    label: 'ورقي',
    background: '#F7F0E2',
    border: '#C6A575',
    text: '#26302C',
    accent: '#A67B41',
    muted: '#6B6A62',
  },
  night: {
    label: 'ليلي',
    background: '#131D26',
    border: '#2CC18F',
    text: '#F4F7F6',
    accent: '#2CC18F',
    muted: '#9FB1BE',
  },
  blue: {
    label: 'أزرق',
    background: '#2B5672',
    border: '#C9DCE9',
    text: '#FFFFFF',
    accent: '#D8E6F0',
    muted: '#D6E4EE',
  },
};

const CARD_THEME_KEYS = Object.keys(CARD_THEMES) as CardThemeKey[];

/**
 * Every measurement below is the reference card's, taken at its own 764-pixel
 * width and divided down to the width being drawn. Horizontal sizes, type and
 * the rules scale with the width; the vertical rhythm scales with the height,
 * so the same card holds its shape as a 9:16 story and as a 1:1 post.
 */
const DESIGN_WIDTH = 764;
const DESIGN_HEIGHT = 1369;

function cardMetrics(width: number, height: number, compact: boolean) {
  const s = width / DESIGN_WIDTH;
  const v = height / DESIGN_HEIGHT;
  const type = s * (compact ? 0.86 : 1);
  return {
    s,
    type,
    outerPad: 27 * s,
    innerPadH: 44 * s,
    innerPadTop: 110 * v,
    innerPadBottom: 45 * v,
    middlePadTop: 72 * v,
    middlePadBottom: 82 * v,
    titleSize: 68 * type,
    dateSize: 23 * type,
    dateGap: 2 * v,
    sloganSize: 30 * type,
    logoWidth: 128 * s,
    ruleWidth: 484 * s,
    ruleGap: 36 * v,
    footerGap: 12 * v,
    copyrightSize: 19 * type,
    copyrightGap: 6 * v,
  };
}

type CardMetrics = ReturnType<typeof cardMetrics>;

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
  width: number;
  height: number;
  compact: boolean;
  hasSource: boolean;
  hasDate: boolean;
  metrics: CardMetrics;
}): { fontSize: number; maxLines: number; available: number; contentWidth: number } {
  const { text, width, height, compact, hasSource, hasDate, metrics } = input;
  const border = 2.8;
  const innerHeight = height - 2 * metrics.outerPad - border;
  const contentWidth = width - 2 * metrics.outerPad - border - 2 * metrics.innerPadH;
  const headerHeight =
    metrics.titleSize * 1.35 + (hasDate ? metrics.dateGap + metrics.dateSize * 1.5 : 0);
  const footerHeight =
    metrics.logoWidth * 0.981 +
    metrics.footerGap +
    metrics.sloganSize * 1.4 +
    metrics.copyrightGap +
    metrics.copyrightSize * 1.4;
  const chrome =
    metrics.innerPadTop +
    metrics.innerPadBottom +
    headerHeight +
    footerHeight +
    metrics.middlePadTop +
    metrics.middlePadBottom +
    2 * metrics.ruleGap +
    2 +
    (hasSource ? metrics.sloganSize * 1.6 : 0);
  const available = innerHeight - chrome;

  const maximum = 46 * metrics.type;
  const minimum = compact ? 7 : 8.5;
  const lineRatio = 1.28;
  const lineCount = (size: number): number => {
    const charsPerLine = Math.max(6, Math.floor(contentWidth / (size * 0.355)));
    return text
      .split('\n')
      .reduce((total, paragraph) => total + Math.max(1, Math.ceil(paragraph.length / charsPerLine)), 0);
  };

  if (available < 20) return { fontSize: minimum, maxLines: compact ? 10 : 12, available, contentWidth };

  for (let size = maximum; size >= minimum; size -= 0.5) {
    if (lineCount(size) * size * lineRatio <= available) {
      return { fontSize: size, maxLines: lineCount(size) + 2, available, contentWidth };
    }
  }
  return { fontSize: minimum, maxLines: lineCount(minimum) + 2, available, contentWidth };
}

/** The largest size at or under `wanted` whose lines still fit the space. */
function fitChosenSize(input: {
  text: string;
  contentWidth: number;
  available: number;
  lineHeight: number;
  wanted: number;
}): number {
  const { text, contentWidth, available, lineHeight, wanted } = input;
  const floor = 8.5;
  if (available < 20) return floor;
  const lineCount = (size: number): number => {
    const charsPerLine = Math.max(6, Math.floor(contentWidth / (size * 0.355)));
    return text
      .split('\n')
      .reduce((total, paragraph) => total + Math.max(1, Math.ceil(paragraph.length / charsPerLine)), 0);
  };
  for (let size = wanted; size > floor; size -= 0.5) {
    if (lineCount(size) * size * lineHeight <= available) return size;
  }
  return floor;
}

/** How the prayer itself is set: the four things the sheet lets the user change. */
export type CardFamily = 'amiri' | 'amiriBold' | 'cairo' | 'kufi' | 'naskh';
export type CardAlign = 'left' | 'center' | 'right' | 'justify';

export interface CardTypeOptions {
  family: CardFamily;
  /** The prayer's size on the card, in the card's own pixels. */
  size: number;
  align: CardAlign;
  /** A multiplier on the size, so the leading follows the text. */
  lineHeight: number;
}

export const CARD_SIZE_MIN = 10;
export const CARD_SIZE_MAX = 30;
export const CARD_SIZE_STEP = 1;
export const CARD_LINE_MIN = 1;
export const CARD_LINE_MAX = 2.4;
export const CARD_LINE_STEP = 0.1;

export const DEFAULT_CARD_TYPE: CardTypeOptions = {
  family: 'amiri',
  size: 14,
  align: 'right',
  lineHeight: 1.4,
};

const CARD_FAMILIES: Record<CardFamily, string> = {
  amiri: fonts.dua,
  amiriBold: fonts.duaBold,
  cairo: fonts.regular,
  kufi: fonts.duaKufi,
  naskh: fonts.duaNaskh,
};

const CARD_FAMILY_KEYS: CardFamily[] = ['amiri', 'amiriBold', 'cairo', 'kufi', 'naskh'];

const CARD_ALIGNS: { key: CardAlign; label: StringKey }[] = [
  { key: 'right', label: 'card.alignRight' },
  { key: 'center', label: 'card.alignCenter' },
  { key: 'left', label: 'card.alignLeft' },
  { key: 'justify', label: 'card.alignJustify' },
];

/** The four glyphs the alignment row shows: bars set the way the text will sit. */
const ALIGN_BARS: Record<CardAlign, { width: string; align: 'flex-start' | 'center' | 'flex-end' }[]> = {
  right: [
    { width: '100%', align: 'flex-end' },
    { width: '62%', align: 'flex-end' },
    { width: '84%', align: 'flex-end' },
  ],
  center: [
    { width: '100%', align: 'center' },
    { width: '62%', align: 'center' },
    { width: '84%', align: 'center' },
  ],
  left: [
    { width: '100%', align: 'flex-start' },
    { width: '62%', align: 'flex-start' },
    { width: '84%', align: 'flex-start' },
  ],
  justify: [
    { width: '100%', align: 'flex-start' },
    { width: '100%', align: 'flex-start' },
    { width: '100%', align: 'flex-start' },
  ],
};

interface DuaShareCardProps {
  title: string;
  dateLabel?: string;
  text: string;
  source?: string;
  palette: CardPalette;
  width: number;
  height: number;
  compact: boolean;
  /** The prayer's own type. The free-text card keeps the default. */
  typeOptions?: CardTypeOptions;
}

/**
 * The picture itself, drawn to one size and nothing else: the same component
 * paints the preview in the sheet and the pixels that get captured, so what is
 * on screen is what is shared.
 *
 * The order is Ahmed's: «دعاء لأمي», the date of passing, the prayer, then the
 * mark and its line at the foot.
 */
export function DuaShareCard({
  title,
  dateLabel,
  text,
  source,
  palette,
  width,
  height,
  compact,
  typeOptions,
}: DuaShareCardProps) {
  const cardType = typeOptions ?? DEFAULT_CARD_TYPE;
  const metrics = cardMetrics(width, height, compact);
  const type = fitDuaType({
    text,
    width,
    height,
    compact,
    hasSource: Boolean(source),
    hasDate: Boolean(dateLabel),
    metrics,
  });

  // A size the prayer cannot hold in the card's fixed frame is brought down to
  // the largest one that does, so a long dua is never cut off mid-sentence.
  const chosenSize = fitChosenSize({
    text,
    contentWidth: type.contentWidth,
    available: type.available,
    lineHeight: cardType.lineHeight,
    wanted: cardType.size,
  });

  return (
    <View
      style={[
        styles.captureCard,
        { width, height, padding: metrics.outerPad, backgroundColor: palette.background },
      ]}
    >
      <View
        style={[
          styles.captureInner,
          {
            backgroundColor: palette.background,
            borderColor: palette.border,
            paddingHorizontal: metrics.innerPadH,
            paddingTop: metrics.innerPadTop,
            paddingBottom: metrics.innerPadBottom,
          },
        ]}
      >
        <View style={styles.cardTop}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            allowFontScaling={false}
            style={[
              styles.cardTitle,
              {
                color: palette.text,
                fontSize: metrics.titleSize,
                lineHeight: Math.round(metrics.titleSize * 1.35),
              },
            ]}
          >
            {title}
          </Text>
          {dateLabel ? (
            <Text
              numberOfLines={1}
              allowFontScaling={false}
              style={[
                styles.cardDate,
                {
                  color: palette.muted,
                  fontSize: metrics.dateSize,
                  lineHeight: Math.round(metrics.dateSize * 1.5),
                  marginTop: metrics.dateGap,
                },
              ]}
            >
              {dateLabel}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.cardMiddle,
            {
              paddingTop: metrics.middlePadTop,
              paddingBottom: metrics.middlePadBottom,
              gap: metrics.ruleGap,
            },
          ]}
        >
          <View
            style={[styles.rule, { width: metrics.ruleWidth, backgroundColor: palette.border }]}
          />
          <View style={styles.duaGroup}>
            <Text
              allowFontScaling={false}
              numberOfLines={type.maxLines}
              adjustsFontSizeToFit
              minimumFontScale={0.45}
              style={[
                styles.cardDua,
                {
                  color: palette.text,
                  fontSize: chosenSize,
                  lineHeight: Math.round(chosenSize * cardType.lineHeight * 10) / 10,
                  fontFamily: CARD_FAMILIES[cardType.family],
                  textAlign: cardType.align,
                },
              ]}
            >
              {text}
            </Text>
            {source ? (
              <Text
                numberOfLines={2}
                allowFontScaling={false}
                style={[
                  styles.cardSource,
                  {
                    color: palette.muted,
                    fontSize: metrics.sloganSize * 0.8,
                    lineHeight: Math.round(metrics.sloganSize * 1.25),
                  },
                ]}
              >
                {source}
              </Text>
            ) : null}
          </View>
          <View
            style={[styles.rule, { width: metrics.ruleWidth, backgroundColor: palette.border }]}
          />
        </View>

        <View style={styles.cardFooter}>
          <WesaalLogo width={metrics.logoWidth} color={palette.accent} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            allowFontScaling={false}
            style={[
              styles.cardSlogan,
              {
                color: palette.text,
                fontSize: metrics.sloganSize,
                lineHeight: Math.round(metrics.sloganSize * 1.4),
                marginTop: metrics.footerGap,
              },
            ]}
          >
            {SLOGAN}
          </Text>
          <Text
            numberOfLines={1}
            allowFontScaling={false}
            style={[
              styles.cardCopyright,
              {
                color: palette.muted,
                fontSize: metrics.copyrightSize,
                lineHeight: Math.round(metrics.copyrightSize * 1.4),
                marginTop: metrics.copyrightGap,
              },
            ]}
          >
            {COPYRIGHT}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * A dua as something you can hand over: copied as text, or drawn as a card
 * and shared as a picture.
 *
 * The picture comes in the two shapes people actually post: a 9:16 status and
 * a 1:1 square. The card is drawn by `DuaShareCard`, which the preview and the
 * capture share, so the sheet shows exactly the pixels it shares. The text is
 * centred and sized to fit, and four palettes keep a shared card readable
 * without depending on the app's own light or night theme.
 *
 * The capture needs a real device; on the web the card still previews and the
 * button shares the text instead, saying so plainly.
 */
export function ShareableDuaCard({
  visible,
  text,
  name,
  relationship,
  gender = 'male',
  dateOfDeath,
  source,
  onClose,
}: ShareableDuaCardProps) {
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const { t } = useTranslation();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [choice, setChoice] = useState<string>('current');
  const [ratioKey, setRatioKey] = useState<RatioKey>('story');
  const [themeKey, setThemeKey] = useState<CardThemeKey>('emerald');
  const [cardType, setCardType] = useState<CardTypeOptions>(DEFAULT_CARD_TYPE);
  const canCapture = Platform.OS !== 'web';
  const { width: windowWidth } = useWindowDimensions();
  // The sheet's buttons sit at the bottom of the screen, so they have to clear
  // the phone's own navigation bar; on the web build the tab bar sits on top of
  // the sheet instead.
  const insets = useSafeAreaInsets();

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
  // A ready-made card is written with the same tokens as the rest of the
  // prayers, so «لمن أحب» follows the memorial's gender; the relationship
  // cards (لأمي، لأبي…) carry no tokens and stay exactly as they are.
  const cardText = chosen ? formatDua(chosen.text, gender) : text;
  const cardTitle = shareCardHeading({
    relationship,
    name,
    cardLabel: chosen ? chosen.label : null,
  });
  // The date of passing belongs to the person whose memorial is open, so a
  // ready-made card only carries it when it is for that same relationship.
  const cardDate = !chosen || shareCardShowsDate(chosen.id, relationship) ? shareCardDate(dateOfDeath) : '';
  const cardSource = chosen ? undefined : source;

  const plainText = composeShareText(cardText, cardSource);
  const previewWidth = Math.min(ratio.previewWidth, windowWidth - 76);
  const previewHeight = Math.round(previewWidth / ratio.aspect);
  const compact = ratioKey === 'square';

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
        <View
          style={[
            styles.sheet,
            rtl,
            { paddingBottom: Math.max(insets.bottom, 24) + (Platform.OS === 'web' ? 76 : 0) },
          ]}
        >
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
            <View ref={cardRef} collapsable={false}>
              <DuaShareCard
                title={cardTitle}
                dateLabel={cardDate}
                text={cardText}
                source={cardSource}
                palette={palette}
                width={previewWidth}
                height={previewHeight}
                compact={compact}
                typeOptions={cardType}
              />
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
              <Text style={styles.sectionLabel}>{t('card.font')}</Text>
              <View style={styles.familyRow}>
                {CARD_FAMILY_KEYS.map((key) => {
                  const active = cardType.family === key;
                  const label =
                    key === 'amiri'
                      ? t('card.fontAmiri')
                      : key === 'amiriBold'
                        ? t('card.fontAmiriBold')
                        : key === 'cairo'
                          ? t('card.fontCairo')
                          : key === 'kufi'
                            ? t('card.fontKufi')
                            : t('card.fontNaskh');
                  return (
                    <PressableScale
                      key={key}
                      onPress={() => {
                        setCardType((current) => ({ ...current, family: key }));
                        setStatus(null);
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={label}
                      style={styles.familyPressable}
                    >
                      <View style={[styles.typeChip, active && styles.typeChipActive]}>
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.7}
                          style={[styles.typeChipText, active && styles.typeChipTextActive]}
                        >
                          {label}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>{t('card.size')}</Text>
              <View style={styles.stepper}>
                <PressableScale
                  onPress={() => {
                    setCardType((current) => ({
                      ...current,
                      size: Math.max(CARD_SIZE_MIN, Math.round((current.size - CARD_SIZE_STEP) * 10) / 10),
                    }));
                    setStatus(null);
                  }}
                  haptic
                  accessibilityRole="button"
                  accessibilityLabel={t('card.sizeSmaller')}
                  style={styles.stepperButton}
                >
                  <Minus size={18} color={colors.text} strokeWidth={2.2} />
                </PressableScale>
                <Text style={styles.stepperValue}>{Math.round(cardType.size)}</Text>
                <PressableScale
                  onPress={() => {
                    setCardType((current) => ({
                      ...current,
                      size: Math.min(CARD_SIZE_MAX, Math.round((current.size + CARD_SIZE_STEP) * 10) / 10),
                    }));
                    setStatus(null);
                  }}
                  haptic
                  accessibilityRole="button"
                  accessibilityLabel={t('card.sizeLarger')}
                  style={styles.stepperButton}
                >
                  <Plus size={18} color={colors.text} strokeWidth={2.2} />
                </PressableScale>
              </View>

              <Text style={styles.sectionLabel}>{t('card.align')}</Text>
              <View style={styles.alignRow}>
                {CARD_ALIGNS.map((option) => {
                  const active = cardType.align === option.key;
                  return (
                    <PressableScale
                      key={option.key}
                      onPress={() => {
                        setCardType((current) => ({ ...current, align: option.key }));
                        setStatus(null);
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={t(option.label)}
                      style={styles.alignPressable}
                    >
                      <View style={[styles.alignButton, active && styles.alignButtonActive]}>
                        <View style={styles.alignGlyph}>
                          {ALIGN_BARS[option.key].map((bar, index) => (
                            <View
                              key={index}
                              style={{
                                width: bar.width,
                                alignSelf: bar.align,
                                height: 2.5,
                                borderRadius: 2,
                                backgroundColor: active ? colors.primary : colors.textMuted,
                              }}
                            />
                          ))}
                        </View>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>{t('card.lineHeight')}</Text>
              <View style={styles.stepper}>
                <PressableScale
                  onPress={() => {
                    setCardType((current) => ({
                      ...current,
                      lineHeight: Math.max(CARD_LINE_MIN, Math.round((current.lineHeight - CARD_LINE_STEP) * 10) / 10),
                    }));
                    setStatus(null);
                  }}
                  haptic
                  accessibilityRole="button"
                  accessibilityLabel={t('card.lineTighter')}
                  style={styles.stepperButton}
                >
                  <Minus size={18} color={colors.text} strokeWidth={2.2} />
                </PressableScale>
                <Text style={styles.stepperValue}>{cardType.lineHeight.toFixed(1)}</Text>
                <PressableScale
                  onPress={() => {
                    setCardType((current) => ({
                      ...current,
                      lineHeight: Math.min(CARD_LINE_MAX, Math.round((current.lineHeight + CARD_LINE_STEP) * 10) / 10),
                    }));
                    setStatus(null);
                  }}
                  haptic
                  accessibilityRole="button"
                  accessibilityLabel={t('card.lineLooser')}
                  style={styles.stepperButton}
                >
                  <Plus size={18} color={colors.text} strokeWidth={2.2} />
                </PressableScale>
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
                  icon={<Share2 size={16} color={colors.onPrimary} strokeWidth={1.9} />}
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
  cardTop: { alignSelf: 'stretch', alignItems: 'center' },
  cardTitle: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    writingDirection: 'rtl',
  },
  cardDate: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
    fontVariant: ['tabular-nums'],
  },
  cardMiddle: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  duaGroup: { alignItems: 'center', gap: 6 },
  rule: { height: 1, opacity: 0.9 },
  cardDua: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  cardSource: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  cardFooter: { alignItems: 'center' },
  cardSlogan: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    writingDirection: 'rtl',
  },
  cardCopyright: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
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
  typeChip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  typeChipActive: { backgroundColor: c.primaryFaint, borderColor: c.primarySoft },
  typeChipText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  typeChipTextActive: { color: c.primary },
  ratioPressable: { flex: 1 },
  familyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  familyPressable: { flexGrow: 1, flexBasis: '30%' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  stepperButton: {
    width: 38,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: c.primaryFaint,
  },
  stepperValue: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: c.text,
  },
  alignRow: { flexDirection: 'row', gap: 8 },
  alignPressable: { flex: 1 },
  alignButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  alignButtonActive: { backgroundColor: c.primaryFaint, borderColor: c.primarySoft },
  alignGlyph: { width: 20, gap: 3 },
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
