import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { BookOpen, HandCoins, Home, NotebookPen, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { StringKey } from '../i18n/strings';
import { useTranslation } from '../i18n/useTranslation';
import {direction, themedStyles, colors, fonts, rtl, activeTextDirection} from '../theme';
import { PressableScale } from './PressableScale';

const TABS: Record<string, { key: StringKey; icon: LucideIcon; href: string }> = {
  index: { key: 'tab.home', icon: Home, href: '/' },
  duas: { key: 'tab.duas', icon: BookOpen, href: '/duas' },
  memories: { key: 'tab.memories', icon: NotebookPen, href: '/memories' },
  sadaqah: { key: 'tab.sadaqah', icon: HandCoins, href: '/sadaqah' },
};

/**
 * A custom tab bar so the bar itself can be RTL, calm and quiet:
 * no default blue, no badges, a single soft pill behind the active tab.
 *
 * The bar sits outside `Screen`, so it carries the RTL direction itself: on a
 * first launch the native RTL flag has not reached the layout engine yet, and
 * without this the tabs would run left-to-right while every screen above them
 * is already mirrored.
 *
 * The bar is attached to the bottom edge in both looks; what changes is the
 * colour the active tab is marked in.
 */
export function AppTabBar({ state }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  // On the direction that opens every screen with a colour block, the active
  // tab is the direction's own metal, not a second green.
  const gold = direction.header === 'block';

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;

        const focused = state.index === index;
        const Icon = tab.icon;
        const iconColor = focused ? (gold ? colors.accentText : colors.primary) : colors.textMuted;

        return (
          <PressableScale
            key={route.key}
            onPress={() => {
              if (!focused) router.navigate(tab.href);
            }}
            haptic
            scaleTo={0.94}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={t(tab.key)}
          >
            <View
              style={[styles.pill, focused && (gold ? styles.pillGold : styles.pillActive)]}
            >
              <Icon size={19} strokeWidth={focused ? 2 : 1.8} color={iconColor} />
              <Text
                style={[styles.label, focused && (gold ? styles.labelGold : styles.labelActive)]}
                numberOfLines={1}
              >
                {t(tab.key)}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = themedStyles((c) => ({
  bar: {
    ...rtl,
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
    paddingTop: 10,
    paddingHorizontal: 10,
    gap: 2,
  },
  item: {
    flex: 1,
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    borderRadius: 14,
  },
  pillActive: {
    backgroundColor: c.primaryFaint,
  },
  pillGold: {
    backgroundColor: c.accentSoft,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: activeTextDirection(),
  },
  labelActive: {
    fontFamily: fonts.semibold,
    color: c.primary,
  },
  labelGold: {
    fontFamily: fonts.semibold,
    color: c.accentText,
  },
}));
