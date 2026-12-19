import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pause, Play } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { colors, fonts, themedStyles, activeTextDirection} from '../theme';
import { formatDuration } from '../utils/audio';
import { useTranslation } from '../i18n/useTranslation';

/**
 * Plays one recorded note, wherever it is shown: a card in the list or the
 * memory's own screen. It owns its player, so a note that is not there costs
 * nothing.
 */
export function VoicePlayback({ uri, durationMs }: { uri: string; durationMs: number | null }) {
  const { t } = useTranslation();
  const format = useDigits();
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  const playing = status.playing;
  const position = Math.round((status.currentTime ?? 0) * 1000);
  const total = durationMs ?? Math.round((status.duration ?? 0) * 1000);

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => {
          if (playing) {
            player.pause();
            return;
          }
          // Starting again from the end replays from the beginning.
          if (total > 0 && position >= total - 300) player.seekTo(0);
          player.play();
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={playing ? t('voice.pauseA11y') : t('voice.playA11y')}
        style={styles.button}
      >
        {playing ? (
          <Pause size={14} color={colors.primary} strokeWidth={2.2} />
        ) : (
          <Play size={14} color={colors.primary} strokeWidth={2.2} />
        )}
      </Pressable>
      <Text style={styles.time}>
        {total > 0 ? formatDuration(playing ? position : total, format) : t('voice.note')}
      </Text>
    </View>
  );
}

const styles = themedStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: c.tile,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  button: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
  },
  time: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
}));
