// 도감을 층별로 끝까지 내려 가며 찍고, 본 칸 중 그림 없는 칸·같은 그림 반복을 센다. 0개 도감도 기다렸다 찍는다.
//   node tests/dex-scroll.mjs → tests/out/dex/
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';
const OUT = join(import.meta.dirname, 'out', 'dex');
const srv = await startPreview(4180);
const c = await launch();
const items = [];
try {
  await c.goto(`${srv.base}#1410-dex-company-still`, 1800);
  await sleep(1500);
  const info = await c.eval(`(()=>{const cs=[...document.querySelectorAll('button.dex-cell')];return {n:cs.length,noPic:cs.filter(e=>!e.querySelector('.pic img,.pic canvas,.pic [style*=background]')).length,srcs:[...new Set(cs.map(e=>{const i=e.querySelector('.pic img');return i?i.src.slice(-40):(e.querySelector('.pic canvas')?'canvas':'none')}))].length,html:cs[0]?.querySelector('.pic').innerHTML.slice(0,200)}})()`);
  console.log('개별 기업 본 칸', JSON.stringify(info));
  for (let i = 0; i < 4; i++) {
    await c.eval(`(()=>{const p=document.querySelector('.dex');(p.scrollTo?p:document.scrollingElement).scrollTo?.(0,${i * 600})})()`);
    await sleep(500);
    const f = join(OUT, `company-${i}.png`);
    await c.shot(f);
    items.push({ file: f, title: `개별 기업 스크롤 ${i}` });
  }
  await c.goto(`${srv.base}#1410-dex-empty-still`, 1800);
  await sleep(1500);
  const f = join(OUT, 'empty.png');
  await c.shot(f);
  items.push({ file: f, title: '도감 0개(기다린 뒤)' });
  console.log((await c.text()).replace(/\s+/g, ' ').slice(0, 200));
  gallery(items, join(OUT, 'index.html'), '도감 스크롤');
} finally { c.close(); srv.stop(); }
