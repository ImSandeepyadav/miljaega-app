/**
 * useFcm — registers the device for push and keeps the token synced
 * (registerFcmToken). Live mode wires @react-native-firebase/messaging; mock mode
 * registers a placeholder token so the flow is exercised without native push.
 * Call once, high in the customer tree, when signed in.
 */
import { useEffect } from 'react';
import { USE_MOCKS } from '../config';
import { api } from '../api';

export function useFcm(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    if (USE_MOCKS) {
      api.registerFcmToken(`mock-token-${Date.now()}`).catch(() => {});
      return;
    }

    let unsubMessage: (() => void) | undefined;
    let unsubRefresh: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      // Lazy require so mock builds never load native messaging.
      const messaging = require('@react-native-firebase/messaging');
      const {
        getMessaging,
        requestPermission,
        getToken,
        onMessage,
        onTokenRefresh,
        AuthorizationStatus,
      } = messaging;
      const m = getMessaging();

      const status = await requestPermission(m);
      const ok =
        status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
      if (!ok || cancelled) return;

      const token = await getToken(m);
      if (token && !cancelled) await api.registerFcmToken(token);

      unsubRefresh = onTokenRefresh(m, (t: string) => api.registerFcmToken(t));
      unsubMessage = onMessage(m, async () => {
        // Foreground push arrived; the in-app ⚡notifications list already updates
        // via Firestore, so nothing else is required here for now.
      });
    })().catch(() => {});

    return () => {
      cancelled = true;
      unsubMessage?.();
      unsubRefresh?.();
    };
  }, [enabled]);
}
