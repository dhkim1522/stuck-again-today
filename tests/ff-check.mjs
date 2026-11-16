// 다음 소식까지 감기 ▶▶| (2026-11-17 사용자 결정, src/ui/fastForward.ts). 화면 확인 주소가 아니라 진짜 저장으로 열어 진짜 누름(CDP)으로:
// 단추가 보이는 때(08:00~20:00 전), 누르면 시계가 감기며 ▶▶ 표시 → 소식·카드·결산 중 먼저 오는 것에서 멈추고 창이 뜸(3.5초 안),
// 감는 중 화면을 누르거나 폰을 열면 그 자리에서 멈추고 평소 배속, 계속 누르면 20:00 결산에서 멈춤, 결산 뒤엔 단추 없음, 움직임 줄이기면 바로.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드 (테스트 탭이 있는 판)
//   node tests/ff-check.mjs
//   FF_BASE=https://stuck-again-today-test.dhplay.workers.dev/ node tests/ff-check.mjs   # 배포한 테스트 판에서
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/ff/*.png, tests/out/ff/index.html. 실패가 있으면 종료 코드 1.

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
const ffing = () => c.eval(`document.querySelector('.speed .skip')?.getAttribute('aria-pressed')==='true'`);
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
  await closePopups();
};

try {
  // ── 처음 시작해 저장을 만든다 (오프닝 건너뛰기) ──
  await c.goto(srv.base);
  await c.eval(`localStorage.clear()`);
  await c.goto(srv.base);
  await c.eval(`(()=>{const e=document.querySelector('input.name');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'동현');e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await sleep(300);
  await tapEl('button.go', 1500);
  await c.clickText('건너뛰기');
  await sleep(1500);

  // ── 07:30: 출근하기가 맡는 때라 ▶▶| 없음 ──
  await openAt(2, 7 * 60 + 30);
  check((await has('.hud .speed')) && !(await has('.hud .speed .skip')), '07:30에는 배속만, ▶▶| 없음');

  // ── 08:30: 누르면 감기다 첫 소식·카드·결산에서 멈춘다 ──
  await openAt(2, 8 * 60 + 30);
  check(await has('.hud .speed .skip'), '08:30에는 배속 옆에 ▶▶|');
  await snap('button', '▶▶| 단추 (배속 옆)');
  const before = minuteOf(await clock());
  await tapEl('.hud .speed .skip', 250);
  const midClock = await clock();
  check((await ffing()) && (await c.eval(`document.querySelector('.clock .ffing')?.textContent==='▶▶'`)), '누르면 단추가 눌린 모양, 시계 옆에 ▶▶', midClock);
  await snap('ffing', '감는 중', `시계 ${midClock}`);
  const t0 = Date.now();
  let got = '';
  while (Date.now() - t0 < 5000 && !(got = await popup())) await sleep(100);
  const took = Date.now() - t0 + 250;
  const stopAt = minuteOf(await clock());
  check(!!got && took < 4000, '먼저 오는 것에서 멈추고 창이 뜸 (3초 상한 + 연출)', `${got}, ${took}ms, ${before} → ${stopAt}분`);
  check(!(await ffing()), '멈추면 단추가 다시 꺼진 모양');
  check(stopAt > before, '시계가 앞으로 감김', `${before} → ${stopAt}`);
  await snap('stop', '멈춘 자리에 뜬 창', got);
  await closePopups();

  // ── 감는 중 화면을 누르면 그 자리에서 멈춘다 ──
  await openAt(3, 9 * 60);
  await tapEl('.hud .speed .skip', 300);
  check(await ffing(), '다시 감기 시작');
  await tap(60, 520, 300); // 장면 왼쪽(폰이 아닌 곳)
  check(!(await ffing()), '화면을 누르면 멈춤');
  const s1 = await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today')).clock`);
  await sleep(2500);
  const m1 = minuteOf(await clock());
  check(s1.speed === 1 && m1 - s1.game.minute <= 1, '멈춘 뒤엔 평소 배속(1배)으로 흐름', `저장 ${s1.game.minute}분 → 화면 ${m1}분`);
  await closePopups();

  // ── 감는 중 폰을 열면 멈춘다 ──
  await tapEl('.hud .speed .skip', 300);
  await tap(250, 830, 900); // 아래 띠(폰) 누르기
  check((await has('.sheet.open')) && !(await ffing()), '폰을 열면 멈추고 폰이 열림', await popup());
  check(!(await has('.hud .speed')), '폰이 열리면 배속 판은 숨음');
  await tap(250, 60, 900); // 폰 바깥(위쪽 장면)을 누르면 닫힘
  await closePopups();

  // ── 계속 누르면 20:00 결산에서 멈춘다 ──
  let settled = false;
  const stops = [];
  for (let k = 0; k < 120 && !settled; k++) {
    await closePopups();
    if (!(await has('.hud .speed .skip'))) {
      await sleep(500);
      continue;
    }
    await tapEl('.hud .speed .skip', 200);
    const t1 = Date.now();
    let p = '';
    while (Date.now() - t1 < 5000 && !(p = await popup())) await sleep(100);
    await sleep(300); // 시계 글은 다음 장면 그리기(1초에 12장)에 바뀐다
    stops.push(`${await clock()} ${p}`);
    if (p === 'settle') settled = true;
  }
  check(settled && (await clock()) === '20:00', '계속 누르면 20:00 결산에서 멈춤', `${await clock()}, 멈춘 자리 ${stops.length}곳: ${stops.join(', ')}`);
  await snap('settle', '20:00 결산에서 멈춤');
  await c.eval(`[...document.querySelectorAll('.settle-modal button')].pop()?.click()`);
  await sleep(1200);
  await closePopups();
  check(!(await has('.hud .speed .skip')), '결산 뒤에는 ▶▶| 없음(잠자기가 맡음)');

  // ── 움직임 줄이기: 연출 없이 바로 그 시각으로 ──
  await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await openAt(4, 9 * 60);
  const b2 = minuteOf(await clock());
  const p2 = await popup();
  await tapEl('.hud .speed .skip', 150);
  const a2 = (await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today')).clock.game.minute`));
  check(!p2 && !(await ffing()) && a2 > b2 + 1, '움직임 줄이기면 누르자마자 그 시각(감는 모양 없음)', `${b2} → ${a2}, 뜬 것 ${await popup()}`);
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
