// 홈 화면에 설치할 수 있게 하는 작은 서비스 워커. 한 번 받은 게임 파일을 기억해 두어 다음에 빨리 연다.
// 새 판이 올라오면 먼저 새 파일을 받아 보고(네트워크 먼저), 안 되면 기억해 둔 것을 쓴다.
const CACHE = 'stuck-again-today-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req)),
  );
});
