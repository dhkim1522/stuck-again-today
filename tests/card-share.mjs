// 결산과 일기의 일반 화면에는 카드 버튼이 없으며 화면 확인 주소에서 카드가 열린다.
// PNG 저장과 공유를 확인하고 좋은 날·물린 날·평범한 날 카드를 1080×1350 그대로 뽑아 둔다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/card-share.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/card/*.png(화면)·card-*.png(카드 원본), tests/out/card/index.html. 실패가 있으면 종료 코드 1.

import { readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'card');
const DL = join(OUT, 'download');
rmSync(DL, { recursive: true, force: true });
mkdirSync(DL, { recursive: true });
const srv = await startPreview(4180);
const c = await launch();
const items = [];
let bad = 0;

const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const snap = async (name, title, note = '') => {
  const file = join(OUT, `${name}.png`);
  await c.shot(file);
  items.push({ file, title, note });
};
/** 미리보기 캔버스(1080×1350)를 그대로 파일로 */
const saveCard = async (name, title) => {
  const url = await c.eval(`document.querySelector('.pvc')?.toDataURL('image/png') ?? null`);
  if (!url) return null;
  const file = join(OUT, `${name}.png`);
  writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  items.push({ file, title, note: '보내지는 카드 원본 1080×1350' });
  return file;
};
const state = () =>
  c.eval(`({
    settle: !!document.querySelector('.settle-modal'),
    pv: !!document.querySelector('.card-pv'),
    nb: !!document.querySelector('.nb'),
    settleBtns: [...document.querySelectorAll('.settle-btns button')].map(b => b.textContent.trim()),
    pvBtns: [...document.querySelectorAll('.pv-modal .btns button')].map(b => b.textContent.trim()),
    pvDate: document.querySelector('.pv-modal .top .sub')?.textContent ?? '',
    alt: document.querySelector('.pvc')?.getAttribute('aria-label') ?? '',
    entries: document.querySelectorAll('.nb-entry').length,
    shares: [...document.querySelectorAll('.nb-entry button')].filter(b => b.textContent.includes('카드 보기')).length,
  })`);
const waitFor = async (selector) => {
  for (let i = 0; i < 75; i++) {
    if (await c.eval(`!!document.querySelector(${JSON.stringify(selector)})`)) return true;
    await sleep(300);
  }
  return false;
};
/** 카드가 다 그려질 때까지 (종이 색이 아닌 사진 칸이 생기면) */
const waitCard = async () => {
  for (let i = 0; i < 40; i++) {
    const ok = await c.eval(`(()=>{const v=document.querySelector('.pvc');if(!v)return false;const p=v.getContext('2d').getImageData(540,400,1,1).data;return !(p[0]===243&&p[1]===234&&p[2]===214)&&!(p[0]===0&&p[3]===0)})()`);
    if (ok) return true;
    await sleep(250);
  }
  return false;
};

