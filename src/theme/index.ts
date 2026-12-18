import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Dhikra design tokens.
 *
 * Two palettes, one shape: warm ivory paper with deep emerald ink by day, and
 * a warm charcoal-green night that never goes to pure black. Muted gold stays
 * the only accent in both. `colors` reads from whichever palette is active, so
 * a screen does not have to know which theme it is drawn in; only styles built
 * once at import need `themedStyles` so they can be rebuilt on a flip.
 */
export const lightColors = {
  background: '#F9F7F2',
  surface: '#FFFFFF',
  tile: '#F2EFE9',
  primary: '#2D5A4C',
  primarySoft: '#E6EDE9',
  primaryFaint: '#F0F4F2',
  accent: '#C8A97E',
  accentSoft: '#F4ECDF',
  text: '#1E2926',
  textSecondary: '#59615E',
  textMuted: '#6F7672',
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
  accentSoft: '#263B50',

  text: '#F5F5F5',
  textSecondary: '#A8B5C2',
  textMuted: '#708499',

  border: '#293A4A',
  divider: '#253442',

  danger: '#E57373',
  warning: '#E6B566',
  warningSoft: '#3D3426',

  white: '#FFFFFF',
};

let activePalette: Palette = lightColors;

export function setActiveTheme(theme: 'light' | 'night'): void {
  activePalette = theme === 'night' ? nightColors : lightColors;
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
 * `I18nManager.forceRTL` only reaches the native layer on the next cold start,
 * so a fresh install would draw the navigation bar and the sheets left-to-right
 * while the screens behind them are already mirrored. Applying this token to
 * every root that is not inside `Screen` makes the mirroring independent of
 * that flag: rows start at the right from the first frame.
 */
export const rtl: ViewStyle = { direction: 'rtl' };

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
  return {
  screenTitle: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 34,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  screenSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: c.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  sectionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 26,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  dua: {
    fontFamily: fonts.dua,
    fontSize: 21,
    lineHeight: 38,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  numeric: {
    fontFamily: fonts.bold,
    color: c.text,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
    textAlign: 'center',
  },
};
}

/**
 * Typography is part of the palette too: its text colours flip with the theme,
 * so the tokens are built on demand rather than frozen at import.
 */
type Typography = ReturnType<typeof buildTypography>;

export const typography: Typography = new Proxy({} as Typography, {
  get: (_target, key) => buildTypography(activePalette)[key as keyof Typography],
});
