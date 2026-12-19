import { Text } from 'react-native';

import { Card } from '../src/components/Card';
import { SettingsPage } from '../src/components/SettingsPage';
import { useMemorialStore } from '../src/store/useMemorialStore';
import { fonts, themedStyles, activeTextDirection, activeTextAlign} from '../src/theme';

/**
 * الخصوصية — written from what this app actually does, not from a template.
 * Every claim here can be checked against the code: there is no account, no
 * server, no analytics library, and the only file that ever leaves the phone is
 * one the user makes themselves and encrypts.
 */
export default function PrivacyScreen() {
  // Subscribes to the theme so a palette change redraws this screen.
  useMemorialStore((state) => state.theme);

  return (
    <SettingsPage title="الخصوصية" subtitle="إيه اللي بيتحفظ، وفين، ومين بيشوفه">
      <Card style={styles.section}>
        <Text style={styles.title}>كل حاجة على جهازك</Text>
        <Text style={styles.body}>
          السجلات، والذكريات وصورها، والرسائل اللي مش اتبعتت، وسجل الصدقات، وعدّاد السبحة — كلها
          بتتحفظ في قاعدة بيانات جوه التطبيق على جهازك.
        </Text>
        <Text style={styles.body}>
          مفيش حساب، ومفيش تسجيل دخول، ومفيش خادم بيستقبل بياناتك. إحنا مش بنقدر نشوف حاجة من اللي
          بتكتبه.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>النسخة الاحتياطية</Text>
        <Text style={styles.body}>
          الملف بيتشفّر على جهازك بمعيار AES-256-GCM، والمفتاح بيتولّد من كلمة مرورك. الكلمة مش
          بتتخزن ولا بتتبعت لأي مكان، ولو نسيتها الملف مش هيتفتح — مفيش استرجاع.
        </Text>
        <Text style={styles.body}>
          الصور المرفقة بالذكريات بتتحط جوه نفس الملف. الصورة الأكبر من ٢ ميجا بتتخطى، والمجموع
          بيتوقف عند ٢٠ ميجا، عشان الملف يفضل بحجم ينفع يتحفظ ويتبعت.
        </Text>
        <Text style={styles.body}>
          الملف بيتحفظ عندك انت — في الملفات أو على درايف أو أي مكان تختاره. إحنا مش بنستلم نسخة
          منه.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>الأذونات، وليه كل واحد منها</Text>
        <Text style={styles.bullet}>• الإشعارات: عشان التذكيرات المحلية تظهر على جهازك.</Text>
        <Text style={styles.bullet}>• الصور: لما تختار صورة تحطها مع ذكرى.</Text>
        <Text style={styles.bullet}>
          • البصمة أو الوجه: عشان قفل الشاشة. التحقق بيحصل على الجهاز، ومفيش أي حاجة بتطلع منه.
        </Text>
        <Text style={styles.body}>
          كل إذن بتقدر تلغيه من إعدادات الجهاز، والتطبيق بيكمل شغله من غيره.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>القفل بالبصمة</Text>
        <Text style={styles.body}>
          القفل بيحمي فتح شاشة الذكريات والرسائل على الجهاز ده. هو مش تشفير للبيانات، ومش بيأثر على
          النسخة الاحتياطية: الملف محمي بكلمة مروره لوحده.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>الحذف</Text>
        <Text style={styles.body}>
          لما تحذف سجل، ذكرياته ورسائله وصدقاته بتتمسح من قاعدة البيانات على جهازك، ومفيش نسخة
          عندنا ترجّعها. لو عندك نسخة احتياطية قديمة، النسخة دي بتفضل زي ما هي لحد ما تمسحها انت.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>مفيش تتبع ولا إعلانات</Text>
        <Text style={styles.body}>
          التطبيق مافيهوش أدوات تحليلات ولا إعلانات ولا مكتبات بتتابع استخدامك. مفيش تقارير بتتبعت
          عن اللي بتعمله جواه.
        </Text>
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
