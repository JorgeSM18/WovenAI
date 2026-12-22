import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient, SupabaseProvider, useProfile } from '@woven/data';
import { ErrorBoundary, ThemeProvider, useApplyRemoteTheme, useTheme } from '@woven/ui';
import { colorScheme } from 'nativewind';
import { useEffect, type ReactNode } from 'react';

import { supabase } from '../auth/client';
import { AuthProvider, useAuth } from './AuthProvider';
import { BackgroundRemovalDrain } from './BackgroundRemovalDrain';
import { connectDeviceSignals } from './deviceSignals';
import { restoreLocalStores } from './localStores';
import { setStoredTheme, type StoredThemeMode } from './themeStorage';
import { TelemetryProvider } from './TelemetryProvider';

const queryClient = createQueryClient();
connectDeviceSignals();
restoreLocalStores();

/** Applies the chosen theme to NativeWind and persists it for the next launch. */
function ThemeSync() {
  const { mode } = useTheme();
  useEffect(() => {
    colorScheme.set(mode);
    void setStoredTheme(mode);
  }, [mode]);
  return null;
}

/** Applies the user's remote profile theme once after it loads. */
function ThemeFromProfile() {
  const { session } = useAuth();
  useApplyRemoteTheme(useProfile(session?.user.id ?? '').data?.theme);
  return null;
}

/** Root provider stack: ErrorBoundary → Query → Supabase → Auth → Theme → Telemetry.
 *  `initialTheme` is resolved in the root layout before the first paint. */
export function AppProviders({
  children,
  initialTheme,
}: {
  children: ReactNode;
  initialTheme: StoredThemeMode;
}) {
  return (
    <ErrorBoundary onError={(error) => console.error('Unhandled error', error)}>
      <QueryClientProvider client={queryClient}>
        <SupabaseProvider client={supabase}>
          <AuthProvider>
            <BackgroundRemovalDrain />
            <ThemeProvider initialMode={initialTheme}>
              <ThemeSync />
              <ThemeFromProfile />
              <TelemetryProvider>{children}</TelemetryProvider>
            </ThemeProvider>
          </AuthProvider>
        </SupabaseProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
