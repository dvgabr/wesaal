import { useRouter } from 'expo-router';
import { BookOpen, Heart, Lock, Mail, NotebookPen, Plus, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {FlatList, Platform, ScrollView, StyleSheet, Text, TextInput, View, type TextStyle} from 'react-native';

import { Card } from '../../src/components/Card';
import { LetterModal } from '../../src/components/LetterModal';
import { MemoryCard } from '../../src/components/MemoryCard';
import { MemoryModal } from '../../src/components/MemoryModal';
import { PressableScale } from '../../src/components/PressableScale';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ScreenHero } from '../../src/components/ScreenHero';
import { UnsentLetterCard } from '../../src/components/UnsentLetterCard';
import { useMemories } from '../../src/hooks/useMemories';
import { useTranslation } from '../../src/i18n/useTranslation';
import { useActiveMemorial } from '../../src/store/useMemorialStore';
import { useMemorialStore } from '../../src/store/useMemorialStore';
import type { Letter, Memory, MemoryTag } from '../../src/store/types';
import {themedStyles, colors, fonts, radii, direction, activeTextDirection, activeTextAlign} from '../../src/theme';
import { confirmScreenUnlock } from '../../src/utils/biometrics';
import { tapFeedback } from '../../src/utils/haptics';
import { useDigits } from '../../src/hooks/useDigits';
import {
  memorySearchLine,
  monthKey,
  monthLabel,
  searchMemories,
} from '../../src/utils/memorySearch';
import { hasTag, tagCountsOf } from '../../src/utils/memoryTags';
import { exportMemoryBook } from '../../src/utils/memoryBook';
import { sortByDate } from '../../src/utils/memoryTimeline';

type Mode = 'memories' | 'letters';

/**
 * One tag in the filter rail: the tag as the user typed it, and how many
 * memories carry it. Pressing it filters; pressing it again clears.
 */
