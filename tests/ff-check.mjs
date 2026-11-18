// 별도 테스트판에서 배속, 다음 소식까지 감기 및 중단을 확인한다.
// npm run build && node tests/ff-check.mjs
// FF_BASE=https://stuck-again-today-test.dhplay.workers.dev/ node tests/ff-check.mjs
//
// 결과: tests/out/ff/*.png 및 index.html. 실패 시 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'ff');
const srv = process.env.FF_BASE ? { base: process.env.FF_BASE, stop() {} } : await startPreview(4180);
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
const tap = async (x, y, wait = 600) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(wait);
};
const tapEl = async (sel, wait = 600) => {
  const r = await c.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent!==null)[0];if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!r) throw new Error(`없음: ${sel}`);
  await tap(r[0], r[1], wait);
};
const has = (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const clock = () => c.eval(`document.querySelector('.clock .t14').textContent`);
const minuteOf = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const ffing = () => has('.clock .ffing');
const speed = () => c.eval(`document.querySelector('.hud .speed-toggle')?.textContent.trim()`);
const openTools = async () => {
  await tapEl('.hbtn[aria-label=설정]');
  if (!(await has('.set-pane[aria-label="테스트 도구"]'))) await c.clickExact('테스트 도구');
};
const startFastForward = async () => {
  await openTools();
  const didTap = await c.clickExact('다음 소식까지 감기');
  if (!didTap) throw new Error('테스트 도구의 다음 소식까지 감기');
};
/** 지금 떠 있는 창(속보·사건 창, 생활 카드, 결산, 알림 묻기) */
const popup = () =>
  c.eval(`(()=>{
    if(document.querySelector('.settle-modal'))return 'settle';
    if(document.querySelector('.breaking, .bk-layer, .event-layer'))return 'news';
    if(document.querySelector('.card-modal'))return 'card';
    if(document.querySelector('.notify-ask'))return 'ask';
    return ''})()`);
/** 결산이 아닌 창을 닫는다 (속보 연출은 눌러 건너뛰고) */
const closePopups = async () => {
  for (let i = 0; i < 12; i++) {
    const did = await c.eval(`(()=>{
      const pick=(sel,txt)=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent!==null&&(!txt||txt.includes(e.textContent.trim())))[0];
      const b=pick('.event-layer:not(:has(.settle-modal)) button',['지켜볼래요','닫기','확인'])||pick('.notify-ask button, .card-modal button',['안 받을래요','나중에','확인'])||pick('.card-modal button');
      if(b){b.click();return true}
      const fx=document.querySelector('.breaking, .bk-layer');if(fx){fx.click();return true}
      return false})()`);
    if (!did) return;
    await sleep(700);
  }
};
/** 저장을 그날 그 시각으로 고쳐 다시 연다 (따라 하기·처음 안내는 다 본 것으로) */
const openAt = async (day, minute) => {
  await c.eval(`(()=>{const s=JSON.parse(localStorage.getItem('stuck-again-today'));
    s.guide.firstDay={done:['speed','settle'],end:-1};
    s.guide.seen=['new-world','first-rumor','first-speed','first-ff','first-icons','first-friends','first-official','first-limit','first-life','first-late','first-back','first-payday','first-credit','first-minus'];
    s.clock={game:{day:${day},minute:${minute}},real:Date.now(),speed:1};delete s.lastSeen;
    const put=()=>localStorage.setItem('stuck-again-today',JSON.stringify(s));put();
    // 게임이 닫힐 때 제 판을 저장하므로 그 뒤에 한 번 더 덮는다
    addEventListener('pagehide',put);document.addEventListener('visibilitychange',put)})()`);
  await c.send('Page.reload', { ignoreCache: true });
  await sleep(2500);
  await tapEl('.lobby-continue');
  await closePopups();
};

try {
  // ── 처음 시작해 저장을 만든다 (오프닝 건너뛰기) ──
  await c.goto(srv.base);
  await c.eval(`localStorage.clear()`);
  await c.goto(srv.base);
  await tapEl('.lobby-start');
  await c.eval(`(()=>{const e=document.querySelector('input.name');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'동현');e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await sleep(300);
  await tapEl('button.go', 1500);
  await c.clickText('건너뛰기');
  await sleep(1500);

  await openAt(2, 7 * 60 + 30);
  check((await speed()) === 'x1' && !(await has('.hud .speed .skip')), '장면은 배속 버튼 하나');
  for (const next of ['x2', 'x4', 'x1']) {
    await tapEl('.hud .speed-toggle', 250);
    check((await speed()) === next, `한 번 눌러 ${next}`);
  }
  await openTools();
  const morningSkipDisabled = await c.eval(`[...document.querySelectorAll('.set-win button')].find(b=>b.textContent.trim()==='다음 소식까지 감기')?.disabled`);
  check(morningSkipDisabled === true, '출근 전에는 다음 소식까지 감기를 쓸 수 없음');
  await tapEl('.hbtn[aria-label=설정]');

  await openAt(2, 8 * 60 + 30);
  check(!(await has('.hud .speed .skip')), '장중에도 장면에 감기 버튼 없음');
  const before = minuteOf(await clock());
  await startFastForward();
  let landed = '';
  for (let i = 0; i < 45; i++) {
    landed = await popup();
    if (landed && !(await ffing()) && minuteOf(await clock()) > before) break;
    await sleep(100);
  }
  const after = minuteOf(await clock());
  check(!!landed && after > before && !(await ffing()), '테스트판 감기가 다음 소식이나 결산에서 멈추고 창을 엶', `${landed}: ${before} → ${after}`);
  await snap('stop', '멈춘 자리에 뜬 창', landed);

  await openAt(2, 8 * 60 + 30);
  await openTools();
  await c.clickExact('x60');
  await sleep(1200);
  check(await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today')).clock.speed===60`), '테스트용 60배가 적용됨');
  await c.clickExact('x1로 돌아가기');
  await sleep(300);
  check(await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today')).clock.speed===1`), '감기 끄기로 1배 복귀');
  await tapEl('.hbtn[aria-label=설정]');

  await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await openAt(4, 9 * 60);
  const start = minuteOf(await clock());
  await startFastForward();
  let end = minuteOf(await clock());
  for (let i = 0; i < 30 && end <= start + 1; i++) {
    await sleep(100);
    end = minuteOf(await clock());
  }
  check(!(await ffing()) && end > start + 1, '움직임 줄이기면 감기 연출 없이 이동', `${start} → ${end}`);
  await c.send('Emulation.setEmulatedMedia', { features: [] });

  const logs = c.logs.filter((l) => l.startsWith('EXCEPTION') || l.startsWith('error'));
  check(logs.length === 0, '오류 없음', logs.slice(0, 3).join(' | '));
} catch (e) {
  bad++;
  console.log('실패  ', e.message);
} finally {
  gallery(items, join(OUT, 'index.html'), '다음 소식까지 감기');
  c.close();
  srv.stop();
  console.log(bad ? `\n실패 ${bad}개` : '\n모두 통과');
  process.exit(bad ? 1 : 0);
}
