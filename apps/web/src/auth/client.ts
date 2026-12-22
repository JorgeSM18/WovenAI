import { createAuthService, createWovenClient } from '@woven/api';

// Public config, injected at build time via VITE_* env (see .env.example).
// Only the publishable (anon) key belongs here — never the service_role key.
const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.',
  );
}

// The browser persists the session in localStorage (mobile uses secure storage).
export const supabase = createWovenClient({
  url,
  publishableKey,
  storage: window.localStorage,
  detectSessionInUrl: true,
});

export const authService = createAuthService(supabase);