function TagPill({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  const format = useDigits();
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} ${count}`}
    >
      <View style={[styles.tagPill, selected && styles.tagPillOn]}>
        <Text style={[styles.tagPillLabel, selected && styles.tagPillLabelOn]}>{label}</Text>
        <Text style={[styles.tagPillCount, selected && styles.tagPillCountOn]}>{format(count)}</Text>
      </View>
    </PressableScale>
  );
}

export default function MemoriesScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const { t } = useTranslation();
  const language = useMemorialStore((state) => state.language);
  const allLetters = useMemorialStore((state) => state.letters);
  const activeMemorialId = useMemorialStore((state) => state.activeMemorialId);
  const addLetter = useMemorialStore((state) => state.addLetter);
  const deleteLetter = useMemorialStore((state) => state.deleteLetter);

  const [mode, setMode] = useState<Mode>('memories');
  const [query, setQuery] = useState('');
  // The list narrows by what the user kept closest and by their own tags.
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  // The memory book: what the PDF said when it came back.
  const [exporting, setExporting] = useState(false);
  const [bookNote, setBookNote] = useState<string | null>(null);
  const format = useDigits();
  const router = useRouter();
  const [memoryModal, setMemoryModal] = useState(false);
  // The edit sheet, opened from the pencil on a card.
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [letterModal, setLetterModal] = useState(false);
  const [editingLetter, setEditingLetter] = useState<Letter | null>(null);
  const biometrics = useMemorialStore((state) => state.biometrics);
  const [unlocked, setUnlocked] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  // Fail closed: while the lock is on and the check has not succeeded, nothing
  // on this screen is rendered at all.
  const locked = biometrics.enabled && !unlocked;

  const attemptUnlock = async () => {
    setChecking(true);
    setLockError(null);
    const ok = await confirmScreenUnlock();
    setChecking(false);
    if (ok) setUnlocked(true);
    else setLockError(t('memories.lockFailed'));
  };

  // Memories come from the database now; letters are still in the store.
  const {
    memories,
    ready: memoriesReady,
    error: memoriesError,
    add: addMemory,
    update: updateMemory,
    remove: removeMemory,
    toggleFavorite: toggleMemoryFavorite,
  } = useMemories(activeMemorialId);
  // The chips narrow the list first; the search then runs on the folded text,
  // so «فاطمه» finds «فاطمة».
  const filteredMemories = useMemo(
    () =>
      memories.filter(
        (memory) =>
          (!favoritesOnly || memory.favorite === true) &&
          (!tagFilter || hasTag(memory, tagFilter)),
      ),
    [memories, favoritesOnly, tagFilter],
  );
  const visibleMemories = useMemo(
    () => sortByDate(searchMemories(filteredMemories, query), 'newest'),
    [filteredMemories, query],
  );
  // The filter row and the tags on the cards read the same list.
  const tagCounts = useMemo(() => tagCountsOf(memories), [memories]);
  const searching = query.trim().length > 0;
  const filtering = favoritesOnly || tagFilter !== null;

  const memorial = useActiveMemorial();
  const userName = useMemorialStore((state) => state.user?.name ?? '');

  const handleExportBook = async () => {
    tapFeedback();
    setExporting(true);
    setBookNote(null);
    const result = await exportMemoryBook({
      memorial,
      // What the user is looking at, filters and all.
      memories: visibleMemories,
      userName,
      printedOn: format(new Date().toLocaleDateString('ar-EG')),
      format,
    }, language);
    setExporting(false);
    setBookNote(result.message);
  };

  const letters = useMemo(
    () => allLetters.filter((letter) => letter.memorialId === activeMemorialId),
    [allLetters, activeMemorialId],
  );

  const openNew = () => {
    tapFeedback();
    if (mode === 'memories') {
      setMemoryModal(true);
    } else {
      setEditingLetter(null);
      setLetterModal(true);
    }
  };

  const handleSaveMemory = async (input: {
    title: string;
    body: string;
    tag: MemoryTag;
    imageUri?: string | null;
    favorite?: boolean;
    customTags?: string[];
  }) => {
    try {
      if (editingMemory) {
        await updateMemory(editingMemory.id, input);
        setEditingMemory(null);
      } else {
        await addMemory(input);
        setMemoryModal(false);
      }
    } catch {
      // The write failed; the modal stays open with what was typed in it.
      setMemoryModal(true);
    }
  };

  const handleSaveLetter = (input: { title: string; body: string }) => {
    if (editingLetter) {
      // Letters are append-only in spirit; editing replaces the text.
      deleteLetter(editingLetter.id);
    }
    addLetter(input);
    setLetterModal(false);
    setEditingLetter(null);
  };

  // رِواق opens every screen on a colour block, so the header reads light.
  const dark = direction.header === 'block';
  const subtitle =
    mode === 'memories'
      ? memories.length === 0
        ? t('memories.subtitleMemories')
        : `${memories.length} ${memories.length === 1 ? t('memories.countMemoryOne') : t('memories.countMemoryMany')}`
      : letters.length === 0
        ? t('memories.subtitleLetters')
        : `${letters.length} ${letters.length === 1 ? t('memories.countLetterOne') : t('memories.countLetterMany')}`;

  if (locked) {
    return (
      <Screen>
        <View style={styles.lockScreen}>
          <ScreenHeader title={t('memories.title')} subtitle={t('memories.lockedSubtitle')} />
          <View style={styles.lockWrap}>
          <Card style={styles.lockCard}>
            <View style={styles.lockIcon}>
              <Lock size={20} color={colors.primary} strokeWidth={1.8} />
            </View>
            <Text style={styles.lockTitle}>{t('memories.lockTitle')}</Text>
            <Text style={styles.lockBody}>{t('memories.lockBody')}</Text>
            <PrimaryButton
              label={checking ? t('memories.lockChecking') : t('memories.unlock')}
              onPress={attemptUnlock}
              disabled={checking}
            />
              {lockError ? <Text style={styles.lockError}>{lockError}</Text> : null}
            </Card>
          </View>
        </View>
      </Screen>
    );
  }

  // ---- Identity layouts ------------------------------------------------



  return (
    <Screen>
      <View style={styles.body}>
        <FlatList
          data={mode === 'memories' ? visibleMemories : letters}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) =>
            mode === 'memories' ? (
              <View>
                {monthKey((item as Memory).createdAt) !==
                (index > 0 ? monthKey((visibleMemories[index - 1] as Memory).createdAt) : '') ? (
                  <Text style={styles.monthHeader}>{format(monthLabel((item as Memory).createdAt, language))}</Text>
                ) : null}
                <MemoryCard
                  memory={item as Memory}
                  onPress={() => {
                    tapFeedback();
                    router.push({ pathname: '/memory/[id]', params: { id: (item as Memory).id } });
                  }}
                  onToggleFavorite={(next) => void toggleMemoryFavorite((item as Memory).id, next)}
                  onEdit={() => {
                    tapFeedback();
                    setEditingMemory(item as Memory);
                  }}
                />
              </View>
            ) : (
              <UnsentLetterCard
                letter={item as Letter}
                onPress={() => {
                  setEditingLetter(item as Letter);
                  setLetterModal(true);
                }}
              />
            )
          }
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <ScreenHero section="memories" style={styles.header}>
                <ScreenHeader
                  title={mode === 'memories' ? t('memories.title') : t('memories.modeLetters')}
                  subtitle={subtitle}
                  onDark={dark}
                  action={
                    <PressableScale
                      onPress={() => {
                        tapFeedback();
                        setMode(mode === 'memories' ? 'letters' : 'memories');
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityLabel={
                        mode === 'memories' ? t('memories.modeLetters') : t('memories.modeMemories')
                      }
                    >
                      <View style={styles.switchRow}>
                        {mode === 'memories' ? (
                          <Mail size={13} color={dark ? colors.onBlock : colors.textSecondary} strokeWidth={1.9} />
                        ) : (
                          <NotebookPen size={13} color={dark ? colors.onBlock : colors.textSecondary} strokeWidth={1.9} />
                        )}
                        <Text style={[styles.switchLabel, dark && styles.switchLabelOnDark]}>
                          {mode === 'memories' ? t('memories.modeLetters') : t('memories.modeMemories')}
                        </Text>
                      </View>
                    </PressableScale>
                  }
                />
                {mode === 'memories' && memories.length > 0 ? (
                  <View>
                    <PressableScale
                      onPress={() => void handleExportBook()}
                      haptic
                      accessibilityRole="button"
                      accessibilityLabel={t('memories.exportA11y')}
                      style={styles.bookPill}
                    >
                      <View style={styles.bookRow}>
                        <BookOpen size={15} color={colors.primary} strokeWidth={1.9} />
                        <Text style={styles.bookLabel} numberOfLines={1}>
                          {exporting ? t('memories.exporting') : t('memories.export')}
                        </Text>
                      </View>
                    </PressableScale>
                    {bookNote ? <Text style={styles.bookNote}>{bookNote}</Text> : null}
                  </View>
                ) : null}
              </ScreenHero>
              {mode === 'memories' && memories.length > 0 ? (
                <>
                  <View style={styles.tools}>
                    <View style={styles.search}>
                      <Search size={16} color={colors.textMuted} strokeWidth={1.8} />
                      <TextInput
                        value={query}
                        onChangeText={setQuery}
                        placeholder={t('memories.search')}
                        placeholderTextColor={colors.textMuted}
                        textAlign={activeTextAlign()}
                        style={[styles.searchInput, Platform.OS === 'web' ? styles.webInput : null]}
                      />
                    </View>
                    <PressableScale
                      onPress={() => {
                        tapFeedback();
                        setFavoritesOnly((current) => !current);
                      }}
                      haptic
                      accessibilityRole="button"
                      accessibilityState={{ selected: favoritesOnly }}
                      accessibilityLabel={favoritesOnly ? t('ui.removeFavorite') : t('ui.addFavorite')}
                    >
                      <View style={[styles.favToggle, favoritesOnly && styles.favToggleOn]}>
                        <Heart
                          size={18}
                          color={favoritesOnly ? colors.accent : colors.textMuted}
                          fill={favoritesOnly ? colors.accent : 'transparent'}
                          strokeWidth={1.9}
                        />
                      </View>
                    </PressableScale>
                  </View>
                  {/* The tags actually on his memories, with their counts, read
                      from the same list the cards print their tags from. */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.tagRailWrap}
                    contentContainerStyle={styles.tagRail}
                  >
                    <TagPill
                      label={t('memories.all')}
                      count={memories.length}
                      selected={tagFilter === null}
                      onPress={() => setTagFilter(null)}
                    />
                    {tagCounts.map((entry) => (
                      <TagPill
                        key={entry.tag}
                        label={entry.tag}
                        count={entry.count}
                        selected={tagFilter === entry.tag}
                        onPress={() =>
                          setTagFilter((current) => (current === entry.tag ? null : entry.tag))
                        }
                      />
                    ))}
                  </ScrollView>
                  {searching ? (
                    <Text style={styles.searchLine}>
                      {format(memorySearchLine(visibleMemories.length, query, language))}
                    </Text>
                  ) : null}
                </>
              ) : null}
            </>
          }
          ListEmptyComponent={
            mode === 'memories' && !memoriesReady ? (
              // The first read has not landed yet: say nothing rather than
              // "no memories", which would be a lie for a moment.
              <View style={styles.loading} />
            ) : mode === 'memories' && memoriesError ? (
              <Card style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <NotebookPen size={20} color={colors.danger} strokeWidth={1.8} />
                </View>
                <Text style={styles.emptyTitle}>{t('memories.errorTitle')}</Text>
                <Text style={styles.emptyHint}>{memoriesError}</Text>
              </Card>
            ) : (
            <Card style={styles.empty}>
              <View style={styles.emptyIcon}>
                <NotebookPen size={20} color={colors.primary} strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>
                {mode === 'memories'
                  ? memories.length > 0 && filtering
                    ? favoritesOnly
                      ? t('memories.emptyFavorites')
                      : t('memories.emptyTag')
                    : t('memories.emptyMemories')
                  : t('memories.emptyLetters')}
              </Text>
              <Text style={styles.emptyHint}>
                {mode === 'memories'
                  ? memories.length > 0 && filtering
                    ? t('memories.emptyFavoritesHint')
                    : t('memories.emptyMemoriesHint')
                  : t('memories.emptyLettersHint')}
              </Text>
            </Card>
            )
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />

        <PressableScale
          onPress={openNew}
          haptic
          scaleTo={0.94}
          style={styles.fabWrap}
          accessibilityRole="button"
          accessibilityLabel={mode === 'memories' ? t('memories.addMemory') : t('memories.addLetter')}
        >
          <View style={styles.fab}>
            <Plus size={24} color={colors.white} strokeWidth={2.2} />
          </View>
        </PressableScale>
      </View>

      <MemoryModal
        visible={memoryModal}
        memory={null}
        onClose={() => setMemoryModal(false)}
        onSave={(input) => void handleSaveMemory(input)}
        onDelete={(id) => {
          void removeMemory(id);
          setMemoryModal(false);
        }}
      />

      <MemoryModal
        visible={editingMemory !== null}
        memory={editingMemory}
        onClose={() => setEditingMemory(null)}
        onSave={(input) => void handleSaveMemory(input)}
        onDelete={(id) => {
          void removeMemory(id);
          setEditingMemory(null);
        }}
      />

      <LetterModal
        visible={letterModal}
        letter={editingLetter}
        onClose={() => {
          setLetterModal(false);
          setEditingLetter(null);
        }}
        onSave={handleSaveLetter}
        onDelete={(id) => {
          deleteLetter(id);
          setLetterModal(false);
          setEditingLetter(null);
        }}
      />
    </Screen>
  );
}

const styles = themedStyles((c) => ({

  monthHeader: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
    marginBottom: 6,
    marginTop: 6,
  },
  bookPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookLabel: {
    // One line, beside the icon: a wrapped label was pushing the icon above
    // the text inside the pill.
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
  bookNote: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  webInput: {
    outlineStyle: 'none',
  } as unknown as TextStyle,
  searchLine: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  lockScreen: { flex: 1, paddingHorizontal: 20, paddingTop: 18 },
  lockWrap: { flex: 1, justifyContent: 'center' },
  lockCard: { gap: 10, alignItems: 'center' },
  lockIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.text,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  lockBody: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 21,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  lockError: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.danger,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  body: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 100 },
  header: { paddingBottom: 14, gap: 12 },
  modes: { flexDirection: 'row', gap: 8 },
  // The letters link, sitting in the header instead of a row of chips.
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  switchLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  switchLabelOnDark: { color: c.onBlock },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  favToggle: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favToggleOn: { borderColor: c.accent, backgroundColor: c.accentSoft },
  // The tag rail runs edge to edge; the chips keep the page's own margin.
  tagRailWrap: { marginHorizontal: -20, marginTop: 12 },
  tagRail: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 2 },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  tagPillOn: { backgroundColor: c.primary, borderColor: c.primary },
  tagPillLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  tagPillLabelOn: { color: c.onPrimary },
  tagPillCount: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    fontVariant: ['tabular-nums'],
  },
  tagPillCountOn: { color: c.onPrimary },
  separator: { height: 10 },
  loading: { height: 120 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 30 },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    paddingHorizontal: 16,
  },
  // The floating button sits on the end side of an RTL layout, which is the
  // left edge; `left` is physical on purpose, because the logical `end` would
  // resolve against the platform RTL flag and move on the first launch.
  fabWrap: { position: 'absolute', left: 20, bottom: 20 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: radii.lg + 8,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E2926',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
}));
