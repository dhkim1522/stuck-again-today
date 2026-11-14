// d12 차 출근길(-still)에서 생활 카드가 빈 채로 찍히는지: 기다린 시간별로 글을 본다.
//   node tests/card-blank.mjs
import { join } from 'node:path';
import { launch, sleep, startPreview } from './lib/chrome.mjs';
const srv = await startPreview(4180);
const c = await launch();
try {
  for (const h of ['#0745-d12-drive-still', '#0745-d7-drive-still']) {
    await c.goto(`${srv.base}${h}`, 1500);
    for (const w of [0, 1500, 3000]) {
      await sleep(w);
      const t = await c.eval(`(()=>{const l=document.querySelector('.event-layer');return l?l.innerText.replace(/\\s+/g,' '):'(카드 없음)'})()`);
      console.log(h, `+${w}ms`, t.slice(0, 80));
    }
    await c.shot(join(import.meta.dirname, 'out', 'car', `card-${h.slice(6, 9)}.png`));
  }
} finally { c.close(); srv.stop(); }
