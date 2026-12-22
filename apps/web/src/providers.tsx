import { QueryClientProvider } from '@tanstack/react-query';
import {
  AuthProvider,
  createQueryClient,
  SupabaseProvider,
  useAuth,
  useProfile,
} from '@woven/data';
import { persistStores, usePhotoQueue, useStudioDraft } from '@woven/store';
import { ErrorBoundary, ThemeProvider, useApplyRemoteTheme } from '@woven/ui';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { authService, supabase } from './auth/client';
import { applyTheme, readStoredTheme } from './theme';

const queryClient = createQueryClient();

// The Studio's look survives reloads. Photos to review don't: their files live in the tab.
void persistStores(window.localStorage, { photos: false });

/** Another account on this browser must not find the previous one's work. */
function clearUserStores() {
  useStudioDraft.getState().reset();
  usePhotoQueue.setState({ items: [] });
}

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
          <AuthProvider authService={authService} onUserChange={clearUserStores}>
            <ThemeProvider initialMode={initialTheme} onModeChange={applyTheme}>
              <ThemeFromProfile />
              <ErrorBoundary onError={(error) => console.error('Unhandled error', error)}>
                {children}
              </ErrorBoundary>
            </ThemeProvider>
          </AuthProvider>
        </SupabaseProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
