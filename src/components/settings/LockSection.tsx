import { Info, Lock, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';

import { useMemorialStore } from '../../store/useMemorialStore';
import { biometricCapability, confirmScreenUnlock } from '../../utils/biometrics';
import { SettingsNote, SettingsSection, SettingsSwitchRow, type SettingsTone } from './SettingsUI';
import { useTranslation } from '../../i18n/useTranslation';

interface LockNote {
  text: string;
  tone: SettingsTone;
}

export function LockSection() {
  const { t } = useTranslation();
  const biometrics = useMemorialStore((state) => state.biometrics);
  const setBiometrics = useMemorialStore((state) => state.setBiometrics);
  const [lockNote, setLockNote] = useState<LockNote | null>(null);

  const handleToggle = async (next: boolean) => {
    setLockNote(null);
    if (!next) {
      setBiometrics({ enabled: false });
      setLockNote({ text: t('lock.off'), tone: 'neutral' });
      return;
    }
    const capability = await biometricCapability();
    if (!capability.available) {
      setBiometrics({ enabled: false, unavailable: true });
      setLockNote({
        text: t('lock.noFingerprint'),
        tone: 'danger',
      });
      return;
    }
    const confirmed = await confirmScreenUnlock();
    if (!confirmed) {
      setBiometrics({ enabled: false, unavailable: false });
      setLockNote({ text: t('lock.failed'), tone: 'danger' });
      return;
    }
    setBiometrics({ enabled: true, unavailable: false });
    setLockNote({
      text: t('lock.on'),
      tone: 'ok',
    });
  };

  return (
    <SettingsSection
      icon={Lock}
      title={t('lock.title')}
      hint={t('lock.hint')}
      status={biometrics.enabled ? t('lock.statusOn') : t('lock.statusOff')}
      statusTone={biometrics.enabled ? 'primary' : 'muted'}
    >
      <SettingsSwitchRow
        title={t('lock.rowTitle')}
        hint={t('lock.rowHint')}
        value={biometrics.enabled}
        onValueChange={(next) => void handleToggle(next)}
        accessibilityLabel={t('lock.rowTitle')}
      />

      {biometrics.unavailable ? (
        <SettingsNote
          icon={Info}
          text={t('lock.unavailable')}
        />
      ) : null}

      {lockNote ? (
        <SettingsNote
          icon={lockNote.tone === 'ok' ? ShieldCheck : Info}
          text={lockNote.text}
          tone={lockNote.tone}
        />
      ) : null}
    </SettingsSection>
  );
}
