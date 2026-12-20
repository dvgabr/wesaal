import { format, parseISO } from 'date-fns';
import { dateLocale } from '../utils/dateLocale';
import { Heart, Pencil } from 'lucide-react-native';
import {Image, Pressable, Text, View} from 'react-native';

import { useDigits } from '../hooks/useDigits';
import type { Memory } from '../store/types';
import {themedStyles, colors, fonts, activeTextDirection, activeTextAlign} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { Card } from './Card';
import { PressableScale } from './PressableScale';
import { VoicePlayback } from './VoicePlayback';
import { useTranslation } from '../i18n/useTranslation';
import type { StringKey } from '../i18n/strings';

interface MemoryCardProps {
  memory: Memory;
  onPress: () => void;
  /** Marks the memory from the list, without opening it. */
  onToggleFavorite?: (next: boolean) => void;
  /** Opens the edit sheet from the list, without opening the memory. */
  onEdit?: () => void;
}

function formatMemoryDate(iso: string, language: 'ar' | 'en'): string {
  const parsed = parseISO(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return format(parsed, 'd MMMM yyyy', { locale: dateLocale(language) });
}

export function MemoryCard({ memory, onPress, onToggleFavorite, onEdit }: MemoryCardProps) {
  const { t, language } = useTranslation();
  const format = useDigits();
  const favorite = memory.favorite === true;
  const tags = memory.customTags ?? [];
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      accessibilityRole="button"
      accessibilityLabel={memory.title || t('ui.memory')}
    >
      <Card style={styles.card}>
        <View style={styles.topRow}>
          {/* The two actions sit at the top right, on the title's own line,
              icons only; the card itself still opens the memory. */}
          <View style={styles.actions}>
            {onToggleFavorite ? (
              <Pressable
                onPress={() => {
                  tapFeedback();
                  onToggleFavorite(!favorite);
                }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityState={{ selected: favorite }}
                accessibilityLabel={favorite ? t('ui.removeFavorite') : t('ui.addFavorite')}
              >
                <Heart
                  size={17}
                  color={favorite ? colors.accent : colors.textMuted}
                  fill={favorite ? colors.accent : 'transparent'}
                  strokeWidth={1.9}
                />
              </Pressable>
            ) : null}
            {onEdit ? (
              <Pressable
                onPress={() => {
                  tapFeedback();
                  onEdit();
                }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('ui.editMemory')}
              >
                <Pencil size={16} color={colors.textMuted} strokeWidth={1.9} />
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {memory.title || t('ui.memory')}
          </Text>

          <Text style={styles.date}>{format(formatMemoryDate(memory.createdAt, language))}</Text>
        </View>

        {memory.tag && memory.tag !== 'other' ? (
          <Text style={styles.tag}>
            {t(`memoryTag.${memory.tag}` as StringKey)}
          </Text>
        ) : null}

        {tags.length > 0 ? (
          <View style={styles.tags}>
            {tags.map((tag) => (
              <Text key={tag} style={styles.customTag}>
                {tag}
              </Text>
            ))}
          </View>
        ) : null}

        {memory.imageUri ? (
          <Image source={{ uri: memory.imageUri }} style={styles.image} resizeMode="cover" />
        ) : null}

        <Text style={styles.body} numberOfLines={4}>
          {memory.body}
        </Text>

        {memory.audioUri ? (
          <VoicePlayback uri={memory.audioUri} durationMs={memory.audioMs ?? null} />
        ) : null}
      </Card>
    </PressableScale>
  );
}

const styles = themedStyles((c) => ({
  card: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 26,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  date: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  tag: {
    textAlign: activeTextAlign(),
    alignSelf: 'flex-start',
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.accentText,
    backgroundColor: c.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    overflow: 'hidden',
    writingDirection: activeTextDirection(),
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-start',
  },
  customTag: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.textSecondary,
    backgroundColor: c.tile,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
    overflow: 'hidden',
    writingDirection: activeTextDirection(),
  },
  image: {
    width: '100%',
    height: 150,
    borderRadius: 14,
    backgroundColor: c.tile,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 25,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
