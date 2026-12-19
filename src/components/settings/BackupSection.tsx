import { useRouter } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { useMemorialStore } from '../../store/useMemorialStore';
import { colors, fonts, themedStyles, activeTextDirection} from '../../theme';
import { BACKUP_CADENCES, isBackupDue } from '../../utils/backupSchedule';
import { backupAgeLabel, backupNudgeLine } from '../../utils/photoBackup';
import { PressableScale } from '../PressableScale';
import { PrimaryButton } from '../PrimaryButton';
import { SettingsSection } from './SettingsUI';

const FACTS = ['ملف واحد', 'كلمة مرور خاصة', 'مع الصور'];

export function BackupSection() {
  const router = useRouter();
  const lastBackupAt = useMemorialStore((state) => state.lastBackupAt);
  const notifications = useMemorialStore((state) => state.notifications);
  const setNotifications = useMemorialStore((state) => state.setNotifications);
  const cadence = notifications.backupReminder.everyDays;
  // Due on the user's own cadence, not a fixed month.
  const nudge = notifications.backupReminder.enabled && isBackupDue(new Date(), lastBackupAt, cadence);

  return (
    <SettingsSection
      icon={ShieldCheck}
      title="النسخ الاحتياطي"
      hint="نسخة مشفّرة بكلمة مرور تحمل سجلاتك وذكرياتك ورسائلك."
      status="مشفّر"
    >
      <View style={styles.facts}>
        {FACTS.map((fact) => (
          <View key={fact} style={styles.fact}>
            <Text style={styles.factLabel}>{fact}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.age, nudge && styles.ageNudge]}>
        {nudge ? backupNudgeLine(lastBackupAt) : backupAgeLabel(lastBackupAt)}
      </Text>

      <View style={styles.cadenceBlock}>
        <Text style={styles.cadenceLabel}>فكّرني كل قد إيه؟</Text>
        <View style={styles.cadenceChips}>
          {BACKUP_CADENCES.map((option) => {
            const active = notifications.backupReminder.enabled && cadence === option.days;
            return (
              <PressableScale
                key={option.days}
                onPress={() =>
                  setNotifications({ backupReminder: { enabled: true, everyDays: option.days } })
                }
                haptic
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.label}
                style={[styles.cadenceChip, active && styles.cadenceChipActive]}
              >
                <Text style={[styles.cadenceChipText, active && styles.cadenceChipTextActive]}>
                  {option.label}
                </Text>
              </PressableScale>
            );
          })}
          <PressableScale
            onPress={() =>
              setNotifications({ backupReminder: { ...notifications.backupReminder, enabled: false } })
            }
            haptic
            accessibilityRole="button"
            accessibilityState={{ selected: !notifications.backupReminder.enabled }}
            accessibilityLabel="من غير تذكير"
            style={[styles.cadenceChip, !notifications.backupReminder.enabled && styles.cadenceChipActive]}
          >
            <Text
              style={[
                styles.cadenceChipText,
                !notifications.backupReminder.enabled && styles.cadenceChipTextActive,
              ]}
            >
              من غير تذكير
            </Text>
          </PressableScale>
        </View>
      </View>

      <PrimaryButton
        label="إدارة النسخة الاحتياطية"
        variant="quiet"
        onPress={() => router.push('/backup')}
        icon={<ShieldCheck size={16} color={colors.primary} strokeWidth={1.9} />}
      />
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  cadenceBlock: { gap: 8, paddingTop: 2 },
  cadenceLabel: { fontSize: 13, color: c.textSecondary, textAlign: 'right' },
  cadenceChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cadenceChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  cadenceChipActive: { backgroundColor: c.primary, borderColor: c.primary },
  cadenceChipText: { fontSize: 13, color: c.textSecondary },
  cadenceChipTextActive: { color: c.white },
  age: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  ageNudge: { color: c.warning },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    borderRadius: 999,
    backgroundColor: c.tile,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  factLabel: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 17,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
}));
