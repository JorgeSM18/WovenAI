import { AuthForm } from '@woven/ui';
import { Redirect } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { authService } from '../src/auth/client';
import { useAuth } from '../src/providers/AuthProvider';

/**
 * Minimal email + password auth (T-0308). Functional stub so the app is testable;
 * the designed auth UI is still PD-01. Email confirmation should be off on the
 * project so sign-up returns a session immediately.
 */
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
      <View className="p-lg">
        <AuthForm
          onSignIn={async (email, password) => {
            await authService.signIn(email, password);
          }}
          onSignUp={async (email, password) => !(await authService.signUp(email, password))}
        />
      </View>
    </ScrollView>
  );
}
