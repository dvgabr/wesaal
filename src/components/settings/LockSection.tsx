import { Info, Lock, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';

import { useMemorialStore } from '../../store/useMemorialStore';
import { biometricCapability, confirmScreenUnlock } from '../../utils/biometrics';
import { SettingsNote, SettingsSection, SettingsSwitchRow, type SettingsTone } from './SettingsUI';

interface LockNote {
  text: string;
  tone: SettingsTone;
}

export function LockSection() {
  const biometrics = useMemorialStore((state) => state.biometrics);
  const setBiometrics = useMemorialStore((state) => state.setBiometrics);
  const [lockNote, setLockNote] = useState<LockNote | null>(null);

  const handleToggle = async (next: boolean) => {
    setLockNote(null);
    if (!next) {
      setBiometrics({ enabled: false });
      setLockNote({ text: 'تم إيقاف القفل.', tone: 'neutral' });
      return;
    }
    const capability = await biometricCapability();
    if (!capability.available) {
      setBiometrics({ enabled: false, unavailable: true });
      setLockNote({
        text: 'لم يُفعَّل القفل: لا توجد بصمة مسجّلة على هذا الجهاز.',
        tone: 'danger',
      });
      return;
    }
    const confirmed = await confirmScreenUnlock();
    if (!confirmed) {
      setBiometrics({ enabled: false, unavailable: false });
      setLockNote({ text: 'لم يُفعَّل القفل لأن التحقق لم يكتمل.', tone: 'danger' });
      return;
    }
    setBiometrics({ enabled: true, unavailable: false });
    setLockNote({
      text: 'القفل مفعّل. ستُطلب البصمة عند فتح الذكريات والرسائل.',
      tone: 'ok',
    });
  };

  return (
    <SettingsSection
      icon={Lock}
      title="قفل الشاشة"
      hint="حماية إضافية لشاشة الذكريات والرسائل على هذا الجهاز."
      status={biometrics.enabled ? 'مفعّل' : 'غير مفعّل'}
      statusTone={biometrics.enabled ? 'primary' : 'muted'}
    >
      <SettingsSwitchRow
        title="قفل الشاشة ببصمة الجهاز"
        hint="يحمي شاشة الذكريات والرسائل عند فتحها على هذا الجهاز. لا يشفّر النسخة الاحتياطية، فلها كلمة مرور خاصة بها."
        value={biometrics.enabled}
        onValueChange={(next) => void handleToggle(next)}
        accessibilityLabel="قفل الشاشة ببصمة الجهاز"
      />

      {biometrics.unavailable ? (
        <SettingsNote
          icon={Info}
          text="البصمة غير متاحة على هذا الجهاز، أو لم تُسجَّل عليه بعد. يبقى القفل مفتوحًا حتى تتوفر."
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
