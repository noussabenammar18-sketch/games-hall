// عامل الخدمة: يخزن ملفات التطبيق ليعمل دون إنترنت
const CACHE = 'games-hall-v10';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './js/main.js',
  './js/i18n.js',
  './js/settings.js',
  './js/sfx.js',
  './js/difficulty.js',
  './js/version.js',
  './js/games/snake.js',
  './js/games/pool.js',
  './js/games/chess.js',
  './js/games/dominoes.js',
  './js/games/memory.js',
  './js/games/tictactoe.js',
  './js/games/drive.js',
  './js/games/race.js',
  './js/games/mrwhite.js',
  './js/games/glowhockey.js',
  './js/games/ballpool.js',
  './js/games/ludo.js',
  './js/games/2048.js',
  './js/games/connect4.js',
  './js/games/minesweeper.js',
  './js/games/pong.js',
  './js/games/breakout.js',
  './js/games/mole.js',
  './js/games/simon.js',
  './js/games/tetris.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        // تجاوز أي نسخة قديمة مخزنة حتى تُحفظ الملفات الجديدة فعلاً
        Promise.all(
          ASSETS.map((url) =>
            fetch(new Request(url, { cache: 'reload' })).then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// الشبكة أولاً: نجلب أحدث نسخة، وعند انقطاع الإنترنت نستخدم المخزن
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then((hit) => hit || caches.match('./index.html'))
      )
  );
});
