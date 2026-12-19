import { useCallback } from 'react';

import { useMemorialStore } from '../store/useMemorialStore';
import { formatDigits } from '../utils/digits';

/**
 * One formatter for every figure on screen: it reads the user's choice and
 * hands back a function, so a component never decides digits for itself.
 */
export function useDigits(): (value: string | number) => string {
  const arabic = useMemorialStore((state) => state.arabicDigits);
  return useCallback((value: string | number) => formatDigits(value, arabic), [arabic]);
}
