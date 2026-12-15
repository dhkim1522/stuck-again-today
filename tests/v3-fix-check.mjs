// 총 자산에서 개미증권 열기, 뒤로 가기로 닫기, 시트를 끌어 닫기, 주문 화면의 "최대" 검수.
// 진짜 마우스 누름(CDP)과 history.back()으로 본다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/v3-fix-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/v3-fix/*.png와 index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'v3-fix');
const srv = await startPreview();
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
const mouse = (type, x, y, buttons = 0) => c.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: 1 });
const tap = async (x, y) => {
  await mouse('mousePressed', x, y, 1);
  await mouse('mouseReleased', x, y);
  await sleep(700);
};
/** 고른 요소의 가운데 (화면 좌표) */
const center = (sel) => c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
/** 장면 칸 (x, y)의 화면 좌표 */
const scenePt = (x, y) => c.eval(`(()=>{const b=document.getElementById('scene').getBoundingClientRect();return [b.x+${x}*b.width/195,b.y+${y}*b.height/422]})()`);
/** 고른 요소를 잡고 아래로 dy만큼 끈다 */
const drag = async (sel, dy) => {
  const p = await center(sel);
  if (!p) throw new Error(`없음: ${sel}`);
  await mouse('mousePressed', p[0], p[1], 1);
  for (let k = 1; k <= 8; k++) {
    await mouse('mouseMoved', p[0], p[1] + (dy * k) / 8, 1);
    await sleep(16);
  }
  await mouse('mouseReleased', p[0], p[1] + dy);
  await sleep(800);
};
const state = () =>
  c.eval(`({
    phone: !!document.querySelector('.sheet.open'),
    stock: !!document.querySelector('.sheet .price'),
    order: !!document.querySelector('.sheet .over'),
    note: !!document.querySelector('.nb'),
    set: !!document.querySelector('.set-win'),
    href: location.href,
  })`);
const closeGuide = async () => {
  await c.eval(`document.querySelector('.guide .gclose')?.click()`);
  await sleep(400);
};

