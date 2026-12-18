import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { BookOpen, Home, NotebookPen, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {themedStyles, colors, fonts} from '../theme';
import { PressableScale } from './PressableScale';

const TABS: Record<string, { label: string; icon: LucideIcon; href: string }> = {
  index: { label: 'الرئيسية', icon: Home, href: '/' },
  duas: { label: 'الأدعية', icon: BookOpen, href: '/duas' },
  memories: { label: 'الذكريات', icon: NotebookPen, href: '/memories' },
};

/**
 * A custom tab bar so the bar itself can be RTL, calm and quiet:
 * no default blue, no badges, a single soft pill behind the active tab.
 */
export function AppTabBar({ state }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;

        const focused = state.index === index;
        const Icon = tab.icon;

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
            accessibilityLabel={tab.label}
          >
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Icon
                size={19}
                strokeWidth={focused ? 2 : 1.8}
                color={focused ? colors.primary : colors.textMuted}
              />
              <Text style={[styles.label, focused && styles.labelActive]}>{tab.label}</Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = themedStyles((c) => ({
  bar: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
    paddingTop: 10,
    paddingHorizontal: 12,
    gap: 4,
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
  label: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  labelActive: {
    fontFamily: fonts.semibold,
    color: c.primary,
  },
}));
