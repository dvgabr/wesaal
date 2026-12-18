import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import {themedStyles, cardShadow, radii, rtl} from '../theme';

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  tone?: 'surface' | 'tile';
}

export function Card({ children, style, padded = true, tone = 'surface' }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        tone === 'tile' && styles.tile,
        padded && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = themedStyles((c) => ({
  card: {
    ...rtl,
    backgroundColor: c.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.divider,
    ...cardShadow,
  },
  tile: {
    backgroundColor: c.tile,
    borderColor: 'transparent',
  },
  padded: {
    padding: 16,
  },
}));
