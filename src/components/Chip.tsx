import { StyleSheet, Text } from 'react-native';

import {direction, themedStyles, fonts, radii, activeTextDirection} from '../theme';
import { PressableScale } from './PressableScale';
import { useHeroDark } from './HeroDarkContext';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  compact?: boolean;
}

export function Chip({ label, selected = false, onPress, compact = false }: ChipProps) {
  const onDark = useHeroDark();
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
          onDark ? (selected ? styles.selectedOnDark : styles.idleOnDark) : selected ? styles.selected : styles.idle,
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
    backgroundColor: direction.chipSelected === 'accent' ? c.accent : c.primary,
    borderColor: direction.chipSelected === 'accent' ? c.accent : c.primary,
    color: c.white,
  },
  idleOnDark: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.3)',
    color: c.onPrimary,
  },
  selectedOnDark: {
    backgroundColor: c.onBlock,
    borderColor: c.onBlock,
    color: c.block,
  },
}));
