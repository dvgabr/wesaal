import { Text, View } from 'react-native';

import { Card } from '../src/components/Card';
import { SettingsPage } from '../src/components/SettingsPage';
import { DEDICATION } from '../src/data/contacts';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection, activeTextAlign} from '../src/theme';

/**
 * من نحن — why the app exists, in the words of the person who built it for
 * someone, followed by what it actually does.
 */
export default function AboutScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);

  return (
    <SettingsPage title="من نحن" subtitle="لماذا وُجد وصال">
      <Card style={styles.dedicationCard}>
        <Text style={styles.dedicationLabel}>صدقة جارية</Text>
        <View style={styles.rule} />
        <Text style={styles.dedication}>{DEDICATION}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>إيه اللي بيعمله التطبيق</Text>
        <Text style={styles.body}>
          وصال مكان هادي تحفظ فيه ذكرى من رحلوا: عدّاد الوقت من الرحيل، وأدعية مناسبة، وسبحة
          استغفار، وذكريات مكتوبة بالصور، ورسائل لم تُرسَل، وسجل للصدقات اللي أهديتها.
        </Text>
        <Text style={styles.body}>
          الفكرة إن الذكرى تفضل قريبة، واللي بتحبه يوصل له دعاء كل ما تفتح التطبيق — من غير
          ضجة، ومن غير ما حد يطلب منك حاجة.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>وعدنا</Text>
        <Text style={styles.bullet}>• مفيش حساب ولا تسجيل دخول.</Text>
        <Text style={styles.bullet}>• مفيش سيرفر: كل حاجة على جهازك، ومحدش بيشوفها غيرك.</Text>
        <Text style={styles.bullet}>
          • لو خدت نسخة احتياطية، بتتشفّر بكلمة مرورك قبل ما تسيب الجهاز.
        </Text>
        <Text style={styles.bullet}>• مفيش إعلانات ولا تتبع.</Text>
      </Card>

      <Text style={styles.footer}>صُنع بمحبة، لكل من فقد عزيزًا.</Text>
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
