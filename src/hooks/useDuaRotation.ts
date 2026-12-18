import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useMemorialStore } from '../store/useMemorialStore';

/**
 * Rotates the home supplication every 30 minutes, and once on launch if the
 * last rotation is stale. The tick is a cheap minute check rather than one
 * timer per rotation, so a long-lived session still rotates on time.
 */
export function useDuaRotation(): void {
  const rotateDua = useMemorialStore((state) => state.rotateDua);

  useEffect(() => {
    rotateDua();

    const interval = setInterval(() => rotateDua(), 60_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') rotateDua();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [rotateDua]);
}
