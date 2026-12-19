import { UserRound } from 'lucide-react-native';

import { Text, View } from 'react-native';

import { useMemorialStore } from '../../store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import type { Gender } from '../../utils/text';
import { Field } from '../Field';
import { SegmentedControl } from '../SegmentedControl';
import { SettingsSection } from './SettingsUI';
import { useTranslation } from '../../i18n/useTranslation';

export function ProfileSection() {
  const user = useMemorialStore((state) => state.user);
  const updateUser = useMemorialStore((state) => state.updateUser);
  const { t } = useTranslation();
  const GENDER_SEGMENTS: { key: Gender; label: string }[] = [
    { key: 'male', label: t('profile.male') },
    { key: 'female', label: t('profile.female') },
  ];

  return (
    <SettingsSection
      icon={UserRound}
      title={t('profile.sectionTitle')}
      hint={t('profile.sectionHint')}
    >
      <Field
        label={t('profile.nameLabel')}
        value={user?.name ?? ''}
        onChangeText={(name) => updateUser({ name })}
        placeholder={t('profile.nameLabel')}
        maxLength={30}
      />
      <View style={styles.block}>
        <Text style={styles.blockLabel}>{t('profile.genderLabel')}</Text>
        <SegmentedControl
          segments={GENDER_SEGMENTS}
          value={user?.gender ?? 'male'}
          onChange={(gender) => updateUser({ gender })}
          accessibilityLabel={t('profile.genderLabel')}
        />
        <Text style={styles.blockHint}>
          {t('profile.genderHint')}
        </Text>
      </View>
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  block: { gap: 8 },
  blockLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  blockHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
}));
