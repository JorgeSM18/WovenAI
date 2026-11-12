import { useAuth } from '@woven/data';
import { AuthForm } from '@woven/ui';
import { Navigate, useLocation } from 'react-router';
import { View } from 'react-native';

import { authService } from '../auth/client';

export function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return null;
  // On success the auth listener flips isAuthenticated; return to where the
  // user was headed (AppLayout stored it) or Home.
  if (isAuthenticated) {
    const from: unknown = location.state;
    const target =
      typeof from === 'object' && from !== null && 'from' in from && typeof from.from === 'string'
        ? from.from
        : '/home';
    return <Navigate to={target} replace />;
  }

  return (
    <View className="flex-1 items-center justify-center bg-background p-md">
      <View className="w-full max-w-md">
        <AuthForm
          onSignIn={async (email, password) => {
            await authService.signIn(email, password);
          }}
          onSignUp={async (email, password) => !(await authService.signUp(email, password))}
        />
      </View>
    </View>
  );
}
