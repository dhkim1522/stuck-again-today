// 사계절 장면 표본: 실제 날짜 조건(계절·장마·은행잎·겨울·눈·연말)에서 장면이 어떻게 뜨는지 주소 꼬리표로 연다.
//   PLAY_BASE=https://stuck-again-today-test.dhplay.workers.dev/ node tests/season-check.mjs
//   (PLAY_BASE가 없으면 로컬 빌드). 날짜 찾기: npx tsx tests/season-find.ts <시작일>  (오늘 2026-11-16 기준 d0)
// 결과: tests/out/season/*.png, tests/out/season/sheet.png(한 장에 모음)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'season');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const srv = process.env.PLAY_BASE ? null : await startPreview(4180);
const BASE = process.env.PLAY_BASE ?? srv.base;
const c = await launch({ port: 9395 });
const SAMPLES = [
  ['d0', '가을(11/16, 은행잎 끝난 뒤) 오늘'],
  ['d95', '봄 4/6 맑음'],
  ['d134', '장마 6/2 비'],
  ['d150', '여름 6/24 맑음'],
  ['d229', '은행잎 10/21'],
  ['d40', '겨울 1/14'],
  ['d55', '겨울 눈 2/4'],
  ['d27', '연말 12/23'],
  ['d28', '크리스마스이브 12/24'],
];
const TIMES = ['0705', '0750', '1000', '1830', '2130'];
const cells = [];
const ONLY = process.env.ONLY?.split(',');
for (const [d, label] of SAMPLES.filter(([d]) => !ONLY || ONLY.includes(d))) {
  for (const t of TIMES) {
    await c.send('Page.navigate', { url: `${BASE}#${t}-${d}-still` });
    await sleep(d === 'd0' ? 1800 : 3500);
    await c.send('Page.reload', { ignoreCache: true });
    // 먼 날짜는 세계를 그날까지 계산하느라 오래 걸린다(헤더 날짜 글이 뜰 때까지 최대 90초)
    for (let i = 0; i < 90; i++) {
      await sleep(1000);
      if (/\d+월 \d+일/.test((await c.text()).slice(0, 60))) break;
    }
    await sleep(1500);
    // 자산이 천만 원을 넘은 날짜는 "투룸으로 이사할까?" 갈림길이 장면을 덮으니 "아직은 천천히"로 치운다(집은 원룸 그대로)
    const dismissed = await c.eval(`(()=>{const els=[...document.querySelectorAll('button,[role=button],div,span')].filter(e=>e.children.length===0&&e.textContent.trim().startsWith('아직은'));if(!els.length)return false;(els[0].closest('button,[role=button]')??els[0]).click();return true})()`);
    if (dismissed) {
      await sleep(1500);
      await c.clickExact('확인');
      await sleep(2500);
    }
    const head = ((await c.text()).replace(/\s+/g, ' ').slice(0, 40));
    const f = join(OUT, `${d}-${t}.png`);
    await c.shot(f);
    cells.push({ f, d, t, label, head });
    console.log(d, t, label, '→', head);
  }
}
const imgs = cells.map((x) => `<figure><img src="data:image/png;base64,${readFileSync(x.f).toString('base64')}"><figcaption>${x.label} ${x.t}<br>${x.head}</figcaption></figure>`).join('');
writeFileSync(join(OUT, 'sheet.html'), `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#222;color:#ddd;font:12px sans-serif}.g{display:grid;grid-template-columns:repeat(${TIMES.length},250px);gap:4px;padding:4px}figure{margin:0}img{width:250px;display:block}</style><div class=g>${imgs}</div>`);
c.close();
srv?.stop();
