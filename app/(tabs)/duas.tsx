import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Heart, Share2 } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../src/components/Card';
import { IconButton } from '../../src/components/IconButton';
import { ShareableDuaCard } from '../../src/components/ShareableDuaCard';
import { PressableScale } from '../../src/components/PressableScale';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SadaqahCard } from '../../src/components/SadaqahCard';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { CATEGORIES, DUAS, duaReference, type Dua, type DuaCategory, formatDua } from '../../src/data/duas';
import { useActiveMemorial, useMemorialStore } from '../../src/store/useMemorialStore';
import type { SadaqahKind } from '../../src/store/types';
import {themedStyles, colors, fonts, radii} from '../../src/theme';
import { successFeedback } from '../../src/utils/haptics';

export default function DuasScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const favorites = useMemorialStore((state) => state.favorites);
  const readById = useMemorialStore((state) => state.readById);
  const toggleFavorite = useMemorialStore((state) => state.toggleFavorite);
  const markDuaRead = useMemorialStore((state) => state.markDuaRead);
  const memorial = useActiveMemorial();

  const allSadaqah = useMemorialStore((state) => state.sadaqah);
  const addSadaqah = useMemorialStore((state) => state.addSadaqah);
  const deleteSadaqah = useMemorialStore((state) => state.deleteSadaqah);
  const [category, setCategory] = useState<DuaCategory | 'sadaqah'>('comprehensive');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cardDua, setCardDua] = useState<Dua | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const segments = [
    ...CATEGORIES.map((item) => ({ key: item.key as DuaCategory | 'sadaqah', label: item.label })),
    { key: 'sadaqah' as DuaCategory | 'sadaqah', label: 'سجل الصدقة' },
  ];
  const activeCategory = CATEGORIES.find((item) => item.key === category);
  const sadaqahEntries = useMemo(
    () => allSadaqah.filter((entry) => entry.memorialId === memorial?.id),
    [allSadaqah, memorial?.id],
  );

  const data = useMemo(
    () =>
      category === 'sadaqah'
        ? []
        : DUAS.filter(
            (dua) =>
              dua.category === category && (!onlyFavorites || favorites.includes(dua.id)),
          ),
    [category, onlyFavorites, favorites],
  );

  const gender = memorial?.gender ?? 'male';

  const handleCopy = async (dua: Dua) => {
    await Clipboard.setStringAsync(formatDua(dua.text, gender, memorial?.name));
    successFeedback();
    setCopiedId(dua.id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(null), 1800);
  };

  const renderItem = ({ item }: { item: Dua }) => {
    const isFavorite = favorites.includes(item.id);
    const readCount = readById[item.id] ?? 0;
    const meta = duaReference(item, gender);

    return (
      <Card style={styles.duaCard}>
        <Text style={styles.duaText}>{formatDua(item.text, gender, memorial?.name)}</Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}

        <View style={styles.actions}>
          <View style={styles.leftActions}>
            <IconButton
              accessibilityLabel="نسخ"
              onPress={() => void handleCopy(item)}
              icon={
                copiedId === item.id ? (
                  <Check size={15} color={colors.primary} strokeWidth={2.1} />
                ) : (
                  <Copy size={15} color={colors.primary} strokeWidth={1.9} />
                )
              }
            />
            <IconButton
              accessibilityLabel="مشاركة كبطاقة"
              onPress={() => setCardDua(item)}
              icon={<Share2 size={15} color={colors.primary} strokeWidth={1.9} />}
            />
            <IconButton
              accessibilityLabel={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
              onPress={() => toggleFavorite(item.id)}
              icon={
                <Heart
                  size={15}
                  color={isFavorite ? colors.accent : colors.textSecondary}
                  fill={isFavorite ? colors.accent : 'transparent'}
                  strokeWidth={1.9}
                />
              }
            />
          </View>

          <PressableScale
            onPress={() => {
              markDuaRead(item.id);
              successFeedback();
            }}
            haptic
            accessibilityRole="button"
            accessibilityLabel="قرأته"
          >
            <View style={[styles.readPill, readCount > 0 && styles.readPillActive]}>
              <Check size={13} color={readCount > 0 ? colors.white : colors.primary} strokeWidth={2.2} />
              <Text style={[styles.readLabel, readCount > 0 && styles.readLabelActive]}>قرأته</Text>
              {readCount > 0 ? <Text style={styles.readCount}>{readCount}</Text> : null}
            </View>
          </PressableScale>
        </View>
      </Card>
    );
  };

  return (
    <Screen>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader
              title="الأدعية والأذكار"
              subtitle={activeCategory?.hint ?? 'دعوات تُهدى لمن تحب'}
              action={
                <IconButton
                  accessibilityLabel="المفضلة فقط"
                  tone={onlyFavorites ? 'surface' : 'tile'}
                  size={40}
                  onPress={() => setOnlyFavorites((previous) => !previous)}
                  icon={
                    <Heart
                      size={17}
                      color={onlyFavorites ? colors.accent : colors.textSecondary}
                      fill={onlyFavorites ? colors.accent : 'transparent'}
                      strokeWidth={1.9}
                    />
                  }
                />
              }
            />
            <SegmentedControl segments={segments} value={category} onChange={setCategory} />
            {category === 'sadaqah' ? (
              <SadaqahCard
                entries={sadaqahEntries}
                onAdd={(kind: SadaqahKind) => addSadaqah({ kind })}
                onDelete={deleteSadaqah}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          category === 'sadaqah' ? undefined : (
          <Card style={styles.empty}>
            <Text style={styles.emptyTitle}>لا توجد أدعية هنا بعد</Text>
            <Text style={styles.emptyHint}>
              {onlyFavorites
                ? 'اضغط القلب بجانب أي دعاء ليظهر في المفضلة.'
                : 'جرّب قسماً آخر من الأقسام أعلاه.'}
            </Text>
          </Card>
          )
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
      <ShareableDuaCard
        visible={cardDua !== null}
        text={cardDua ? formatDua(cardDua.text, gender, memorial?.name) : ''}
        name={memorial?.name ?? ''}
        source={cardDua ? duaReference(cardDua, gender) || undefined : undefined}
        dateLabel={memorial ? format(parseISO(memorial.dateOfDeath), 'd MMMM yyyy', { locale: ar }) : ''}
        onClose={() => setCardDua(null)}
      />
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  header: {
    gap: 14,
    paddingBottom: 14,
  },
  duaCard: {
    gap: 10,
  },
  duaText: {
    fontFamily: fonts.dua,
    fontSize: 19,
    lineHeight: 35,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 19,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  leftActions: {
    flexDirection: 'row',
    gap: 6,
  },
  readPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
  },
  readPillActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  readLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.primary,
    writingDirection: 'rtl',
  },
  readLabelActive: {
    color: c.white,
  },
  readCount: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 18,
    color: c.accentSoft,
    fontVariant: ['tabular-nums'],
  },
  separator: {
    height: 10,
  },
  empty: {
    gap: 6,
    alignItems: 'center',
    paddingVertical: 26,
  },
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
  },
}));
