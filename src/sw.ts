/// <reference lib="WebWorker" />
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope;

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

// Handle push events — show a notification to the user
self.addEventListener('push', (event: PushEvent) => {
  if (!event.data) return;

  const data = event.data.json();
  const title = data.title || 'Syncura Reminder';
  const options = {
    body: data.body || 'Time to check in on your habit!',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { habitId: data.habitId, url: data.url || '/' },
    actions: [
      { action: 'mark-done', title: '✅ Mark Done' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
  } as NotificationOptions;

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification click events
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const { action } = event;
  const { habitId, url } = event.notification.data || {};

  if (action === 'mark-done' && habitId) {
    // Call the quick-complete Supabase Edge Function
    const supabaseUrl = (self as any).__SUPABASE_URL__ || '';
    const supabaseAnonKey = (self as any).__SUPABASE_ANON_KEY__ || '';

    event.waitUntil(
      fetch(`${supabaseUrl}/functions/v1/quick-complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({ habitId }),
      }).catch(console.error)
    );
    return;
  }

  // Default: open/focus the app
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const appUrl = url || '/';
      for (const client of clients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return (client as WindowClient).focus();
        }
      }
      return self.clients.openWindow(appUrl);
    })
  );
});
