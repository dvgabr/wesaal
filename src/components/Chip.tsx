import { StyleSheet, Text } from 'react-native';

import {themedStyles, fonts, radii, activeTextDirection} from '../theme';
import { PressableScale } from './PressableScale';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  compact?: boolean;
}

export function Chip({ label, selected = false, onPress, compact = false }: ChipProps) {
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
    >
      <Text
        style={[
          styles.chip,
          compact && styles.compact,
          selected ? styles.selected : styles.idle,
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = themedStyles((c) => ({
  chip: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.pill,
    overflow: 'hidden',
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    borderWidth: StyleSheet.hairlineWidth,
  },
  compact: {
    fontSize: 13,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  idle: {
    backgroundColor: c.surface,
    borderColor: c.border,
    color: c.textSecondary,
  },
  selected: {
    backgroundColor: c.primary,
    borderColor: c.primary,
    color: c.white,
  },
}));
