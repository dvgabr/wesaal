import { ChevronLeft, Plus } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { AddMemorialModal } from '../src/components/AddMemorialModal';
import { PressableScale } from '../src/components/PressableScale';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { Screen } from '../src/components/Screen';
import { useTranslation } from '../src/i18n/useTranslation';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ScreenHero } from '../src/components/ScreenHero';
import { useDigits } from '../src/hooks/useDigits';
import { useMemorialStats } from '../src/hooks/useMemorialStats';
import { useMemorialStore } from '../src/store/useMemorialStore';
import type { Memorial } from '../src/store/types';
import { colors, direction, fonts, radii, themedStyles, activeTextAlign} from '../src/theme';
import { daysThisMonth, monthName } from '../src/utils/remembrance';
import { calendarDaysBetween, parseDeathDate } from '../src/utils/time';

/**
 * One place that shows every memorial the user keeps.
 *
 * Each card answers the same three questions — how long it has been, how much is
 * written down, and whether this month has been remembered yet — and opening one
 * makes it the memorial the rest of the app works on. The switcher on the home
 * screen stays for quick changes; this is the view where they are all together.
 */
export default function MemorialsScreen() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const memorials = useMemorialStore((state) => state.memorials);
  const activeMemorialId = useMemorialStore((state) => state.activeMemorialId);
  const setActiveMemorial = useMemorialStore((state) => state.setActiveMemorial);
  const addMemorial = useMemorialStore((state) => state.addMemorial);
  const remembranceDays = useMemorialStore((state) => state.remembranceDays);
  const counts = useMemorialStats();
  const format = useDigits();
  const [adding, setAdding] = useState(false);

  const open = (memorial: Memorial) => {
    setActiveMemorial(memorial.id);
    router.push('/');
  };

  return (
    <Screen>
      <ScreenHero section="people" style={styles.hero}>
        <ScreenHeader
          title={t('people.title')}
          subtitle={t('people.subtitle')}
          onDark={direction.header === 'block'}
        />
      </ScreenHero>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {memorials.length === 0 ? (
          <Text style={styles.empty}>{t('people.empty')}</Text>
        ) : null}

        {memorials.map((memorial) => {
          const passingDate = parseDeathDate(memorial.dateOfDeath);
          const days = passingDate ? calendarDaysBetween(passingDate, new Date()) : null;
          const remembered = daysThisMonth(remembranceDays[memorial.id] ?? []);
          const memories = counts[memorial.id] ?? 0;
          const active = memorial.id === activeMemorialId;
          return (
            <PressableScale
              key={memorial.id}
              onPress={() => open(memorial)}
              haptic
              accessibilityRole="button"
              accessibilityLabel={t('people.openA11y', { name: memorial.name })}
              style={[styles.card, active && styles.cardActive]}
            >
              <View style={styles.cardHead}>
                <View style={styles.cardTitles}>
                  <Text style={styles.name}>{memorial.name}</Text>
                  <Text style={styles.relationship}>
                    {memorial.relationship || t('people.title')} {active ? `· ${t('people.openNow')}` : ''}
                  </Text>
                </View>
                <ChevronLeft size={18} color={colors.textMuted} strokeWidth={1.9} />
              </View>

              <View style={styles.figures}>
                <View style={styles.figure}>
                  <Text style={styles.figureValue}>{days === null ? '—' : format(days)}</Text>
                  <Text style={styles.figureLabel}>{t('people.daysLabel')}</Text>
                </View>
                <View style={styles.figure}>
                  <Text style={styles.figureValue}>{format(memories)}</Text>
                  <Text style={styles.figureLabel}>{t('people.memoriesLabel')}</Text>
                </View>
                <View style={styles.figure}>
                  <Text style={styles.figureValue}>{format(remembered)}</Text>
                  <Text style={styles.figureLabel}>{t('people.inMonth', { month: monthName(new Date(), language) })}</Text>
                </View>
              </View>
            </PressableScale>
          );
        })}

        <PrimaryButton
          label={t('people.addCompanion')}
          variant="quiet"
          onPress={() => setAdding(true)}
          icon={<Plus size={16} color={colors.primary} strokeWidth={1.9} />}
        />
      </ScrollView>

      <AddMemorialModal
        visible={adding}
        memorial={null}
        onClose={() => setAdding(false)}
        onSave={(input) => {
          addMemorial(input);
          setAdding(false);
        }}
        canDelete={false}
      />
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  // The block sits outside the padded list, so it keeps to the screen's width.
  hero: { marginHorizontal: 0, marginTop: 0, paddingBottom: 16, gap: 8 },
  header: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 12 },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 34, gap: 12 },
  empty: { textAlign: activeTextAlign(), color: c.textSecondary, fontFamily: fonts.regular, fontSize: 14 },
  card: {
    backgroundColor: c.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    gap: 14,
  },
  cardActive: { borderColor: c.primary },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitles: { flex: 1, gap: 2 },
  name: { textAlign: activeTextAlign(), color: c.text, fontFamily: fonts.semibold, fontSize: 17 },
  relationship: { textAlign: activeTextAlign(), color: c.textSecondary, fontFamily: fonts.regular, fontSize: 13 },
  figures: { flexDirection: 'row', gap: 10 },
  figure: {
    flex: 1,
    backgroundColor: c.tile,
    borderRadius: radii.md,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  figureValue: { color: c.primary, fontFamily: fonts.bold, fontSize: 18 },
  figureLabel: { color: c.textSecondary, fontFamily: fonts.regular, fontSize: 11, textAlign: 'center' },
}));
