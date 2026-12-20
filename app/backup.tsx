import { getRandomBytes } from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Info,
  KeyRound,
  Lock,
  ShieldCheck,
  Upload,
} from 'lucide-react-native';
import { useState } from 'react';
import {Alert, Platform, Pressable, ScrollView, Text, TextInput, View, type TextStyle} from 'react-native';

import { Card } from '../src/components/Card';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { Screen } from '../src/components/Screen';
import { useTranslation } from '../src/i18n/useTranslation';
import { useMemorialStore } from '../src/store/useMemorialStore';
import {themedStyles, colors, fonts, radii, activeTextDirection, activeTextAlign} from '../src/theme';
import { BackupError, decryptBackup, encryptBackup } from '../src/utils/backupCrypto';
import { partialFileName } from '../src/utils/backupName';
import { validateBackupPayload } from '../src/utils/backupSchema';
import { backupAgeLabel, backupNudgeLine, needsBackupNudge } from '../src/utils/photoBackup';

type Status = { tone: 'ok' | 'error'; message: string } | null;

interface PasswordInputProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}

function PasswordInput({ value, onChangeText, placeholder }: PasswordInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      secureTextEntry
      textAlign={activeTextAlign()}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.input,
        focused && styles.inputFocused,
        Platform.OS === 'web' ? styles.webInput : null,
      ]}
    />
  );
}

const randomBytes = (length: number) => getRandomBytes(length);

