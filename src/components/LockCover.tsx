import { Lock } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { useTranslation } from '../i18n/useTranslation';
import { colors, radii, rtl, spacing, themedStyles } from '../theme';

/**
 * The opaque screen drawn over everything while the app is locked or in the
 * background. It carries nothing of the user's: no name, no date, no memory.
 */
export function LockCover({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.root, { ...rtl }]}>
      <View style={styles.card}>
        <View style={styles.badge}>
          <Lock size={26} color={colors.primary} strokeWidth={1.8} />
        </View>
        <Text style={styles.title}>{t('lock.coverTitle')}</Text>
        <Text style={styles.hint}>{t('lock.coverHint')}</Text>
        <Pressable
          onPress={onUnlock}
          accessibilityRole="button"
          accessibilityLabel={t('lock.unlockA11y')}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>{t('lock.unlock')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = themedStyles((c) => ({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: { alignItems: 'center', gap: spacing.md, maxWidth: 320 },
  badge: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, color: c.text, textAlign: 'center' },
  hint: { fontSize: 14, color: c.textSecondary, textAlign: 'center', lineHeight: 22 },
  button: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: c.primary,
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: c.onPrimary, fontSize: 16 },
}));
