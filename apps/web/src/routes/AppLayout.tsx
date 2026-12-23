import { useAuth, useNeedsOnboarding, useOrphanCleanup, usePendingImageWork } from '@woven/data';
import { usePhotoQueue } from '@woven/store';
import { BottomNavBar, Icon, IconButton, MAIN_NAV_ITEMS, TopNavBar } from '@woven/ui';
import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useWindowDimensions, View } from 'react-native';

import { authService } from '../auth/client';

// Detail pages belong to their list's tab.
const DETAIL_TAB: Record<string, string> = {
  garment: 'inventory',
  outfit: 'outfits',
  trip: 'trips',
  studio: 'outfits',
  collection: 'inventory',
  onboarding: 'home',
};

// ponytail: fixed breakpoint; the tablet breakpoint is still an open decision (TAD §12).
const TOP_NAV_MIN_WIDTH = 768;

// Where a new user can be before having a garment.
const FIRST_STEPS = ['/onboarding', '/garment/new'];

/** Authenticated shell: auth gate + navigation (top nav on wide screens, bottom
 *  nav on phones, as in docs/ARCHITECTURE/05 §5.6) around a centered column. */
export function AppLayout() {
  const { isAuthenticated, isLoading, isRecovering, session } = useAuth();
  const userId = session?.user.id ?? '';
  // Finishes cutouts left pending (the service was down, the tab was closed…).
  usePendingImageWork(userId);
  useOrphanCleanup(userId);
  // Photos not reviewed yet live only in this tab: warn before losing them.
  const hasPhotos = usePhotoQueue((state) => state.items.length > 0);
  useEffect(() => {
    if (!hasPhotos) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasPhotos]);
  const location = useLocation();
  const navigate = useNavigate();
  const { width } = useWindowDimensions();

  // After signing out, whoever enters next starts at Home, not at the last page seen.
  const [hadSession, setHadSession] = useState(false);
  if (isAuthenticated && !hadSession) setHadSession(true);
  const needsOnboarding = useNeedsOnboarding(userId);

  // Opening another page moves keyboard and screen reader focus to its content.
  const main = useRef<View>(null);
  const lastPath = useRef(location.pathname);
  useEffect(() => {
    if (lastPath.current === location.pathname) return;
    lastPath.current = location.pathname;
    main.current?.focus();
  }, [location.pathname]);

  if (isLoading) return null;
  if (isRecovering) return <Navigate to="/login" replace />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={hadSession ? null : { from: location.pathname }} />;
  }

  if (needsOnboarding && !FIRST_STEPS.includes(location.pathname)) {
    return <Navigate to="/onboarding" replace />;
  }

  const segment = location.pathname.split('/')[1] || 'home';
  const activeKey = DETAIL_TAB[segment] ?? segment;
  const go = (key: string) => {
    void navigate(`/${key}`);
  };

  if (width < TOP_NAV_MIN_WIDTH) {
    return (
      <View className="flex-1 bg-background">
        <View ref={main} role="main" tabIndex={-1} className="flex-1 outline-none">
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
      <View
        ref={main}
        role="main"
        tabIndex={-1}
        className="w-full max-w-5xl flex-1 self-center outline-none"
      >
        <Outlet />
      </View>
    </View>
  );
}
