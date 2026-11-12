import { Redirect, Tabs } from 'expo-router';

import { BottomNavBar, MAIN_NAV_ITEMS } from '@woven/ui';

import { useAuth } from '../../src/providers/AuthProvider';

export default function TabsLayout() {
  // Protect the shell against deep links; the entry gate lives in app/index.tsx.
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigation }) => (
        <BottomNavBar
          items={MAIN_NAV_ITEMS}
          activeKey={state.routes[state.index]?.name ?? 'home'}
          onSelect={(key) => navigation.navigate(key)}
        />
      )}
    >
      {MAIN_NAV_ITEMS.map((item) => (
        <Tabs.Screen key={item.key} name={item.key} />
      ))}
    </Tabs>
  );
}
