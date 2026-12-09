const FALLBACK_URL = '/';

self.addEventListener('push', event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = typeof payload.title === 'string' && payload.title.trim()
    ? payload.title.trim()
    : 'Native Esports';
  const options = {
    body: typeof payload.body === 'string' ? payload.body : 'You have a new message.',
    icon: '/favicon.png',
    badge: '/favicon.png',
    tag: typeof payload.tag === 'string' ? payload.tag : 'native-notification',
    renotify: true,
    data: { url: typeof payload.url === 'string' ? payload.url : FALLBACK_URL }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const raw = event.notification.data && event.notification.data.url;
  let target = FALLBACK_URL;
  try {
    const url = new URL(typeof raw === 'string' ? raw : FALLBACK_URL, self.location.origin);
    if (url.origin === self.location.origin) target = url.href;
  } catch {}
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => {
      try { return new URL(client.url).origin === self.location.origin; } catch { return false; }
    });
    if (existing) {
      await existing.focus();
      if ('navigate' in existing) await existing.navigate(target);
      else existing.postMessage({ type: 'NATIVE_NOTIFICATION_OPEN', url: target });
      return;
    }
    await self.clients.openWindow(target);
  })());
});
