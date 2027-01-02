const CACHE_NAME = 'care-dice-shell-v32';
const APP_SHELL = [
  './',
  './rotate.js',
  './rotate.css',
  './baby.js',
  './baby.css',
  './od91.html',
  './styles.css',
  './creature-motion.css',
  './phone.css',
  './phone-theme.js',
  './phone-settings.js',
  './dice.js',
  './battle-scene.js',
  './battle-scene.css',
  './config.js',
  './combat.js',
  './creatures.js',
  './art-kit.js',
  './art-animals.js',
  './animals.js',
  './habitats.js',
  './art-scene-kit.js',
  './scenes.js',
  './storage.js',
  './social.js',
  './controls.js',
  './care.js',
  './ui.js',
  './multiplayer.js',
  './supabase-config.js',
  './supabase-client.js',
  './manifest.webmanifest',
  './icon.svg',
  './updates.js',
  './updates.css',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('./od91.html');
        }
        return Response.error();
      })
  );
});
