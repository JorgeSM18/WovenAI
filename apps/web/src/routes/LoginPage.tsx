import { useAuth } from '@woven/data';
import { AuthForm, NewPasswordForm } from '@woven/ui';
import { Navigate, useLocation } from 'react-router';
import { ScrollView, View } from 'react-native';

import { authService } from '../auth/client';

export function LoginPage() {
  const { isAuthenticated, isLoading, isRecovering, finishRecovery } = useAuth();
  const location = useLocation();

  if (isLoading) return null;
  // On success the auth listener flips isAuthenticated; return to where the
  // user was headed (AppLayout stored it) or Home.
  if (isAuthenticated && !isRecovering) {
    const from: unknown = location.state;
    const target =
      typeof from === 'object' && from !== null && 'from' in from && typeof from.from === 'string'
        ? from.from
        : '/home';
    return <Navigate to={target} replace />;
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="grow items-center justify-center px-margin-mobile py-gutter"
    >
      <View role="main" className="w-full max-w-md">
        {isRecovering ? (
          <NewPasswordForm
            onSave={async (password) => {
              await authService.updatePassword(password);
              finishRecovery();
            }}
          />
        ) : (
          <AuthForm
            onSignIn={async (email, password) => {
              await authService.signIn(email, password);
            }}
            onSignUp={async (email, password) => !(await authService.signUp(email, password))}
            onForgotPassword={(email) =>
              authService.requestPasswordReset(email, window.location.origin)
            }
          />
        )}
      </View>
    </ScrollView>
  );
}
