import { Languages } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { LANGUAGES, type Language } from '../../i18n/strings';
import { useTranslation } from '../../i18n/useTranslation';
import { useMemorialStore } from '../../store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection} from '../../theme';
import { PressableScale } from '../PressableScale';
import { SettingsSection } from './SettingsUI';

/**
 * «اللغة»: which language the app speaks.
 *
 * Only the app's own words change. What the user wrote — the names, the
 * memories, the notes — is stored as it was typed and is never translated, so
 * switching languages cannot rewrite anything they wrote.
 */
export function LanguageSection() {
  const language = useMemorialStore((state) => state.language);
  const setLanguage = useMemorialStore((state) => state.setLanguage);
  const { t } = useTranslation();

  return (
    <SettingsSection icon={Languages} title={t('settings.language.title')} hint={t('settings.language.hint')}>
      <View style={styles.row}>
        {LANGUAGES.map((item) => {
          const active = item.key === language;
          return (
            <PressableScale
              key={item.key}
              onPress={() => setLanguage(item.key as Language)}
              haptic
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
              style={styles.pressable}
            >
              <View style={[styles.option, active && styles.optionActive]}>
                <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                  {item.label}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  row: { flexDirection: 'row', gap: 10, paddingTop: 4 },
  pressable: { flex: 1 },
  option: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: c.surface,
  },
  optionActive: { borderColor: c.primary, backgroundColor: c.tile },
  optionLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 21,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  optionLabelActive: { color: c.primary },
}));
