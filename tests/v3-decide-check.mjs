// V3 평가 뒤 사용자 결정 확인 (2026-11-16): 출근하기, 총 자산, 보유 숫자(평가 손익 ↔ 오늘 등락), 등락 기준(정규장 종가·애프터), 주말에 나간 돈 색.
// 진짜 마우스 누름(CDP)으로 본다. BEFORE=<배포한 주소>/ 를 주면 같은 화면을 그 주소에서도 찍어 전후로 나란히 놓는다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   BEFORE=https://stuck-again-today-test.dhplay.workers.dev/ node tests/v3-decide-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/v3-decide/*.png와 index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'v3-decide');
const BEFORE = process.env.BEFORE;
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
const tap = async (x, y, wait = 700) => {
  await mouse('mousePressed', x, y, 1);
  await mouse('mouseReleased', x, y);
  await sleep(wait);
};
const center = (sel) => c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
const txt = (sel) => c.eval(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? null`);
const clock = () => txt('.hud .clock .t14');

/** 같은 화면을 전(배포한 주소)·후(이 빌드)로 찍는다 */
const pair = async (hash, name, title, note = '') => {
  if (BEFORE) {
    await c.goto(BEFORE + hash, 2500);
    await sleep(1500);
    await snap(`${name}-before`, `전: ${title}`, hash);
  }
  await c.goto(srv.base + hash, 1500);
  await sleep(1200);
  await snap(`${name}-after`, `후: ${title}`, `${hash}${note ? ` · ${note}` : ''}`);
};

try {
  // ───────── 1. 출근하기 ─────────
  await pair('#0710-still', 'work-button', '07:10 이불 속', '오른쪽 아래 "출근하기"');
  check((await c.eval(`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='출근하기')`)) === true, '07:10에 출근하기 단추가 보인다');
  check((await clock()) === '07:10', '누르기 전 시계 07:10', await clock());
  const btn = await c.eval(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='출근하기');const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await tap(btn[0], btn[1], 300);
  await snap('work-0.3s', '후: 출근하기를 누르고 0.3초', '누른 장면이 부드럽게 어두워진다');
  await sleep(1200);
  await snap('work-1.5s', '후: 1.5초', '출근길 장면, 시계가 08:00까지 빨리 감긴다(▶▶)');
  const mid = await clock();
  check(mid > '07:10' && mid <= '08:00', '연출 중 시계가 07:10과 08:00 사이로 감긴다', mid);
  await sleep(2600);
  await snap('work-done', '후: 연출이 끝난 뒤', '08:00 회사, 장이 열려 매수할 수 있다');
  check((await clock()) === '08:00', '연출이 끝나면 08:00', await clock());
  check((await c.eval(`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='출근하기')`)) === false, '08:00에는 출근하기 단추가 없다');
  // 연출이 끝난 뒤 폰을 열어 매수 단추가 켜져 있는지
  await c.goto(srv.base + '#0710-open-s0-still', 1500);
  await sleep(800);
  check((await c.eval(`document.querySelector('.act.buy')`)) === null, '07:10 종목 화면은 장 열기 전(매수 단추 없음)');
  await c.eval(`document.querySelector('.shade')?.click()`);
  await sleep(600);
  await c.clickExact('출근하기');
  await sleep(4200);
  await c.eval(`document.querySelector('.peek-row')?.click()`);
  await sleep(900);
  check((await c.eval(`!!document.querySelector('.act.buy') && !document.querySelector('.act.buy').disabled`)) === true, '출근하기 뒤 종목 화면에서 매수가 켜진다');
  await snap('work-buy', '후: 출근하기 뒤 같은 종목 화면', '08:00, 매도·매수');
  // 첫날도 같다: 처음 시작 → 새벽빛·알람 → 출근하기 → 08:00 (진짜 시계)
  await c.goto(srv.base + '#start', 1500);
  await c.clickExact('게임 시작');
  await c.eval(`(()=>{const i=document.querySelector('input.name');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'물개');i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await sleep(300);
  await c.clickExact('시작하기');
  await c.clickExact('건너뛰기');
  await sleep(3500);
  check((await clock()) === '07:00', '첫날: 아침 연출 뒤 07:00', await clock());
  check(await c.clickExact('출근하기'), '첫날에도 이불 속에서 출근하기 단추');
  await sleep(4300);
  check((await clock()) === '08:00', '첫날: 출근하기 뒤 08:00', await clock());
  await snap('first-day', '후: 첫날 출근하기 뒤', '처음 시작 → 07:00 → 출근하기 → 08:00');
  await pair('#0710-work15-still', 'work-mid', '연출 1.5초에서 멈춘 모습 (-work15)');
  await pair('#0740-still', 'work-subway', '07:40 출근길 지하철에서도', '출근하기가 보인다(08:00까지)');

  // ───────── 2. 총 자산, 3. 보유 숫자 ─────────
  await pair('#1410-hold-still', 'band', '아래 띠', '"총 자산"');
  check((await txt('.peek-row')).includes('총 자산'), '아래 띠 이름이 "총 자산"');
  await pair('#1410-open-hold-still', 'mine', '내 주식 탭', '총 자산 · 주식 평가 금액 · 주문에 쓸, 보유 숫자는 평가 손익');
  const head = await txt('.scroll .head');
  check(head.includes('총 자산'), '내 주식 머리가 "총 자산"', head.split('\n')[0]);
  check((await txt('.account-summary')).includes('주문에 쓸'), '머리 아래에 주문에 쓸 현금');
  const account = await center('.account-summary');
  await tap(account[0], account[1]);
  const cash = await txt('.cash');
  check(cash.includes('주식 평가 금액') && cash.includes('보유 현금'), '계좌 상세를 열면 주식 평가 금액과 보유 현금');
  const nums = await c.eval(`(()=>{const n=s=>Number(s.replace(/[^0-9-]/g,''));const t=document.querySelector('.scroll .head .total').innerText;const kv=[...document.querySelectorAll('.cash .kv .t11')].map(e=>e.innerText);return [n(t),n(kv[0]),n(kv[1])]})()`);
  check(Math.abs(nums[0] - nums[1] - nums[2]) <= 2, '신용이 없을 때 총 자산 = 주식 평가 금액 + 보유 현금', nums.join(' / '));
  await tap(account[0], account[1]);
  const row0 = await txt('.mine-list .stock-row .pr');
  check(/[+-]?[\d,]+원 \(\d+\.\d%\)/.test(row0.split('\n')[1] ?? ''), '보유 줄 기본은 평가 손익 "+12,000원 (3.1%)"', row0.replace('\n', ' / '));
  const p = await center('.mine-list .stock-row .pr');
  await tap(p[0], p[1]);
  check(!!(await center('.stock-detail .price')), '보유 줄의 오른쪽 금액을 눌러도 종목 상세가 열린다');
  const back = await center('[aria-label="종목 목록으로"]');
  await tap(back[0], back[1]);
  const mode = await center('.numhead button');
  await tap(mode[0], mode[1]);
  const row1 = await txt('.mine-list .stock-row .pr');
  check(/^[+-]?\d+\.\d%$/.test(row1.split('\n')[1] ?? ''), '전환 버튼을 누르면 오늘 등락 "+1.2%"', row1.replace('\n', ' / '));
  check((await txt('.numhead .on')) === '오늘 등락', '머리글도 오늘 등락으로');
  await snap('mine-today', '후: 표시를 전환한 뒤', '현재가와 오늘 등락');
  // 기억: 다시 열어도 오늘 등락 (화면 확인 주소는 저장하지 않지만 이 고르기는 브라우저 기억)
  await c.goto(srv.base + '#1410-open-hold-still', 1500);
  await sleep(800);
  check((await txt('.numhead .on')) === '오늘 등락', '다시 열어도 고른 숫자를 기억한다');
  const h = await center('.numhead button');
  await tap(h[0], h[1]);
  check((await txt('.numhead .on')) === '평가 손익', '머리글을 눌러도 바뀐다(평가 손익으로)');

  // ───────── 4. 등락 기준 ─────────
  await pair('#0730-d1-hold-open-s0-still', 'pre', '장 열기 전 종목 화면', '어제 종가 + 애프터 줄');
  const pre = await txt('.price');
  const prePrice = await txt('.price .total');
  await c.goto(srv.base + '#0805-d1-hold-open-s0-still', 1500);
  await sleep(800);
  const open = await txt('.price');
  await snap('open-0805', '후: 08:05 같은 종목', '오늘 등락의 기준 = 위의 어제 종가');
  // 08:05 값 − 등락 금액 = 어제 종가
  const n = (s) => Number(s.replace(/[^0-9]/g, ''));
  const preClose = n(prePrice);
  const [l0, l1] = await Promise.all([txt('.price .total'), txt('.price > .t11')]);
  const now = n(l0);
  const diff = (l1.trim().startsWith('-') ? -1 : 1) * n(l1.split('원')[0]);
  check(now - diff === preClose, '장 열기 전 "어제 종가"와 장 시작 뒤 등락이 맞는다', `${preClose} / ${now} ${diff >= 0 ? '+' : ''}${diff}`);
  check(pre.includes('애프터'), '장 열기 전에는 어제 저녁의 애프터 줄이 보인다', pre.split('\n').at(-1) ?? '');
  check(!open.includes('애프터'), '장중(08:05)에는 애프터 줄이 없다');
  await pair('#1800-open-s0-still', 'after', '18:00 종목 화면', '큰 값은 종가에 멈추고 저녁 움직임은 애프터 줄');
  check((await txt('.price')).includes('종가') && (await txt('.price')).includes('애프터'), '18:00: "종가"와 애프터 줄');
  // 많이 움직인 보유 종목으로 한 번 더 (저녁에도 움직인 것)
  await c.goto(srv.base + '#1800-open-hold-still', 1500);
  await sleep(800);
  await c.eval(`document.querySelector('.mine-list .stock-row .main')?.click()`);
  await sleep(800);
  await snap('after-held', '후: 18:00 보유 종목 화면', '종가 등락 + 애프터 줄, 평가 금액은 지금(애프터) 값');
  await pair('#1830-moment-upper-open-still', 'upper', '상한가 날 보유 목록', '상한가 종목 등락');
  await c.eval(`(()=>{const b=document.querySelector('.numhead button');if(b&&document.querySelector('.numhead .on')?.innerText==='평가 손익')b.click()})()`);
  await sleep(500);
  const ups = await c.eval(`[...document.querySelectorAll('.mine-list .stock-row')].filter(r=>r.innerText.includes('상한가')).map(r=>r.querySelector('.pr').innerText.split('\\n')[1])`);
  check(ups.length > 0 && ups.every((x) => x === '+30.0%'), '상한가 종목은 딱 +30.0%', ups.join(', '));
  await snap('upper-today', '후: 상한가 날, 오늘 등락으로 본 보유 목록', '+30.0%');

  // ───────── 5. 주말에 나간 돈 ─────────
  await pair('#1000-d5-back-hold-weekend-summary-still', 'weekend', '주말 요약', '나간 돈은 등락 색이 아니다');
  const col = await c.eval(`getComputedStyle(document.querySelector('.back .sum .big')).color`);
  check(col !== 'rgb(98, 162, 255)' && col !== 'rgb(255, 107, 107)', '"주말에 나간 돈"이 빨강·파랑이 아니다', col);

  const errs = c.logs.filter((l) => l.startsWith('EXCEPTION') || l.startsWith('error'));
  check(errs.length === 0, '콘솔 오류 없음', errs.slice(0, 3).join(' | '));
} finally {
  gallery(items, join(OUT, 'index.html'), 'V3 평가 뒤 결정 확인');
  c.close();
  srv.stop();
}
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
