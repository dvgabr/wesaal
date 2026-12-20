import { Check, Moon, Palette as PaletteIcon, Sun, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '../PressableScale';
import { SettingsSection, SettingsSwitchRow } from './SettingsUI';
import { useMemorialStore } from '../../store/useMemorialStore';
import { CURRENCIES, currencyLabel } from '../../utils/currency';
import { useTranslation } from '../../i18n/useTranslation';
import {
  colors,
  fonts,
  lightColors,
  nightColors,
  themedStyles,
  type Palette, activeTextDirection, activeTextAlign} from '../../theme';

interface ThemeOption {
  key: 'light' | 'night';
  label: string;
  hint: string;
  accessibilityLabel: string;
  icon: LucideIcon;
  palette: Palette;
}

export function AppearanceSection() {
  const theme = useMemorialStore((state) => state.theme);
  const setTheme = useMemorialStore((state) => state.setTheme);
  const arabicDigits = useMemorialStore((state) => state.arabicDigits);
  const setArabicDigits = useMemorialStore((state) => state.setArabicDigits);
  const currency = useMemorialStore((state) => state.currency);
  const setCurrency = useMemorialStore((state) => state.setCurrency);
  const { t, language } = useTranslation();
  const OPTIONS: ThemeOption[] = [
    {
      key: 'light',
      label: t('appearance.light'),
      hint: t('appearance.lightHint'),
      accessibilityLabel: t('appearance.lightA11y'),
      icon: Sun,
      palette: lightColors,
    },
    {
      key: 'night',
      label: t('appearance.night'),
      hint: t('appearance.nightHint'),
      accessibilityLabel: t('appearance.nightA11y'),
      icon: Moon,
      palette: nightColors,
    },
  ];

  return (
    <SettingsSection
      icon={PaletteIcon}
      title={t('appearance.title')}
      hint={t('appearance.hint')}
    >
      <SettingsSwitchRow
        title={t('appearance.digits')}
        hint={t('appearance.digitsHint')}
        value={arabicDigits}
        onValueChange={setArabicDigits}
        accessibilityLabel={t('appearance.digitsA11y')}
      />

      <View style={styles.currencyBlock}>
        <Text style={styles.currencyTitle}>{t('appearance.currency')}</Text>
        <Text style={styles.currencyHint}>
          {t('appearance.currencyHint', { label: currencyLabel(currency, language) })}
        </Text>
        <View style={styles.currencyChips}>
          {CURRENCIES.map((option) => {
            const active = currency === option.code;
            return (
              <PressableScale
                key={option.code}
                onPress={() => setCurrency(option.code)}
                haptic
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.name}
                style={[styles.currencyChip, active && styles.currencyChipActive]}
              >
                <Text style={[styles.currencyChipText, active && styles.currencyChipTextActive]}>
                  {option.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </View>

      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const active = theme === option.key;
          const Icon = option.icon;
          const p = option.palette;
          return (
            <PressableScale
              key={option.key}
              onPress={() => setTheme(option.key)}
              haptic
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={option.accessibilityLabel}
              style={styles.optionWrap}
            >
              <View style={[styles.option, active && styles.optionActive]}>
                <View
                  style={[
                    styles.preview,
                    { backgroundColor: p.background, borderColor: p.border },
                  ]}
                >
                  <View style={[styles.previewBar, { backgroundColor: p.surface }]}>
                    <View style={[styles.previewDot, { backgroundColor: p.primary }]} />
                    <View style={[styles.previewLine, { backgroundColor: p.textMuted }]} />
                    <View style={[styles.previewAccent, { backgroundColor: p.accent }]} />
                  </View>
                  <View style={[styles.previewCard, { backgroundColor: p.surface }]}>
                    <View style={[styles.previewTitleLine, { backgroundColor: p.primary }]} />
                    <View style={[styles.previewBodyLine, { backgroundColor: p.textMuted }]} />
                    <View style={[styles.previewBodyLineShort, { backgroundColor: p.border }]} />
                  </View>
                  <View style={styles.previewPills}>
                    <View style={[styles.previewPill, { backgroundColor: p.primaryFaint }]} />
                    <View style={[styles.previewPill, { backgroundColor: p.tile }]} />
                  </View>
                </View>

                <View style={styles.optionFooter}>
                  <View
                    style={[
                      styles.optionIcon,
                      { backgroundColor: active ? colors.primary : colors.tile },
                    ]}
                  >
                    <Icon
                      size={13}
                      color={active ? colors.white : colors.textSecondary}
                      strokeWidth={1.9}
                    />
                  </View>
                  <View style={styles.optionText}>
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                      {option.label}
                    </Text>
                    <Text style={styles.optionHint}>{option.hint}</Text>
                  </View>
                  {active ? (
                    <View style={styles.selectedCheck}>
                      <Check size={11} color={colors.white} strokeWidth={2.6} />
                    </View>
                  ) : null}
                </View>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  currencyBlock: { gap: 6, paddingTop: 2 },
  currencyTitle: { fontSize: 14, color: c.text, textAlign: activeTextAlign() },
  currencyHint: { fontSize: 12, color: c.textSecondary, textAlign: activeTextAlign(), lineHeight: 20 },
  currencyChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  currencyChipActive: { backgroundColor: c.primary, borderColor: c.primary },
  currencyChipText: { fontSize: 13, color: c.textSecondary },
  currencyChipTextActive: { color: c.white },
  options: { flexDirection: 'row', gap: 10 },
  optionWrap: { flex: 1 },
  option: {
    gap: 10,
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  optionActive: {
    borderColor: c.primarySoft,
    backgroundColor: c.primaryFaint,
  },
  preview: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 8,
    gap: 6,
  },
  previewBar: {
    height: 18,
    borderRadius: 6,
    paddingHorizontal: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewDot: { width: 6, height: 6, borderRadius: 3 },
  previewLine: { flex: 1, height: 4, borderRadius: 2, opacity: 0.55 },
  previewAccent: { width: 10, height: 6, borderRadius: 3 },
  previewCard: {
    borderRadius: 8,
    padding: 7,
    gap: 4,
  },
  previewTitleLine: { width: '48%', height: 5, borderRadius: 3 },
  previewBodyLine: { width: '84%', height: 4, borderRadius: 2, opacity: 0.55 },
  previewBodyLineShort: { width: '58%', height: 4, borderRadius: 2 },
  previewPills: { flexDirection: 'row', gap: 4 },
  previewPill: { flex: 1, height: 10, borderRadius: 5 },
  optionFooter: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 2 },
  optionIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { flex: 1, gap: 0 },
  optionLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 19,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  optionLabelActive: { color: c.primary },
  optionHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 15,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  selectedCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
