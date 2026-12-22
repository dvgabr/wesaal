import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import { look } from './directions';
import { baseLight, baseNight, type Palette } from './palette';

export { type Palette } from './palette';
export { look as direction, ACTIVE_DIRECTION_ID, DIRECTIONS, type DirectionId } from './directions';

/**
 * Wesaal design tokens.
 *
 * Two palettes, one shape: warm ivory paper with deep emerald ink by day, and
 * a warm charcoal-green night that never goes to pure black. Muted gold stays
 * the only accent in both. `colors` reads from whichever palette is active, so
 * a screen does not have to know which theme it is drawn in; only styles built
 * once at import need `themedStyles` so they can be rebuilt on a flip.
 *
 * Contrast is measured, not eyeballed. Every text colour here clears 4.5:1 on
 * all three page surfaces (`background`, `surface`, `tile`) in both palettes:
 * `text` 13:1, `textSecondary` 5.5:1 or better, `textMuted` 4.6:1 at worst,
 * `primary` 5.6:1 at worst, and `accentText` 4.7:1 at worst. `accent` is the
 * decorative gold (rules, dots, icons) and is never used for text.
 */
/**
 * The day palette: the base colours with the active direction's overrides on
 * top. `classic` overrides nothing, so it is exactly the app as it shipped.
 */
export const lightColors: Palette = { ...baseLight, ...look.light };

/** The night palette keeps every key, so any screen can switch without knowing. */
export const nightColors: Palette = { ...baseNight, ...look.night };

let activePalette: Palette = lightColors;

/**
 * The direction the app is reading in, set from the chosen language.
 *
 * Text styles are built from it, so a sentence in English is left aligned with
 * its full stop at the end of the line, and the same sentence in Arabic is
 * right aligned. Nothing else in the theme depends on it.
 */
let activeDirection: 'ltr' | 'rtl' = 'rtl';

export function setActiveTheme(theme: 'light' | 'night'): void {
  activePalette = theme === 'night' ? nightColors : lightColors;
}

export function setActiveDirection(dir: 'rtl' | 'ltr'): void {
  activeDirection = dir;
}

export function activeTextDirection(): 'rtl' | 'ltr' {
  return activeDirection;
}

/**
 * The alignment that goes with the direction. `textAlign` takes left and
 * right, not ltr and rtl, so a style asks for the alignment rather than
 * repeating the direction in another vocabulary.
 */
export function activeTextAlign(): 'left' | 'right' {
  return activeDirection === 'rtl' ? 'right' : 'left';
}

export function activeColors(): Palette {
  return activePalette;
}

/** Reads the active palette at the moment it is used, not at import time. */
export const colors: Palette = new Proxy({} as Palette, {
  get: (_target, key) => activePalette[key as keyof Palette],
});

/**
 * Builds a style sheet from the active palette and rebuilds it when the theme
 * changes. Call sites stay exactly as they were.
 */
export function themedStyles<T extends Record<string, ViewStyle | TextStyle>>(
  factory: (c: Palette) => T,
): T {
  let builtFor: Palette | null = null;
  let builtDirection: 'rtl' | 'ltr' | null = null;
  let built: T | null = null;
  return new Proxy({} as T, {
    get: (_target, key) => {
      if (builtFor !== activePalette || builtDirection !== activeDirection || built === null) {
        built = StyleSheet.create(factory(activePalette));
        builtFor = activePalette;
        builtDirection = activeDirection;
      }
      return built[key as keyof T];
    },
  });
}

/**
 * Right-to-left, said in the layout itself.
 *
 * The app never lets the device language choose alignment. `I18nManager.forceRTL`
 * only reaches the native layer on the next cold start, so applying
 * `direction: 'rtl'` to every root outside `Screen` too keeps rows, `start`/`end`
 * and text aligned from the right from the very first frame.
 *
 * `direction` is a native View style. react-native-web does not accept it: its
 * style validator prints `Invalid style property of "direction"` and drops the
 * property. The web build does not need it either, because the document root
 * already carries `dir="rtl"` and `direction: rtl` (see `src/utils/rtl`), which
 * every element inherits. So the token carries the property on a device and is
 * empty on the web: same layout on both, and no property either platform
 * rejects. Text needs no token of its own — on a device it inherits the
 * direction from the View around it, and on the web from the root — and its
 * alignment is set explicitly wherever it matters.
 */
