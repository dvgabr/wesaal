import type { ViewStyle } from 'react-native';

import type { Palette } from './palette';

/**
 * A visual direction: the whole look of the app in one object.
 *
 * Every direction keeps the same tokens the screens already read (`colors`,
 * `radii`, `typography`), so choosing one is a change of values and of a few
 * surface treatments, not a rewrite of a screen. `classic` is the app as it
 * shipped; the others are the redesign candidates.
 */
export interface DirectionSpec {
  id: DirectionId;
  /** The name the user sees, in his language. */
  name: string;
  /** One line on what the direction is about. */
  tagline: string;
  light: Partial<Palette>;
  night: Partial<Palette>;
  radii: { sm: number; md: number; lg: number; xl: number; pill: number };
  shadow: ViewStyle;
  /** How a card is drawn: which radius, and whether it carries a hairline. */
  card: { radius: 'lg' | 'xl'; borderWidth: number };
  /** The top of every screen: plain, a tinted band, or a full-bleed colour block. */
  header: 'plain' | 'band' | 'block';
  /** The small stat cells: neutral, tinted, or the dark ink of the header. */
  tile: 'neutral' | 'tint' | 'ink';
  /** The small square buttons: a soft rounded square, or a full circle. */
  iconChip: 'rounded' | 'circle';
  heading: { font: 'cairo' | 'amiri'; size: number; lineHeight: number };
  /** A wash per tab, so the sections are told apart by colour, not by labels. */
  tints: { home: string; duas: string; memories: string; sadaqah: string };
  nightTints: { home: string; duas: string; memories: string; sadaqah: string };
  chipSelected: 'primary' | 'accent';
}

export type DirectionId = 'classic' | 'riwaq';

const flatShadow: ViewStyle = {
  boxShadow: '0 2px 0 rgba(18, 63, 53, 0.05)',
} as unknown as ViewStyle;

export const DIRECTIONS: Record<DirectionId, DirectionSpec> = {
  /** The app as it ships today: ivory paper, emerald ink, muted gold. */
  classic: {
    id: 'classic',
    name: 'الكلاسيكي',
    tagline: 'اللي في إيدك دلوقتي: ورق كريمي وحبر أخضر، هادي جدًا.',
    light: {},
    night: {},
    radii: { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 },
    shadow: {
      boxShadow: '0 8px 22px rgba(30, 41, 38, 0.05)',
    } as unknown as ViewStyle,
    card: { radius: 'lg', borderWidth: 1 },
    header: 'plain',
    tile: 'neutral',
    iconChip: 'rounded',
    heading: { font: 'cairo', size: 24, lineHeight: 34 },
    tints: { home: '#F0F4F2', duas: '#F4ECDF', memories: '#F2EFE9', sadaqah: '#F0F4F2' },
    nightTints: { home: '#202F3D', duas: '#263B50', memories: '#243342', sadaqah: '#202F3D' },
    chipSelected: 'primary',
  },
  /**
   * رواق: the deep one. Every screen opens on a full-bleed pine block with a
   * gold rule, the cards are squarer and flat, and the numbers are cut out of
   * the dark instead of sitting on it.
   */
  riwaq: {
    id: 'riwaq',
    name: 'رواق',
    tagline: 'غامق وواثق: رأس أخضر غامق على كل شاشة، ذهب، وخط أميري في العناوين.',
    light: {
      background: '#F8F5EC',
      surface: '#FFFFFF',
      tile: '#EFEADD',
      primary: '#123F35',
      primarySoft: '#D6E2DC',
      primaryFaint: '#E6EEE9',
      accent: '#C0892E',
      accentText: '#8A5F14',
      accentSoft: '#F4E8CE',
      border: '#E3DBC9',
      divider: '#EEE8DA',
      text: '#16211D',
      textSecondary: '#55605B',
      textMuted: '#6E786F',
      block: '#123F35',
      onBlock: '#FFFFFF',
    },
    night: {
      background: '#101A17',
      surface: '#18241F',
      tile: '#21302A',
      // At night the pine is the page, so the ink has to be the light one:
      // the numbers, the links and the active chip are read in a pale sage.
      primary: '#9BCBB6',
      primarySoft: '#24382F',
      primaryFaint: '#1C2C25',
      onPrimary: '#0E1A16',
      accent: '#D9A54A',
      accentText: '#E3B968',
      accentSoft: '#2E2718',
      text: '#F1EDE3',
      textSecondary: '#B7BDB2',
      textMuted: '#9AA69B',
      border: '#2C3B33',
      divider: '#22302A',
      // The block sits a step above the page, so the screen still opens on a
      // panel and not on a slightly different shade of the same dark.
      block: '#1B3A31',
      onBlock: '#F4EFE3',
    },
    radii: { sm: 10, md: 12, lg: 16, xl: 22, pill: 999 },
    shadow: flatShadow,
    card: { radius: 'lg', borderWidth: 1 },
    header: 'block',
    tile: 'ink',
    iconChip: 'rounded',
    heading: { font: 'amiri', size: 27, lineHeight: 42 },
    tints: { home: '#E6EEE9', duas: '#F4E8CE', memories: '#EFEADD', sadaqah: '#E6EEE9' },
    nightTints: { home: '#1B2A24', duas: '#2E2718', memories: '#1E2C26', sadaqah: '#1B2A24' },
    chipSelected: 'primary',
  },  /**
   * مجلة: a printed page. A huge name set in Amiri, hairline rules instead of
   * boxes, a date gutter down the side, and navigation as a slim rail rather
   * than a bar you tap at the bottom.
   */  /**
   * تركيز: one thing at a time, at night. A single full-bleed hero, huge
   * numerals, a dark surface with one warm accent, and a dock of round buttons
   * instead of a bar.
   */};

export const ACTIVE_DIRECTION_ID: DirectionId =
  (process.env.EXPO_PUBLIC_DIRECTION as DirectionId | undefined) &&
  (process.env.EXPO_PUBLIC_DIRECTION as DirectionId) in DIRECTIONS
    ? (process.env.EXPO_PUBLIC_DIRECTION as DirectionId)
    : 'riwaq';

export const look: DirectionSpec = DIRECTIONS[ACTIVE_DIRECTION_ID];
