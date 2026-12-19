import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import { useTranslation } from '../../i18n/useTranslation';

/** Top bar of the settings screen: back, title, and the autosave note. */
export function SettingsHeader() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <View style={styles.header}>
      <View style={styles.titleBlock}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backRow}
          accessibilityRole="button"
          accessibilityLabel={t('settings.back')}
          hitSlop={8}
        >
          <ArrowRight size={18} color={colors.text} strokeWidth={2} />
          <Text style={styles.backLabel}>{t('settings.title')}</Text>
        </Pressable>
        <Text style={styles.subtitle}>{t('settings.subtitle')}</Text>
      </View>

      <View style={styles.savedPill}>
        <Check size={11} color={colors.primary} strokeWidth={2.4} />
        <Text style={styles.savedHint}>{t('settings.autosaved')}</Text>
      </View>
    </View>
  );
}

const styles = themedStyles((c) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 10,
  },
  titleBlock: { flex: 1, gap: 2 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  subtitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 4,
  },
  savedHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
}));
