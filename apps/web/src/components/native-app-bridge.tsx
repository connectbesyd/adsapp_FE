'use client';

import { type ApiClient } from '@adsapp/api';
import { Capacitor } from '@capacitor/core';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { staffApi, userApi } from '@/lib/api';
import { hasNativePlugin, isNativeApp } from '@/lib/native';
import { useStaffSession, useUserSession } from '@/lib/session';

/**
 * The API's FCM token endpoints (NotificationsController), the same ones a
 * browser would use: the backend's PushService sends to every token of a user.
 */
const PUSH_TOKENS_PATH = '/notifications/push-tokens';
const REMOVE_PUSH_TOKEN_PATH = '/notifications/push-tokens/remove';

/**
 * The Android channel pushes arrive in (named in Settings → Apps → Adsapp →
 * Notifications). AndroidManifest.xml names it as FCM's default channel.
 */
const CHANNEL = {
  id: 'updates',
  name: 'Updates',
  description: 'Orders, offers and your shop',
  importance: 4,
} as const;

/** This device's push token, once FCM gave one; dropped from the API on logout. */
let pushToken: string | null = null;

/** A path in this app, from an app link or a push's `data.link` (PushService). */
function appPath(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const url = new URL(raw);
    return url.host === window.location.host ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}

/**
 * Native glue for the Android app (apps/mobile), mounted once in Providers.
 * Renders nothing and does nothing in a browser.
 *
 * - App links (https://<site>/...) open the matching screen.
 * - Coming back to the app loads the shop's package again: owners pay for it in
 *   their browser (`useCanBuy`).
 * - Push (only in builds with Firebase, see apps/mobile/README.md): asks for
 *   permission after login, saves the token for each logged-in session, opens
 *   `data.link` on tap, and removes the token from a session before it logs out.
 */
export function NativeAppBridge() {
  const router = useRouter();
  const queries = useQueryClient();
  const user = useUserSession().status;
  const staff = useStaffSession().status;
  // The sessions a new push token is registered for.
  const sessions = useRef<ApiClient[]>([]);
  useEffect(() => {
    sessions.current = [
      user === 'authenticated' && userApi,
      staff === 'authenticated' && staffApi,
    ].filter((c): c is ApiClient => !!c);
  }, [user, staff]);

  // App links and push listeners, once.
  useEffect(() => {
    if (!isNativeApp()) return;
    const handles: Promise<{ remove: () => Promise<void> }>[] = [];
    let alive = true;

    void import('@capacitor/app').then(({ App }) => {
      if (!alive) return;
      handles.push(
        App.addListener('appUrlOpen', ({ url }) => {
          const path = appPath(url);
          if (path) router.push(path);
        }),
        App.addListener('resume', () => {
          for (const key of ['owner-shop', 'billing', 'payments'])
            void queries.invalidateQueries({ queryKey: [key] });
        }),
      );
    });

    if (hasNativePlugin('PushNotifications')) {
      void import('@capacitor/push-notifications').then(({ PushNotifications }) => {
        if (!alive) return;
        handles.push(
          PushNotifications.addListener('registration', ({ value }) => {
            pushToken = value;
            const device = Capacitor.getPlatform() === 'ios' ? 'iPhone app' : 'Android app';
            for (const client of sessions.current) {
              void client.post(PUSH_TOKENS_PATH, { token: value, device }).catch(() => undefined);
            }
          }),
          PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
            const path = appPath((notification.data as Record<string, unknown> | undefined)?.link);
            if (path) router.push(path);
          }),
          // In the foreground Android shows nothing by itself.
          PushNotifications.addListener('pushNotificationReceived', (n) => {
            const path = appPath((n.data as Record<string, unknown> | undefined)?.link);
            toast(n.title ?? 'Adsapp', {
              description: n.body,
              action: path ? { label: 'Open', onClick: () => router.push(path) } : undefined,
            });
          }),
        );
      });
    }

    return () => {
      alive = false;
      handles.forEach((h) => void h.then((l) => l.remove()));
    };
  }, [router, queries]);

  // After a login, ask for notifications and (re)register the token.
  const loggedIn = user === 'authenticated' || staff === 'authenticated';
  useEffect(() => {
    if (!loggedIn || !hasNativePlugin('PushNotifications')) return;
    void (async () => {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      let perm = await PushNotifications.checkPermissions();
      if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
        perm = await PushNotifications.requestPermissions();
      }
      if (perm.receive !== 'granted') return;
      if (Capacitor.getPlatform() === 'android') await PushNotifications.createChannel(CHANNEL);
      await PushNotifications.register();
    })().catch(() => undefined);
  }, [loggedIn, user, staff]);

  // A logout takes this device's token off that account first, while the
  // session can still call the API; otherwise its pushes keep coming here.
  useEffect(() => {
    if (!hasNativePlugin('PushNotifications')) return;
    const stops = [userApi, staffApi].map((client) =>
      client.session.beforeLogout(async () => {
        if (pushToken) await client.post(REMOVE_PUSH_TOKEN_PATH, { token: pushToken });
      }),
    );
    return () => stops.forEach((stop) => void stop());
  }, []);

  return null;
}
