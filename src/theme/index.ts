import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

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
export const lightColors = {
  background: '#F9F7F2',
  surface: '#FFFFFF',
  tile: '#F2EFE9',
  primary: '#2D5A4C',
  primarySoft: '#E6EDE9',
  primaryFaint: '#F0F4F2',
  accent: '#C8A97E',
  /** Gold that is read rather than seen: small labels, badges, the wordmark. */
  accentText: '#866227',
  accentSoft: '#F4ECDF',
  /** The label on a solid primary button. */
  onPrimary: '#FFFFFF',
  text: '#1E2926',
  textSecondary: '#59615E',
  textMuted: '#666D69',
  border: '#EAE4D8',
  divider: '#F0EBE1',
  danger: '#A4553F',
  warning: '#7A5A2B',
  warningSoft: '#FBF2E2',
  white: '#FFFFFF',
} as const;

/** The night palette keeps every key, so any screen can switch without knowing. */
export type Palette = { [K in keyof typeof lightColors]: string };

export const nightColors: Palette = {
  background: '#17212B',
  surface: '#1F2C3A',
  tile: '#243342',

  primary: '#2cc18f',
  primarySoft: '#263F56',
  primaryFaint: '#202F3D',

  accent: '#0feca2',
  // The night accent is already a light mint, so it is its own readable text
  // colour; the light palette's gold had to be darkened instead.
  accentText: '#2cc18f',
  accentSoft: '#263B50',

  /** Mint is a light surface, so the label on it is the night ink, not white. */
  onPrimary: '#17212B',

  text: '#F5F5F5',
  textSecondary: '#A8B5C2',
  textMuted: '#8B9EB0',

  border: '#293A4A',
  divider: '#253442',

  danger: '#E57373',
  warning: '#E6B566',
  warningSoft: '#3D3426',

  white: '#FFFFFF',
};

let activePalette: Palette = lightColors;

/**
 * The direction the app is reading in, set from the chosen language.
 *
 * Text styles are built from it, so a sentence in English is left aligned with
 * its full stop at the end of the line, and the same sentence in Arabic is
 * right aligned. Nothing else in the theme depends on it.
 */
let activeDirection: 'rtl' | 'ltr' = 'rtl';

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
  let built: T | null = null;
  return new Proxy({} as T, {
    get: (_target, key) => {
      if (builtFor !== activePalette || built === null) {
        built = StyleSheet.create(factory(activePalette));
        builtFor = activePalette;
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
export const rtl: ViewStyle = Platform.OS === 'web' ? {} : { direction: 'rtl' };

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

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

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

/** Soft elevation. Cards sit on the page rather than float above it. */
export const cardShadow: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: '#1E2926',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  android: { elevation: 2 },
  default: { boxShadow: '0 8px 22px rgba(30, 41, 38, 0.05)' } as unknown as ViewStyle,
}) ?? {};

function buildTypography(c: Palette): Record<string, TextStyle> {
  const align: TextStyle['textAlign'] = activeDirection === 'rtl' ? 'right' : 'left';
  return {
  screenTitle: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 34,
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
