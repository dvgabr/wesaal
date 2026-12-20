import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import {direction, heroColors, rtl, themedStyles} from '../theme';
import { HeroDarkContext } from './HeroDarkContext';

type Section = 'home' | 'duas' | 'memories' | 'sadaqah';

interface ScreenHeroProps {
  section: Section;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The strip at the top of a screen.
 *
 * It is where a direction shows itself first: `classic` leaves the page alone,
 * `breeze` and `daf2` lay a tinted band under the title, and `riwaq` opens the
 * screen with a full-bleed colour block that the first card then overlaps.
 */
export function ScreenHero({ section, children, style }: ScreenHeroProps) {
  const hero = heroColors(section);

  if (direction.header === 'plain') {
    return <View style={style}>{children}</View>;
  }

  if (direction.header === 'band') {
    return (
      <View style={[styles.band, { backgroundColor: hero.background }, style]}>{children}</View>
    );
  }

  return (
    <HeroDarkContext.Provider value>
      <View style={[styles.block, { backgroundColor: hero.background }, style]}>{children}</View>
    </HeroDarkContext.Provider>
  );
}

const styles = themedStyles(() => ({
  band: {
    ...rtl,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 10,
  },
  block: {
    ...rtl,
    marginHorizontal: -20,
    marginTop: -10,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 26,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    gap: 10,
  },
}));
