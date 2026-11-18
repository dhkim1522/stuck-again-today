// 오른쪽 위 아이콘 둘과 폰 바깥 누르기 (2026-11-15 사용자 요청). 진짜 마우스 누름(CDP)으로 화면 자리를 눌러 본다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/hud-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/hud/*.png, tests/out/hud/index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'hud');
const srv = process.env.HUD_BASE ? { base: process.env.HUD_BASE, stop() {} } : await startPreview(4180);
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
/** 화면의 (x, y)를 진짜 마우스로 누른다 */
const tap = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(600);
};
/** 고른 요소의 가운데를 누른다 */
const tapEl = async (sel) => {
  const r = await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!r) throw new Error(`없음: ${sel}`);
  await tap(r[0], r[1]);
};
const state = () =>
  c.eval(`({
    note: !!document.querySelector('.nb'),
    set: !!document.querySelector('.set-win'),
    phone: !!document.querySelector('.sheet.open'),
    icons: document.querySelectorAll('.hud .hbtn').length,
    notePressed: document.querySelector('.hbtn[aria-label^="수첩"]')?.getAttribute('aria-pressed'),
    setPressed: document.querySelector('.hbtn[aria-label="설정"]')?.getAttribute('aria-pressed'),
  })`);
/** 시계와 아이콘 사이의 빈 자리(장면) */
const gap = async () => c.eval(`(()=>{const a=document.querySelector('.hud .clock').getBoundingClientRect();const b=document.querySelector('.hud .row2').getBoundingClientRect();return [(a.right+b.left)/2, a.y+20]})()`);

const NOTE = '.hbtn[aria-label^="수첩"]';
const SET = '.hbtn[aria-label="설정"]';

try {
  await c.goto(`${srv.base}#1100-d1-still`);
  const guide = await c.eval(`(() => {
    const help = document.querySelector('.guide');
    const close = help?.querySelector('.gclose');
    return !!help?.querySelector('svg.icon') && !!close?.querySelector('svg.icon') && !!close.ariaLabel &&
      close.getBoundingClientRect().height >= 43.5 && ![...help.children].some(el => el.textContent.trim() === '처음');
  })()`);
  check(guide, '도움말의 정보 아이콘과 이름 있는 닫기 버튼');
  await tapEl('.guide .gclose');
  await sleep(400);
  let s = await state();
  check(s.icons === 3 && s.notePressed === 'false' && s.setPressed === 'false', '처음에는 아이콘 셋이 보이고 눌리지 않은 모양', JSON.stringify(s));

  await tapEl(NOTE);
  s = await state();
  check(s.note && !s.set && s.icons === 3 && s.notePressed === 'true', '수첩 아이콘 → 수첩이 열리고 아이콘 셋은 그대로, 수첩 쪽이 눌린 모양', JSON.stringify(s));
  await snap('01-note-open', '수첩 열림', '아이콘 둘이 보이고 수첩 아이콘이 눌린 모양');
  const noteHeader = await c.eval(`getComputedStyle(document.querySelector('.nb .ui-header')).backgroundColor`);

  await tapEl(SET);
  s = await state();
  check(!s.note && s.set && s.setPressed === 'true' && s.notePressed === 'false', '수첩이 열린 채 설정 아이콘 → 설정으로 바뀐다', JSON.stringify(s));
  await sleep(400);
  await snap('02-swap-settings', '수첩 → 설정', '설정 아이콘이 눌린 모양');
  const setHeader = await c.eval(`getComputedStyle(document.querySelector('.set-win .ui-header')).backgroundColor`);
  check(noteHeader === setHeader, '수첩과 설정이 같은 제목 줄 색을 사용', [noteHeader, setHeader].join(' / '));

  await tapEl(NOTE);
  s = await state();
  check(s.note && !s.set && s.notePressed === 'true', '설정이 열린 채 수첩 아이콘 → 수첩으로 바뀐다', JSON.stringify(s));

  await tapEl(NOTE);
  s = await state();
  check(!s.note && !s.set && s.notePressed === 'false', '열린 수첩 아이콘을 다시 누르면 닫힌다', JSON.stringify(s));

  await tapEl(SET);
  await tapEl(SET);
  s = await state();
  check(!s.note && !s.set, '열린 설정 아이콘을 다시 누르면 닫힌다', JSON.stringify(s));

  // 덮개를 시계와 아이콘 사이(빈 자리)에서 눌러도 닫힌다
  await tapEl(NOTE);
  const g = await gap();
  await tap(g[0], g[1]);
  s = await state();
  check(!s.note, '수첩이 열린 채 위쪽 빈 자리를 누르면 닫힌다', JSON.stringify(s));

  // 폰
  await tapEl('.peek-row');
  s = await state();
  check(s.phone && s.icons === 3, '폰을 열어도 아이콘 셋은 보인다', JSON.stringify(s));
  await sleep(400);
  await snap('03-phone-open', '폰 열림', '아이콘 둘이 그대로');
  const g2 = await gap();
  await tap(g2[0], g2[1]);
  s = await state();
  check(!s.phone, '폰이 열린 채 위쪽 장면(시계와 아이콘 사이)을 누르면 폰이 닫힌다', JSON.stringify(s));
  await tapEl('.peek-row');
  await tap(200, 40); // 시계 위
  s = await state();
  check(!s.phone, '폰이 열린 채 시계 자리를 눌러도 폰이 닫힌다', JSON.stringify(s));
  await tapEl('.peek-row');
  await tapEl(SET);
  s = await state();
  check(!s.phone && s.set && s.setPressed === 'true', '폰이 열린 채 설정 아이콘 → 폰이 내려가고 설정이 열린다', JSON.stringify(s));
  await sleep(400);
  await snap('04-phone-to-settings', '폰 → 설정', '');
  await tapEl(SET);
  await tapEl('.peek-row');
  await tapEl('.sheet .tabs button:nth-child(2)');
  s = await state();
  check(s.phone, '폰 안을 누르면 폰은 그대로', JSON.stringify(s));
} finally {
  gallery(items, join(OUT, 'index.html'), '아이콘 둘 · 폰 바깥 누르기');
  c.close();
  srv.stop();
}
console.log(bad ? `\n실패 ${bad}개` : '\n모두 통과');
process.exit(bad ? 1 : 0);
