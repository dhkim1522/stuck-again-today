// 차 안 출퇴근 장면을 여러 날(날씨·계절이 다른) 찍는다. 뜬 카드(.event-layer)는 DOM에서 치우고 찍는다.
//   node tests/car-days.mjs   → tests/out/car/index.html
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'car');
const srv = await startPreview(4180);
const c = await launch();
const items = [];
try {
  const days = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [2, 4, 6, 9, 12, 14, 17, 20];
  for (const d of days) {
    for (const hm of ['0745', '1830']) {
      const h = `#${hm}-d${d}-drive-still`;
      await c.goto(`${srv.base}${h}`, 1800);
      await sleep(1500);
      await c.eval(`document.querySelectorAll('.event-layer').forEach(e=>e.remove())`);
      await sleep(300);
      const f = join(OUT, `${hm}-d${d}.png`);
      await c.shot(f);
      const head = (await c.text()).replace(/\s+/g, ' ').slice(0, 40);
      items.push({ file: f, title: h, note: head });
      console.log(h, head);
    }
  }
  gallery(items, join(OUT, 'index.html'), '차 안 출퇴근 날별');
} finally { c.close(); srv.stop(); }
