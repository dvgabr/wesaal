import {Text, View} from 'react-native';

import { RELATIONSHIPS } from '../data/relationships';
import {themedStyles, fonts, activeTextDirection, activeTextAlign} from '../theme';
import type { Gender } from '../utils/text';
import { DateField } from './DateField';
import { Dropdown } from './Dropdown';
import { Field } from './Field';
import { SegmentedControl } from './SegmentedControl';

const GENDER_SEGMENTS: { key: Gender; label: string }[] = [
  { key: 'male', label: 'ذكر' },
  { key: 'female', label: 'أنثى' },
];

export function StepProgress({ current, total = 2 }: { current: number; total?: number }) {
  return (
    <View style={styles.progress}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={`step-${index}`}
          style={[styles.progressBar, index < current && styles.progressBarActive]}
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
  return (
    <View style={styles.step}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>لنتعرّف عليك</Text>
        <Text style={styles.stepHint}>اسمك يظهر في الترحيب وفي تذكيرات لطيفة.</Text>
      </View>

      <Field
        label="اسمك"
        value={name}
        onChangeText={onNameChange}
        placeholder="مثال: أحمد"
        maxLength={30}
      />

      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>جنسك</Text>
        <SegmentedControl
          segments={GENDER_SEGMENTS}
          value={gender}
          onChange={onGenderChange}
          accessibilityLabel="الصيغة المناسبة"
        />
        <Text style={styles.fieldHelper}>
          يساعدنا في صياغة الأدعية والتذكيرات بصيغة المخاطَب الصحيحة.
        </Text>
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
  return (
    <View style={styles.step}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>من تحب أن تدعو له؟</Text>
        <Text style={styles.stepHint}>
          كل دعاء في التطبيق سيُصاغ بصيغة تناسبه، وستبدأ منه رحلة الدعاء.
        </Text>
      </View>

      <Field
        label="الاسم الذي تحب أن تراه"
        value={name}
        onChangeText={onNameChange}
        placeholder="مثال: أبي، جدتي، محمد"
        maxLength={30}
      />

      <Dropdown
        label="صلة القرابة"
        accessibilityLabel="صلة القرابة"
        value={relationship}
        options={RELATIONSHIPS.map((item) => ({ value: item.label, label: item.label }))}
        onChange={onRelationshipChange}
      />

      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>الصيغة المناسبة</Text>
        <SegmentedControl segments={GENDER_SEGMENTS} value={gender} onChange={onGenderChange} />
        <Text style={styles.fieldHelper}>
          {gender === 'female'
            ? 'ستُصاغ الأدعية بصيغة المؤنث: لها، وارحمها.'
            : 'ستُصاغ الأدعية بصيغة المذكر: له، وارحمه.'}
        </Text>
      </View>

      <DateField
        label="تاريخ الوفاة"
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
