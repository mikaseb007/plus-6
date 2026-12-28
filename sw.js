// Offline-Betrieb: Die Seite kommt frisch aus dem Netz, ohne Netz aus dem Zwischenspeicher.
// Diese Datei erzeugt build.js, Änderungen gehören dorthin.
const CACHE = 'plus6-ae1bd00113';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

const HOME = new URL('./', self.location).pathname;

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Aufruf der App selbst: erst das Netz, damit Aktualisierungen ankommen; ohne Netz die gespeicherte Seite.
  if (request.mode === 'navigate') {
    if (url.pathname !== HOME && url.pathname !== HOME + 'index.html') return; // andere Dateien des Ordners gehen normal ans Netz
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put('./index.html', copy)); }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Alles andere (Symbole, Manifest): erst der Zwischenspeicher.
  event.respondWith(
    caches.match(request).then(hit => hit || fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(request, copy)); }
      return response;
    }))
  );
});
