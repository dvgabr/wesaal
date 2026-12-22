import { format } from 'date-fns';
import { dateLocale } from '../../src/utils/dateLocale';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { Image as ImageIcon, Settings, Share2 } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {Alert, Platform, ScrollView, Text, View} from 'react-native';

import { AddMemorialModal, type MemorialDraft } from '../../src/components/AddMemorialModal';
import { Card } from '../../src/components/Card';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { DuaCard } from '../../src/components/DuaCard';
import { ElapsedGrid } from '../../src/components/ElapsedGrid';
import { GentleStreakBanner } from '../../src/components/GentleStreakBanner';
import { ShareableDuaCard } from '../../src/components/ShareableDuaCard';
import { IconButton } from '../../src/components/IconButton';
import { MemorialShareSheet } from '../../src/components/MemorialShareSheet';
import { ShareableMemorialCard } from '../../src/components/ShareableMemorialCard';
import { MemorialSwitcher } from '../../src/components/MemorialSwitcher';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ScreenHero } from '../../src/components/ScreenHero';
import { SadaqahQuickCard } from '../../src/components/SadaqahQuickCard';
import { TasbihCard } from '../../src/components/TasbihCard';
import { ROTATING_DUAS, duaFor } from '../../src/data/duas';
import { useDuaRotation } from '../../src/hooks/useDuaRotation';
import { useActiveMemorial, useActiveTasbih, useMemorialStore } from '../../src/store/useMemorialStore';
import {themedStyles, colors, fonts, direction, activeTextDirection, activeTextAlign} from '../../src/theme';
import { useTranslation } from '../../src/i18n/useTranslation';
import { successFeedback } from '../../src/utils/haptics';
import { hajjDayLabel, hajjKindLabel, hajjSummary, sortHajjRecords } from '../../src/utils/hajj';
import { formatHijri, getNextHijriAnniversary, toHijriParts } from '../../src/utils/hijri';
import { composeMemorialShare } from '../../src/utils/memorialShare';
import { deletionMessage } from '../../src/utils/memorialCopy';
import { countMemoriesOf, deleteMemoriesOf } from '../../src/utils/memorialDeletion';
import { dayCountLabel, daysThisMonth, monthName } from '../../src/utils/remembrance';
import { calendarDaysBetween, parseDeathDate } from '../../src/utils/time';
import { formatDigits } from '../../src/utils/digits';

