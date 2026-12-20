import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { useTranslation } from '../i18n/useTranslation';
import { Screen } from './Screen';

interface SettingsPageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * The shape the reading screens share: a way back, the title, then cards.
 * Keeping it here means من نحن، الخصوصية and المساعدة cannot drift into three
 * different layouts.
 */
export function SettingsPage({ title, subtitle, children }: SettingsPageProps) {
  const router = useRouter();
  const { t, dir } = useTranslation();
  // The page runs to the bottom of the screen, so its last card has to clear
  // the phone's own navigation bar.
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backRow}
          accessibilityRole="button"
          accessibilityLabel={t('settings.back')}
        >
          {dir === 'ltr' ? (
            <ArrowLeft size={18} color={colors.text} strokeWidth={2} />
          ) : (
            <ArrowRight size={18} color={colors.text} strokeWidth={2} />
          )}
          <Text style={styles.backLabel}>{title}</Text>
        </Pressable>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  header: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10, gap: 4 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  subtitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
}));
