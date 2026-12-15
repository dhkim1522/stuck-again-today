// 배포한 테스트 판에서 첫날 하루를 깔끔하게 (2026-11-17 검수, live-check.mjs의 둘째 판):
// 오프닝 건너뛰기 → 따라 하기를 단계대로(첫날 주문 화면엔 신용 없음, 현금 50% 매수, 폰 닫기 안내 → 배속 단계에서 4배) →
// 60배로 흘리며 기업 속보 → 관련 종목 상세 → 매수 주문(안내 한 줄이 숫자판을 안 덮음 → 10% 매수) → 1배·4배로 되돌림 → 19:59 → 결산(첫날 결산 말풍선, 오늘의 판단, 월세 줄 없음)
// → 잠자기 말풍선 → 잠자기 → 이튿날: 현금을 다 쓰고 다른 종목 매수 → "신용으로 살 수 있어요"·신용으로 바꾸기 → 신용 안내 한 줄 → 신용 최대 매수
// → 내 주식 신용 칸·갚기 화면 → 결산 신용 줄 → 사흘째 아침 신용 이자·가계부. 계정은 만들지 않는다.
// 바꾼 판을 배포 전에 보려면 TEST_BASE=<npm run build 뒤 vite preview 주소>/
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
/** 사건 창을 닫는다 */
const watchAway = async () => {
  await skipFx();
  if (await has('.event-layer.brk .modal.nw')) {
    await c.clickExact('닫기');
    await sleep(600);
    return true;
  }
  return false;
};
const testTab = async (label) => {
  await tapEl('.hbtn[aria-label="설정"]', 0, 700);
  await c.clickExact('테스트 도구');
  const ok = await c.clickExact(label);
  await tapEl('.hbtn[aria-label="설정"]', 0, 700);
  return ok;
};
const setRegularSpeed = async (target) => {
  for (let i = 0; i < 3; i++) {
    if ((await c.eval(`document.querySelector('.hud .speed-toggle')?.textContent.trim()`)) === `x${target}`) return;
    await tapEl('.hud .speed-toggle', 0, 400);
  }
};

