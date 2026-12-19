import * as Clipboard from 'expo-clipboard';
import { BookOpen, Check, Copy, Heart, Share2, Sparkles } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../src/components/Card';
import { Chip } from '../../src/components/Chip';
import { IconButton } from '../../src/components/IconButton';
import { Ornament } from '../../src/components/Ornament';
import { PressableScale } from '../../src/components/PressableScale';
import { Screen } from '../../src/components/Screen';
import { ShareableDuaCard } from '../../src/components/ShareableDuaCard';
import { ShareableFreeTextCard } from '../../src/components/ShareableFreeTextCard';
import { DUAS, formatDua, type Dua } from '../../src/data/duas';
import {
  useActiveMemorial,
  useDuaFavorites,
  useMemorialStore,
} from '../../src/store/useMemorialStore';
import { themedStyles, colors, fonts, radii } from '../../src/theme';
import { successFeedback } from '../../src/utils/haptics';

/**
 * Supplications only. The giving log lives on its own tab, and the daily
 * adhkar list was removed, so nothing here competes with the record of what
 * was actually given.
 *
 * The screen is deliberately centred: a prayer is read as one quiet block, not
 * as a form, so the text and the actions all sit on the same axis. The rest
 * of the app keeps its right-to-left alignment. Sources and provenance labels
 * are ignored here.
 */
export default function DuasScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  // Kept per memorial: what is a favourite for one person is not for another.
  const favorites = useDuaFavorites();
  const readById = useMemorialStore((state) => state.readById);
  const readTotal = useMemorialStore((state) => state.readTotal);
  const toggleFavorite = useMemorialStore((state) => state.toggleFavorite);
  const markDuaRead = useMemorialStore((state) => state.markDuaRead);
  const memorial = useActiveMemorial();

  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cardDua, setCardDua] = useState<Dua | null>(null);
  const [textCardOpen, setTextCardOpen] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const data = useMemo(
    () => DUAS.filter((dua) => !onlyFavorites || favorites.includes(dua.id)),
    [onlyFavorites, favorites],
  );

  const gender = memorial?.gender ?? 'male';

  const handleCopy = async (dua: Dua) => {
    await Clipboard.setStringAsync(formatDua(dua.text, gender, memorial?.name));
    successFeedback();
    setCopiedId(dua.id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(null), 1800);
  };

  const renderItem = ({ item, index }: { item: Dua; index: number }) => {
    const isFavorite = favorites.includes(item.id);
    const readCount = readById[item.id] ?? 0;

    return (
      <Card style={styles.duaCard}>
        <View style={styles.duaTop}>
          <Text style={styles.duaIndex}>{`${index + 1}`}</Text>
        </View>

        <Text style={styles.duaText}>{formatDua(item.text, gender, memorial?.name)}</Text>

        <Ornament width={26} />

        <View style={styles.actions}>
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
      <View style={styles.fill}>
        <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Card style={styles.hero}>
              <View style={styles.heroTop}>
                <View style={styles.heroIcon}>
                  <BookOpen size={18} color={colors.primary} strokeWidth={1.8} />
                </View>
                <View style={styles.heroTag}>
                  <Sparkles size={12} color={colors.accent} strokeWidth={1.9} />
                  <Text style={styles.heroTagLabel}>دعوات تُهدى</Text>
                </View>
              </View>

              <Text style={styles.heroTitle}>الأدعية</Text>
              <Text style={styles.heroSubtitle}>دعوات جامعة لمن رحل، تُقرأ بهدوء وتُشارك بالخير.</Text>
              <Ornament width={32} />

              <View style={styles.stats}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{DUAS.length}</Text>
                  <Text style={styles.statLabel}>دعاء</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{favorites.length}</Text>
                  <Text style={styles.statLabel}>مفضلة</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{readTotal}</Text>
                  <Text style={styles.statLabel}>قراءة</Text>
                </View>
              </View>
            </Card>

            <View style={styles.filters}>
              <Chip
                label="كل الأدعية"
                compact
                selected={!onlyFavorites}
                onPress={() => setOnlyFavorites(false)}
              />
              <Chip
                label="المفضلة"
                compact
                selected={onlyFavorites}
                onPress={() => setOnlyFavorites(true)}
              />
            </View>


          </View>
        }
        ListEmptyComponent={
          <Card style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Heart size={20} color={colors.accent} strokeWidth={1.8} />
            </View>
            <Text style={styles.emptyTitle}>
              {onlyFavorites ? 'لا شيء في المفضلة بعد' : 'لا توجد أدعية هنا بعد'}
            </Text>
            <Text style={styles.emptyHint}>
              {onlyFavorites
                ? `اضغط القلب بجانب أي دعاء ليظهر في ${
                    memorial ? `مفضلة ${memorial.name}` : 'المفضلة'
                  }.`
                : 'جرّب إعادة فتح التطبيق.'}
            </Text>
          </Card>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListFooterComponent={
          <Text style={styles.footerNote}>اللهم تقبّل منا ومنكم صالح الأعمال.</Text>
        }
        />

        <PressableScale
          onPress={() => {
            successFeedback();
            setTextCardOpen(true);
          }}
          haptic
          scaleTo={0.94}
          accessibilityRole="button"
          accessibilityLabel="كارت من نص"
          style={styles.fabWrap}
        >
          <View style={styles.fab}>
            <Share2 size={22} color={colors.white} strokeWidth={2} />
          </View>
        </PressableScale>
      </View>

      <ShareableFreeTextCard visible={textCardOpen} onClose={() => setTextCardOpen(false)} />

      <ShareableDuaCard
        visible={cardDua !== null}
        text={cardDua ? formatDua(cardDua.text, gender, memorial?.name) : ''}
        name={memorial?.name ?? ''}
        relationship={memorial?.relationship}
        gender={gender}
        dateOfDeath={memorial?.dateOfDeath}
        onClose={() => setCardDua(null)}
      />
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    // Room for the floating card button, so it never sits on the last prayer.
    paddingBottom: 100,
  },
  header: {
    gap: 14,
    paddingBottom: 16,
  },
  fill: { flex: 1 },
  // The floating button sits on the end side of an RTL layout, which is the
  // left edge; `left` is physical on purpose, the same way the memories
  // screen's own button is placed.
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
  hero: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: c.surface,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  heroIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.pill,
    backgroundColor: c.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroTagLabel: {
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.accentText,
    writingDirection: 'rtl',
  },
  heroTitle: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 38,
    color: c.text,
    writingDirection: 'rtl',
  },
  heroSubtitle: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 22,
    color: c.textSecondary,
    writingDirection: 'rtl',
    paddingHorizontal: 8,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: c.tile,
    borderRadius: 16,
    paddingVertical: 10,
    marginTop: 4,
  },
  stat: { flex: 1, alignItems: 'center', gap: 1 },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: c.border,
  },
  statValue: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    writingDirection: 'rtl',
  },
  statLabel: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  filters: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  duaCard: {
    gap: 10,
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 16,
  },
  duaTop: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  duaIndex: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 16,
    color: c.accentText,
    backgroundColor: c.accentSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 1,
    overflow: 'hidden',
    writingDirection: 'rtl',
  },
  duaText: {
    fontFamily: fonts.dua,
    fontSize: 19,
    lineHeight: 36,
    color: c.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingHorizontal: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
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
    textAlign: 'center',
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
    textAlign: 'center',
    writingDirection: 'rtl',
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
    gap: 8,
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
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
  footerNote: {
    fontFamily: fonts.dua,
    fontSize: 13,
    lineHeight: 24,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingTop: 18,
    paddingBottom: 4,
  },
}));
