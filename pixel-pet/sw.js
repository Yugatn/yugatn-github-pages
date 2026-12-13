/* Service worker: офлайн-кеш и установка как приложение */
const CACHE = 'pixel-pet-v5';
const FILES = [
  './', './index.html', './styles.css', './rooms.css', './skills.css', './birth.css',
  './strategy.css', './sleep.css', './meditation.css', './life.css', './growth.css',
  './food.css', './extras.css', './journal.css', './sidebar.css','./praise.css',
  './rooms.js', './skills.js', './birth.js', './strategy.js', './sleep.js',
  './meditation.js', './life.js', './growth.js', './fitness.js', './career.js',
  './food.js', './clean.js', './netjob.js', './planner.js', './hints.js', './journal.js', './textbook.js', './panel.js','./praise.js',
  './game.js', './app.js', './manifest.json', './icon.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
