import type { AuthService, Session } from '@woven/api';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type AuthState = {
  session: Session | null;
  isAuthenticated: boolean;
  /** True until the initial session lookup resolves (avoid gate flicker). */
  isLoading: boolean;
  /** Signed in through the recovery link: a new password must be chosen first. */
  isRecovering: boolean;
  finishRecovery: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

/** Real session state backed by Supabase Auth (T-0302): the persisted session
 *  on mount plus live sign-in/out updates. Shared by mobile and web; each app
 *  passes its own `authService` (it owns the platform-specific client). */
export function AuthProvider({
  authService,
  onUserChange,
  children,
}: {
  authService: AuthService;
  /** Clears what the app keeps of the user outside the query cache (stores). Must
   *  be a stable reference. */
  onUserChange?: () => void;
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRecovering, setIsRecovering] = useState(false);
  const queryClient = useQueryClient();
  const userId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    // Another person on the same device must never see the previous one's data.
    const apply = (next: Session | null) => {
      const nextId = next?.user.id ?? null;
      if (userId.current && userId.current !== nextId) {
        queryClient.clear();
        onUserChange?.();
      }
      userId.current = nextId;
      setSession(next);
    };

    authService
      .getSession()
      .then((s) => {
        if (active) apply(s);
      })
      .catch(() => {
        if (active) apply(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const unsubscribe = authService.onChange((event, s) => {
      apply(s);
      if (event === 'PASSWORD_RECOVERY') setIsRecovering(true);
      if (event === 'SIGNED_OUT') setIsRecovering(false);
      setIsLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authService, queryClient, onUserChange]);

  return (
    <AuthContext.Provider
      value={{
        session,
        isAuthenticated: session !== null,
        isLoading,
        isRecovering,
        finishRecovery: () => setIsRecovering(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
