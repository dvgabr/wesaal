import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {themedStyles, colors, fonts, radii, rtl, activeTextDirection} from '../theme';
import { PressableScale } from './PressableScale';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  variant?: 'solid' | 'quiet';
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  variant = 'solid',
}: PrimaryButtonProps) {
  const quiet = variant === 'quiet';

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic
      accessibilityRole="button"
      accessibilityLabel={label}
      scaleTo={0.98}
      style={styles.pressable}
    >
      <View style={[styles.base, quiet ? styles.quiet : styles.solid]}>
        {loading ? (
          <ActivityIndicator color={quiet ? colors.primary : colors.onPrimary} />
        ) : (
          <View style={styles.content}>
            {icon}
            <Text style={[styles.label, quiet && styles.quietLabel]}>{label}</Text>
          </View>
        )}
      </View>
    </PressableScale>
  );
}

const styles = themedStyles((c) => ({
  pressable: {
    width: '100%',
  },
  base: {
    height: 54,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  solid: {
    backgroundColor: c.primary,
  },
  quiet: {
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
  },
  content: {
    ...rtl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: c.onPrimary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  quietLabel: {
    color: c.primary,
  },
}));
