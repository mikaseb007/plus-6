// Setzt die Web-App aus den Quelltexten in src/ zusammen.
// Aufruf: node build.js   (braucht nur Node, keine Pakete)
// Ergebnis: index.html, manifest.webmanifest und sw.js im Hauptordner.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = __dirname;
const src = name => fs.readFileSync(path.join(root, 'src', name), 'utf8');

const HEAD = [
  '<meta name="description" content="Trainingsplan mit Übungsanleitungen, Timer, Rezepten und Fortschritt.">',
  '<meta name="robots" content="noindex">',
  '<meta name="theme-color" content="#F2F2F7" media="(prefers-color-scheme: light)">',
  '<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<meta name="apple-mobile-web-app-title" content="Plus 6">',
  '<meta name="format-detection" content="telephone=no">',
  '<link rel="manifest" href="manifest.webmanifest">',
  '<link rel="apple-touch-icon" href="icons/icon-180.png">',
  '<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">'
].join('\n');

// Die Seite: eine einzige Datei, Stil und Skript stecken mit drin.
function page(config, head) {
  const parts = {fig: src('fig.js'), data: src('data.js'), app: src('main.js')};
  for (const [name, code] of Object.entries(parts)) {
    if (/<\/script/i.test(code)) throw new Error(name + ' enthält </script');
  }
  let out = src('shell.html');
  const fill = [
    ['<!--__HEAD__-->', head],
    ['/*__CFG__*/', 'const CFG = ' + JSON.stringify(config) + ';'],
    ['/*__FIG__*/', parts.fig.trim()],
    ['/*__DATA__*/', parts.data.trim()],
    ['/*__APP__*/', parts.app.trim()]
  ];
  for (const [mark, text] of fill) {
    if (!out.includes(mark)) throw new Error('Marker fehlt: ' + mark);
    out = out.replace(mark, () => text);
  }
  return out;
}

function build() {
  const html = page({standalone: true}, HEAD);
  // Die Version hängt am Inhalt: Ändert sich die Seite, holt der Service Worker sie neu.
  const version = crypto.createHash('sha256').update(html).digest('hex').slice(0, 10);

  fs.writeFileSync(path.join(root, 'index.html'), html);

  fs.writeFileSync(path.join(root, 'manifest.webmanifest'), JSON.stringify({
    name: 'Plus 6',
    short_name: 'Plus 6',
    description: 'Trainingsplan mit Übungsanleitungen, Timer, Rezepten und Fortschritt.',
    lang: 'de',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F2F2F7',
    theme_color: '#F2F2F7',
    icons: [
      {src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png'},
      {src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png'},
      {src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'}
    ]
  }, null, 2) + '\n');

  fs.writeFileSync(path.join(root, 'sw.js'), `// Offline-Betrieb: Die Seite kommt frisch aus dem Netz, ohne Netz aus dem Zwischenspeicher.
// Diese Datei erzeugt build.js, Änderungen gehören dorthin.
const CACHE = 'plus6-${version}';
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
`);

  return {html, version};
}

module.exports = {page, build};

if (require.main === module) {
  const result = build();
  console.log('index.html: ' + result.html.length + ' Zeichen, Version ' + result.version);
}
