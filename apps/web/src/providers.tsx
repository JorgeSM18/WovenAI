import { QueryClientProvider } from '@tanstack/react-query';
import {
  AuthProvider,
  createQueryClient,
  SupabaseProvider,
  useAuth,
  useProfile,
} from '@woven/data';
import { ThemeProvider, useApplyRemoteTheme } from '@woven/ui';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { authService, supabase } from './auth/client';
import { applyTheme, readStoredTheme } from './theme';

const queryClient = createQueryClient();

const initialTheme = readStoredTheme();
applyTheme(initialTheme);

/** Applies the user's saved profile theme once after it loads. */
function ThemeFromProfile() {
  const { session } = useAuth();
  useApplyRemoteTheme(useProfile(session?.user.id ?? '').data?.theme);
  return null;
}

/** Root provider stack (same order as mobile): Query → Supabase → Auth → Theme. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SupabaseProvider client={supabase}>
          <AuthProvider authService={authService}>
            <ThemeProvider initialMode={initialTheme} onModeChange={applyTheme}>
              <ThemeFromProfile />
              {children}
            </ThemeProvider>
          </AuthProvider>
        </SupabaseProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
