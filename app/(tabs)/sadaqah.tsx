import { useMemo } from 'react';
import { ScrollView, Text } from 'react-native';

import { Card } from '../../src/components/Card';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SadaqahCard } from '../../src/components/SadaqahCard';
import { SadaqahGoals } from '../../src/components/SadaqahGoals';
import { useActiveMemorial, useMemorialStore } from '../../src/store/useMemorialStore';
import { themedStyles, fonts } from '../../src/theme';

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
  const memorial = useActiveMemorial();
  const allSadaqah = useMemorialStore((state) => state.sadaqah);
  const addSadaqah = useMemorialStore((state) => state.addSadaqah);
  const deleteSadaqah = useMemorialStore((state) => state.deleteSadaqah);
  const allGoals = useMemorialStore((state) => state.sadaqahGoals);
  const addSadaqahGoal = useMemorialStore((state) => state.addSadaqahGoal);
  const deleteSadaqahGoal = useMemorialStore((state) => state.deleteSadaqahGoal);

  const entries = useMemo(
    () => allSadaqah.filter((entry) => entry.memorialId === memorial?.id),
    [allSadaqah, memorial?.id],
  );

  const goals = useMemo(
    () => allGoals.filter((goal) => goal.memorialId === memorial?.id),
    [allGoals, memorial?.id],
  );

  const subtitle = !memorial
    ? 'أضف سجلًا أولًا'
    : entries.length === 0
      ? `في ذكرى ${memorial.name}`
      : `${entries.length} ${entries.length === 1 ? 'صدقة' : 'صدقات'} في ذكرى ${memorial.name}`;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="سجل الصدقات" subtitle={subtitle} />

        {memorial ? (
          <SadaqahGoals
            goals={goals}
            entries={entries}
            onAdd={addSadaqahGoal}
            onDelete={deleteSadaqahGoal}
          />
        ) : null}

        {memorial ? (
          <SadaqahCard
            entries={entries}
            onAdd={(draft) => addSadaqah(draft)}
            onDelete={deleteSadaqah}
          />
        ) : (
          <Card style={styles.empty}>
            <Text style={styles.emptyTitle}>لا يوجد سجل بعد</Text>
            <Text style={styles.emptyHint}>
              من الشاشة الرئيسية أضف من تحب أن تتذكّره، وبعدها يمكنك تسجيل ما أهديته من صدقة أو
              سقيا أو قرآن باسمه.
            </Text>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28, gap: 14 },
  empty: { gap: 6, alignItems: 'center', paddingVertical: 26 },
  emptyTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  emptyHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingHorizontal: 14,
  },
}));
