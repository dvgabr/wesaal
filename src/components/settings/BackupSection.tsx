import { useRouter } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors, fonts, themedStyles } from '../../theme';
import { PrimaryButton } from '../PrimaryButton';
import { SettingsSection } from './SettingsUI';

const FACTS = ['ملف واحد', 'كلمة مرور خاصة', 'بدون صور'];

export function BackupSection() {
  const router = useRouter();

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
    writingDirection: 'rtl',
  },
}));
