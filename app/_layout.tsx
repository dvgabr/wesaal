import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from '@expo-google-fonts/cairo';
import { ArefRuqaa_400Regular } from '@expo-google-fonts/aref-ruqaa';
import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {View} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LockCover } from '../src/components/LockCover';
import { ensureMemoriesReady } from '../src/db/bootstrap';
import { useAppLock } from '../src/hooks/useAppLock';
import { useReminders } from '../src/hooks/useReminders';
import { flushAppState, hydrateStore, useMemorialStore } from '../src/store/useMemorialStore';
import { colors, rtl, setActiveDirection, setActiveTheme, themedStyles } from '../src/theme';
import { setActiveCurrency } from '../src/utils/currency';
import { configureNotifications } from '../src/utils/notifications';
import { applyDirection, reloadForDirection } from '../src/utils/rtl';

configureNotifications();

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Amiri_400Regular,
    Amiri_700Bold,
    ArefRuqaa_400Regular,
    NotoNaskhArabic_400Regular,
  });

  const hasHydrated = useMemorialStore((state) => state.hasHydrated);
  const onboardingCompleted = useMemorialStore((state) => state.onboardingCompleted);
  const theme = useMemorialStore((state) => state.theme);
  const currency = useMemorialStore((state) => state.currency);
  const language = useMemorialStore((state) => state.language);

  // The palette is chosen before anything below draws, so a theme change is a
  // re-render of this tree rather than a second source of truth.
  setActiveTheme(theme);
  // Amounts are printed through `formatAmount`, which reads this.
  setActiveCurrency(currency);
  // Set before the tree draws, so the first frame after a language change is
  // already built in the right direction.
  setActiveDirection(language === 'ar' ? 'rtl' : 'ltr');

  // Wait for the saved language: before that it is only the default.
  useEffect(() => {
    if (!hasHydrated) return;
    applyDirection(language);
    // Save first, so the reload cannot lose the choice just made.
    void flushAppState()
      .then(() => reloadForDirection(language))
      .catch(() => undefined);
  }, [language, hasHydrated]);

  useReminders();

  // One lock over every screen: it covers the app when it starts, when it
  // leaves the foreground, and while the system is taking its app-switcher
  // picture. `LockCover` carries none of the user's data.
  const lock = useAppLock();

  const ready = (fontsLoaded || Boolean(fontError)) && hasHydrated;

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  // Open the memories database and carry over anything an older install still
  // keeps in AsyncStorage. It runs once, after hydration, and never blocks the
  // first screen: the memories tab waits for the same promise before it reads.
  // Load the user's state from the database, importing anything an older
  // install still keeps in AsyncStorage on the way. Until this resolves the
  // splash screen stays up, so no screen ever draws an empty app over real
  // data; a failure still boots, read-only, rather than hanging here.
  useEffect(() => {
    void hydrateStore().catch(() => undefined);
  }, []);

  // The memories tab waits on the same promise before it reads.
  useEffect(() => {
    if (!hasHydrated) return;
    void ensureMemoriesReady().catch(() => undefined);
  }, [hasHydrated]);

  if (!ready) {
    return <View style={[styles.boot, { ...rtl }]} />;
  }

  return (
    <SafeAreaProvider>
      <View style={[styles.root, { ...rtl }]}>
        <StatusBar style={theme === 'night' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'fade',
          }}
        >
          <Stack.Protected guard={!onboardingCompleted}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
          {/*
            Every screen the app has belongs to one of the two groups. A route
            left outside them is still reachable when it should not be: with the
            info screens unlisted, a first launch sent the router to the first
            route it could find and opened Help instead of onboarding.
          */}
          <Stack.Protected guard={onboardingCompleted}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="memorials" />
            <Stack.Screen name="memory/[id]" />
            <Stack.Screen name="backup" />
            <Stack.Screen name="about" />
            <Stack.Screen name="help" />
            <Stack.Screen name="privacy" />
          </Stack.Protected>
        </Stack>
        {lock.locked ? <LockCover onUnlock={() => void lock.unlock()} /> : null}
      </View>
    </SafeAreaProvider>
  );
}

const styles = themedStyles((c) => ({
  boot: {
    flex: 1,
    backgroundColor: c.background,
  },
  root: {
    flex: 1,
    backgroundColor: c.background,
  },
}));
