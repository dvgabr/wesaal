import { BellRing, Moon, Sparkles, Sun } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import {
  useActiveMemorial,
  useMemorialStore,
  useTotalFavorites,
} from '../../store/useMemorialStore';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import { Card } from '../Card';
import { Ornament } from '../Ornament';
import { useTranslation } from '../../i18n/useTranslation';

/**
 * The summary at the top of settings: who the app greets, the memorial that
 * is currently open, the three counters, and a one-glance status of the
 * appearance and reminders choices.
 */
export function ProfileHero() {
  const { t } = useTranslation();
  const user = useMemorialStore((state) => state.user);
  const theme = useMemorialStore((state) => state.theme);
  const notifications = useMemorialStore((state) => state.notifications);
  const memorials = useMemorialStore((state) => state.memorials);
  // Across every memorial: this row is a summary of the whole app, next to the
  // record count and the total readings.
  const favorites = useTotalFavorites();
  const readTotal = useMemorialStore((state) => state.readTotal);
  const memorial = useActiveMemorial();

  const initial = (user?.name ?? '').trim().charAt(0) || t('profile.initial');
  const ThemeIcon = theme === 'night' ? Moon : Sun;

  return (
    <Card style={styles.hero}>
      <View style={styles.heroRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.heroText}>
          <Text style={styles.heroName} numberOfLines={1}>
            {user?.name || t('profile.noName')}
          </Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            {memorial ? t('profile.inMemory', { name: memorial.name }) : t('profile.noRecord')}
          </Text>
        </View>
        <View style={styles.heroBadge}>
          <Sparkles size={14} color={colors.accent} strokeWidth={1.9} />
        </View>
      </View>

      <Ornament width={30} />

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{memorials.length}</Text>
          <Text style={styles.statLabel}>{t('profile.statRecords')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{favorites}</Text>
          <Text style={styles.statLabel}>{t('profile.statFavorites')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{readTotal}</Text>
          <Text style={styles.statLabel}>{t('profile.statReads')}</Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <View style={styles.statusPill}>
          <ThemeIcon size={13} color={colors.primary} strokeWidth={1.9} />
          <Text style={styles.statusText}>
            {theme === 'night' ? t('profile.themeNight') : t('profile.themeLight')}
          </Text>
        </View>
        <View style={styles.statusPill}>
          <BellRing size={13} color={colors.primary} strokeWidth={1.9} />
          <Text style={styles.statusText}>
            {notifications.enabled ? t('profile.remindersOn') : t('profile.remindersOff')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = themedStyles((c) => ({
  hero: { gap: 10, paddingVertical: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: c.white,
    writingDirection: activeTextDirection(),
  },
  heroText: { flex: 1, gap: 2 },
  heroName: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 28,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  heroMeta: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  heroBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingVertical: 9,
  },
  stat: { flex: 1, alignItems: 'center', gap: 1 },
  statValue: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    writingDirection: activeTextDirection(),
  },
  statLabel: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: c.border,
  },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 17,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
}));
