import { UserRound } from 'lucide-react-native';

import { Text, View } from 'react-native';

import { useMemorialStore } from '../../store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection} from '../../theme';
import type { Gender } from '../../utils/text';
import { Field } from '../Field';
import { SegmentedControl } from '../SegmentedControl';
import { SettingsSection } from './SettingsUI';

const GENDER_SEGMENTS: { key: Gender; label: string }[] = [
  { key: 'male', label: 'ذكر' },
  { key: 'female', label: 'أنثى' },
];

export function ProfileSection() {
  const user = useMemorialStore((state) => state.user);
  const updateUser = useMemorialStore((state) => state.updateUser);

  return (
    <SettingsSection
      icon={UserRound}
      title="بياناتي"
      hint="الاسم والصيغة التي تظهر في الترحيب والتذكيرات."
    >
      <Field
        label="اسمك"
        value={user?.name ?? ''}
        onChangeText={(name) => updateUser({ name })}
        placeholder="اسمك"
        maxLength={30}
      />
      <View style={styles.block}>
        <Text style={styles.blockLabel}>جنسك</Text>
        <SegmentedControl
          segments={GENDER_SEGMENTS}
          value={user?.gender ?? 'male'}
          onChange={(gender) => updateUser({ gender })}
          accessibilityLabel="جنسك"
        />
        <Text style={styles.blockHint}>
          يُستخدم لتحديد الصيغة المناسبة في الأدعية والتذكيرات.
        </Text>
      </View>
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  block: { gap: 8 },
  blockLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  blockHint: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
}));
