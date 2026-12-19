import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { Mic, Square, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useDigits } from '../hooks/useDigits';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { MAX_AUDIO_MS, formatDuration, removeAudioFile } from '../utils/audio';
import { tapFeedback } from '../utils/haptics';
import { VoicePlayback } from './VoicePlayback';
import { useTranslation } from '../i18n/useTranslation';

interface VoiceNoteProps {
  uri: string | null;
  durationMs: number | null;
  /** Called with the new note, or with `null` when it is deleted. */
  onChange: (next: { uri: string | null; durationMs: number | null }) => void;
}

/**
 * One voice note on a memory: record it, listen to it, take it off.
 *
 * The recording itself is the device's; this component only asks for the
 * microphone, keeps the file's path and how long it is, and hands that to the
 * memory. A note that fails to record says so in place rather than throwing.
 */
export function VoiceNote({ uri, durationMs, onChange }: VoiceNoteProps) {
  const { t } = useTranslation();
  const format = useDigits();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    tapFeedback();
    setError(null);
    setBusy(true);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError(t('voice.micPermission'));
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      setError(t('voice.startFailed'));
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    tapFeedback();
    setBusy(true);
    try {
      const elapsed = Math.round((recorder.currentTime ?? 0) * 1000);
      await recorder.stop();
      const recorded = recorder.uri;
      if (recorded) {
        onChange({ uri: recorded, durationMs: Math.min(elapsed, MAX_AUDIO_MS) });
      } else {
        setError(t('voice.notSaved'));
      }
    } catch {
      setError(t('voice.saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  if (recorderState.isRecording) {
    return (
      <View style={styles.block}>
        <Text style={styles.label}>{t('voice.recording')}</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => void stop()}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={t('voice.stopA11y')}
            style={styles.recordButton}
          >
            <Square size={13} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.recordLabel}>{t('voice.stop')}</Text>
          </Pressable>
          <Text style={styles.elapsed}>
            {formatDuration(Math.round((recorder.currentTime ?? 0) * 1000), format)}
          </Text>
        </View>
      </View>
    );
  }

  if (uri) {
    return (
      <View style={styles.block}>
        <Text style={styles.label}>{t('voice.note')}</Text>
        <View style={styles.row}>
          <VoicePlayback uri={uri} durationMs={durationMs} />
          <Pressable
            onPress={() => {
              tapFeedback();
              void removeAudioFile(uri);
              onChange({ uri: null, durationMs: null });
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('voice.deleteA11y')}
          >
            <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{t('voice.note')}</Text>
      <View style={styles.row}>
        <Pressable
          onPress={() => void start()}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={t('voice.recordA11y')}
          style={styles.recordButton}
        >
          <Mic size={14} color={colors.white} strokeWidth={2.2} />
          <Text style={styles.recordLabel}>{busy ? t('voice.busy') : t('voice.record')}</Text>
        </Pressable>
        <Text style={styles.hint}>{t('voice.limit', { duration: formatDuration(MAX_AUDIO_MS, format) })}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  block: { gap: 8 },
  label: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    backgroundColor: c.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  recordLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 18,
    color: c.white,
    writingDirection: activeTextDirection(),
  },
  elapsed: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  error: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.danger,
    writingDirection: activeTextDirection(),
  },
}));
