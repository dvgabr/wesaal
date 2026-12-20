import { RotateCcw } from 'lucide-react-native';
import { useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { TASBIH_SHORT } from '../data/duas';
import {themedStyles, colors, fonts, activeTextDirection, activeTextAlign} from '../theme';
import { useDigits } from '../hooks/useDigits';
import { useTranslation } from '../i18n/useTranslation';
import { formatNumber } from '../utils/text';
import { Card } from './Card';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';

interface TasbihCardProps {
  session: number;
  overall: number;
  onTap: () => void;
  onReset: () => void;
}

export function TasbihCard({ session, overall, onTap, onReset }: TasbihCardProps) {
  const format = useDigits();
  const { t } = useTranslation();

  const ripple = useRef(new Animated.Value(0)).current;
  const bump = useRef(new Animated.Value(1)).current;

  const handleTap = () => {
    onTap();

    // Ripple ring: expand + fade out
    ripple.setValue(0);
    Animated.timing(ripple, {
      toValue: 1,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // Count bump: pop up, then settle back
    bump.setValue(1);
    Animated.sequence([
      Animated.timing(bump, {
        toValue: 1.18,
        duration: 80,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(bump, {
        toValue: 1,
        friction: 4,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const rippleStyle = {
    opacity: ripple.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
    transform: [
      { scale: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) },
    ],
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.label}>{t('tasbih.title')}</Text>
        <IconButton
          accessibilityLabel={t('tasbih.reset')}
          onPress={onReset}
          size={34}
          icon={<RotateCcw size={15} color={colors.textSecondary} strokeWidth={1.9} />}
        />
      </View>

      <View style={styles.circleWrap}>
        <PressableScale
          onPress={handleTap}
          haptic
          scaleTo={0.95}
          accessibilityRole="button"
          accessibilityLabel={t('tasbih.countA11y')}
        >
          <View style={styles.halo}>
            <Animated.View pointerEvents="none" style={[styles.ripple, rippleStyle]} />
            <View style={styles.circle}>
              <Text style={styles.dhikr}>{TASBIH_SHORT}</Text>
              <Animated.Text
                style={[styles.count, { transform: [{ scale: bump }] }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {format(formatNumber(session))}
              </Animated.Text>
              <Text style={styles.tapHint}>{t('tasbih.tap')}</Text>
            </View>
          </View>
        </PressableScale>
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {format(formatNumber(session))}
          </Text>
          <Text style={styles.statLabel}>{t('tasbih.session')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {format(formatNumber(overall))}
          </Text>
          <Text style={styles.statLabel}>{t('tasbih.total')}</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = themedStyles((c) => ({
  card: {
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  circleWrap: {
    alignItems: 'center',
  },
  halo: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    borderWidth: 2,
    borderColor: c.primary,
  },
  circle: {
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 12,
  },
  dhikr: {
    fontFamily: fonts.dua,
    fontSize: 18,
    lineHeight: 24,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  count: {
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 46,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  tapHint: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primaryFaint,
    borderRadius: 14,
    paddingVertical: 10,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: c.primarySoft,
  },
  statValue: {
    textAlign: 'center',
    writingDirection: activeTextDirection(),
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 28,
    color: c.primary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
}));