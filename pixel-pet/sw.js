/* Kill-switch для старого service worker Pixel Pet 1.x (кэш pixel-pet-v23).
   Новое приложение service worker не использует. Этот файл нужен только для
   того, чтобы браузеры вернувшихся посетителей обновили и удалили старый SW:
   при следующей проверке обновления браузер загрузит этот скрипт, он
   активируется, очистит кэши старой версии и снимется с регистрации. */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((k) => k.startsWith('pixel-pet')).map((k) => caches.delete(k))
        );
      } catch (e) {
        /* кэш может быть недоступен — не мешаем активации */
      }
      try {
        await self.registration.unregister();
      } catch (e) {
        /* уже снят */
      }
    })()
  );
});
