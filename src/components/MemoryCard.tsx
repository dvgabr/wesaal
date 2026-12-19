import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import {Image, Text, View} from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { MEMORY_TAGS, type Memory } from '../store/types';
import {themedStyles, fonts} from '../theme';
import { Card } from './Card';
import { PressableScale } from './PressableScale';

interface MemoryCardProps {
  memory: Memory;
  onPress: () => void;
}

function formatMemoryDate(iso: string): string {
  const parsed = parseISO(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return format(parsed, 'd MMMM yyyy', { locale: ar });
}

export function MemoryCard({ memory, onPress }: MemoryCardProps) {
  const format = useDigits();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      accessibilityRole="button"
      accessibilityLabel={memory.title || 'ذكرى'}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {memory.title || 'ذكرى'}
          </Text>
          <Text style={styles.date}>{format(formatMemoryDate(memory.createdAt))}</Text>
        </View>

        {memory.tag && memory.tag !== 'other' ? (
          <Text style={styles.tag}>
            {MEMORY_TAGS.find((item) => item.key === memory.tag)?.label ?? ''}
          </Text>
        ) : null}

        {memory.imageUri ? (
          <Image source={{ uri: memory.imageUri }} style={styles.image} resizeMode="cover" />
        ) : null}

        <Text style={styles.body} numberOfLines={4}>
          {memory.body}
        </Text>
      </Card>
    </PressableScale>
  );
}

const styles = themedStyles((c) => ({
  card: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 26,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  date: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  tag: {
    textAlign: 'right',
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
    writingDirection: 'rtl',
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
    textAlign: 'right',
    writingDirection: 'rtl',
  },
}));
