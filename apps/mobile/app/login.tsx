import { AuthForm } from '@woven/ui';
import { Redirect } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { authService } from '../src/auth/client';
import { useAuth } from '../src/providers/AuthProvider';

/** Email + password auth (T-0308): sign in, sign up and password recovery. */
export default function LoginScreen() {
  const { isAuthenticated } = useAuth();

  // On success the auth listener flips isAuthenticated and this redirects.
  if (isAuthenticated) return <Redirect href="/home" />;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="px-margin-mobile py-lg">
        <AuthForm
          onSignIn={async (email, password) => {
            await authService.signIn(email, password);
          }}
          onSignUp={async (email, password) => !(await authService.signUp(email, password))}
          // The link opens the web app, where the new password is chosen.
          onForgotPassword={(email) => authService.requestPasswordReset(email)}
        />
      </View>
    </ScrollView>
  );
}
