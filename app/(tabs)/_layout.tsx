import { Tabs } from 'expo-router/js-tabs';

import { AppTabBar } from '../../src/components/AppTabBar';
import { colors, rtl } from '../../src/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background, ...rtl },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'الرئيسية' }} />
      <Tabs.Screen name="duas" options={{ title: 'الأدعية' }} />
      <Tabs.Screen name="memories" options={{ title: 'الذكريات' }} />
      <Tabs.Screen name="sadaqah" options={{ title: 'سجل الصدقات' }} />
    </Tabs>
  );
}