try {
  // 1. 장면은 그림이고 하단 총 자산이 개미증권을 연다.
  await c.goto(`${srv.base}#1045-d1-hold-still`);
  await closeGuide();
  const href0 = (await state()).href;
  const [x, y] = await scenePt(97, 249);
  await tap(x, y);
  let s = await state();
  check(!s.phone, '장면을 눌러도 개미증권은 닫혀 있다', JSON.stringify(s));
  await tap(...await center('.sheet .peek-row'));
  s = await state();
  check(s.phone, '하단 총 자산을 누르면 개미증권이 열린다', JSON.stringify(s));
  await snap('tap-phone', '하단 총 자산을 눌러 연 개미증권');

  // 2. 뒤로 가기: 종목 화면 → 목록 → 폰 닫기, 페이지는 그대로
  // 보유 줄은 왼쪽(종목 화면)과 오른쪽 숫자(평가 손익 ↔ 오늘 등락) 두 단추 (2026-11-16)
  await c.eval(`document.querySelector('.sheet .stock-row .main, .sheet button.stock-row')?.click()`);
  await sleep(500);
  s = await state();
  check(s.stock, '목록에서 종목을 누르면 종목 화면', JSON.stringify(s));
  await c.eval(`document.querySelector('.act.buy')?.click()`);
  await sleep(500);
  s = await state();
  const canOrder = s.order;
  if (canOrder) {
    await c.eval('history.back()');
    await sleep(700);
    s = await state();
    check(!s.order && s.stock && s.phone, '뒤로 가기 1: 주문 화면 → 종목 화면', JSON.stringify(s));
  }
  await c.eval('history.back()');
  await sleep(700);
  s = await state();
  check(!s.stock && s.phone, '뒤로 가기: 종목 화면 → 목록', JSON.stringify(s));
  await c.eval('history.back()');
  await sleep(700);
  s = await state();
  check(!s.phone && s.href === href0, '뒤로 가기: 목록 → 폰 닫기 (페이지는 그대로)', JSON.stringify(s));
  await snap('back-closed', '뒤로 가기 세 번 뒤: 폰이 닫히고 게임 그대로');

  // 3. 폰을 손잡이로 아래로 끌어 닫기 (조금 끌면 제자리)
  await tap(...await center('.sheet .peek-row'));
  await drag('.sheet .grip', 40);
  s = await state();
  check(s.phone, '손잡이를 조금 끌면 폰이 제자리로 돌아온다', JSON.stringify(s));
  await drag('.sheet .grip', 220);
  s = await state();
  check(!s.phone, '손잡이를 아래로 끌면 폰이 닫힌다', JSON.stringify(s));
  // 닫은 뒤 뒤로 가기는 게임을 떠나지 않는 칸이 남아 있지 않다 (방문 기록이 쌓이지 않음)
  const len = await c.eval('history.length');
  check(len <= 3, '열고 닫은 뒤 방문 기록이 쌓이지 않는다', `history.length=${len}`);

  // 4. 수첩·설정도 끌어 닫기, 수첩은 뒤로 가기로도 닫힌다
  await c.goto(`${srv.base}#1100-d1-note-home-still`);
  s = await state();
  check(s.note, '수첩이 열린 채 시작', JSON.stringify(s));
  await drag('.nb-tabs', 220);
  s = await state();
  check(!s.note, '수첩 칸 딱지 줄을 아래로 끌면 수첩이 닫힌다', JSON.stringify(s));
  await c.goto(`${srv.base}#1100-d1-note-home-still`);
  await c.eval('history.back()');
  await sleep(900);
  s = await state();
  check(!s.note, '수첩이 열려 있을 때 뒤로 가기로 닫힌다', JSON.stringify(s));
  await c.goto(`${srv.base}#1100-d1-set-game-still`);
  await snap('settings-fit', '설정 창 높이를 내용에 맞춤 (게임 탭)');
  const h = await c.eval(`document.querySelector('.set-win').getBoundingClientRect().height`);
  check(h < 500, '설정 게임 탭은 창이 내용만큼만', `height=${h}`);
  await drag('.set-grab', 220);
  s = await state();
  check(!s.set, '설정 머리줄을 아래로 끌면 설정이 닫힌다', JSON.stringify(s));

  // 5. 주문 화면: 최대를 누르면 값이 움직여도 최대를 따라간다 (60배로 흐르게)
  await c.goto(`${srv.base}#1410-open-hold-s0-buy-x60`);
  await c.clickExact('최대');
  const read = () =>
    c.eval(`({ max: document.querySelector('.over .trade-available')?.textContent, btn: document.querySelector('.over .act.buy')?.textContent, off: document.querySelector('.over .act.buy')?.disabled, pressed: [...document.querySelectorAll('.over .pct button')].pop()?.getAttribute('aria-pressed') })`);
  const r1 = await read();
  await sleep(6000);
  const r2 = await read();
  const n = (t) => Number(String(t ?? '').replace(/[^\d]/g, ''));
  check(r1.pressed === 'true' && !r2.off && n(r2.btn) === n(r2.max), '최대를 누른 뒤 시간이 흘러도 매수 단추가 켜져 있고 수량 = 최대', `${JSON.stringify(r1)} → ${JSON.stringify(r2)}`);
  await snap('order-max', '주문 화면: 최대를 누른 뒤 (60배로 흐르는 중)');
} catch (e) {
  bad++;
  console.log('실패  예외', e);
} finally {
  gallery(items, join(OUT, 'index.html'), 'V3 평가 고침 확인');
  for (const l of c.logs.filter((x) => x.startsWith('EXCEPTION') || x.startsWith('error'))) console.log('  콘솔:', l);
  c.close();
  srv.stop();
  process.exit(bad ? 1 : 0);
}