export default function BackupScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const router = useRouter();
  const { t, language, dir } = useTranslation();
  const exportPayload = useMemorialStore((state) => state.exportPayload);
  const restoreFromBackup = useMemorialStore((state) => state.restoreFromBackup);
  const lastBackupAt = useMemorialStore((state) => state.lastBackupAt);
  const markBackupDone = useMemorialStore((state) => state.markBackupDone);

  const ageLabel = backupAgeLabel(lastBackupAt, new Date(), language);
  const nudge = needsBackupNudge(lastBackupAt);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [restorePassword, setRestorePassword] = useState('');
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  const passwordProblem =
    password.length === 0
      ? null
      : password.trim().length < 8
        ? t('backup.passwordShort')
        : confirm.length > 0 && password !== confirm
          ? t('backup.passwordMismatch')
          : null;

  const canExport = password.trim().length >= 8 && password === confirm && !busy;

  const handleExport = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const payload = await exportPayload();
      const sealed = encryptBackup(payload, password, randomBytes, language);
      const photoCount = payload.state.photos?.length ?? 0;
      const filename = `dhikra-backup-${new Date().toISOString().slice(0, 10)}.dhikra.json`;

      if (Platform.OS === 'web') {
        const blob = new Blob([sealed], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        URL.revokeObjectURL(url);
        setStatus({
          tone: 'ok',
          message:
            photoCount > 0
              ? t('backup.exportedWebPhotos', { count: photoCount })
              : t('backup.exportedWeb'),
        });
      } else {
        // Written to a `.part` name and only renamed once the whole file is on
        // disk, so an interrupted export can never leave a truncated backup
        // that looks like a complete one. The partial file is removed on any
        // failure, including the one that stopped the write.
        const directory = FileSystem.cacheDirectory ?? '';
        const partialUri = `${directory}${partialFileName(filename)}`;
        const uri = `${directory}${filename}`;
        try {
          await FileSystem.writeAsStringAsync(partialUri, sealed);
          await FileSystem.deleteAsync(uri, { idempotent: true });
          await FileSystem.moveAsync({ from: partialUri, to: uri });
        } catch (error) {
          await FileSystem.deleteAsync(partialUri, { idempotent: true }).catch(() => undefined);
          throw error;
        }
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/json',
            dialogTitle: t('backup.shareTitle'),
          });
        }
        setStatus({
          tone: 'ok',
          message:
            photoCount > 0
              ? t('backup.exportedPhotos', { count: photoCount })
              : t('backup.exported'),
        });
      }
      // Recorded only once the file is actually in the user's hands.
      markBackupDone();
    } catch (error) {
      setStatus({
        tone: 'error',
        message:
          error instanceof BackupError
            ? error.message
            : t('backup.exportFailed'),
      });
    } finally {
      setBusy(false);
    }
  };

  /**
   * Nothing is written until the file has decrypted, validated, and the user
   * has explicitly agreed to replace what is on the device. Cancelling leaves
   * the current data exactly as it was.
   */
  const restoreFromText = (text: string) => {
    let payload: unknown;
    try {
      payload = decryptBackup(text, restorePassword, language);
    } catch (error) {
      setStatus({
        tone: 'error',
        message:
          error instanceof BackupError
            ? error.message
            : t('backup.readFailed'),
      });
      return;
    }

    const preview = validateBackupPayload(payload, language);
    if (!preview.ok) {
      setStatus({ tone: 'error', message: preview.errors.join(' · ') });
      return;
    }

    const incoming = preview.value.state.memorials.length;
    const current = useMemorialStore.getState().memorials.length;
    const question = t('backup.confirmQuestion', { current, incoming });

    const apply = async () => {
      const result = await restoreFromBackup(payload);
      if (result.ok) {
        setStatus({ tone: 'ok', message: t('backup.restored') });
        setRestorePassword('');
      } else {
        setStatus({ tone: 'error', message: result.errors.join(' · ') });
      }
    };

    if (Platform.OS === 'web') {
      const agreed = typeof window === 'undefined' ? false : window.confirm(question);
      if (agreed) void apply();
      else setStatus({ tone: 'ok', message: t('backup.cancelled') });
      return;
    }

    Alert.alert(t('backup.confirmTitle'), question, [
      {
        text: t('backup.cancel'),
        style: 'cancel',
        onPress: () => setStatus({ tone: 'ok', message: t('backup.cancelled') }),
      },
      { text: t('backup.restore'), style: 'destructive', onPress: () => void apply() },
    ]);
  };

  const handleRestore = async () => {
    setStatus(null);
    if (restorePassword.trim().length === 0) {
      setStatus({ tone: 'error', message: t('backup.enterPassword') });
      return;
    }
    setBusy(true);
    try {
      if (Platform.OS === 'web') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) {
            setBusy(false);
            return;
          }
          restoreFromText(await file.text());
          setBusy(false);
        };
        input.click();
        return;
      }

      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain'],
        copyToCacheDirectory: true,
      });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) {
        setBusy(false);
        return;
      }
      restoreFromText(await FileSystem.readAsStringAsync(asset.uri));
    } catch {
      setStatus({ tone: 'error', message: t('backup.openFailed') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backRow}
          accessibilityRole="button"
          accessibilityLabel={t('settings.back')}
        >
          {dir === 'ltr' ? (
            <ArrowLeft size={18} color={colors.text} strokeWidth={2} />
          ) : (
            <ArrowRight size={18} color={colors.text} strokeWidth={2} />
          )}
          <Text style={styles.backLabel}>{t('backup.title')}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.section}>
          <View style={styles.titleRow}>
            <Info size={18} color={colors.primary} strokeWidth={1.8} />
            <Text style={styles.sectionTitle}>{ageLabel}</Text>
          </View>
          {nudge ? (
            <Text style={styles.body}>{backupNudgeLine(lastBackupAt, new Date(), language)}</Text>
          ) : (
            <Text style={styles.body}>{t('backup.upToDate')}</Text>
          )}
        </Card>

        <Card style={styles.section}>
          <View style={styles.titleRow}>
            <ShieldCheck size={18} color={colors.primary} strokeWidth={1.8} />
            <Text style={styles.sectionTitle}>{t('backup.encryptedTitle')}</Text>
          </View>
          <Text style={styles.body}>{t('backup.encryptedBody')}</Text>
          <View style={styles.noteRow}>
            <Lock size={14} color={colors.textMuted} strokeWidth={1.8} />
            <Text style={styles.note}>{t('backup.lockNote')}</Text>
          </View>
          <View style={styles.warning}>
            <KeyRound size={14} color={colors.warning} strokeWidth={2} />
            <Text style={styles.noteStrong}>
              {Platform.OS === 'web' ? t('backup.photosWeb') : t('backup.photosNative')}
            </Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{t('backup.exportTitle')}</Text>
          <PasswordInput
            value={password}
            onChangeText={setPassword}
            placeholder={t('backup.passwordPlaceholder')}
          />
          <PasswordInput
            value={confirm}
            onChangeText={setConfirm}
            placeholder={t('backup.confirmPlaceholder')}
          />
          {passwordProblem ? <Text style={styles.error}>{passwordProblem}</Text> : null}
          <PrimaryButton
            label={t('backup.exportButton')}
            onPress={() => void handleExport()}
            disabled={!canExport}
            loading={busy}
            icon={<Download size={16} color={colors.onPrimary} strokeWidth={1.9} />}
          />
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{t('backup.restoreTitle')}</Text>
          <Text style={styles.body}>{t('backup.restoreBody')}</Text>
          <PasswordInput
            value={restorePassword}
            onChangeText={setRestorePassword}
            placeholder={t('backup.restorePlaceholder')}
          />
          <PrimaryButton
            label={t('backup.restoreButton')}
            variant="quiet"
            onPress={() => void handleRestore()}
            disabled={busy}
            icon={<Upload size={16} color={colors.primary} strokeWidth={1.9} />}
          />
        </Card>

        {status ? (
          <View
            style={[styles.status, status.tone === 'error' ? styles.statusError : styles.statusOk]}
          >
            <Text
              style={[
                styles.statusText,
                status.tone === 'error' ? styles.statusErrorText : styles.statusOkText,
              ]}
            >
              {status.message}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  header: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  content: { paddingHorizontal: 20, paddingBottom: 30, gap: 12 },
  section: { gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
    flex: 1,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 23,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  note: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: c.warningSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  noteStrong: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.warning,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  webInput: {
    // The browser ring is replaced by our own accent border on focus, so the
    // indicator stays visible and matches the rest of the app.
    outlineStyle: 'none',
  } as unknown as TextStyle,
  inputFocused: {
    borderWidth: 2,
    borderColor: c.accent,
    backgroundColor: c.surface,
  },
  input: {
    textAlign: activeTextAlign(),
    minHeight: 50,
    borderRadius: radii.md,
    backgroundColor: c.tile,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.danger,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  status: { borderRadius: 14, padding: 14 },
  statusOk: { backgroundColor: c.primaryFaint },
  statusError: { backgroundColor: '#F7E9E4' },
  statusText: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 22,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  statusOkText: { color: c.primary },
  statusErrorText: { color: c.danger },
}));