try {
  await c.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });

  // ① 결산에서 닫기만 제공. 화면 확인 주소로 PNG 저장과 닫기 확인
  await c.goto(`${srv.base}#2030-d1-hold-still`, 2500);
  await waitFor('.settle-modal');
  let s = await state();
  check(s.settle && !s.pv, '20:30 결산이 뜬다');
  check(s.settleBtns.length === 1 && s.settleBtns[0] === '닫기', '결산 하단은 닫기 단추만 표시한다', s.settleBtns.join('|'));
  await snap('settle', '결산의 닫기 단추', '#2030-d1-hold-still');
  await c.clickText('닫기', '.settle-btns button');
  check(await waitFor('button.sleep'), '결산을 닫으면 잠자기가 나온다');
  await c.goto(`${srv.base}#2030-d1-hold-card-still`, 2500);
  await waitFor('.pv-modal');
  s = await state();
  check(s.pv && s.settle, '화면 확인 주소에서 미리보기가 결산 위에 뜬다');
  check(await waitCard(), '카드 그림이 그려진다');
  check(/^\d+월 \d+일 .요일$/.test(s.pvDate), '미리보기 윗줄 날짜 "12월 10일 목요일" 꼴', s.pvDate);
  check(JSON.stringify(s.pvBtns) === JSON.stringify(['닫기', '이미지 저장']), '미리보기 단추 [닫기][이미지 저장]', s.pvBtns.join('|'));
  check(!/총자산|현금/.test(s.alt), '카드 설명에 총자산·현금이 없다', s.alt);
  await sleep(600);
  await snap('preview', '결산 카드 확인 화면', s.alt);
  await saveCard('card-hold', '가진 종목이 있는 날 (#2030-d1-hold)');
  await c.clickText('이미지 저장', '.pv-modal .btns button');
  let got = [];
  for (let i = 0; i < 30 && !got.length; i++) {
    await sleep(300);
    got = readdirSync(DL).filter((f) => f.endsWith('.png'));
  }
  check(got.length === 1 && /^stuck-\d{4}-\d\d-\d\d\.png$/.test(got[0]), 'PNG가 내려받아진다 (stuck-날짜.png)', got.join(','));
  if (got[0]) {
    const b = readFileSync(join(DL, got[0]));
    const w = b.readUInt32BE(16);
    const h = b.readUInt32BE(20);
    check(b.subarray(1, 4).toString() === 'PNG' && w === 1080 && h === 1350, '내려받은 파일은 1080×1350 PNG', `${w}×${h}, ${b.length} bytes`);
  }
  await c.clickText('닫기', '.pv-modal .btns button');
  await sleep(500);
  s = await state();
  check(!s.pv && s.settle, '미리보기를 닫으면 결산으로 돌아온다');
  // 덮개를 눌러도 닫힌다
  await c.goto(`${srv.base}#2030-d1-hold-card-still`, 2500);
  await waitFor('.pv-modal');
  await c.eval(`document.querySelector('.card-pv .scrim').click()`);
  await sleep(500);
  s = await state();
  check(!s.pv && s.settle, '미리보기 덮개를 눌러도 결산으로 돌아온다');

  // ② 수첩의 일기는 그대로 읽고, 미리보기는 화면 확인 주소에서 연다.
  await c.goto(`${srv.base}#2035-d8-hold-note-diary-still`, 2500);
  await waitFor('.nb-entry');
  s = await state();
  check(s.nb && s.entries > 0 && s.shares === 0 && !s.pv, '수첩 일기에는 결산 기록이 보이고 카드 버튼은 없다');
  await snap('diary', '수첩 일기', '#2035-d8-hold-note-diary-still');
  await c.goto(`${srv.base}#2035-d8-hold-note-diary-card-still`, 2500);
  await waitFor('.pv-modal');
  s = await state();
  check(s.pv && s.nb, '화면 확인 주소에서 미리보기가 수첩 위에 뜬다');
  await waitCard();
  await sleep(400);
  await snap('dpreview', '일기 카드 확인 화면', s.alt);
  await c.clickText('닫기', '.pv-modal .btns button');
  await sleep(500);
  s = await state();
  check(!s.pv && s.nb, '미리보기를 닫으면 수첩으로 돌아온다');

  // ③ 시험 꼬리표와 날마다 다른 카드
  const cards = [
    ['#2035-d8-hold-note-diary-card-still', 'note-card', '일기에서 연 미리보기 (-note-diary-card)'],
    ['#2030-moment-bigloss-card-still', 'bad', '물린 날 (-moment-bigloss)'],
    ['#2030-moment-bigwin-card-still', 'good', '좋은 날 (-moment-bigwin)'],
    ['#2030-d2-card-still', 'flat', '평범한 날 (가진 종목 없음)'],
    ['#2030-d1-hold-share-still', 'share', '-share도 같다'],
  ];
  for (const [hash, name, title] of cards) {
    await c.goto(`${srv.base}${hash}`, 2500);
    await waitFor('.pv-modal');
    s = await state();
    check(s.pv, `${hash} 로 미리보기가 바로 뜬다`);
    await waitCard();
    await sleep(500);
    await snap(name, title, `${hash} · ${s.alt}`);
    await saveCard(`card-${name}`, title);
  }

  // ④ 폰: 손가락 화면이고 파일 공유가 되면 기기 공유 시트로 (navigator.share를 가짜로 바꿔 넘긴 파일을 본다)
  await c.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const mm=window.matchMedia.bind(window);window.matchMedia=(q)=>q.includes('pointer: coarse')?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:mm(q);
      navigator.canShare=(d)=>!!(d&&d.files);window.__shared=[];navigator.share=async(d)=>{window.__shared.push({title:d.title,files:d.files.map(f=>({name:f.name,type:f.type,size:f.size}))});};})()`,
  });
  await c.goto(`${srv.base}#2030-d1-hold-still`, 2500);
  await waitFor('.settle-modal');
  s = await state();
  check(s.settleBtns.length === 1 && s.settleBtns[0] === '닫기', '폰의 결산 하단도 닫기 단추만 표시한다', s.settleBtns.join('|'));
  await c.goto(`${srv.base}#2030-d1-hold-card-still`, 2500);
  await waitFor('.pv-modal');
  s = await state();
  check(JSON.stringify(s.pvBtns) === JSON.stringify(['닫기', '공유하기']), '폰이면 미리보기 단추가 [닫기][공유하기]', s.pvBtns.join('|'));
  await waitCard();
  const before = readdirSync(DL).length;
  await c.clickText('공유하기', '.pv-modal .btns button');
  await sleep(1500);
  const shared = await c.eval('window.__shared');
  const f = shared?.[0]?.files?.[0];
  check(shared?.length === 1 && shared[0].title === '오늘도 물렸다' && f?.type === 'image/png' && /^stuck-.*\.png$/.test(f?.name) && f.size > 10000, '공유하기는 공유 시트에 PNG 한 장을 넘긴다', JSON.stringify(shared));
  check(readdirSync(DL).length === before, '폰에서는 내려받지 않는다');
  await snap('phone-preview', '폰: [닫기][공유하기]', '공유 시트(가짜)로 넘김');

  const errs =c.logs.filter((l) => /EXCEPTION|error/i.test(l));
  check(errs.length === 0, '콘솔 오류 없음', errs.slice(0, 3).join(' / '));
} finally {
  gallery(items, join(OUT, 'index.html'), '결산 카드 공유 확인');
  c.close();
  srv.stop();
}
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
