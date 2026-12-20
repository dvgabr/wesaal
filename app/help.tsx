import { Linking, Text, View } from 'react-native';
import { AtSign, Briefcase, ChevronLeft, ChevronRight, MessageCircle, Phone } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Card } from '../src/components/Card';
import { PressableScale } from '../src/components/PressableScale';
import { SettingsPage } from '../src/components/SettingsPage';
import { SUPPORT_CONTACTS, SUPPORT_LINKS } from '../src/data/contacts';
import type { StringKey } from '../src/i18n/strings';
import { isolate } from '../src/i18n/strings';
import { useTranslation } from '../src/i18n/useTranslation';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { colors, fonts, radii, themedStyles, activeTextDirection, activeTextAlign} from '../src/theme';
import { tapFeedback } from '../src/utils/haptics';

interface Question {
  id: string;
  question: StringKey;
  answer: StringKey;
}

/**
 * The questions this app actually raises: the backup and what it does and does
 * not carry, reminders that do not arrive, the lock, and what happens when the
 * phone changes. Written from how the app behaves, not from a help template.
 *
 * Each entry names its two sentences in the language tables, so the screen
 * reads them in whatever language the app is speaking.
 */
const QUESTIONS: Question[] = [
  { id: 'backup', question: 'help.backupQ', answer: 'help.backupA' },
  { id: 'photos', question: 'help.photosQ', answer: 'help.photosA' },
  { id: 'reminders', question: 'help.remindersQ', answer: 'help.remindersA' },
  { id: 'newphone', question: 'help.newphoneQ', answer: 'help.newphoneA' },
  { id: 'password', question: 'help.passwordQ', answer: 'help.passwordA' },
  { id: 'lock', question: 'help.lockQ', answer: 'help.lockA' },
  { id: 'deleted', question: 'help.deletedQ', answer: 'help.deletedA' },
];

const CONTACT_ROWS: { id: string; label: StringKey; value: string; url: string; icon: LucideIcon }[] = [
  {
    id: 'whatsapp',
    label: 'help.whatsapp',
    // Isolated: a handle starting with «@» would otherwise take the row's
    // right-to-left direction and read as «ahmdgbr@» in Arabic.
    value: isolate(`@${SUPPORT_CONTACTS.whatsappHandle}`),
    url: SUPPORT_LINKS.whatsapp,
    icon: MessageCircle,
  },
  {
    id: 'call',
    label: 'help.call',
    // A leading LRM keeps the «+» where it belongs in an RTL row.
    value: `\u200E${SUPPORT_CONTACTS.phone}`,
    url: SUPPORT_LINKS.call,
    icon: Phone,
  },
  {
    id: 'email',
    label: 'help.email',
    value: SUPPORT_CONTACTS.email,
    url: SUPPORT_LINKS.email,
    icon: AtSign,
  },
  {
    id: 'linkedin',
    label: 'help.linkedin',
    value: `in/${SUPPORT_CONTACTS.linkedinHandle}`,
    url: SUPPORT_LINKS.linkedin,
    icon: Briefcase,
  },
];

export default function HelpScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);
  const { t, dir } = useTranslation();

  const open = (url: string) => {
    tapFeedback();
    void Linking.openURL(url).catch(() => undefined);
  };

  return (
    <SettingsPage title={t('help.title')} subtitle={t('help.subtitle')}>
      {QUESTIONS.map((item) => (
        <Card key={item.id} style={styles.section}>
          <Text style={styles.question}>{t(item.question)}</Text>
          <Text style={styles.answer}>{t(item.answer)}</Text>
        </Card>
      ))}

      <Card style={styles.section}>
        <Text style={styles.question}>{t('help.contactTitle')}</Text>
        <Text style={styles.answer}>{t('help.contactBody')}</Text>
        <View style={styles.rows}>
          {CONTACT_ROWS.map((row) => {
            const Icon = row.icon;
            return (
              <PressableScale
                key={row.id}
                onPress={() => open(row.url)}
                haptic
                accessibilityRole="link"
                accessibilityLabel={`${t(row.label)} ${row.value}`}
                style={styles.rowPressable}
              >
                <View style={styles.row}>
                  <View style={styles.rowIcon}>
                    <Icon size={16} color={colors.primary} strokeWidth={1.9} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>{t(row.label)}</Text>
                    <Text style={styles.rowValue}>{row.value}</Text>
                  </View>
                  {dir === 'ltr' ? (
                    <ChevronRight size={16} color={colors.textMuted} strokeWidth={2} />
                  ) : (
                    <ChevronLeft size={16} color={colors.textMuted} strokeWidth={2} />
                  )}
                </View>
              </PressableScale>
            );
          })}
        </View>
      </Card>
    </SettingsPage>
  );
}

const styles = themedStyles((c) => ({
  section: { gap: 6 },
  question: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 24,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  answer: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 24,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  rows: { gap: 8, marginTop: 6 },
  rowPressable: { width: '100%' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: c.tile,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 1 },
  rowLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  rowValue: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
}));
