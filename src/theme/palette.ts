/**
 * The two base palettes, before a direction has its say.
 *
 * Warm ivory paper with deep emerald ink by day, and a warm charcoal-green
 * night that never goes to pure black. A direction overrides the keys it
 * wants; anything it leaves alone falls back to these.
 */
export const baseLight = {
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
  /** The fill of a full-bleed header block, and the ink that reads on it. */
  block: '#2D5A4C',
  onBlock: '#FFFFFF',
  /** The ink that reads on an accent fill, such as the selected memorial chip. */
  onAccent: '#1E2926',
  /**
   * The elapsed counter's tiles are their own surface: at night a wall of six
   * filled tiles is a decision, not a detail, so the fill and the numeral are
   * named here and can be flipped in one place.
   */
  counterFill: '#2D5A4C',
  counterInk: '#FFFFFF',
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
export type Palette = { [K in keyof typeof baseLight]: string };

export const baseNight: Palette = {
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
  /** At night the block is a panel of its own, not the fill of a button. */
  block: '#1B2A33',
  onBlock: '#F2F5F3',
  onAccent: '#17212B',
  counterFill: '#1F2C3A',
  counterInk: '#2cc18f',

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
