import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from '@expo-google-fonts/cairo';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {View} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ensureMemoriesReady } from '../src/db/bootstrap';
import { useReminders } from '../src/hooks/useReminders';
import { useWidgetSync } from '../src/hooks/useWidgetSync';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { colors, rtl, setActiveTheme, themedStyles } from '../src/theme';
import { configureNotifications } from '../src/utils/notifications';
import { applyRTL } from '../src/utils/rtl';

applyRTL();
configureNotifications();

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  // Keeps the home-screen widget's snapshot current; a no-op without it.
  useWidgetSync();

  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Amiri_400Regular,
    Amiri_700Bold,
  });

  const hasHydrated = useMemorialStore((state) => state.hasHydrated);
  const onboardingCompleted = useMemorialStore((state) => state.onboardingCompleted);
  const theme = useMemorialStore((state) => state.theme);

  // The palette is chosen before anything below draws, so a theme change is a
  // re-render of this tree rather than a second source of truth.
  setActiveTheme(theme);

  useReminders();

  const ready = (fontsLoaded || Boolean(fontError)) && hasHydrated;

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  // Open the memories database and carry over anything an older install still
  // keeps in AsyncStorage. It runs once, after hydration, and never blocks the
  // first screen: the memories tab waits for the same promise before it reads.
  useEffect(() => {
    if (!hasHydrated) return;
    void ensureMemoriesReady().catch(() => undefined);
  }, [hasHydrated]);

  if (!ready) {
    return <View style={[styles.boot, rtl]} />;
  }

  return (
    <SafeAreaProvider>
      <View style={[styles.root, rtl]}>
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
            <Stack.Screen name="backup" />
            <Stack.Screen name="about" />
            <Stack.Screen name="help" />
            <Stack.Screen name="privacy" />
          </Stack.Protected>
        </Stack>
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
