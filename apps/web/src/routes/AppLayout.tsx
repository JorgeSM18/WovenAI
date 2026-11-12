import { useAuth, usePendingCutouts } from '@woven/data';
import { BottomNavBar, Icon, IconButton, MAIN_NAV_ITEMS, TopNavBar } from '@woven/ui';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useWindowDimensions, View } from 'react-native';

import { authService } from '../auth/client';

// Detail pages belong to their list's tab.
const DETAIL_TAB: Record<string, string> = {
  garment: 'inventory',
  outfit: 'outfits',
  trip: 'trips',
  studio: 'outfits',
};

// ponytail: fixed breakpoint; the tablet breakpoint is still an open decision (TAD §12).
const TOP_NAV_MIN_WIDTH = 768;

/** Authenticated shell: auth gate + navigation (top nav on wide screens, bottom
 *  nav on phones, as in docs/ARCHITECTURE/05 §5.6) around a centered column. */
export function AppLayout() {
  const { isAuthenticated, isLoading, session } = useAuth();
  // Finishes cutouts left pending (rembg was down, the tab was closed…).
  usePendingCutouts(session?.user.id ?? '');
  const location = useLocation();
  const navigate = useNavigate();
  const { width } = useWindowDimensions();

  if (isLoading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const segment = location.pathname.split('/')[1] || 'home';
  const activeKey = DETAIL_TAB[segment] ?? segment;
  const go = (key: string) => {
    void navigate(`/${key}`);
  };

  if (width < TOP_NAV_MIN_WIDTH) {
    return (
      <View className="flex-1 bg-background">
        <View className="flex-1">
          <Outlet />
        </View>
        <BottomNavBar items={MAIN_NAV_ITEMS} activeKey={activeKey} onSelect={go} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <TopNavBar
        items={MAIN_NAV_ITEMS}
        activeKey={activeKey}
        onSelect={go}
        trailing={
          <IconButton
            icon={<Icon name="logout" />}
            accessibilityLabel="Cerrar sesión"
            onPress={() => {
              void authService.signOut();
            }}
          />
        }
      />
      <View className="w-full max-w-5xl flex-1 self-center">
        <Outlet />
      </View>
    </View>
  );
}
