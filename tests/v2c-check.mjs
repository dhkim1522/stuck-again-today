// 최신 검수 묶음: 월급날 폰·특별 장면 주문 가능·차 안 폰·겨울 차·단계별 사건 그림
//   node tests/v2c-check.mjs   (npm run build 뒤. 결과 tests/out/v2c/)
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'v2c');
const srv = await startPreview();
const c = await launch();
const items = [];
const flat = async () => (await c.text()).replace(/\s+/g, ' ');
const one = async (h, name, wait = 1800, extra = 0) => {
  await c.goto(`${srv.base}${h}`, wait);
  if (extra) await sleep(extra);
  // 생활 카드가 먼저 떠 있으면 첫 선택지를 눌러 치우고 다시 본다(진짜 소식·장면이 보이게)
  for (let k = 0; k < 14; k++) {
    const hit = await c.eval(`(()=>{const m=document.querySelector('.modal[aria-label^="생활:"]');if(!m)return false;const b=m.querySelector('button');if(!b)return false;b.click();return true})()`);
    if (!hit) break;
    await sleep(1300);
  }
  const f = join(OUT, `${name}.png`);
  await c.shot(f);
  const t = await flat();
  items.push({ file: f, title: `${name} ${h}`, note: t.slice(0, 140) });
  return t;
};
try {
  console.log('== 월급날 폰');
  await c.goto(`${srv.base}#1830-moment-payday-still`, 1500);
  for (const d of [0, 1500, 3000, 4500]) {
    if (d) await sleep(1500);
    const f = join(OUT, `payday-${d}.png`);
    await c.shot(f);
    const t = await flat();
    items.push({ file: f, title: `payday +${d}`, note: t.slice(0, 160) });
    console.log(d, t.slice(0, 220));
  }
  for (const h of ['#1930-moment-bigloss-open-still', '#1930-moment-bigwin-open-still']) {
    const t = await one(h, h.split('-')[2] + '-open', 1800, 2500);
    const i = t.indexOf('주문에 쓸 현금');
    console.log('==', h, i >= 0 ? t.slice(i, i + 40) : t.slice(0, 300));
  }
  for (const [h, n] of [['#0745-drive-still', 'drive-0745'], ['#1830-drive-d1-hold-still', 'drive-1830-hold'], ['#0745-d12-drive-still', 'drive-winter'], ['#1830-drive-d1-still', 'drive-1830']]) {
    console.log('==', n, (await one(h, n, 1800, 1500)).slice(0, 160));
  }
  for (const [t, st] of [['earnings', 'rumor'], ['earnings', 'beat'], ['earnings', 'miss'], ['political-theme', 'deny'], ['rights-offering', 'cancel'], ['youtuber-pick', 'dump'], ['embezzle', 'more'], ['embezzle', 'clear']]) {
    const t2 = await one(`#1410-d40-art.${t}.${st}-still`, `art-${t}-${st}`, 1800, 2000);
    console.log('== art', t, st, t2.slice(0, 120));
  }
  gallery(items, join(OUT, 'index.html'), 'V2 최신 검수');
  console.log('logs', c.logs.filter((l) => /error|EXCEPTION/i.test(l)));
} finally { c.close(); srv.stop(); }
