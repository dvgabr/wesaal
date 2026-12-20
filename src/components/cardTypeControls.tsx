import { Minus, Plus } from 'lucide-react-native';
import { Text, View } from 'react-native';

import type { StringKey } from '../i18n/strings';
import { useTranslation } from '../i18n/useTranslation';
import { activeTextAlign, colors, fonts, radii, themedStyles } from '../theme';
import { PressableScale } from './PressableScale';

/**
 * How the words on a shared picture are set. Every share-as-image surface uses
 * the same four controls, so the sheet feels the same wherever the user is.
 */
export type CardFamily = 'amiri' | 'amiriBold' | 'cairo' | 'ruqaa' | 'naskh';
export type CardAlign = 'left' | 'center' | 'right' | 'justify';

export interface CardTypeOptions {
  family: CardFamily;
  /** The text's size in the card's own pixels. */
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
  family: 'cairo',
  size: 16,
  align: 'center',
  lineHeight: 1.6,
};

export const CARD_FAMILIES: Record<CardFamily, string> = {
  amiri: fonts.dua,
  amiriBold: fonts.duaBold,
  cairo: fonts.regular,
  ruqaa: fonts.duaRuqaa,
  naskh: fonts.duaNaskh,
};

const FAMILY_KEYS: CardFamily[] = ['amiri', 'amiriBold', 'cairo', 'ruqaa', 'naskh'];

const FAMILY_LABELS: Record<CardFamily, StringKey> = {
  amiri: 'card.fontAmiri',
  amiriBold: 'card.fontAmiriBold',
  cairo: 'card.fontCairo',
  ruqaa: 'card.fontRuqaa',
  naskh: 'card.fontNaskh',
};

const ALIGN_KEYS: { key: CardAlign; label: StringKey }[] = [
  { key: 'right', label: 'card.alignRight' },
  { key: 'center', label: 'card.alignCenter' },
  { key: 'left', label: 'card.alignLeft' },
  // { key: 'justify', label: 'card.alignJustify' },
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

/** The largest size at or under `wanted` whose lines still fit the space. */
export function fitChosenSize(input: {
  text: string;
  contentWidth: number;
  available: number;
  lineHeight: number;
  wanted: number;
}): number {
  const { text, contentWidth, available, lineHeight, wanted } = input;
  const floor = 8.5;
  if (available < 20 || contentWidth < 20) return floor;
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

/**
 * The four groups: family, size, alignment, line height. The sheet owns the
 * value; this only draws the controls and reports what changed.
 */
export function CardTypeControls({
  value,
  onChange,
  onInteract,
}: {
  value: CardTypeOptions;
  onChange: (next: CardTypeOptions) => void;
  onInteract?: () => void;
}) {
  const { t } = useTranslation();
  const set = (patch: Partial<CardTypeOptions>) => {
    onChange({ ...value, ...patch });
    onInteract?.();
  };

  return (
    <>
      <Text style={styles.sectionLabel}>{t('card.font')}</Text>
      <View style={styles.familyRow}>
        {FAMILY_KEYS.map((key) => {
          const active = value.family === key;
          const label = t(FAMILY_LABELS[key]);
          return (
            <PressableScale
              key={key}
              onPress={() => set({ family: key })}
              haptic
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
              style={styles.familyPressable}
            >
              <View style={[styles.chip, active && styles.chipActive]}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[styles.chipText, active && styles.chipTextActive]}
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
          onPress={() =>
            set({ size: Math.max(CARD_SIZE_MIN, Math.round((value.size - CARD_SIZE_STEP) * 10) / 10) })
          }
          haptic
          accessibilityRole="button"
          accessibilityLabel={t('card.sizeSmaller')}
          style={styles.stepperButton}
        >
          <Minus size={18} color={colors.text} strokeWidth={2.2} />
        </PressableScale>
        <Text style={styles.stepperValue}>{Math.round(value.size)}</Text>
        <PressableScale
          onPress={() =>
            set({ size: Math.min(CARD_SIZE_MAX, Math.round((value.size + CARD_SIZE_STEP) * 10) / 10) })
          }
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
        {ALIGN_KEYS.map((option) => {
          const active = value.align === option.key;
          return (
            <PressableScale
              key={option.key}
              onPress={() => set({ align: option.key })}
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
          onPress={() =>
            set({
              lineHeight: Math.max(
                CARD_LINE_MIN,
                Math.round((value.lineHeight - CARD_LINE_STEP) * 10) / 10,
              ),
            })
          }
          haptic
          accessibilityRole="button"
          accessibilityLabel={t('card.lineTighter')}
          style={styles.stepperButton}
        >
          <Minus size={18} color={colors.text} strokeWidth={2.2} />
        </PressableScale>
        <Text style={styles.stepperValue}>{value.lineHeight.toFixed(1)}</Text>
        <PressableScale
          onPress={() =>
            set({
              lineHeight: Math.min(
                CARD_LINE_MAX,
                Math.round((value.lineHeight + CARD_LINE_STEP) * 10) / 10,
              ),
            })
          }
          haptic
          accessibilityRole="button"
          accessibilityLabel={t('card.lineLooser')}
          style={styles.stepperButton}
        >
          <Plus size={18} color={colors.text} strokeWidth={2.2} />
        </PressableScale>
      </View>
    </>
  );
}

const styles = themedStyles(() => ({
  sectionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 10,
    marginBottom: 6,
    textAlign: activeTextAlign(),
  },
  familyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  familyPressable: { flexGrow: 1, flexBasis: '30%' },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primaryFaint, borderColor: colors.primarySoft },
  chipText: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  stepperButton: {
    width: 38,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.primaryFaint,
  },
  stepperValue: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.text,
  },
  alignRow: { flexDirection: 'row', gap: 8 },
  alignPressable: { flex: 1 },
  alignButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  alignButtonActive: { backgroundColor: colors.primaryFaint, borderColor: colors.primarySoft },
  alignGlyph: { width: 20, gap: 3 },
}));
