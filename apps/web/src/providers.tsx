import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, createQueryClient, SupabaseProvider } from '@woven/data';
import { ThemeProvider } from '@woven/ui';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { authService, supabase } from './auth/client';

const queryClient = createQueryClient();

/** Root provider stack (same order as mobile): Query → Supabase → Auth → Theme.
 *  The theme follows the OS (prefers-color-scheme drives the token variables). */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SupabaseProvider client={supabase}>
          <AuthProvider authService={authService}>
            <ThemeProvider>{children}</ThemeProvider>
          </AuthProvider>
        </SupabaseProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
