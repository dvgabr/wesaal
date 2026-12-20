import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, heroColors, themedStyles, typography, activeTextDirection, activeTextAlign } from '../theme';
import { useTranslation } from '../i18n/useTranslation';
import { Screen } from './Screen';
import { ScreenHero } from './ScreenHero';

interface SettingsPageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * The shape the reading screens share: a way back, the title, then cards.
 * Keeping it here means من نحن، الخصوصية and المساعدة cannot drift into three
 * different layouts.
 *
 * It opens on the same block as the rest of the app, with the title in the
 * direction's heading face, so a page reached from settings still looks like
 * the app it came from.
 */
export function SettingsPage({ title, subtitle, children }: SettingsPageProps) {
  const router = useRouter();
  const { t, dir } = useTranslation();
  // The page runs to the bottom of the screen, so its last card has to clear
  // the phone's own navigation bar.
  const insets = useSafeAreaInsets();
  const hero = heroColors('settings');

  return (
    <Screen>
      <ScreenHero section="settings" style={styles.hero}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backRow}
          accessibilityRole="button"
          accessibilityLabel={t('settings.back')}
        >
          {dir === 'ltr' ? (
            <ArrowLeft size={18} color={hero.text} strokeWidth={2} />
          ) : (
            <ArrowRight size={18} color={hero.text} strokeWidth={2} />
          )}
          <Text style={[typography.screenTitle, { color: hero.text }]}>{title}</Text>
        </Pressable>
        {subtitle ? <Text style={[styles.subtitle, { color: hero.soft }]}>{subtitle}</Text> : null}
      </ScreenHero>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles(() => ({
  hero: { marginHorizontal: 0, marginTop: 0, paddingBottom: 16, gap: 4 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subtitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    writingDirection: activeTextDirection(),
  },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 12 },
}));
