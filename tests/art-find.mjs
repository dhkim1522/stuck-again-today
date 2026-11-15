// 단계별 그림 꼬리표가 소식을 못 찾는 사건을 여러 날짜(-d)로 찾아본다. node tests/art-find.mjs
// 결과 tests/out/v2c/art-<사건>-<단계>.png (v2c-check의 같은 이름 그림을 덮어쓴다)
import { join } from 'node:path';
import { launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'v2c');
const srv = await startPreview();
const c = await launch();
const want = process.argv.slice(2).length ? process.argv.slice(2).map((s) => s.split('.')) : [['political-theme', 'deny'], ['rights-offering', 'cancel'], ['youtuber-pick', 'dump'], ['embezzle', 'clear'], ['youtuber-pick', ''], ['embezzle', ''], ['political-theme', ''], ['rights-offering', '']];
try {
  for (const [tpl, st] of want) {
    let found = false;
    for (const d of (process.env.DS ?? '20,30,40,50,60,70,80,90').split(',').map(Number)) {
      const h = `#1410-d${d}-seen-art.${tpl}${st ? '.' + st : ''}-still`;
      await c.goto(`${srv.base}${h}`, 1500);
      await sleep(800);
      for (let k = 0; k < 20; k++) {
        const hit = await c.eval(`(()=>{const m=document.querySelector('.modal[aria-label^="생활:"]');if(!m)return false;const b=m.querySelector('button');if(!b)return false;b.click();return true})()`);
        if (!hit) break;
        await sleep(900);
      }
      const t = (await c.text()).replace(/\s+/g, ' ');
      console.log(`  (d${d})`, t.slice(0, 100));
      if (t.includes('종목 보기')) {
        const f = join(OUT, `art-${tpl}-${st || 'base'}.png`);
        await c.shot(f);
        console.log('찾음', tpl, st, h, '|', t.slice(60, 170));
        found = true;
        break;
      }
    }
    if (!found) console.log('못 찾음', tpl, st);
  }
} finally { c.close(); srv.stop(); }
