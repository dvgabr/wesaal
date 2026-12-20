import { Text } from 'react-native';

import { Card } from '../src/components/Card';
import { SettingsPage } from '../src/components/SettingsPage';
import { useTranslation } from '../src/i18n/useTranslation';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection, activeTextAlign} from '../src/theme';

/**
 * الخصوصية — written from what this app actually does, not from a template.
 * Every claim here can be checked against the code: there is no account, no
 * server, no analytics library, and the only file that ever leaves the phone is
 * one the user makes themselves and encrypts.
 *
 * The words live in the two language tables, so the screen says the same thing
 * in English as it does in Arabic.
 */
export default function PrivacyScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const { t } = useTranslation();

  return (
    <SettingsPage title={t('privacy.title')} subtitle={t('privacy.subtitle')}>
      <Card style={styles.section}>
        <Text style={styles.title}>{t('privacy.deviceTitle')}</Text>
        <Text style={styles.body}>{t('privacy.deviceBody')}</Text>
        <Text style={styles.body}>{t('privacy.deviceBodyTwo')}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('privacy.backupTitle')}</Text>
        <Text style={styles.body}>{t('privacy.backupCrypto')}</Text>
        <Text style={styles.body}>{t('privacy.backupPhotos')}</Text>
        <Text style={styles.body}>{t('privacy.backupWhere')}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('privacy.permsTitle')}</Text>
        <Text style={styles.bullet}>{t('privacy.permNotifications')}</Text>
        <Text style={styles.bullet}>{t('privacy.permPhotos')}</Text>
        <Text style={styles.bullet}>{t('privacy.permBiometrics')}</Text>
        <Text style={styles.body}>{t('privacy.permsFooter')}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('privacy.lockTitle')}</Text>
        <Text style={styles.body}>{t('privacy.lockBody')}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('privacy.deleteTitle')}</Text>
        <Text style={styles.body}>{t('privacy.deleteBody')}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>{t('privacy.trackingTitle')}</Text>
        <Text style={styles.body}>{t('privacy.trackingBody')}</Text>
      </Card>
    </SettingsPage>
  );
}

const styles = themedStyles((c) => ({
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
}));
