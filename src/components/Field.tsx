import { useState } from 'react';
import {Platform, Text, TextInput, View, type KeyboardTypeOptions, type TextStyle} from 'react-native';

import {themedStyles, colors, fonts, radii, rtl, activeTextDirection, activeTextAlign} from '../theme';

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  helper?: string;
  keyboardType?: KeyboardTypeOptions;
  autoFocus?: boolean;
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  maxLength,
  helper,
  keyboardType,
  autoFocus = false,
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        maxLength={maxLength}
        keyboardType={keyboardType}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.inputFocused,
          Platform.OS === 'web' ? styles.webInput : null,
        ]}
        textAlign={activeTextAlign()}
        selectionColor={colors.accent}
      />
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: {
    ...rtl,
    gap: 8,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  input: {
    textAlign: activeTextAlign(),
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: c.tile,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  multiline: {
    minHeight: 128,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  inputFocused: {
    borderColor: c.accent,
    backgroundColor: c.surface,
  },
  webInput: {
    outlineStyle: 'none',
  } as unknown as TextStyle,
  helper: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
