// 배포한 테스트 판에서 첫날 하루를 깔끔하게 (2026-11-17 검수, live-check.mjs의 둘째 판):
// 오프닝 건너뛰기 → 따라 하기를 단계대로(배속 단계에서 4배) → 신용 매수·내 주식 신용 칸·갚기 화면 →
// 60배로 흘리며 판단 카드에서 살래요(→ 주문 → 10% 매수) → 1배·4배로 되돌림 → 19:59 → 결산(첫날 결산 말풍선, 오늘의 판단, 신용 줄)
// → 잠자기 말풍선 → 잠자기 → 이튿날(신용 이자, 가계부). 계정은 만들지 않는다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; node tests/live-day.mjs
// 결과: 콘솔, tests/out/live-day/*.png와 index.html.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { gallery, launch, sleep } from './lib/chrome.mjs';

const BASE = process.env.TEST_BASE ?? 'https://stuck-again-today-test.dhplay.workers.dev/';
const OUT = join(import.meta.dirname, 'out', 'live-day');
rmSync(OUT, { recursive: true, force: true });
const items = [];
let bad = 0;
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const c = await launch({ port: 9481 });
const has = (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const vis = (sel) => c.eval(`[...document.querySelectorAll(${JSON.stringify(sel)})].some(e=>e.offsetParent!==null)`);
const snap = async (name, title, n = '') => {
  const file = join(OUT, `${name}.png`);
  await c.shot(file);
  items.push({ file, title, note: n });
};
const tap = async (x, y, wait = 700) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(wait);
};
const tapEl = async (sel, n = 0, wait = 700) => {
  const r = await c.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent!==null)[${n}];if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!r) throw new Error(`없음: ${sel}`);
  await tap(r[0], r[1], wait);
};
const until = async (expr, ms = 10000, step = 250) => {
  for (let t = 0; t < ms; t += step) {
    if (await c.eval(expr).catch(() => false)) return true;
    await sleep(step);
  }
  return false;
};
const bubble = () => c.eval(`document.querySelector('.bubble.on .btxt')?.textContent ?? ''`);
const clock = () => c.eval(`document.querySelector('.hud .clock')?.innerText.replace(/\\s+/g,' ') ?? ''`);
const save = () => c.eval(`JSON.parse(localStorage.getItem('stuck-again-today'))`);
const text = () => c.text();
const closeLife = () => c.eval(`(()=>{const b=document.querySelector('.modal[aria-label^="생활:"] button');if(b&&b.offsetParent){b.click();return true}return false})()`);
const skipFx = async () => {
  if (await has('.event-layer.brk .fx-skip')) {
    await c.eval(`document.querySelector('.fx-skip').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
    await sleep(400);
  }
};
/** 사건 창이면 지켜볼래요 */
const watchAway = async () => {
  await skipFx();
  if (await has('.event-layer.brk .modal.nw')) {
    if (!(await c.clickExact('지켜볼래요'))) await c.clickExact('닫기');
    await sleep(600);
    return true;
  }
  return false;
};
const testTab = async (label) => {
  await tapEl('.hbtn[aria-label="설정"]', 0, 700);
  await c.clickExact('테스트');
  const ok = await c.clickExact(label);
  await tapEl('.hbtn[aria-label="설정"]', 0, 700);
  return ok;
};

try {
  await c.send('Page.navigate', { url: BASE });
  await until(`!!document.querySelector('input[aria-label="이름"]')`, 25000);
  await c.eval(`document.querySelector('input[aria-label="이름"]').focus()`);
  await c.send('Input.insertText', { text: '하루' });
  await tapEl('button.go', 0, 1500);
  check(await until(`!!document.querySelector('.opening .skip')`, 5000), '오프닝');
  await sleep(500);
  await tapEl('.opening .skip', 0, 3000);
  check(await until(`(document.querySelector('.bubble.on .btxt')?.textContent??'').includes('출근하기')`, 15000), '건너뛰기 → 07:00, 출근하기 단계');
  check((await clock()).includes('1월 2일'), '1월 2일', await clock());
  await tapEl('.sleep.work', 0, 4500);
  await tap(250, 830, 1200); // 폰
  await tapEl('.sheet .tabs button', 1, 900); // 발견
  // ── 신용 매수: 맨 위 종목을 신용 최대로 (따라 하기 단계도 지난다) ──
  await tapEl('.sheet button.row', 0, 900);
  const nm = await c.eval(`document.querySelector('.sheet .bar')?.innerText.split('\\n')[0]`);
  await tapEl('.sheet .act.buy', 0, 900);
  check(await c.clickExact('신용'), '주문 화면에 현금/신용', nm);
  await sleep(600);
  const g = await c.eval(`[...document.querySelectorAll('.guide')].map(e=>e.innerText).join(' ')`);
  await snap('01-credit-pick', '신용을 처음 고름', `안내 한 줄: ${g || '(없음)'} / 말풍선: ${await bubble()}`);
  await c.clickExact('최대');
  check((await text()).includes('신용으로 빌리는 돈'), '신용 · 최대: 빌리는 돈');
  await snap('02-credit-max', '신용 · 최대', await bubble());
  await c.clickText('주 매수');
  await sleep(900);
  check((await text()).includes('신용으로 빌린 돈'), '체결: 신용으로 빌린 돈');
  await snap('03-credit-done', '신용 체결');
  await c.clickExact('확인');
  await sleep(900);
  await snap('04-wait', '체결 뒤 (기다리기 단계)', await bubble());
  await tap(250, 300, 900);
  await tap(250, 300, 900);
  await c.eval(`document.querySelector('[aria-label="종목 목록으로"]')?.click()`);
  await sleep(600);
  await tapEl('.sheet .tabs button', 0, 900); // 내 주식
  const mine = await c.eval(`document.querySelector('.sheet')?.innerText.replace(/\\s+/g,' ').slice(0,260)`);
  check(mine.includes('신용 빌린 돈') && mine.includes('담보 비율'), '내 주식 신용 칸', mine);
  await snap('05-mine-credit', '내 주식 · 신용 칸', mine);
  check(await c.clickExact('갚기'), '갚기 단추');
  await sleep(600);
  const rp = await c.eval(`document.querySelector('.sheet')?.innerText.replace(/\\s+/g,' ').slice(0,260)`);
  await snap('06-repay', '갚기 화면', rp);
  await c.eval(`document.querySelector('[aria-label="내 주식으로"]')?.click()`);
  await sleep(500);
  await tap(250, 40, 1000); // 폰 닫기
  check((await bubble()).includes('2배, 4배'), '폰을 닫으면 배속 단계', await bubble());
  await tapEl('.hud .speed button', 2, 600);

  // ── 60배로 흘리며 판단 카드: 살래요 ──
  await testTab('60x');
  let did = false;
  const end = Date.now() + 6 * 60_000;
  let seenN = 0;
  while (!did && Date.now() < end) {
    await closeLife();
    await skipFx();
    if (await has('.event-layer.brk .modal.nw')) {
      seenN++;
      const nmE = await c.eval(`document.querySelector('.nw .snm')?.textContent`);
      const buyOk = await has('.event-layer.brk .cb.buy:not([disabled])');
      const t = await clock();
      if (buyOk) {
        await snap('07-call', '판단 카드', `${t} ${nmE}`);
        await tapEl('.cb.buy', 0, 900);
        const ord = await c.eval(`document.querySelector('.sheet.open .over .bar .t11b')?.textContent ?? null`);
        check(ord === `${nmE} 매수`, '살래요 → 그 종목 매수 주문', `${t} ${ord}`);
        await snap('08-call-order', '살래요 → 주문', ord ?? '');
        // 시간을 1x로 멈추듯 늦추고 산다
        await c.eval(`[...document.querySelectorAll('.sheet .over .pct button')][0]?.click()`);
        await sleep(400);
        await c.clickText('주 매수');
        await sleep(800);
        check(await has('.over.done'), '살래요 → 10% 매수 체결');
        await c.clickExact('확인');
        await sleep(600);
        await tap(250, 40, 900);
        did = true;
      } else {
        console.log(`   사건 ${t} ${nmE} (살래요 꺼짐/없음) → 지켜볼래요`);
        await watchAway();
      }
    }
    const m = await clock();
    if (/^(1[89]|2\d):/.test(m)) break;
    await sleep(400);
  }
  check(did, '60배로 흘리는 동안 살래요를 눌러 봄', `사건 ${seenN}개, 시계 ${await clock()}`);
  await testTab('1x');
  await tapEl('.hud .speed button', 2, 600);
  check((await save())?.clock?.speed === 4, '시험 1x 뒤 메인 4배', String((await save())?.clock?.speed));

  // ── 결산 ──
  await testTab('19:59');
  check(await until(`!!document.querySelector('.settle-modal')`, 60000, 500), '20:00 결산');
  await sleep(1200);
  const b1 = await bubble();
  await snap('09-settle', '결산', `말풍선: ${b1 || '(없음)'}`);
  check(b1.includes('오늘의 한 줄'), '첫날 결산 말풍선', b1);
  const st = await c.eval(`document.querySelector('.settle-modal').innerText.replace(/\\s+/g,' ')`);
  console.log('   결산: ' + st);
  check(/오늘의 판단.*(매수|지켜봄)/.test(st), '오늘의 판단 줄', st.match(/오늘의 판단.{0,80}/)?.[0]);
  check(st.includes('신용'), '결산에 신용 줄');
  await c.eval(`(()=>{const m=document.querySelector('.settle-modal');[m,...m.querySelectorAll('*')].forEach(e=>{if(e.scrollHeight>e.clientHeight+4)e.scrollTop=9999})})()`);
  await sleep(500);
  await snap('10-settle-bottom', '결산 아래');
  await c.clickExact('닫기');
  await sleep(1200);
  for (let i = 0; i < 4; i++) {
    if (await c.clickExact('안 받을래요')) await sleep(800);
    await closeLife();
    await watchAway();
  }
  check(await until(`(document.querySelector('.bubble.on .btxt')?.textContent??'').includes('자고 싶을 때')`, 12000), '잠자기 말풍선', await bubble());
  await snap('11-sleep', '잠자기 단계', await bubble());
  await tapEl('.sleep:not(.work)', 0, 1000);
  check((await save())?.guide?.firstDay?.end != null, '잠자기로 따라 하기 끝', JSON.stringify((await save())?.guide?.firstDay));
  check(await until(`/07:0\\d/.test(document.querySelector('.hud .clock')?.innerText??'')`, 30000, 500), '이튿날 07:00', await clock());
  await sleep(2500);
  for (let i = 0; i < 3; i++) await closeLife();
  await snap('12-day2', '이튿날 아침', `${await clock()} / 안내: ${await c.eval(`[...document.querySelectorAll('.guide')].map(e=>e.innerText).join(' ')`)}`);
  const s = await save();
  console.log('   이튿날 신용: ' + JSON.stringify(s?.account?.credit));
  check((s?.account?.credit?.interest ?? s?.account?.credit?.paid ?? 0) > 0 || JSON.stringify(s?.account).includes('interest'), '이튿날 이자', JSON.stringify(s?.account?.credit));
  // 아침 알람 연출 동안은 오른쪽 위 아이콘이 숨는다
  await until(`[...document.querySelectorAll('button.hbtn[aria-label^="수첩"]')].some(e=>e.offsetParent)`, 20000, 500);
  await tapEl('button.hbtn[aria-label^="수첩"]', 0, 1000);
  await c.clickText('가계부', '.nb-tab');
  await sleep(800);
  const nb = await c.eval(`document.querySelector('.nb')?.innerText.replace(/\\s+/g,' ').slice(0,400)`);
  console.log('   가계부: ' + nb);
  check(nb.includes('신용 이자'), '가계부에 신용 이자', nb);
  await snap('13-note', '가계부', nb);
} catch (e) {
  bad++;
  console.log('실패  ' + (e?.stack ?? e));
  await snap('zz-error', '멈춘 화면').catch(() => {});
} finally {
  const ex = c.logs.filter((l) => /^(error|EXCEPTION)/.test(l));
  if (ex.length) console.log('콘솔 오류: ' + ex.slice(0, 5).join(' || '));
  gallery(items, join(OUT, 'index.html'), '배포 판 첫날 하루');
  c.close();
}
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
