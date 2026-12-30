// Nothing is cached, so dashboard data is never stale. Shows a message when offline.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => new Response('You are offline. Reconnect and reload.', { headers: { 'Content-Type': 'text/plain' } })));
});
