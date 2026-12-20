import { Text, View } from 'react-native';

import { Card } from '../src/components/Card';
import { SettingsPage } from '../src/components/SettingsPage';
import { DEDICATION } from '../src/data/contacts';
import { useTranslation } from '../src/i18n/useTranslation';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection, activeTextAlign} from '../src/theme';

/**
 * من نحن — why the app exists, in the words of the person who built it for
 * someone, followed by what it actually does.
 */
export default function AboutScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const { t } = useTranslation();

  return (
    <SettingsPage title={t('aboutPage.title')} subtitle={t('aboutPage.subtitle')}>
      <Card style={styles.dedicationCard}>
        <Text style={styles.dedicationLabel}>{t('aboutPage.dedicationLabel')}</Text>
        <View style={styles.rule} />
        <Text style={styles.dedication}>{DEDICATION}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('aboutPage.whatTitle')}</Text>
        <Text style={styles.body}>{t('aboutPage.whatBodyOne')}</Text>
        <Text style={styles.body}>{t('aboutPage.whatBodyTwo')}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('aboutPage.promiseTitle')}</Text>
        <Text style={styles.bullet}>{t('aboutPage.promiseOne')}</Text>
        <Text style={styles.bullet}>{t('aboutPage.promiseTwo')}</Text>
        <Text style={styles.bullet}>{t('aboutPage.promiseThree')}</Text>
        <Text style={styles.bullet}>{t('aboutPage.promiseFour')}</Text>
      </Card>

      <Text style={styles.footer}>{t('aboutPage.footer')}</Text>
    </SettingsPage>
  );
}

const styles = themedStyles((c) => ({
  dedicationCard: { gap: 10 },
  dedicationLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.accentText,
    writingDirection: activeTextDirection(),
  },
  rule: { height: 1, backgroundColor: c.accent, opacity: 0.5, width: 46, alignSelf: 'flex-end' },
  dedication: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.duaBold,
    fontSize: 19,
    lineHeight: 34,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  section: { gap: 8 },
  title: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  body: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 24,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  bullet: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 24,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  footer: {
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
    marginTop: 4,
  },
}));
