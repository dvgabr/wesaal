import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import {cardShadow, direction, radii, rtl, themedStyles} from '../theme';

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  tone?: 'surface' | 'tile';
}

/**
 * A card: the surface everything sits on.
 *
 * How it is drawn belongs to the direction. `classic` is a white panel with a
 * hairline; `riwaq` is squarer, flat, and ringed in its own warm border.
 */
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
    borderRadius: direction.card.radius === 'xl' ? radii.xl : radii.lg,
    borderWidth: direction.card.borderWidth,
    borderColor: direction.card.borderWidth ? c.border : 'transparent',
    overflow: 'hidden',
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
