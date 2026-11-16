// 새 메시지 알림 한 줄이 내려오는 모습 (화면 확인 꼬리표 -msg, 1.5초 뒤 은빈 새 메시지). 시간마다 캡처하고 위치·투명도를 찍는다.
//   node tests/alert-shot.mjs [게임 주소]   → tests/out/alert/*.png
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/chrome.mjs';

const BASE = process.argv[2] ?? 'https://stuck-again-today-test.dhplay.workers.dev/';
const OUT = join(import.meta.dirname, 'out', 'alert');
mkdirSync(OUT, { recursive: true });
const c = await launch({ port: 9461 });
await c.goto(`${BASE}#1100-d8-hold-msg`, 1000);
let at = 0;
for (const t of [3000, 4000, 4500, 5000, 6000, 8000]) {
  await sleep(t - at);
  at = t;
  await c.shot(join(OUT, `msg-${t}.png`));
  const info = await c.eval(`(()=>{const a=document.querySelector('.alert');if(!a)return '(없음)';const r=a.getBoundingClientRect();return a.innerText.replace(/\\n/g,' / ')+' | '+Math.round(r.top)+'..'+Math.round(r.bottom)+' op '+getComputedStyle(a).opacity})()`);
  console.log(t, info);
}
c.close();
