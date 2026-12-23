import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import type { WovenClient } from './client';

export type AuthService = ReturnType<typeof createAuthService>;

/**
 * Thin wrapper over Supabase Auth. It's the auth surface the app/hooks consume,
 * since only this package may import supabase-js (dependency boundary). Errors
 * are thrown (never swallowed) so callers can surface them.
 */
export function createAuthService(client: WovenClient) {
  const auth = client.auth;
  return {
    async signIn(email: string, password: string): Promise<Session> {
      const { data, error } = await auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.session;
    },

    /** Returns the session, or null when email confirmation is pending. */
    async signUp(email: string, password: string): Promise<Session | null> {
      const { data, error } = await auth.signUp({ email, password });
      if (error) throw error;
      return data.session;
    },

    async signOut(): Promise<void> {
      const { error } = await auth.signOut();
      if (error) throw error;
    },

    /** Emails a link to choose a new password. It opens the web app (the project's
     *  Site URL unless `redirectTo` is given), where the recovery session starts. */
    async requestPasswordReset(email: string, redirectTo?: string): Promise<void> {
      const { error } = await auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
    },

    /** Keeps the session fresh only while the app is in the foreground (mobile). */
    setAutoRefresh(active: boolean): void {
      void (active ? auth.startAutoRefresh() : auth.stopAutoRefresh());
    },

    /** Updates the signed-in user's password. The server asks for the current one, so an
     *  open session isn't enough to take the account; only a recovery link skips it. */
    async updatePassword(newPassword: string, currentPassword?: string): Promise<void> {
      const { error } = await auth.updateUser({
        password: newPassword,
        ...(currentPassword ? { current_password: currentPassword } : {}),
      });
      if (error) throw error;
    },

    /** Current persisted session, or null when signed out. */
    async getSession(): Promise<Session | null> {
      const { data, error } = await auth.getSession();
      if (error) throw error;
      return data.session;
    },

    /** Subscribes to auth changes; returns an unsubscribe function. */
    onChange(cb: (event: AuthChangeEvent, session: Session | null) => void): () => void {
      const { data } = auth.onAuthStateChange(cb);
      return () => data.subscription.unsubscribe();
    },
  };
}
