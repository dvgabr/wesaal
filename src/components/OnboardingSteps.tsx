import {Text, View} from 'react-native';

import { RELATIONSHIPS } from '../data/relationships';
import type { StringKey } from '../i18n/strings';
import { useTranslation } from '../i18n/useTranslation';
import {themedStyles, fonts, activeTextDirection, activeTextAlign} from '../theme';
import type { Gender } from '../utils/text';
import { DateField } from './DateField';
import { Dropdown } from './Dropdown';
import { Field } from './Field';
import { SegmentedControl } from './SegmentedControl';

const GENDER_SEGMENTS: { key: Gender; label: StringKey }[] = [
  { key: 'male', label: 'onboarding.male' },
  { key: 'female', label: 'onboarding.female' },
];

export function StepProgress({
  current,
  total = 2,
  onDark = false,
}: {
  current: number;
  total?: number;
  /** Set when the bars sit on a colour block and have to read light. */
  onDark?: boolean;
}) {
  return (
    <View style={styles.progress}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={`step-${index}`}
          style={[
            styles.progressBar,
            onDark && styles.progressBarOnDark,
            index < current && styles.progressBarActive,
          ]}
        />
      ))}
    </View>
  );
}

interface UserStepProps {
  name: string;
  gender: Gender;
  onNameChange: (value: string) => void;
  onGenderChange: (value: Gender) => void;
}

export function UserStep({ name, gender, onNameChange, onGenderChange }: UserStepProps) {
  const { t } = useTranslation();
  const segments = GENDER_SEGMENTS.map((item) => ({ key: item.key, label: t(item.label) }));
  return (
    <View style={styles.step}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>{t('onboarding.userTitle')}</Text>
        <Text style={styles.stepHint}>{t('onboarding.userHint')}</Text>
      </View>

      <Field
        label={t('onboarding.nameLabel')}
        value={name}
        onChangeText={onNameChange}
        placeholder={t('onboarding.namePlaceholder')}
        maxLength={30}
      />

      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>{t('onboarding.genderLabel')}</Text>
        <SegmentedControl
          segments={segments}
          value={gender}
          onChange={onGenderChange}
          accessibilityLabel={t('onboarding.formLabel')}
        />
        <Text style={styles.fieldHelper}>{t('onboarding.genderHint')}</Text>
      </View>
    </View>
  );
}

interface DeceasedStepProps {
  name: string;
  relationship: string;
  gender: Gender;
  dateOfDeath: string;
  onNameChange: (value: string) => void;
  onRelationshipChange: (value: string) => void;
  onGenderChange: (value: Gender) => void;
  onDateChange: (value: string) => void;
}

export function DeceasedStep({
  name,
  relationship,
  gender,
  dateOfDeath,
  onNameChange,
  onRelationshipChange,
  onGenderChange,
  onDateChange,
}: DeceasedStepProps) {
  const { t, language } = useTranslation();
  const segments = GENDER_SEGMENTS.map((item) => ({ key: item.key, label: t(item.label) }));
  // The stored value is the Arabic label, because the rest of the app keys
  // gender and pronouns off it; only what the list shows follows the language.
  const relationshipOptions = RELATIONSHIPS.map((item) => ({
    value: item.label,
    label: language === 'en' ? item.labelEn : item.label,
  }));
  return (
    <View style={styles.step}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>{t('onboarding.deceasedTitle')}</Text>
        <Text style={styles.stepHint}>{t('onboarding.deceasedHint')}</Text>
      </View>

      <Field
        label={t('onboarding.deceasedNameLabel')}
        value={name}
        onChangeText={onNameChange}
        placeholder={t('onboarding.deceasedNamePlaceholder')}
        maxLength={30}
      />

      <Dropdown
        label={t('onboarding.relationshipLabel')}
        accessibilityLabel={t('onboarding.relationshipLabel')}
        value={relationship}
        options={relationshipOptions}
        onChange={onRelationshipChange}
      />

      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>{t('onboarding.formLabel')}</Text>
        <SegmentedControl segments={segments} value={gender} onChange={onGenderChange} />
        <Text style={styles.fieldHelper}>
          {gender === 'female' ? t('onboarding.femaleForm') : t('onboarding.maleForm')}
        </Text>
      </View>

      <DateField
        label={t('onboarding.deathDateLabel')}
        value={dateOfDeath}
        onChange={onDateChange}
        maximumDate={new Date()}
      />
    </View>
  );
}

const styles = themedStyles((c) => ({
  progress: {
    flexDirection: 'row',
    gap: 6,
  },
  progressBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: c.border,
  },
  progressBarActive: {
    backgroundColor: c.accent,
  },
  progressBarOnDark: {
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  step: {
    gap: 20,
  },
  stepHeader: {
    gap: 8,
  },
  stepTitle: {
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 38,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  stepHint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 23,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  fieldBlock: {
    gap: 8,
  },
  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  fieldHelper: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 19,
    color: c.textMuted,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
}));