export const rtl: ViewStyle =
  Platform.OS === 'web'
    ? {}
    : {
        // Read when spread, so it follows the chosen language.
        get direction() {
          return activeDirection;
        },
      };

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
} as const;

/** Shape belongs to the direction: rounder for a soft look, squarer for a firm one. */
export const radii = look.radii;

export const fonts = {
  regular: 'Cairo_400Regular',
  medium: 'Cairo_500Medium',
  semibold: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
  dua: 'Amiri_400Regular',
  duaBold: 'Amiri_700Bold',
  duaRuqaa: 'ArefRuqaa_400Regular',
  duaNaskh: 'NotoNaskhArabic_400Regular',
} as const;

/** Elevation belongs to the direction: soft, flat, or warm. */
export const cardShadow: ViewStyle = look.shadow;

/**
 * The wash a tab carries, so sections are told apart by colour and not only by
 * their labels. Read at use, so a theme flip redraws it.
 */
export function sectionTint(section: HeroSection): string {
  // Settings and the memorials list are not tabs, so they borrow the home
  // wash; only their block colour matters, and that is the direction's.
  const key = section === 'settings' || section === 'people' ? 'home' : section;
  return activePalette === nightColors ? look.nightTints[key] : look.tints[key];
}

/** The screens that open on a strip: the four tabs, and the pages behind them. */
export type HeroSection = 'home' | 'duas' | 'memories' | 'sadaqah' | 'settings' | 'people';

/**
 * The colours of the strip at the top of a screen: the page itself, a tinted
 * band, or a full-bleed colour block that the text has to sit on.
 */
export function heroColors(section: HeroSection): {
  background: string;
  text: string;
  soft: string;
  rule: string;
} {
  const c = activePalette;
  if (look.header === 'block') {
    return { background: c.block, text: c.onBlock, soft: 'rgba(255,255,255,0.74)', rule: 'rgba(255,255,255,0.22)' };
  }
  if (look.header === 'band') {
    return { background: sectionTint(section), text: c.text, soft: c.textSecondary, rule: c.border };
  }
  return { background: 'transparent', text: c.text, soft: c.textSecondary, rule: c.border };
}

function buildTypography(c: Palette): Record<string, TextStyle> {
  const align: TextStyle['textAlign'] = activeDirection === 'rtl' ? 'right' : 'left';
  return {
  screenTitle: {
    fontFamily: look.heading.font === 'amiri' ? fonts.duaBold : fonts.bold,
    fontSize: look.heading.size,
    lineHeight: look.heading.lineHeight,
    color: c.text,
    textAlign: align,
    writingDirection: activeDirection,
  },
  screenSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: c.textSecondary,
    textAlign: align,
    writingDirection: activeDirection,
  },
  sectionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: align,
    writingDirection: activeDirection,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 26,
    color: c.text,
    textAlign: align,
    writingDirection: activeDirection,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: align,
    writingDirection: activeDirection,
  },
  dua: {
    fontFamily: fonts.dua,
    fontSize: 21,
    lineHeight: 38,
    color: c.text,
    textAlign: align,
    writingDirection: activeDirection,
  },
  numeric: {
    fontFamily: fonts.bold,
    color: c.text,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
    textAlign: 'center',
    writingDirection: activeDirection,
  },
};
}

/**
 * Typography is part of the palette too: its text colours flip with the theme,
 * so the tokens are built on demand rather than frozen at import.
 */
type Typography = ReturnType<typeof buildTypography>;

let typographyBuiltFor: Palette | null = null;
let typographyBuiltForDirection: 'rtl' | 'ltr' | null = null;
let typographyBuilt: Record<string, TextStyle> | null = null;

function activeTypography(): Record<string, TextStyle> {
  if (
    typographyBuilt === null ||
    typographyBuiltFor !== activePalette ||
    typographyBuiltForDirection !== activeDirection
  ) {
    typographyBuilt = buildTypography(activePalette);
    typographyBuiltFor = activePalette;
    typographyBuiltForDirection = activeDirection;
  }
  return typographyBuilt;
}

export const typography: Typography = new Proxy({} as Typography, {
  get: (_target, key) => activeTypography()[key as keyof Typography],
});
