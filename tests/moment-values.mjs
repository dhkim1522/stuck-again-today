// 특별 장면 네 개를 시간 간격을 두고 찍고, 같은 순간 저장된 계좌 값과 견주려고 값을 뽑는다.
//   node tests/moment-values.mjs   (결과 tests/out/moments/)
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'moments');
const srv = await startPreview(4180);
const c = await launch();
const items = [];
try {
  for (const [h, name, delays] of [
    ['#1830-moment-upper-still', 'upper', [0, 2500]],
    ['#1930-moment-bigloss-still', 'bigloss', [0, 2500]],
    ['#1930-moment-bigwin-still', 'bigwin', [0, 2500]],
    ['#1830-moment-payday-still', 'payday', [0, 1500, 2500, 4000]],
  ]) {
    await c.goto(`${srv.base}${h}`, 1500);
    console.log(`\n[${name}] 화면 글:`, (await c.text()).replace(/\s+/g, ' ').slice(0, 200));
    let prev = 0;
    for (const d of delays) {
      await sleep(d - prev); prev = d;
      const f = join(OUT, `${name}-${d}.png`);
      await c.shot(f);
      items.push({ file: f, title: `${name} +${d}ms ${h}` });
    }
  }
  gallery(items, join(OUT, 'index.html'), '특별 장면 시간별');
} finally { c.close(); srv.stop(); }
