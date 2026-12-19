import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useActiveMemorial, useMemorialStore } from '../store/useMemorialStore';
import { getPermissionState, syncMemorialNotifications } from '../utils/notifications';

/**
 * Keeps reminders in step with the app's own lifecycle: rescheduled on launch
 * and whenever the app leaves the foreground, so the queue always counts from
 * the last time the user was here.
 */
export function useReminders(): void {
  const hasHydrated = useMemorialStore((state) => state.hasHydrated);
  const user = useMemorialStore((state) => state.user);
  const notifications = useMemorialStore((state) => state.notifications);
  const setNotifications = useMemorialStore((state) => state.setNotifications);
  const markOpened = useMemorialStore((state) => state.markOpened);
  const memorial = useActiveMemorial();

  useEffect(() => {
    if (!hasHydrated) return;
    markOpened();
  }, [hasHydrated, markOpened]);

  useEffect(() => {
    if (!hasHydrated || !user || !memorial) return;

    let cancelled = false;

    const sync = async () => {
      if (!notifications.enabled) return;
      const permission = await getPermissionState();
      if (cancelled) return;
      // Only write when it actually changed: writing the same value would
      // create a new settings object and re-run this effect forever.
      if (permission !== notifications.permission) setNotifications({ permission });
      if (permission !== 'granted') return;

      // Read history from the store at call time instead of subscribing to it,
      // otherwise recording which lines were used would retrigger the sync.
      const snapshot = useMemorialStore.getState();
      const result = await syncMemorialNotifications({
        userName: user.name,
        userGender: user.gender,
        memorial,
        settings: snapshot.notifications,
        history: snapshot.recentMessageIds,
        lastBackupAt: snapshot.lastBackupAt,
        memorials: snapshot.memorials,
        language: snapshot.language,
      });
      if (cancelled) return;
      result.usedIds.forEach((id) => snapshot.rememberMessage(id));
    };

    void sync();

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'background' || state === 'inactive') void sync();
    });

    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [hasHydrated, user, memorial, notifications, setNotifications]);
}
