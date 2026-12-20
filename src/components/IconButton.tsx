import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {direction, themedStyles, radii} from '../theme';
import { PressableScale } from './PressableScale';

interface IconButtonProps {
  icon: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  tone?: 'surface' | 'tile' | 'ghost';
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 38,
  tone = 'tile',
}: IconButtonProps) {
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      scaleTo={0.92}
    >
      <View
        style={[
          styles.base,
          {
            width: size,
            height: size,
            borderRadius: direction.iconChip === 'circle' ? radii.pill : radii.md,
          },
          tone === 'tile' && styles.tile,
          tone === 'surface' && styles.surface,
        ]}
      >
        {icon}
      </View>
    </PressableScale>
  );
}

const styles = themedStyles((c) => ({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    backgroundColor: c.tile,
  },
  surface: {
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
}));
