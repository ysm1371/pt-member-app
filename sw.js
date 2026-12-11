const CACHE_NAME = 'pt-member-app-v5';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css?v=5',
  './app-core.js?v=5',
  './app-workout.js?v=3',
  './app-views.js?v=3',
  './manifest.json',
  './icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Firebase 실시간 통신 및 외부 도메인은 캐시하지 않고 바로 네트워크 연결
  if (
    url.origin !== self.location.origin ||
    url.hostname.includes('firebasedatabase.app') ||
    url.hostname.includes('firebaseio.com')
  ) {
    return;
  }

  // 앱 파일은 항상 최신 버전을 먼저 받아오고, 오프라인일 때만 캐시 사용
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
