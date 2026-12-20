import { format, parseISO } from 'date-fns';
import { dateLocale } from '../../src/utils/dateLocale';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Text, View } from 'react-native';

import { Card } from '../../src/components/Card';
import { MemoryModal } from '../../src/components/MemoryModal';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { SettingsPage } from '../../src/components/SettingsPage';
import { useTranslation } from '../../src/i18n/useTranslation';
import { useDigits } from '../../src/hooks/useDigits';
import { useMemory } from '../../src/hooks/useMemory';
import { VoicePlayback } from '../../src/components/VoicePlayback';
import type { StringKey } from '../../src/i18n/strings';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../src/theme';

/**
 * One memory, read on its own.
 *
 * The list is for finding a memory; this screen is for reading it without the
 * next card and the tab bar pressing in. Nothing here edits on its own: the
 * words are plain text, and «تعديل» opens the same sheet the app always used.
 */
export default function MemoryScreen() {
  const { t, language } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const format = useDigits();
  const { memory, ready, error, update, remove } = useMemory(typeof id === 'string' ? id : null);
  const [editing, setEditing] = useState(false);

  const date = memory ? formatReadableDate(memory.createdAt, format, language) : '';
  const category = memory ? t(`memoryTag.${memory.tag}` as StringKey) : '';

  if (!ready) {
    return (
      <SettingsPage title={t('memoryScreen.title')}>
        <View style={styles.loading} />
      </SettingsPage>
    );
  }

  if (!memory) {
    return (
      <SettingsPage title={t('memoryScreen.title')} subtitle={t('memoryScreen.missing')}>
        <Card style={styles.missing}>
          <Text style={styles.missingTitle}>{error ?? t('memoryScreen.missingBody')}</Text>
          <PrimaryButton label={t('memoryScreen.back')} onPress={() => router.back()} />
        </Card>
      </SettingsPage>
    );
  }

  return (
    <SettingsPage title={memory.title.trim() || t('memoryScreen.title')} subtitle={date}>
      <Card style={styles.card}>
        <View style={styles.meta}>
          <Text style={styles.date}>{date}</Text>
          {memory.favorite ? (
            <Heart size={16} color={colors.accent} fill={colors.accent} strokeWidth={1.9} />
          ) : null}
        </View>

        {category || (memory.customTags ?? []).length > 0 ? (
          <View style={styles.tags}>
            {category ? <Text style={styles.tag}>{category}</Text> : null}
            {(memory.customTags ?? []).map((tag) => (
              <Text key={tag} style={styles.customTag}>
                {tag}
              </Text>
            ))}
          </View>
        ) : null}

        {memory.imageUri ? (
          <Image source={{ uri: memory.imageUri }} style={styles.image} resizeMode="cover" />
        ) : null}

        {memory.body.trim() ? (
          <Text style={styles.body}>{memory.body}</Text>
        ) : (
          <Text style={styles.bodyEmpty}>{t('memoryScreen.noBody')}</Text>
        )}

        {memory.audioUri ? (
          <VoicePlayback uri={memory.audioUri} durationMs={memory.audioMs ?? null} />
        ) : null}
      </Card>

      <PrimaryButton label={t('memoryScreen.edit')} onPress={() => setEditing(true)} />

      <MemoryModal
        visible={editing}
        memory={memory}
        onClose={() => setEditing(false)}
        onSave={(input) => {
          void (async () => {
            await update(input);
            setEditing(false);
          })();
        }}
        onDelete={(memoryId) => {
          void (async () => {
            await remove();
            setEditing(false);
            router.back();
          })();
          void memoryId;
        }}
      />
    </SettingsPage>
  );
}

function formatReadableDate(
  iso: string,
  digits: (value: number | string) => string,
  language: 'ar' | 'en',
): string {
  const parsed = parseISO(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return digits(format(parsed, 'd MMMM yyyy', { locale: dateLocale(language) }));
}

const styles = themedStyles((c) => ({
  loading: { height: 120 },
  missing: { gap: 14 },
  missingTitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 24,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  card: { gap: 12 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  date: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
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
    height: 190,
    borderRadius: 14,
    backgroundColor: c.tile,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 28,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  bodyEmpty: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
}));
