import { Linking, Text, View } from 'react-native';
import { AtSign, Briefcase, ChevronLeft, MessageCircle, Phone } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Card } from '../src/components/Card';
import { PressableScale } from '../src/components/PressableScale';
import { SettingsPage } from '../src/components/SettingsPage';
import { SUPPORT_CONTACTS, SUPPORT_LINKS } from '../src/data/contacts';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { colors, fonts, radii, themedStyles } from '../src/theme';
import { tapFeedback } from '../src/utils/haptics';

interface Question {
  id: string;
  question: string;
  answer: string;
}

/**
 * The questions this app actually raises: the backup and what it does and does
 * not carry, reminders that do not arrive, the lock, and what happens when the
 * phone changes. Written from how the app behaves, not from a help template.
 */
const QUESTIONS: Question[] = [
  {
    id: 'backup',
    question: 'إزاي آخد نسخة احتياطية وأرجّعها؟',
    answer:
      'الإعدادات ← النسخة الاحتياطية. اكتب كلمة مرور ٨ حروف على الأقل، والملف بيتنزّل على جهازك مشفّر. للاستعادة: اختار الملف، اكتب نفس الكلمة، وأكّد إن البيانات الحالية هتستبدل. من غير الكلمة الملف مش هيتفتح.',
  },
  {
    id: 'photos',
    question: 'الصور بترجع مع النسخة؟',
    answer:
      'أيوه على الموبايل. الصورة الأكبر من ٢ ميجا مش بتتحط في الملف، والمجموع بيتوقف عند ٢٠ ميجا — والشاشة بتقولك كام صورة دخلت وكام اتخطت. على الويب الصور مش بتتحط، والذكريات بترجع بنصوصها.',
  },
  {
    id: 'reminders',
    question: 'التذكيرات مش بتوصل، أعمل إيه؟',
    answer:
      'اتأكد إن إذن الإشعارات مسموح من إعدادات الجهاز، وإن «تفعيل التذكيرات» مفتوح. التذكيرات محلية وبتتظبط على الساعات اللي انت اخترتها، ومفيش حاجة بتوصل جوه الساعات الهادية. ولو النظام بيوفّر طاقة التطبيق، ممكن يأخّرها.',
  },
  {
    id: 'newphone',
    question: 'غيّرت الموبايل — إيه اللي ينتقل؟',
    answer:
      'النسخة الاحتياطية بس. مفيش حساب بيربط بياناتك، فمفيش حاجة بتتزامن لوحدها: خد الملف على الجهاز الجديد، ثبّت وصال، وارجع النسخة. الصور بترجع زي ما هي في النسخة.',
  },
  {
    id: 'password',
    question: 'نسيت كلمة مرور النسخة؟',
    answer:
      'مفيش استرجاع، والكلمة مش مخزنة عندنا ولا في التطبيق. الحل إنك تعمل نسخة جديدة بكلمة جديدة من الجهاز اللي فيه بياناتك.',
  },
  {
    id: 'lock',
    question: 'القفل بالبصمة بيحمي إيه بالظبط؟',
    answer:
      'بيمنع فتح شاشة الذكريات والرسائل على الجهاز ده. هو مش تشفير، ومش بيحمي النسخة الاحتياطية — دي محمية بكلمة مرورها.',
  },
  {
    id: 'deleted',
    question: 'مسحت سجل بالغلط، فيه رجوع؟',
    answer:
      'الحذف نهائي على الجهاز: ذكريات السجل ورسائله وصدقاته بتتمسح معاه. لو عندك نسخة احتياطية من قبله، ارجعها وهيترجع اللي كان فيها وقتها.',
  },
  {
    id: 'widget',
    question: 'الودجت مش ظاهر؟',
    answer:
      'الودجت بتيجي مع نسخة التطبيق اللي فيها الدعم الأصلي ليه. لو مش لاقيه في شاشة الودجت، يبقى النسخة اللي عندك مش شايلاه — كلّمنا وهنقولك تجيبها منين.',
  },
];

const CONTACT_ROWS: { id: string; label: string; value: string; url: string; icon: LucideIcon }[] = [
  {
    id: 'whatsapp',
    label: 'واتساب',
    value: `@${SUPPORT_CONTACTS.whatsappHandle}`,
    url: SUPPORT_LINKS.whatsapp,
    icon: MessageCircle,
  },
  {
    id: 'call',
    label: 'اتصال',
    // A leading LRM keeps the «+» where it belongs in an RTL row.
    value: `\u200E${SUPPORT_CONTACTS.phone}`,
    url: SUPPORT_LINKS.call,
    icon: Phone,
  },
  {
    id: 'email',
    label: 'إيميل',
    value: SUPPORT_CONTACTS.email,
    url: SUPPORT_LINKS.email,
    icon: AtSign,
  },
  {
    id: 'linkedin',
    label: 'لينكدإن',
    value: `in/${SUPPORT_CONTACTS.linkedinHandle}`,
    url: SUPPORT_LINKS.linkedin,
    icon: Briefcase,
  },
];

export default function HelpScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);

  const open = (url: string) => {
    tapFeedback();
    void Linking.openURL(url).catch(() => undefined);
  };

  return (
    <SettingsPage title="المساعدة والدعم" subtitle="أسئلة بتتكرر، وطرق التواصل">
      {QUESTIONS.map((item) => (
        <Card key={item.id} style={styles.section}>
          <Text style={styles.question}>{item.question}</Text>
          <Text style={styles.answer}>{item.answer}</Text>
        </Card>
      ))}

      <Card style={styles.section}>
        <Text style={styles.question}>لأي اقتراح أو مشكلة</Text>
        <Text style={styles.answer}>
          اكتبلنا على أي وسيلة من دول، والأفضل يكون معاك إصدار التطبيق ونوع الموبايل لو فيه مشكلة
          تقنية.
        </Text>
        <View style={styles.rows}>
          {CONTACT_ROWS.map((row) => {
            const Icon = row.icon;
            return (
              <PressableScale
                key={row.id}
                onPress={() => open(row.url)}
                haptic
                accessibilityRole="link"
                accessibilityLabel={`${row.label} ${row.value}`}
                style={styles.rowPressable}
              >
                <View style={styles.row}>
                  <View style={styles.rowIcon}>
                    <Icon size={16} color={colors.primary} strokeWidth={1.9} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>{row.label}</Text>
                    <Text style={styles.rowValue}>{row.value}</Text>
                  </View>
                  <ChevronLeft size={16} color={colors.textMuted} strokeWidth={2} />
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
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 24,
    color: c.text,
    writingDirection: 'rtl',
  },
  answer: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 24,
    color: c.textSecondary,
    writingDirection: 'rtl',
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
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.text,
    writingDirection: 'rtl',
  },
  rowValue: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
}));
