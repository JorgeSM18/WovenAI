import NetInfo from '@react-native-community/netinfo';
import { usePendingCutouts } from '@woven/data';
import { useEffect } from 'react';

import { useAuth } from './AuthProvider';

/**
 * Keeps every garment's cutout up to date (T-0902). The pending work is read
 * from the database (usePendingCutouts), so it survives closing the app; this
 * only adds the mobile trigger: retry when connectivity returns. Renders nothing.
 */
export function BackgroundRemovalDrain() {
  const { session } = useAuth();
  const retry = usePendingCutouts(session?.user.id ?? '');

  useEffect(
    () =>
      NetInfo.addEventListener((state) => {
        if (state.isConnected) retry();
      }),
    [retry],
  );

  return null;
}
