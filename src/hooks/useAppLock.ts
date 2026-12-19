import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';

import { useMemorialStore } from '../store/useMemorialStore';
import { biometricCapability, confirmScreenUnlock } from '../utils/biometrics';

/**
 * One lock for the whole app, not one per screen.
 *
 * With the lock on, the app starts locked and locks again every time it leaves
 * the foreground — so a phone handed to someone else, or a stack of screens
 * left open, never shows the memories. Unlocking is the device's own
 * biometric prompt; a cancel, an error or missing hardware keeps it locked.
 *
 * The cover is drawn whenever the app is not active, not only when locked,
 * which is what keeps the app switcher from showing the last screen. That is
 * best effort by nature: the frame the system captures is not ours to choose,
 * so the cover is mounted from the first moment the app is no longer active.
 *
 * The web build has no biometrics to ask, so it does not lock: a screen that
 * can never be unlocked would be worse than no lock.
 */
export interface AppLock {
  /** True while the app should be covered. */
  locked: boolean;
  /** True while the app is not in the foreground. */
  covered: boolean;
  /** Asks for the device's biometrics; false when it did not pass. */
  unlock: () => Promise<boolean>;
  /** Whether this build can lock at all. */
  supported: boolean;
}

export function useAppLock(): AppLock {
  const enabled = useMemorialStore((state) => state.biometrics.enabled);
  const supported = Platform.OS !== 'web';
  // The lock is "on and not yet opened in this session", which is what makes it
  // independent of when the store finishes loading: the store starts empty and
  // the lock arrives with it a moment later, and the app is still locked.
  const [unlocked, setUnlocked] = useState(false);
  const [covered, setCovered] = useState(false);
  const asking = useRef(false);

  const locked = supported && enabled && !unlocked;

  // Turning the lock off forgets an unlock, so turning it back on locks again.
  useEffect(() => {
    if (!enabled) setUnlocked(false);
  }, [enabled]);

  useEffect(() => {
    if (!supported) return;
    const onChange = (status: AppStateStatus) => {
      const active = status === 'active';
      setCovered(!active);
      // Leaving the foreground locks; coming back does not unlock.
      if (!active) setUnlocked(false);
    };
    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  }, [supported]);

  const unlock = useCallback(async () => {
    if (!supported || !enabled) {
      setUnlocked(true);
      return true;
    }
    if (asking.current) return false;
    asking.current = true;
    try {
      const capability = await biometricCapability();
      if (!capability.available) return false;
      const ok = await confirmScreenUnlock();
      if (ok) setUnlocked(true);
      return ok;
    } finally {
      asking.current = false;
    }
  }, [enabled, supported]);

  return { locked: locked || covered, covered, unlock, supported };
}