export default function HomeScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const router = useRouter();
  const { t, language } = useTranslation();
  const user = useMemorialStore((state) => state.user);
  const duaState = useMemorialStore((state) => state.dua);
  const rotateDua = useMemorialStore((state) => state.rotateDua);
  const incrementTasbih = useMemorialStore((state) => state.incrementTasbih);
  const resetSessionTasbih = useMemorialStore((state) => state.resetSessionTasbih);
  const memorials = useMemorialStore((state) => state.memorials);
  const addMemorial = useMemorialStore((state) => state.addMemorial);
  const updateMemorial = useMemorialStore((state) => state.updateMemorial);
  const deleteMemorial = useMemorialStore((state) => state.deleteMemorial);
  const setActiveMemorial = useMemorialStore((state) => state.setActiveMemorial);
  const allSadaqah = useMemorialStore((state) => state.sadaqah);
  const allHajj = useMemorialStore((state) => state.hajjRecords);
  const addSadaqah = useMemorialStore((state) => state.addSadaqah);
  const memorial = useActiveMemorial();
  const tasbih = useActiveTasbih();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [editingMemorial, setEditingMemorial] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [memorialShareOpen, setMemorialShareOpen] = useState(false);
  const [memorialCardOpen, setMemorialCardOpen] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useDuaRotation();

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  const remembranceDays = useMemorialStore((state) => state.remembranceDays);

  const arabicDigits = useMemorialStore((state) => state.arabicDigits);
  const digits = (value: string | number) => formatDigits(value, arabicDigits);

  const passingDate = parseDeathDate(memorial?.dateOfDeath);
  const passingLabel = digits(
    passingDate ? format(passingDate, 'd MMMM yyyy', { locale: dateLocale(language) }) : '',
  );
  const hijriLabel = digits(
    passingDate ? `${formatHijri(passingDate, language)}${language === 'en' ? ' AH' : ' هـ'}` : '',
  );
  const anniversary = passingDate ? getNextHijriAnniversary(passingDate) : null;
  const nearAnniversary = anniversary !== null && anniversary.daysAway <= 7;
  const rememberedThisMonth = memorial
    ? daysThisMonth(remembranceDays[memorial.id] ?? [])
    : 0;

  // The same entries the giving log reads, filtered to the person on screen.
  const sadaqahEntries = useMemo(
    () => allSadaqah.filter((entry) => entry.memorialId === memorial?.id),
    [allSadaqah, memorial?.id],
  );

  // The hajj and umrah recorded for this memorial, if there are any.
  const hajjRecords = useMemo(
    () => allHajj.filter((record) => record.memorialId === memorial?.id),
    [allHajj, memorial?.id],
  );

  // The memorial as text: same facts the screen shows, built where they are
  // known so the shared words and the badge never disagree.
  const memorialShareText = useMemo(() => {
    if (!memorial) return '';
    return composeMemorialShare({
      name: memorial.name,
      relationship: memorial.relationship,
      gender: memorial.gender ?? 'male',
      daysSince: passingDate ? calendarDaysBetween(passingDate, new Date()) : 0,
      dateOfDeath: memorial.dateOfDeath,
      hijri: passingDate ? toHijriParts(passingDate) : null,
      anniversary,
    });
    // `anniversary` is rebuilt on every render, so its two fields are the deps.
  }, [memorial, passingDate, anniversary?.daysAway, anniversary?.hijri.day, anniversary?.hijri.month, anniversary?.hijri.year]);

  const rotating = ROTATING_DUAS[duaState.index % ROTATING_DUAS.length] ?? ROTATING_DUAS[0];
  const duaText = rotating
    ? duaFor(rotating, memorial?.gender ?? 'male', memorial?.name)
    : '';

  const handleCopy = async () => {
    await Clipboard.setStringAsync(duaText);
    successFeedback();
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    setCardOpen(true);
  };

  const editing = memorials.find((item) => item.id === editingMemorial) ?? null;

  const openAdd = () => {
    setEditingMemorial(null);
    setSwitcherOpen(true);
  };

  const openEdit = (id: string) => {
    setEditingMemorial(id);
    setSwitcherOpen(true);
  };

  const closeSwitcher = () => {
    setSwitcherOpen(false);
    setEditingMemorial(null);
  };

  const handleSaveMemorial = (draft: MemorialDraft) => {
    const name = draft.name.trim();
    if (!name || !draft.dateOfDeath) return;
    if (editing) {
      updateMemorial(editing.id, {
        name,
        relationship: draft.relationship,
        gender: draft.gender,
        dateOfDeath: draft.dateOfDeath,
      });
    } else {
      const id = addMemorial({
        name,
        relationship: draft.relationship,
        gender: draft.gender,
        dateOfDeath: draft.dateOfDeath,
      });
      setActiveMemorial(id);
    }
    closeSwitcher();
  };

  console.info('app direction ==========>>', activeTextDirection())

  const handleDeleteMemorial = async (id: string) => {
    const target = memorials.find((item) => item.id === id);
    if (!target) return;
    const snapshot = useMemorialStore.getState();
    // The memories live in the database now, so the count is a query, not a
    // filter over the store.
    const memories = await countMemoriesOf(id);
    const question = deletionMessage(
      target.name,
      {
        memories,
        letters: snapshot.letters.filter((item) => item.memorialId === id).length,
        sadaqah: snapshot.sadaqah.filter((item) => item.memorialId === id).length,
        tasbih: snapshot.tasbihByMemorial[id]?.overall ?? 0,
      },
      language,
    );
    const remove = async () => {
      await deleteMemoriesOf(id);
      deleteMemorial(id);
      closeSwitcher();
    };
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(question)) void remove();
      return;
    }
    Alert.alert(t('home.deleteTitle'), question, [
      { text: t('home.cancel'), style: 'cancel' },
      { text: t('home.delete'), style: 'destructive', onPress: () => void remove() },
    ]);
  };

  if (!memorial) {
    return (
      <Screen>
        <View style={styles.emptyScreen}>
          <ScreenHeader
            title={t('home.greeting', { name: user?.name ?? '' })}
            subtitle={t('home.emptySubtitle')}
          />
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{t('home.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('home.emptyBody')}</Text>
            <PrimaryButton label={t('home.addMemorial')} onPress={openAdd} />
          </Card>
        </View>

        <AddMemorialModal
          visible={switcherOpen}
          memorial={null}
          onClose={closeSwitcher}
          onSave={handleSaveMemorial}
          canDelete={false}
        />
      </Screen>
    );
  }

  // ---- Identity layouts: the same facts, composed three ways -------------



  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHero section="home" style={styles.hero}>
          <ScreenHeader
            title={t('home.greeting', { name: user?.name ?? '' })}
            subtitle={t('home.inMemory', { name: memorial?.name ?? '' })}
            onDark={direction.header === 'block'}
            action={
              <IconButton
                accessibilityLabel={t('home.settings')}
                tone="surface"
                size={40}
                onPress={() => router.push('/settings')}
                icon={<Settings size={18} color={colors.primary} strokeWidth={1.8} />}
              />
            }
          />

          {memorials.length > 0 ? (
            <MemorialSwitcher
              memorials={memorials}
              activeId={memorial?.id ?? null}
              onSelect={setActiveMemorial}
              onSeeAll={() => router.push('/memorials')}
              onAdd={openAdd}
              onEdit={(item) => openEdit(item.id)}
            />
          ) : null}
        </ScreenHero>

        <Card style={styles.gridCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>{t('home.elapsedCard')}</Text>
            <View style={styles.cardHeaderEnd}>
              <Text style={styles.cardHint}>{passingLabel}</Text>
              <IconButton
                accessibilityLabel={t('home.memorialCard')}
                tone="tile"
                size={32}
                onPress={() => setMemorialCardOpen(true)}
                icon={<ImageIcon size={15} color={colors.primary} strokeWidth={1.8} />}
              />
              <IconButton
                accessibilityLabel={t('home.shareMemorial')}
                tone="tile"
                size={32}
                onPress={() => setMemorialShareOpen(true)}
                icon={<Share2 size={15} color={colors.primary} strokeWidth={1.8} />}
              />
            </View>
          </View>

          <View style={styles.dateRow}>
            <Text style={styles.hijriLine}>{hijriLabel}</Text>
            {nearAnniversary && anniversary ? (
              <View style={[styles.badge, anniversary.daysAway === 0 && styles.badgeToday]}>
                <Text style={[styles.badgeText, anniversary.daysAway === 0 && styles.badgeTextToday]}>
                  {anniversary.daysAway === 0
                    ? t('home.anniversaryToday')
                    : t('home.anniversaryIn', {
                        days: digits(dayCountLabel(anniversary.daysAway, language)),
                      })}
                </Text>
              </View>
            ) : null}
          </View>

          <ElapsedGrid dateOfDeath={memorial?.dateOfDeath ?? ''} />
        </Card>

        {memorial ? (
          <GentleStreakBanner
            name={memorial.name}
            days={rememberedThisMonth}
            month={monthName(new Date(), language)}
          />
        ) : null}

        <SadaqahQuickCard
          entries={sadaqahEntries}
          onAdd={(kind) => addSadaqah({ kind })}
          onOpenLog={() => router.navigate('/sadaqah')}
        />

        {hajjRecords.length > 0 ? (
          <Card style={styles.hajjCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardLabel}>{t('home.hajjCard')}</Text>
              <Text style={styles.cardHint}>{hajjSummary(hajjRecords, digits)}</Text>
            </View>
            {sortHajjRecords(hajjRecords).map((record) => (
              <View key={record.id} style={styles.hajjRow}>
                <Text style={styles.hajjKind}>{hajjKindLabel(record.kind)}</Text>
                <Text style={styles.hajjDate}>{hajjDayLabel(record.date, digits, language)}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <DuaCard
          text={duaText}
          copied={copied}
          onNext={() => rotateDua(true)}
          onCopy={handleCopy}
          onShare={handleShare}
        />

        <TasbihCard
          session={tasbih.session}
          overall={tasbih.overall}
          onTap={incrementTasbih}
          onReset={resetSessionTasbih}
        />
      </ScrollView>

      <MemorialShareSheet
        visible={memorialShareOpen}
        text={memorialShareText}
        name={memorial?.name ?? ''}
        onClose={() => setMemorialShareOpen(false)}
      />

      <ShareableMemorialCard
        visible={memorialCardOpen}
        name={memorial?.name ?? ''}
        relationship={memorial?.relationship}
        passingLabel={passingLabel}
        hijriLabel={hijriLabel}
        daysSince={passingDate ? calendarDaysBetween(passingDate, new Date()) : 0}
        duaText={duaText}
        gender={memorial?.gender ?? 'male'}
        onClose={() => setMemorialCardOpen(false)}
      />

      <ShareableDuaCard
        visible={cardOpen}
        text={duaText}
        name={memorial?.name ?? ''}
        relationship={memorial?.relationship}
        gender={memorial?.gender ?? 'male'}
        dateOfDeath={memorial?.dateOfDeath}
        onClose={() => setCardOpen(false)}
      />

      <AddMemorialModal
        visible={switcherOpen}
        memorial={editing}
        onClose={closeSwitcher}
        onSave={handleSaveMemorial}
        onDelete={handleDeleteMemorial}
        canDelete={memorials.length > 1}
      />
    </Screen>
  );
}

const styles = themedStyles((c) => ({

  // ---- Identity layouts ------------------------------------------------


  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 14,
  },
  hero: {
    gap: 12,
  },
  gridCard: {
    gap: 12,
    // Under a full-bleed header the first card rides up over the colour edge.
    marginTop: direction.header === 'block' ? -14 : 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  emptyScreen: { flex: 1, paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  emptyCard: { gap: 10 },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 28,
    color: colors.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  emptyBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  hijriLine: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: c.accentSoft,
  },
  badgeToday: { backgroundColor: c.primary },
  badgeText: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.warning,
    writingDirection: activeTextDirection(),
  },
  badgeTextToday: { color: c.white },
  cardHeaderEnd: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hajjCard: { gap: 10 },
  hajjRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  hajjKind: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  hajjDate: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  cardHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
}));
