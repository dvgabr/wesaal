import { format as formatDate } from 'date-fns';
import { dateLocale } from '../../src/utils/dateLocale';
import { useMemo } from 'react';
import { ScrollView, Text } from 'react-native';

import { Card } from '../../src/components/Card';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ScreenHero } from '../../src/components/ScreenHero';
import { SadaqahCard } from '../../src/components/SadaqahCard';
import { HajjCard } from '../../src/components/HajjCard';
import { KhatmaCard } from '../../src/components/KhatmaCard';
import { SadaqahGoals } from '../../src/components/SadaqahGoals';
import { useDigits } from '../../src/hooks/useDigits';
import { useTranslation } from '../../src/i18n/useTranslation';
import { useActiveMemorial, useMemorialStore } from '../../src/store/useMemorialStore';
import { themedStyles, fonts, direction, activeTextDirection} from '../../src/theme';

/**
 * The giving log, on its own tab.
 *
 * It used to be the last segment of the supplications screen; the entries are
 * the same entries, read from the same store key, so nothing recorded before
 * this screen existed is lost or duplicated.
 */
export default function SadaqahScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const { t, language } = useTranslation();
  const memorial = useActiveMemorial();
  const { showSadaqahGoals, showKhatmaCard, showHajjCard } = useMemorialStore(
    (state) => state.settings,
  );
  const format = useDigits();
  const allSadaqah = useMemorialStore((state) => state.sadaqah);
  const addSadaqah = useMemorialStore((state) => state.addSadaqah);
  const deleteSadaqah = useMemorialStore((state) => state.deleteSadaqah);
  const allGoals = useMemorialStore((state) => state.sadaqahGoals);
  const addSadaqahGoal = useMemorialStore((state) => state.addSadaqahGoal);
  const deleteSadaqahGoal = useMemorialStore((state) => state.deleteSadaqahGoal);
  const allKhatmas = useMemorialStore((state) => state.khatmas);
  const addKhatma = useMemorialStore((state) => state.addKhatma);
  const deleteKhatma = useMemorialStore((state) => state.deleteKhatma);
  const toggleKhatmaJuz = useMemorialStore((state) => state.toggleKhatmaJuz);
  const allHajj = useMemorialStore((state) => state.hajjRecords);
  const addHajjRecord = useMemorialStore((state) => state.addHajjRecord);
  const deleteHajjRecord = useMemorialStore((state) => state.deleteHajjRecord);

  const entries = useMemo(
    () => allSadaqah.filter((entry) => entry.memorialId === memorial?.id),
    [allSadaqah, memorial?.id],
  );

  const goals = useMemo(
    () => allGoals.filter((goal) => goal.memorialId === memorial?.id),
    [allGoals, memorial?.id],
  );

  const khatmas = useMemo(
    () => allKhatmas.filter((khatma) => khatma.memorialId === memorial?.id),
    [allKhatmas, memorial?.id],
  );
  const hajj = useMemo(
    () => allHajj.filter((record) => record.memorialId === memorial?.id),
    [allHajj, memorial?.id],
  );

  // The same date the rest of the app writes, in the user's own digits.
  const today = format(formatDate(new Date(), 'd MMMM yyyy', { locale: dateLocale(language) }));

  // رواق opens the screen on its colour block, so the header reads light.
  const dark = direction.header === 'block';
  const subtitle = !memorial
    ? t('sadaqah.addFirst')
    : entries.length === 0
      ? t('sadaqah.forMemorial', { name: memorial.name })
      : t('sadaqah.countLine', {
          count: entries.length,
          unit: t(entries.length === 1 ? 'sadaqah.countOne' : 'sadaqah.countMany'),
          name: memorial.name,
        });

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHero section="sadaqah" style={styles.hero}>
          <ScreenHeader title={t('sadaqah.title')} subtitle={subtitle} onDark={dark} />
        </ScreenHero>

        {memorial && showSadaqahGoals && (
          <SadaqahGoals
            goals={goals}
            entries={entries}
            onAdd={addSadaqahGoal}
            onDelete={deleteSadaqahGoal}
          />
        )}

        {memorial && showKhatmaCard && (
          <KhatmaCard
            khatmas={khatmas}
            today={today}
            onAdd={() => addKhatma({})}
            onDelete={deleteKhatma}
            onToggleJuz={toggleKhatmaJuz}
          />
        )}

        {memorial && showHajjCard && (
          <HajjCard records={hajj} onAdd={addHajjRecord} onDelete={deleteHajjRecord} />
        )}

        {memorial ? (
          <SadaqahCard
            entries={entries}
            onAdd={(draft) => addSadaqah(draft)}
            onDelete={deleteSadaqah}
          />
        ) : (
          <Card style={styles.empty}>
            <Text style={styles.emptyTitle}>{t('sadaqah.emptyTitle')}</Text>
            <Text style={styles.emptyHint}>{t('sadaqah.emptyHint')}</Text>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28, gap: 14 },
  hero: { paddingBottom: 16, gap: 10 },
  empty: { gap: 6, alignItems: 'center', paddingVertical: 26 },
  emptyTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  emptyHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    paddingHorizontal: 14,
  },
}));
