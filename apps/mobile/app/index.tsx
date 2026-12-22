import { Redirect } from 'expo-router';

import { useAuth } from '../src/providers/AuthProvider';

/** Auth gate (T-0302): the session decides the entry route. Home sends new users to the
 *  onboarding once their profile and wardrobe are known. */
export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null; // native splash covers the initial session lookup
  if (!isAuthenticated) return <Redirect href="/login" />;
  return <Redirect href="/home" />;
}
