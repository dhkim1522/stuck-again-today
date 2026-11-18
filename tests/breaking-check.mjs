// 속보 연출·새 사건 창·판단 카드 (2026-11-17 사용자 결정). 진짜 마우스 누름(CDP)으로 확인한다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/breaking-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/breaking/*.png, tests/out/breaking/index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'breaking');
const srv = process.env.BREAKING_BASE ? { base: process.env.BREAKING_BASE, stop() {} } : await startPreview(4180);
const c = await launch({ port: 9341 });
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
const tap = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(500);
};
const tapEl = async (sel) => {
  const r = await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!r) throw new Error(`없음: ${sel}`);
  await tap(r[0], r[1]);
};
/** 주소를 열고 그 화면이 뜰 때까지 기다린다 (연출은 막 시작한 때) */
const open = async (hash, sel, ms = 8000) => {
  await c.send('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await c.send('Page.navigate', { url: `${srv.base}#${hash}` });
  for (let i = 0; i < ms / 50; i++) {
    if (await c.eval(`!!document.querySelector(${JSON.stringify(sel)})`)) return true;
    await sleep(50);
  }
  return false;
};
const has = (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`);

try {
  // 1. 큰 사건 연출: 뜨는 중에 누르면 바로 창이 다 뜬다
  check(await open('1410-official-own-lv3', '.event-layer.brk.fx3'), '큰 사건: 속보 연출이 시작된다(.fx3)');
  await sleep(350);
  await snap('01-big-noise', '큰 사건 0.4초쯤', '지지직');
  await tapEl('.fx-skip');
  await sleep(200);
  check(!(await has('.event-layer.fx')) && (await c.eval(`getComputedStyle(document.querySelector('.modal.nw')).visibility`)) === 'visible', '연출 중 누르면 바로 창이 다 뜬다');
  await snap('02-big-skip', '누른 뒤', '창이 다 뜬 모습');

  // 2. 판단 카드: 살래요 → 그 종목 매수 주문 화면(수량 고르기)
  const name = await c.eval(`document.querySelector('.nw .snm').textContent`);
  await tapEl('.cb.buy');
  await sleep(600);
  const ord = await c.eval(`(()=>{const o=document.querySelector('.sheet.open .over');return o?o.querySelector('.bar .t11b')?.textContent:null})()`);
  check(!(await has('.event-layer.brk')) && ord === `${name} 매수`, '살래요 → 사건 창이 닫히고 그 종목 매수 주문 화면', ord ?? '없음');
  await snap('03-buy-order', '살래요', '매수 주문 화면(몇 주 매수할까요?)');
  await tapEl('.pct button');
  await tapEl('.over .act.buy');
  await sleep(400);
  check(await has('.over.done'), '수량 10%로 매수 → 체결');

  // 3. 팔래요(보유) → 매도 주문 화면
  check(await open('1410-official-own-still', '.modal.nw'), '보유 종목 사건 창');
  check((await c.eval(`document.querySelector('.nw .band .own')?.textContent`)) === '보유 12주', '머리띠에 보유 딱지');
  await tapEl('.cb.sell');
  await sleep(600);
  const ord2 = await c.eval(`document.querySelector('.sheet.open .over .bar .t11b')?.textContent ?? null`);
  check(!!ord2 && ord2.endsWith('매도'), '팔래요 → 매도 주문 화면', ord2 ?? '없음');

  check(await open('1410-official-nobody-still', '.modal.nw'), '미보유 종목 사건 창');
  const unheld = await c.eval(`[...document.querySelectorAll('.nw .calls button')].map(b => b.textContent.trim())`);
  check(JSON.stringify(unheld) === JSON.stringify(['살래요', '지켜볼래요']), '미보유 종목은 매수와 지켜보기만 표시', unheld.join(' / '));

  // 4. 지켜볼래요 → 닫힌다
  await open('1410-official-own-still', '.modal.nw');
  await c.clickExact('지켜볼래요');
  await sleep(600);
  check(!(await has('.event-layer.brk')), '지켜볼래요 → 창이 닫힌다');

  // 5. 장이 닫혀 있으면 살래요·팔래요 대신 까닭 한 줄
  await open('2100-official-own-still', '.modal.nw');
  const closed = await c.eval(`[...document.querySelectorAll('.nw .calls button')].map(b=>b.textContent+(b.disabled?'(꺼짐)':''))`);
  check(!(await has('.cb.buy')) && closed[0]?.includes('장 마감') && closed[0].includes('(꺼짐)'), '장 마감: 살래요·팔래요 대신 까닭', closed.join(' / '));
  await snap('04-closed', '장 마감', '까닭 한 줄과 지켜볼래요');

  // 6. 폰을 보고 있어도 가로챈다 (보통 세기)
  check(await open('1410-open-official-lv1', '.event-layer.brk.fx1'), '폰을 연 채로도 속보 띠가 화면을 가로챈다');
  await sleep(250);
  await snap('05-open-ribbon', '폰 열림', '띠가 들어온다');
  await sleep(1200);
  check(!(await has('.event-layer.fx')) && (await has('.sheet.open')) && (await has('.modal.nw')), '연출이 끝나면 창(폰은 뒤에 그대로)');

  // 7. 움직임 줄이기면 연출 없이 창만
  await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await open('1410-official-own-lv3', '.modal.nw');
  await sleep(100);
  check(!(await has('.event-layer.fx')), '움직임 줄이기: 연출 없이 창만');
  await c.send('Emulation.setEmulatedMedia', { features: [] });

  // 8. 결산의 오늘의 판단
  await open('2030-hold-calls-still', '.settle-modal');
  const calls = await c.eval(`[...document.querySelectorAll('.settle-modal .r.call')].map(r=>r.innerText.replace(/\\s+/g,' '))`);
  check(calls.length >= 1 && calls.length <= 3, '결산에 오늘의 판단 한 줄씩(많아야 셋)', calls.join(' | '));
  await snap('06-settle', '결산', '오늘의 판단');

  // 9. 짧은 모바일 창에서도 기사 본문과 모든 선택지를 한 화면에서 읽는다.
  for (const [width, height, hash, count] of [[320, 568, '1410-official-own-still', 3], [320, 568, '1410-official-nobody-still', 2], [390, 660, '2100-official-own-still', 2]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    check(await open(hash, '.modal.nw'), `${width}×${height} 사건 창`);
    await sleep(500);
    const fit = await c.eval(`(() => {
      const modal = document.querySelector('.modal.nw');
      const stage = document.querySelector('#stage').getBoundingClientRect();
      const r = modal.getBoundingClientRect();
      const body = modal.querySelector('.why .txt');
      const buttons = [...modal.querySelectorAll('.calls button')].map(b => b.getBoundingClientRect());
      return {
        scroll: modal.scrollHeight - modal.clientHeight,
        inside: r.top >= stage.top && r.bottom <= stage.bottom,
        complete: body.scrollHeight <= body.clientHeight + 1 && !!body.textContent.trim(),
        actions: buttons.length,
        touch: buttons.every(b => b.height >= 43.5 && b.bottom <= r.bottom),
      };
    })()`);
    check(fit.scroll <= 1 && fit.inside && fit.complete && fit.actions === count && fit.touch, '본문과 선택지가 스크롤 없이 한 화면', JSON.stringify(fit));
    await snap(`07-fit-${width}-${count}`, '본문과 선택지가 한 화면');
  }
} catch (e) {
  bad++;
  console.log('실패  ', e.message);
} finally {
  gallery(items, join(OUT, 'index.html'), '속보·사건 창·판단 카드');
  c.close();
  srv.stop();
}
process.exit(bad ? 1 : 0);
