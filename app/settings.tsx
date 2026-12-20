import { ScrollView } from 'react-native';

import { Screen } from '../src/components/Screen';
import { AboutSection } from '../src/components/settings/AboutSection';
import { AppearanceSection } from '../src/components/settings/AppearanceSection';
import { BackupSection } from '../src/components/settings/BackupSection';
import { LanguageSection } from '../src/components/settings/LanguageSection';
import { LockSection } from '../src/components/settings/LockSection';
import { MemorialSections } from '../src/components/settings/MemorialSections';
import { ProfileHero } from '../src/components/settings/ProfileHero';
import { ProfileSection } from '../src/components/settings/ProfileSection';
import { RemindersSection } from '../src/components/settings/RemindersSection';
import { SettingsHeader } from '../src/components/settings/SettingsHeader';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { themedStyles } from '../src/theme';

/**
 * Settings is a quiet list of independent cards. Each section owns the small
 * pieces of state it needs, so editing a memorial or sending a test reminder
 * never re-renders the rest of the screen.
 */
export default function SettingsScreen() {
  // Subscribes to the theme so every section redraws when the palette flips;
  // `themedStyles` reads the active palette when a style is next accessed.
  useMemorialStore((state) => state.theme);

  return (
    <Screen>
      <SettingsHeader />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProfileHero />
        <ProfileSection />
        <MemorialSections />
        <LockSection />
        <AppearanceSection />
        <LanguageSection />
        <RemindersSection />
        <BackupSection />
        <AboutSection />
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles(() => ({
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 34, gap: 12 },
}));
