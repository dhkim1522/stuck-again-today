// 특별 장면의 폰 숫자를 같은 날 같은 순간 폰(내 주식 탭)·수첩(가계부 칸)의 실제 값과 견준다.
//   node tests/moment-phone-cross.mjs
import { join } from 'node:path';
import { launch, startPreview } from './lib/chrome.mjs';

const srv = await startPreview(4180);
const c = await launch();
const sq = (s) => s.replace(/\s+/g, ' ').trim();
try {
  for (const [i, h] of ['#1830-moment-upper-open-still', '#1930-moment-bigloss-open-still', '#1930-moment-bigwin-open-still', '#1830-moment-payday-note-home-still'].entries()) {
    await c.goto(`${srv.base}${h}`, 1500);
    console.log(`\n${h}\n  ${sq(await c.text()).slice(0, 520)}`);
    await c.shot(join(import.meta.dirname, 'out', 'moments', `cross-${i}.png`));
  }
} finally { c.close(); srv.stop(); }
