// 주소 꼬리표 여러 개를 열어 화면 위 날짜·장소 글과 캡처를 찍는다 (어느 날짜가 월급날·겨울인지 찾을 때).
//   node tests/probe.mjs '#1830-d6-still' '#1830-d7-still' ...   → tests/out/probe/N.png
import { join } from 'node:path';
import { launch, startPreview } from './lib/chrome.mjs';
const srv = await startPreview(4180);
const c = await launch();
let i = 0;
for (const h of process.argv.slice(2)) {
  await c.goto(`${srv.base}${h}`, 1200);
  const head = (await c.text()).replace(/\s+/g, ' ').slice(0, 40);
  const f = join(import.meta.dirname, 'out', 'probe', `${i++}.png`);
  await c.shot(f);
  console.log(i - 1, h, '→', head);
}
c.close();
srv.stop();
