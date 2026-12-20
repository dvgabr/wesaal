import { createContext, useContext } from 'react';

/**
 * True when the strip a component is drawn on is a full-bleed colour block.
 *
 * A chip, a pill or a small button that sits on the block has to invert: its
 * quiet fill would disappear into the colour, and its ink would vanish with
 * it. `ScreenHero` provides the flag, so a component asks the surface it is on
 * instead of every screen passing the same prop down by hand.
 */
export const HeroDarkContext = createContext(false);

export function useHeroDark(): boolean {
  return useContext(HeroDarkContext);
}
