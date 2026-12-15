// 신용 매수(빚투) 화면 흐름 (2026-11-17 사용자 결정): 주문 화면의 현금 / 신용, 신용 체결, 내 주식의 신용 칸과 갚기, 매도로 먼저 갚기,
// 담보 부족 결산, 반대매매 알림·결산, 가계부의 신용 이자. 진짜 누름으로 해 보고 캡처한다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/credit-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/credit/*.png, tests/out/credit/index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'credit');
const srv = await startPreview();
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
const has = async (s) => (await c.text()).includes(s);

try {
  // 1. 주문 화면: 현금 / 신용 고르기, 최대는 내 돈의 2배쯤
  await c.goto(`${srv.base}#1410-open-s12-buy`);
  const orderMax = () => c.eval(`Number(document.querySelector('.over .trade-available').textContent.replace(/[^0-9]/g,''))`);
  const cashMax = await orderMax();
  check(await c.clickExact('신용'), '주문 화면에 신용 고르기가 있다');
  const creditMax = await orderMax();
  check(creditMax >= cashMax * 2 - 1 && creditMax <= cashMax * 2 + 1, '신용이면 최대 수량이 현금의 2배', `${cashMax} → ${creditMax}`);
  await c.clickExact('최대');
  check(await has('신용으로 빌리는 돈'), '신용 매수는 빌리는 돈을 보여 준다');
  await snap('order-credit', '주문 화면 · 신용 · 최대', '현금을 먼저 쓰고 모자란 만큼 빌린다');
  check(await c.clickText('주 매수'), '신용으로 매수');
  await sleep(400);
  check(await has('신용으로 빌린 돈'), '체결 화면에 빌린 돈');
  await snap('done-credit', '체결 · 신용으로 빌린 돈');
  await c.clickExact('확인');
  await c.eval(`document.querySelector('[aria-label="종목 목록으로"]').click()`);
  await sleep(500);
  check(await has('신용 빌린 돈') && await has('담보 비율'), '내 주식 머리에 신용 칸 (빌린 돈·담보 비율)');
  await snap('mine-credit', '내 주식 · 신용 칸', '총 자산 = 주식 평가 금액 + 주문 가능 − 신용 빌린 돈');

  // 2. 갚기 화면 (현금이 0원이라 못 갚는다)
  check(await c.clickExact('갚기'), '갚기 단추');
  check(await has('신용 갚기'), '갚기 화면이 열린다');
  await snap('repay', '신용 갚기', '현금이 없으면 갚을 돈 0원');
  await c.eval(`document.querySelector('[aria-label="내 주식으로"]').click()`);
  await sleep(400);

  // 3. 판 돈으로 빌린 돈부터 갚는다
  await c.eval(`document.querySelector('.mine-list .stock-row .main, button.stock-row').click()`);
  await sleep(500);
  check(await c.clickExact('매도'), '종목 화면 매도');
  await c.clickExact('최대');
  check(await has('먼저 갚는 신용'), '매도 주문에 먼저 갚는 신용');
  await snap('order-sell', '매도 주문 · 먼저 갚는 신용');
  check(await c.clickText('주 매도'), '모두 매도');
  await sleep(400);
  check(await has('먼저 갚았어요'), '체결 화면에 갚은 돈');
  await snap('done-sell', '매도 체결 · 신용을 먼저 갚음');
  await c.clickExact('확인');
  await c.eval(`document.querySelector('[aria-label="종목 목록으로"]').click()`);
  await sleep(500);
  check(!(await has('신용 빌린 돈')), '다 갚으면 신용 칸이 사라진다');

  // 4. 담보 부족 결산 → 반대매매 알림 → 반대매매 결산
  await c.goto(`${srv.base}#2030-short-still`, 4000);
  check(await has('내일 반대매매'), '담보 부족 결산에 내일 반대매매');
  await snap('settle-short', '결산 · 담보 부족', '오늘의 한 줄도 담보 부족 묶음');
  await c.goto(`${srv.base}#0810-margin-alert-nobody-still`, 4000);
  check(await has('반대매매됐어요'), '반대매매 날 아침 알림 한 줄');
  await snap('margin-alert', '반대매매 알림 한 줄 (폰이 닫혀 있어도)');
  // 저녁에 처음 열면 반대매매 알림 한 줄(6초)이 먼저, 그 뒤 결산
  await c.goto(`${srv.base}#2030-margin-nobody-still`, 4000);
  await sleep(7000);
  const forced = await c.eval(`document.querySelector('.settle-modal [aria-label="반대매매"] .forced-sale')?.innerText ?? ''`);
  check(/양자도약\s+486주\s*·\s*실현 손익\s+[+-]?[\d,]+원/.test(forced), '반대매매 날 결산에 종목·수량·실현 손익', forced.replace(/\s+/g, ' '));
  await snap('settle-margin', '결산 · 반대매매 날', '반대매매 카드의 종목·수량·실현 손익');
  await c.goto(`${srv.base}#1930-margin-still`, 4000);
  await snap('scene-margin', '반대매매 날 저녁 장면', '반대매매 날은 크게 물린 날 장면(따로 그림이 없어서)');

  // 5. 가계부의 신용 이자
  await c.goto(`${srv.base}#2135-d3-loan-note-home-still`);
  await c.eval(`document.querySelector('button[aria-controls="nb-expense"]')?.click()`);
  check(await has('신용 이자'), '가계부 지출에 신용 이자');
  await snap('note-home', '가계부 · 신용 이자');
} finally {
  gallery(items, join(OUT, 'index.html'), '신용 매수 확인');
  c.close();
  srv.stop();
}
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
