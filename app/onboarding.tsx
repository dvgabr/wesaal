import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';

import { DeceasedStep, StepProgress, UserStep } from '../src/components/OnboardingSteps';
import { Ornament } from '../src/components/Ornament';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { Screen } from '../src/components/Screen';
import { genderForRelationship } from '../src/data/relationships';
import { useMemorialStore } from '../src/store/useMemorialStore';
import {themedStyles, colors, fonts, activeTextDirection, activeTextAlign} from '../src/theme';
import type { Gender } from '../src/utils/text';

export default function OnboardingScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const completeOnboarding = useMemorialStore((state) => state.completeOnboarding);

  const [step, setStep] = useState(0);
  const [userName, setUserName] = useState('');
  const [userGender, setUserGender] = useState<Gender>('male');

  const [deceasedName, setDeceasedName] = useState('');
  const [relationship, setRelationship] = useState('أب');
  const [deceasedGender, setDeceasedGender] = useState<Gender>('male');
  const [dateOfDeath, setDateOfDeath] = useState('');

  const handleRelationship = (label: string) => {
    setRelationship(label);
    const implied = genderForRelationship(label);
    if (implied) setDeceasedGender(implied);
  };

  const canContinue =
    step === 0
      ? userName.trim().length > 0
      : deceasedName.trim().length > 0 && Boolean(dateOfDeath);

  const handleNext = () => {
    if (!canContinue) return;
    if (step === 0) {
      setStep(1);
      return;
    }
    completeOnboarding({
      user: { name: userName.trim(), gender: userGender },
      memorial: {
        name: deceasedName.trim(),
        relationship,
        gender: deceasedGender,
        dateOfDeath,
      },
    });
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topRow}>
          <Text style={styles.brand}>وصال</Text>
          {step > 0 ? (
            <Pressable
              onPress={() => setStep(0)}
              style={styles.backRow}
              accessibilityRole="button"
              accessibilityLabel="رجوع"
            >
              <ChevronRight size={16} color={colors.textSecondary} strokeWidth={2} />
              <Text style={styles.backLabel}>رجوع</Text>
            </Pressable>
          ) : null}
        </View>

        <StepProgress current={step + 1} />

        {step === 0 ? (
          <UserStep
            name={userName}
            gender={userGender}
            onNameChange={setUserName}
            onGenderChange={setUserGender}
          />
        ) : (
          <DeceasedStep
            name={deceasedName}
            relationship={relationship}
            gender={deceasedGender}
            dateOfDeath={dateOfDeath}
            onNameChange={setDeceasedName}
            onRelationshipChange={handleRelationship}
            onGenderChange={setDeceasedGender}
            onDateChange={setDateOfDeath}
          />
        )}

        <View style={styles.quoteBlock}>
          <Ornament width={34} />
          <Text style={styles.quote}>الدعاء هديةٌ لا تنقطع لمن رحل.</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={step === 0 ? 'التالي' : 'ابدأ رحلة الدعاء'}
          onPress={handleNext}
          disabled={!canContinue}
        />
        <Text style={styles.privacy}>بياناتك تبقى على جهازك، ولا تُرسل إلى أي مكان.</Text>
      </View>
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  content: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 22,
    flexGrow: 1,
  },
  quoteBlock: {
    marginTop: 'auto',
    alignItems: 'center',
    gap: 10,
    paddingTop: 26,
  },
  quote: {
    fontFamily: fonts.dua,
    fontSize: 15,
    lineHeight: 26,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 30,
  },
  brand: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.duaBold,
    fontSize: 20,
    lineHeight: 30,
    color: c.accentText,
    writingDirection: activeTextDirection(),
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  footer: {
    paddingHorizontal: 22,
    paddingBottom: 22,
    paddingTop: 12,
    gap: 10,
    backgroundColor: c.background,
  },
  privacy: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
}));
