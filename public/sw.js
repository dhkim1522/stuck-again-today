// 홈 화면에 설치할 수 있게 하는 작은 서비스 워커. 한 번 받은 게임 파일을 기억해 두어 다음에 빨리 연다.
// 새 판이 올라오면 먼저 새 파일을 받아 보고(네트워크 먼저), 안 되면 기억해 둔 것을 쓴다.
// 닫아 둔 동안의 알림(V3-5): 서버(server/src/push.ts)가 보낸 웹 푸시를 알림으로 띄우고, 누르면 게임을 연다.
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

// 사파리(아이폰·맥)는 푸시를 받고 알림을 띄우지 않으면 구독을 끊는다. 그래서 사파리는 보고 있어도 띄운다
const strict = /Safari/.test(self.navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|Firefox|FxiOS/.test(self.navigator.userAgent);

self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    (async () => {
      // 게임 화면을 보고 있으면 게임이 알려 준다 (켜 둔 동안의 알림처럼 보고 있을 때는 보내지 않는다)
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (!strict && wins.some((w) => w.visibilityState === 'visible')) return;
      await self.registration.showNotification(d.title || '오늘도 물렸다', {
        body: d.body || '',
        tag: d.tag || undefined,
        icon: './icon-192.png',
        badge: './icon-192.png',
        data: { url: self.registration.scope },
      });
    })(),
  );
});

// 알림을 누르면: 열려 있는 게임 창이 있으면 그 창으로, 없으면 새로 연다
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const w = wins.find((x) => x.url.startsWith(self.registration.scope)) ?? wins[0];
      if (w) return w.focus();
      return self.clients.openWindow((e.notification.data && e.notification.data.url) || self.registration.scope);
    })(),
  );
});
