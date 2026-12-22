import { AuthProvider as SharedAuthProvider } from '@woven/data';
import type { ReactNode } from 'react';

import { authService } from '../auth/client';
import { clearUserStores } from './localStores';

// Session state lives in @woven/data (shared with web); this binds the mobile client.
export { useAuth } from '@woven/data';

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SharedAuthProvider authService={authService} onUserChange={clearUserStores}>
      {children}
    </SharedAuthProvider>
  );
}
