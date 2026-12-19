import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { ChevronLeft, Info, Trash2 } from 'lucide-react-native';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { eraseUserTables } from '../../db/backup';
import { getDb } from '../../db/index';
import { useMemorialStore } from '../../store/useMemorialStore';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import { SettingsNote, SettingsSection } from './SettingsUI';

export function AboutSection() {
  const router = useRouter();
  const resetEverything = useMemorialStore((state) => state.resetEverything);

  const confirmReset = () => {
    const run = async () => {
      // The memories live in the database, so "start over" empties it too.
      try {
        await eraseUserTables(await getDb());
      } catch {
        // A database that cannot be opened has nothing to erase from this
        // screen's point of view; the store reset below still happens.
      }
      resetEverything();
      router.replace('/onboarding');
    };
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window === 'undefined'
          ? false
          : window.confirm('سيتم حذف كل البيانات من هذا الجهاز. متابعة؟');
      if (confirmed) void run();
      return;
    }
    Alert.alert('بدء من جديد', 'سيتم حذف بياناتك وذكرياتك وأرقام التسبيح من هذا الجهاز.', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: () => void run() },
    ]);
  };

  return (
    <SettingsSection
      icon={Info}
      title="عن التطبيق"
      hint="تطبيق هادئ للدعاء لمن رحل."
      status={Constants.expoConfig?.version ?? '1.0.0'}
      statusTone="muted"
    >
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLine}>وصال</Text>
        <Text style={styles.aboutHint}>وقتٌ يُحسب، ودعاءٌ يتجدّد، وذكرى تبقى.</Text>
      </View>

      <SettingsNote
        icon={Info}
        text="بياناتك وذكرياتك محفوظة على جهازك فقط، ولا تُرسل إلى أي خادم."
      />

      <View style={styles.links}>
        {[
          { label: 'من نحن', hint: 'لماذا وُجد وصال', route: '/about' },
          { label: 'الخصوصية', hint: 'إيه اللي بيتحفظ وفين', route: '/privacy' },
          { label: 'المساعدة والدعم', hint: 'أسئلة وطرق التواصل', route: '/help' },
        ].map((item) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route)}
            style={styles.linkRow}
            accessibilityRole="button"
            accessibilityLabel={item.label}
          >
            <View style={styles.linkText}>
              <Text style={styles.linkLabel}>{item.label}</Text>
              <Text style={styles.linkHint}>{item.hint}</Text>
            </View>
            <ChevronLeft size={16} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={confirmReset}
        style={styles.resetRow}
        accessibilityRole="button"
        accessibilityLabel="بدء من جديد"
      >
        <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
        <Text style={styles.resetLabel}>بدء من جديد</Text>
      </Pressable>
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  links: { gap: 6 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  linkText: { flex: 1, gap: 1 },
  linkLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 21,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  linkHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  aboutRow: { gap: 2 },
  aboutLine: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  aboutHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    paddingBottom: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
  resetLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.danger,
    writingDirection: activeTextDirection(),
  },
}));
