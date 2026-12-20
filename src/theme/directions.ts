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
      accent: '#0eb18e',
      accentText: '#075645',
      accentSoft: '#F4E8CE',
      border: '#E3DBC9',
      divider: '#EEE8DA',
      text: '#16211D',
      textSecondary: '#55605B',
      textMuted: '#6E786F',
      block: '#123F35',
      onBlock: '#FFFFFF',
      onAccent: '#123F35',
      counterFill: '#123F35',
      counterInk: '#FFFFFF',
    },
    night: {
      // The dark theme keeps رواق's design and borrows تركيز's colours, which
      // is what he asked for: charcoal surfaces instead of pine, a honey fill,
      // warm white ink, neutral grey for the quiet text. Pine is a day colour
      // here: at night there is no green on the screen at all.
      background: '#12171A',
      surface: '#1A2126',
      tile: '#212A30',
      primary: '#36c497',
      primarySoft: '#2E3A42',
      primaryFaint: '#1F272C',
      onPrimary: '#12171A',
      // تركيز carried a mint as its second colour, but the render he pointed at
      // showed charcoal and honey only, and he asked for nothing green at
      // night, so the accent is the same honey held a shade softer.
      accent: '#24e2a6',
      accentText: '#12ca90',
      accentSoft: '#1a3333',
      text: '#F2F4F5',
      textSecondary: '#A7B4BC',
      textMuted: '#8695A0',
      border: '#26323A',
      divider: '#1F2A31',
      // The block is a panel a step above the page, so a screen still opens on
      // something rather than on a slightly different shade of the same dark.
      block: '#232C34',
      onBlock: '#F5F1E8',
      onAccent: '#12171A',
      // The quiet counter: a charcoal tile one step above the card with the
      // numerals in honey. He chose this over the filled wall of tiles; the
      // other way is the same two tokens with the values swapped in:
      // counterFill: '#E8B44A', counterInk: '#12171A'.
      counterFill: '#212A30',
      counterInk: '#12b783',
    },
    radii: { sm: 10, md: 12, lg: 16, xl: 22, pill: 999 },
    shadow: flatShadow,
    card: { radius: 'lg', borderWidth: 1 },
    header: 'block',
    tile: 'ink',
    iconChip: 'rounded',
    heading: { font: 'amiri', size: 27, lineHeight: 42 },
    tints: { home: '#E6EEE9', duas: '#F4E8CE', memories: '#EFEADD', sadaqah: '#E6EEE9' },
    nightTints: { home: '#232C34', duas: '#2A2F33', memories: '#242A31', sadaqah: '#232C34' },
    chipSelected: 'primary',
  },
};

export const ACTIVE_DIRECTION_ID: DirectionId =
  (process.env.EXPO_PUBLIC_DIRECTION as DirectionId | undefined) &&
  (process.env.EXPO_PUBLIC_DIRECTION as DirectionId) in DIRECTIONS
    ? (process.env.EXPO_PUBLIC_DIRECTION as DirectionId)
    : 'riwaq';

export const look: DirectionSpec = DIRECTIONS[ACTIVE_DIRECTION_ID];
