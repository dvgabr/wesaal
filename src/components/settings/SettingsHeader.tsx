import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fonts,
  heroColors,
  themedStyles,
  typography,
  activeTextDirection,
  activeTextAlign,
} from '../../theme';
import { useTranslation } from '../../i18n/useTranslation';
import { ScreenHero } from '../ScreenHero';

/**
 * The top of the settings screen: the way back, the title, and the autosave
 * note. On رواق it opens on the same colour block every other screen opens
 * on, with the title in Amiri, so settings reads as part of the app rather
 * than as a utility page behind it.
 */
export function SettingsHeader() {
  const { t, dir } = useTranslation();
  const router = useRouter();
  const hero = heroColors('settings');
  // The block is only there when the direction draws one; on a plain header
  // the pill has to be the page's own quiet fill instead of a white wash.
  const onBlock = hero.background !== 'transparent';

  return (
    <ScreenHero section="settings" style={styles.hero}>
      <View style={styles.row}>
        <View style={styles.titleBlock}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backRow}
            accessibilityRole="button"
            accessibilityLabel={t('settings.back')}
            hitSlop={8}
          >
            {dir === 'ltr' ? (
              <ArrowLeft size={18} color={hero.text} strokeWidth={2} />
            ) : (
              <ArrowRight size={18} color={hero.text} strokeWidth={2} />
            )}
            <Text style={[typography.screenTitle, { color: hero.text }]}>{t('settings.title')}</Text>
          </Pressable>
          <Text style={[styles.subtitle, { color: hero.soft }]}>{t('settings.subtitle')}</Text>
        </View>

        <View style={[styles.savedPill, onBlock && styles.savedPillOnBlock]}>
          <Check size={11} color={onBlock ? hero.text : colors.primary} strokeWidth={2.4} />
          <Text style={[styles.savedHint, { color: onBlock ? hero.text : colors.primary }]}>
            {t('settings.autosaved')}
          </Text>
        </View>
      </View>
    </ScreenHero>
  );
}

const styles = themedStyles((c) => ({
  // The header sits outside the padded list, so the block does not pull
  // itself outwards the way it does inside a screen's content padding.
  hero: { marginHorizontal: 0, marginTop: 0, paddingBottom: 18, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: { flex: 1, gap: 2 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subtitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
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
    marginTop: 6,
  },
  savedPillOnBlock: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderColor: 'rgba(255,255,255,0.26)',
  },
  savedHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    writingDirection: activeTextDirection(),
  },
}));
