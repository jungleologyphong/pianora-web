'use strict';
const CACHE = 'pianora-web-f58201dc81';
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./Pianora.css?v=f58201dc81",
  "./Pianora-bia.css?v=f58201dc81",
  "./Pianora-bia2.css?v=f58201dc81",
  "./Pianora-nhac.js?v=f58201dc81",
  "./Pianora-luyen-ngon.js?v=f58201dc81",
  "./Pianora-dan.js?v=f58201dc81",
  "./Pianora-hand.js?v=f58201dc81",
  "./Pianora-hand3d.js?v=f58201dc81",
  "./Pianora-ngon.js?v=f58201dc81",
  "./Pianora-xml.js?v=f58201dc81",
  "./Pianora-midi.js?v=f58201dc81",
  "./Pianora-tools.js?v=f58201dc81",
  "./Pianora-learn.js?v=f58201dc81",
  "./Pianora-lab.js?v=f58201dc81",
  "./Pianora-am-thanh.js?v=f58201dc81",
  "./Pianora-app.js?v=f58201dc81"
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('pianora-web-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, clone));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
