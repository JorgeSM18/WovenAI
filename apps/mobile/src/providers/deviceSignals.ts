import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { authService } from '../auth/client';

/** Tells TanStack Query and Auth what a browser knows by itself: whether there is a
 *  connection and whether the app is in the foreground. Refreshes stale data (signed
 *  image URLs included) and resumes pending work on return. Call once. */
export function connectDeviceSignals(): void {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
  );
  const onChange = (active: boolean) => {
    focusManager.setFocused(active);
    authService.setAutoRefresh(active);
  };
  onChange(AppState.currentState === 'active');
  AppState.addEventListener('change', (state) => onChange(state === 'active'));
}
