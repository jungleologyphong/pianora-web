import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';

const root = process.cwd();
const outDir = path.join(root, 'dist');

const assets = [
  'Pianora.css',
  'Pianora-bia.css',
  'Pianora-bia2.css',
  'Pianora-nhac.js',
  'Pianora-luyen-ngon.js',
  'Pianora-dan.js',
  'Pianora-hand.js',
  'Pianora-hand3d.js',
  'Pianora-ngon.js',
  'Pianora-xml.js',
  'Pianora-midi.js',
  'Pianora-tools.js',
  'Pianora-learn.js',
  'Pianora-lab.js',
  'Pianora-piano.js',
  'Pianora-am-thanh.js',
  'Pianora-app.js',
  'Pianora-HUONG-DAN.txt'
];

// 1. Validate every file exists and every JS file parses cleanly
const hash = crypto.createHash('sha256');
for (const file of assets) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) throw new Error(`Missing required asset: ${file}`);
  const buf = fs.readFileSync(full);
  hash.update(file).update(buf);
  if (file.endsWith('.js')) {
    new vm.Script(buf.toString('utf8'), { filename: file });
  }
}
const version = hash.digest('hex').slice(0, 10);

// 2. Clean and recreate dist/
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

let totalBytes = 0;
for (const file of assets) {
  const src = path.join(root, file);
  const dst = path.join(outDir, file);
  fs.copyFileSync(src, dst);
  totalBytes += fs.statSync(dst).size;
}

// 3. Build web icon + PWA manifest
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a" x2=".82" y2="1"><stop stop-color="#9b72ff"/><stop offset="1" stop-color="#6336db"/></linearGradient></defs><rect fill="url(#a)" width="64" height="64" rx="18"/><g fill="#fff"><path d="M12 24q0-3.2 2.9-4.3l7.3-2.7V46q0 3-2.9 3H15q-3 0-3-3Z"/><path d="M27 16l10.2-3.6V46q0 3-2.9 3H30q-3 0-3-3Z"/><path d="M42.2 11l4.4-1.5q5.8-1.9 5.8 4.4V46q0 3-2.9 3h-4.4q-2.9 0-2.9-3Z"/></g><g fill="#7849eb"><rect x="19" y="13" width="10.3" height="22.5" rx="2.3"/><rect x="34.6" y="9.1" width="10.2" height="22.5" rx="2.3"/></g><path d="M10.2 22.4 53.8 7.1" stroke="#8759f1" stroke-width="2.9"/></svg>`;
fs.writeFileSync(path.join(outDir, 'icon.svg'), iconSvg, 'utf8');

const manifest = {
  name: 'Pianora – Phòng tập piano',
  short_name: 'Pianora',
  description: 'Tự học piano ngoại tuyến với 36 bài học, 36 bài luyện ngón, tiếng Yamaha/Kawai mã nguồn mở, bàn tay 3D/4D và chuyển đổi sheet nhạc tự động.',
  start_url: './index.html',
  scope: './',
  display: 'standalone',
  background_color: '#f7f8fc',
  theme_color: '#7146ed',
  lang: 'vi',
  icons: [
    { src: './icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
  ]
};
fs.writeFileSync(path.join(outDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2), 'utf8');

// 4. Build cache-busted, PWA-enabled index.html and Pianora.html
let html = fs.readFileSync(path.join(root, 'Pianora.html'), 'utf8');
for (const file of assets) {
  if (file.endsWith('.css') || file.endsWith('.js')) {
    html = html.replaceAll(`"${file}"`, `"${file}?v=${version}"`);
  }
}
const pwaHead = `<link rel="manifest" href="manifest.webmanifest">
<meta property="og:title" content="Pianora – Phòng tập piano">
<meta property="og:description" content="36 bài học, 36 bài luyện ngón & rải hợp âm, âm thanh Yamaha/Kawai mã nguồn mở, mô phỏng tay WebGL 3D/4D và nhập sheet MusicXML/MXL/MIDI/ABC.">
<meta property="og:type" content="website">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Pianora">
`;
const swReg = `<script>
// Lazy-load built-in 790 KB TimGM6mb sample bank after first paint for faster initial web load
(function(){
  function loadBank(){
    var s=document.createElement('script');
    s.src='Pianora-piano.js?v=${version}';
    s.async=true;
    s.onload=function(){window.dispatchEvent(new Event('pianora-bank-ready'));};
    document.head.appendChild(s);
  }
  window.addEventListener('load',function(){
    if('requestIdleCallback' in window)requestIdleCallback(loadBank,{timeout:1200});
    else setTimeout(loadBank,120);
  });
})();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js?v=${version}').catch(() => {}));
}
</script>
</body>`;
html = html.replace(`<script src="Pianora-piano.js?v=${version}" defer></script>`, '');
html = html.replace('</head>', `${pwaHead}</head>`).replace('</body>', swReg);

fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(outDir, 'Pianora.html'), html, 'utf8');
totalBytes += fs.statSync(path.join(outDir, 'index.html')).size;

// 5. Build offline-first Service Worker (exclude heavy Pianora-piano.js from initial install; cached lazily on first fetch)
const precache = ['./', './index.html', './manifest.webmanifest', './icon.svg', ...assets.filter(a => !a.endsWith('.txt') && a !== 'Pianora-piano.js').map(a => `./${a}?v=${version}`)];
const sw = `'use strict';
const CACHE = 'pianora-web-${version}';
const ASSETS = ${JSON.stringify(precache, null, 2)};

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
`;
fs.writeFileSync(path.join(outDir, 'sw.js'), sw, 'utf8');

// 6. GitHub Pages .nojekyll marker
fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

console.log(`Web build ready in dist/ (version ${version}, ${assets.length + 4} files, ${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
