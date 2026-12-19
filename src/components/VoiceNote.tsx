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
        setError('التسجيل محتاج إذن الميكروفون من إعدادات الجهاز.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      setError('تعذّر بدء التسجيل.');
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
        setError('التسجيل ما اتسجلش. جرّب تاني.');
      }
    } catch {
      setError('تعذّر حفظ التسجيل.');
    } finally {
      setBusy(false);
    }
  };

  if (recorderState.isRecording) {
    return (
      <View style={styles.block}>
        <Text style={styles.label}>جارٍ التسجيل…</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => void stop()}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="إيقاف التسجيل"
            style={styles.recordButton}
          >
            <Square size={13} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.recordLabel}>إيقاف</Text>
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
        <Text style={styles.label}>رسالة صوتية</Text>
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
            accessibilityLabel="حذف الرسالة الصوتية"
          >
            <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.block}>
      <Text style={styles.label}>رسالة صوتية</Text>
      <View style={styles.row}>
        <Pressable
          onPress={() => void start()}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="تسجيل رسالة صوتية"
          style={styles.recordButton}
        >
          <Mic size={14} color={colors.white} strokeWidth={2.2} />
          <Text style={styles.recordLabel}>{busy ? 'جارٍ…' : 'سجّل صوتك'}</Text>
        </Pressable>
        <Text style={styles.hint}>لحد {formatDuration(MAX_AUDIO_MS, format)}</Text>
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
