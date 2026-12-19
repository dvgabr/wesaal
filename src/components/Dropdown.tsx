import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {themedStyles, colors, fonts, radii, rtl, activeTextDirection, activeTextAlign} from '../theme';
import { useTranslation } from '../i18n/useTranslation';

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  /** Shown under the field, e.g. what the choice implies. */
  hint?: string;
  accessibilityLabel?: string;
}

/**
 * A single choice from a list, opened in place so it works inside a sheet
 * without stacking a second modal on top of it. All choices stay visible once
 * opened; the field itself always shows the current one.
 */
export function Dropdown({
  label,
  value,
  options,
  onChange,
  hint,
  accessibilityLabel,
}: DropdownProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setOpen((current) => !current)}
        style={[styles.field, open && styles.fieldOpen]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${accessibilityLabel ?? label}: ${selected?.label ?? t('ui.notChosen')}`}
      >
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={1}>
          {selected?.label ?? t('ui.choose')}
        </Text>
        <ChevronDown
          size={16}
          color={colors.textSecondary}
          strokeWidth={1.9}
          style={open ? styles.chevronOpen : undefined}
        />
      </Pressable>

      {open ? (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  isSelected && styles.optionSelected,
                  pressed && styles.optionPressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={option.label}
              >
                <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                  {option.label}
                </Text>
                {isSelected ? <Check size={15} color={colors.primary} strokeWidth={2.4} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  block: { ...rtl, gap: 6 },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: c.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  fieldOpen: { borderColor: c.primarySoft, backgroundColor: c.surface },
  value: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  placeholder: {
    fontFamily: fonts.regular,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  list: {
    maxHeight: 232,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  listContent: { paddingVertical: 0 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.divider,
  },
  optionSelected: { backgroundColor: c.primaryFaint },
  optionPressed: { backgroundColor: c.tile },
  optionLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  optionLabelSelected: { fontFamily: fonts.semibold, color: c.primary },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