try {
  await c.send('Page.navigate', { url: BASE });
  await until(`!!document.querySelector('.lobby-start')`, 25000);
  await tapEl('.lobby-start');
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
  // ── 첫 매수: 맨 위 종목을 현금 50%로 (첫날 따라 하기 동안은 신용 고르기가 없다) ──
  await tapEl('.sheet button.stock-row', 0, 900);
  const nm = await c.eval(`document.querySelector('.sheet .bar')?.innerText.split('\\n')[0]`);
  await tapEl('.sheet .act.buy', 0, 900);
  check(!(await vis('.sheet .over .pay')), '첫날 주문 화면에 신용 고르기 없음', nm);
  await snap('01-first-order', '첫날 주문 화면', await bubble());
  await c.clickExact('50%');
  await sleep(400);
  await c.clickText('주 매수');
  await sleep(900);
  await c.clickExact('확인');
  await sleep(900);
  await snap('04-wait', '체결 뒤 (기다리기 단계)', await bubble());
  await tapEl('.bubble .bnext', 0, 900);
  check((await bubble()).includes('결산해 줘요'), '시계 단계', await bubble());
  await tapEl('.bubble .bnext', 0, 900);
  check((await bubble()).includes('주식을 닫으면'), '폰이 열려 있으면 폰 닫기 안내(말없이 멈추지 않음)', await bubble());
  await snap('05-close', '폰 닫기 안내', await bubble());
  await tapEl('.sheet.open button[aria-label="주식 닫기"]', 0, 1000); // 강조된 닫기 버튼
  check((await bubble()).includes('x1 → x2 → x4'), '폰을 닫으면 배속 단계', await bubble());
  await setRegularSpeed(4);
  await tapEl('.bubble .bnext', 0, 400);

  // ── 60배로 흘리며 기업 속보의 관련 종목을 매수한다 ──
  await testTab('x60');
  let did = false;
  const end = Date.now() + 6 * 60_000;
  let seenN = 0;
  while (!did && Date.now() < end) {
    await closeLife();
    await skipFx();
    if (await has('.event-layer.brk .modal.nw')) {
      seenN++;
      const companyNews = await has('.modal.nw[data-scope="company"] .news-related');
      const t = await clock();
      if (companyNews) {
        await snap('07-call', '기업 속보', t);
        await tapEl('.news-related', 0, 900);
        if (!await has('.stock-detail .act.buy:not([disabled])')) {
          await c.eval(`document.querySelector('[aria-label="주식 닫기"]')?.click()`);
          continue;
        }
        const nmE = await c.eval(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent`);
        await tapEl('.stock-detail .act.buy', 0, 600);
        const ord = await c.eval(`document.querySelector('.sheet.open .over .bar .t11b')?.textContent ?? null`);
        check(ord === `${nmE} 매수`, '관련 종목 상세 → 그 종목 매수 주문', `${t} ${ord}`);
        await snap('08-call-order', '기존 매수 주문', ord ?? '');
        // 처음 안내 한 줄이 수량 입력칸을 덮지 않는다
        const cover = await c.eval(`(()=>{const g=document.querySelector('.guide');const p=document.querySelector('.sheet .trade-quantity input');if(!g||!p)return 'none';const a=g.getBoundingClientRect(),b=p.getBoundingClientRect();return a.bottom<=b.top||a.top>=b.bottom?'ok':'cover'})()`);
        check(cover !== 'cover', '주문 화면의 안내 한 줄이 수량 입력칸을 덮지 않음', cover);
        // 시간을 1x로 멈추듯 늦추고 산다
        await c.eval(`[...document.querySelectorAll('.sheet .over .pct button')][0]?.click()`);
        await sleep(400);
        await c.clickText('주 매수');
        await sleep(800);
        check(await has('.over.done'), '관련 종목 10% 매수 체결');
        await c.clickExact('확인');
        await sleep(600);
        await tap(250, 40, 900);
        did = true;
      } else {
        console.log(`   사건 ${t} 업종·시장 속보 닫기`);
        await watchAway();
      }
    }
    const m = await clock();
    if (/^(1[89]|2\d):/.test(m)) break;
    await sleep(400);
  }
  check(did, '60배로 흘리는 동안 기업 속보의 관련 종목 매수', `사건 ${seenN}개, 시계 ${await clock()}`);
  await testTab('x1로 돌아가기');
  await setRegularSpeed(4);
  check((await save())?.clock?.speed === 4, '테스트 감기를 끈 뒤 메인 4배', String((await save())?.clock?.speed));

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
  check(!st.includes('월세'), '첫날 결산에 시작 전 월세 줄 없음');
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
  // ── 이튿날: 현금을 다 쓰고, 다른 종목을 사려 하면 신용으로 바꾸는 길 → 신용 안내 한 줄 → 신용 최대 ──
  // 주말 요약(아침 알람 연출 뒤에 뜬다)
  if (await until(`[...document.querySelectorAll('button')].some(e=>e.offsetParent&&e.textContent.includes('시작하기'))`, 15000, 500)) {
    await c.clickText('시작하기');
    await sleep(1200);
  }
  await until(`!!document.querySelector('.sleep.work')`, 20000, 500);
  await setRegularSpeed(1); // 사건 창이 덜 끼어들게
  await tapEl('.sleep.work', 0, 4500);
  /** 생활 카드·사건 창을 치운다 */
  const clear = async () => {
    for (let i = 0; i < 3; i++) {
      await closeLife();
      await watchAway();
    }
  };
  /** 폰 안에서 주문·종목 화면을 빠져나와 목록으로 */
  const toList = async () => {
    await clear();
    await c.eval(`document.querySelector('.sheet .over.done .act.ok')?.click()`);
    await sleep(300);
    await c.eval(`document.querySelector('[aria-label="종목 화면으로"]')?.click()`);
    await sleep(400);
    await c.eval(`document.querySelector('[aria-label="종목 목록으로"]')?.click()`);
    await sleep(500);
  };
  await clear();
  if (!(await vis('.sheet.open'))) await tap(250, 830, 1200); // 폰
  await toList();
  await tapEl('.sheet .tabs button', 1, 900); // 발견
  await clear();
  await tapEl('.sheet button.stock-row', 1, 900);
  await clear();
  await tapEl('.sheet .act.buy', 0, 900);
  check(await vis('.sheet .over .pay'), '따라 하기 뒤 주문 화면에 현금/신용');
  await c.clickExact('최대');
  await sleep(300);
  await c.clickText('주 매수');
  await sleep(900);
  await c.clickExact('확인');
  await sleep(700);
  await toList();
  await tapEl('.sheet button.stock-row', 2, 900);
  await clear();
  const nm2 = await c.eval(`document.querySelector('.sheet .bar')?.innerText.split('\\n')[0]`);
  await tapEl('.sheet .act.buy', 0, 900);
  const zw = await c.eval(`document.querySelector('.sheet .over .qwarn')?.textContent ?? ''`);
  check(zw.includes('신용으로 살 수 있어요'), '현금이 없으면 신용으로 살 수 있어요', `${nm2} ${zw}`);
  await snap('01-credit-way', '현금이 없을 때 주문 화면', zw);
  check(await c.clickExact('신용으로 바꾸기'), '신용으로 바꾸기 단추');
  await sleep(500);
  const g = await c.eval(`[...document.querySelectorAll('.guide')].map(e=>e.innerText).join(' ')`);
  check(g.includes('신용은 빌린 돈'), '신용을 처음 고르면 그 자리에서 신용 안내 한 줄', g);
  await snap('01-credit-pick', '신용을 처음 고름', `안내 한 줄: ${g || '(없음)'}`);
  await c.clickExact('최대');
  check((await text()).includes('신용으로 빌리는 돈'), '신용 · 최대: 빌리는 돈');
  await snap('02-credit-max', '신용 · 최대');
  await c.clickText('주 매수');
  await sleep(900);
  check((await text()).includes('신용으로 빌린 돈'), '체결: 신용으로 빌린 돈');
  await snap('03-credit-done', '신용 체결');
  await c.clickExact('확인');
  await sleep(900);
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
  await tapEl('.sheet.open button[aria-label="주식 닫기"]', 0, 1000);
  await testTab('19:59');
  check(await until(`!!document.querySelector('.settle-modal')`, 60000, 500), '이튿날 20:00 결산');
  await sleep(1200);
  const st2 = await c.eval(`document.querySelector('.settle-modal').innerText.replace(/\\s+/g,' ')`);
  check(st2.includes('신용'), '결산에 신용 줄', st2.slice(0, 200));
  await snap('12-settle2', '이튿날 결산');
  await c.clickExact('닫기');
  await sleep(1200);
  for (let i = 0; i < 4; i++) {
    if (await c.clickExact('안 받을래요')) await sleep(800);
    await closeLife();
    await watchAway();
  }
  await until(`!!document.querySelector('.sleep:not(.work)')`, 12000, 500);
  await tapEl('.sleep:not(.work)', 0, 1000);
  check(await until(`/07:0\\d/.test(document.querySelector('.hud .clock')?.innerText??'')`, 30000, 500), '사흘째 07:00', await clock());
  await sleep(2500);
  for (let i = 0; i < 3; i++) await closeLife();
  const s = await save();
  console.log('   이튿날 신용: ' + JSON.stringify(s?.account?.credit));
  check((s?.account?.credit?.interest ?? s?.account?.credit?.paid ?? 0) > 0 || JSON.stringify(s?.account).includes('interest'), '이튿날 이자', JSON.stringify(s?.account?.credit));
  // 아침 알람 연출 동안은 오른쪽 위 아이콘이 숨는다
  await until(`[...document.querySelectorAll('button.hbtn[aria-label^="수첩"]')].some(e=>e.offsetParent)`, 20000, 500);
  await tapEl('button.hbtn[aria-label^="수첩"]', 0, 1000);
  await c.clickText('가계부', '.nb-tab');
  await tapEl('button[aria-controls="nb-expense"]', 0, 400);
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
