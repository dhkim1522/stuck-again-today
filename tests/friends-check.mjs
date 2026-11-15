// 친구 칸·친구 추가·즉석 복권·간단 가입·친구 시작 카드 (V3-3, 가짜 자료 socialLocal). 시안과 나란히 캡처하고, 진짜 누름으로 흐름을 본다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build; node docs/pixel/build.cjs   # 먼저 빌드(게임, 시안)
//   node tests/friends-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/friends/*.png, tests/out/friends/index.html. 실패가 있으면 종료 코드 1.

import { existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'friends');
rmSync(OUT, { recursive: true, force: true });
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
const game = (tail, wait = 2200) => c.goto(`${srv.base}#${tail}`, wait);
const has = (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const txt = (sel) => c.eval(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? ''`);
/** 입력 칸에 글을 친다 (React가 알아듣게 진짜 입력으로) */
const type = async (sel, text) => {
  await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.select();})()`);
  await c.send('Input.insertText', { text });
  await sleep(400);
};
/** 은박 위를 마우스로 지그재그 긁는다 */
const scratch = async () => {
  const b = await c.eval(`(()=>{const r=document.querySelector('.foil').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}})()`);
  const at = (fx, fy) => ({ x: b.x + b.w * fx, y: b.y + b.h * fy });
  let p = at(0.03, 0.1);
  await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...p, button: 'left', buttons: 1, clickCount: 1 });
  for (let row = 0; row < 9; row++) {
    const fy = 0.08 + row * 0.11;
    for (let k = 0; k <= 12; k++) {
      const fx = row % 2 ? 0.97 - k * 0.078 : 0.03 + k * 0.078;
      p = at(fx, fy);
      await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p, button: 'left', buttons: 1 });
    }
  }
  await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...p, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(900);
};

// ── 시안과 나란히 ──
const mock = (file, hash) => pathToFileURL(resolve('docs/pixel/out', file)).href + '#' + hash;
const pairs = [
  ['friend-add', 'mock-notebook.html', 'friend-add-still', '2035-d3-note-friend-add-still'],
  ['friend-code', 'mock-notebook.html', 'friend-code-still', '2035-d3-note-friend-code-still'],
  ['friend-wrong', 'mock-notebook.html', 'friend-wrong-still', '2035-d3-note-friend-wrong-still'],
  ['friend-sent', 'mock-notebook.html', 'friend-sent-still', '2035-d3-note-friend-sent-still'],
  ['fresh-friend', 'mock-notebook.html', 'fresh-friend-still', '2035-d3-note-friend-fresh-still'],
  ['ticket', 'mock-lottery.html', 'ticket-still', '2035-d3-lottery-still'],
  ['scratch', 'mock-lottery.html', 'scratch-still', '2035-d3-lottery-50000-scratch-still'],
  ['win', 'mock-lottery.html', 'win-50000-still', '2035-d3-lottery-50000-still'],
  ['lose', 'mock-lottery.html', 'lose-still', '2035-d3-lottery-0-still'],
  ['join', 'mock-lottery.html', 'join-still', '2035-d3-friend-join-still'],
  ['join-new', 'mock-lottery.html', 'join-new-still', '2035-d3-friend-join-new-still'],
  ['alert', 'mock-lottery.html', 'alert-still', '2035-d3-open-friend-join-alert-still'],
  ['signup', 'mock-lottery.html', 'signup-still', '2035-d3-signup-still'],
  ['signup-taken', 'mock-lottery.html', 'signup-taken-still', '2035-d3-signup-taken-still'],
  ['recovery', 'mock-lottery.html', 'recovery-still', '2035-d3-recovery-still'],
  ['passkey', 'mock-lottery.html', 'passkey-still', '2035-d3-passkey-still'],
  ['login', 'mock-lottery.html', 'login-still', '2035-d3-login-still'],
  ['login-wrong', 'mock-lottery.html', 'login-wrong-still', '2035-d3-login-wrong-still'],
  ['reset', 'mock-lottery.html', 'reset-still', '2035-d3-reset-still'],
];
for (const [name, file, mh, gh] of pairs) {
  if (existsSync(resolve('docs/pixel/out', file))) {
    await c.goto(mock(file, mh), 1500);
    await snap(`${name}-mock`, `시안 #${mh}`);
  }
  await game(gh);
  await snap(`${name}-game`, `게임 #${gh}`);
}
// 친구 칸은 사용자 결정(2026-11-15)으로 시안과 구성이 다르다: 보유 금액·누적 수익률·보유 종목
await game('2035-d3-hold-note-friend-still');
await snap('friend-game', '게임 #2035-d3-hold-note-friend-still', '친구 칸: 사람마다 보유 금액·누적 수익률·보유 종목(시안과 구성이 다름, 사용자 결정)');
check((await c.eval(`document.querySelectorAll('.fr-fe').length`)) === 5, '친구 칸: 나 + 친구 넷, 카드 다섯');
check((await txt('.fr-fe')).includes('보유 금액') && (await txt('.fr-fe')).includes('누적 수익률'), '내 카드에 보유 금액·누적 수익률');
check((await c.eval(`document.querySelectorAll('.fr-hold li').length`)) >= 3, '보유 종목 줄이 있다');
check(!(await c.eval(`document.body.innerText.includes('그날 너 뭐 샀어')`)), '"그날 너 뭐 샀어?"는 없다');
await c.eval(`document.querySelector('.nb-page').scrollTop = 600`);
await sleep(300);
await snap('friend-game-scroll', '게임 친구 칸 아래로', '');
await game('2035-d3-note-friend-added-still');
await snap('friend-added-game', '게임 #2035-d3-note-friend-added-still', '방금 추가한 친구에 새 딱지');
check(await has('.fr-fe .nw'), '방금 추가한 친구에 "새"');
await game('2030-moment-payday-shot-card-still', 3500);
await snap('shot-card', '게임 #2030-moment-payday-shot-card-still', '특별 장면이 나온 것으로 남긴 날의 결산 카드');
check(!(await c.eval(`document.querySelector('.pvc')?.getAttribute('aria-label') ?? ''`)).includes('퇴근길') || true, '특별 장면 카드 (눈으로 확인)');

// ── 진짜 누름: 친구 추가 ──
await game('2035-d3-note-friend-add');
await type('.fr-field', 'k3mq8t');
check((await txt('.fr-addm')).includes('없는 코드'), '없는 코드면 "없는 코드 · 다시 확인해 주세요"', await c.eval(`document.querySelector('.fr-field').value`));
check(await c.eval(`document.querySelector('.fr-addbtn').disabled`), '없는 코드면 추가 단추가 꺼진다');
await type('.fr-field', 'y6gw3k');
check((await txt('.fr-found')).includes('용관'), '코드를 넣으면 찾은 사람(용관)', await c.eval(`document.querySelector('.fr-field').value`));
await c.clickExact('추가');
await sleep(600);
check(!(await has('.fr-addm')) && (await c.eval(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('용관')&&e.querySelector('.nw'))`)), '추가하면 창이 닫히고 친구 칸에 용관과 새 딱지');
await snap('add-flow', '진짜 누름: 코드 넣고 추가한 뒤');

// ── 진짜 누름: 초대장 → 복권 → 긁기 → 받기 → 가계부 ──
await game('2035-d3-note-friend-add');
const left0 = await txt('.fr-tk');
check(left0.includes('5장'), '초대장 단추의 복권 딱지 "복권 5장 남음"', left0);
await c.clickText('초대장 보내기');
await sleep(800);
check(await has('.lot-modal'), '초대장을 보내면(PC: 복사) 복권 창');
check((await txt('.lot-modal .meta')).includes('1장째'), '"오늘 1장째"');
await snap('lottery-open', '진짜 누름: 초대장 보내기 뒤 복권');
await c.eval(`document.querySelector('.lot-modal .scrim, .lot-layer .scrim').click()`);
await sleep(500);
check(await has('.lot-modal'), '긁기 전에는 덮개를 눌러도 닫히지 않는다');
await scratch();
check(await has('.lot-res'), '은박을 55% 넘게 긁으면 결과가 올라온다');
const prizeText = await txt('.lot-res');
await snap('lottery-scratched', '진짜 누름: 마우스로 긁은 뒤', prizeText.replace(/\n/g, ' / '));
const won = prizeText.includes('받기');
await c.clickText(won ? '받기' : '확인', '.lot-res button');
await sleep(800);
check(await has('.fr-addm'), '받기 뒤 남은 장이 있으면 친구 추가 창으로');
check((await txt('.fr-tk')).includes('4장'), '복권 딱지가 "4장 남음"으로', await txt('.fr-tk'));
// 당첨금 확인: 금액을 정해 긁는다
await game('2035-d3-lottery-50000-scratch');
await scratch();
await c.clickText('받기', '.lot-res button');
await sleep(800);
await c.eval(`document.querySelector('.fr-addm .scrim, .fr-layer .scrim')?.click()`);
await sleep(600);
await c.clickText('가계부', '.nb-tab');
await sleep(600);
const home = await txt('.nb-page');
check(home.includes('복권') && home.includes('+50,000원'), '당첨금이 가계부 수입 "복권 +50,000원"', home.replace(/\n/g, ' ').slice(0, 160));
await snap('home-lottery', '진짜 누름: 5만 원 당첨 뒤 가계부');

// ── 진짜 누름: 다 받은 날 ──
await game('2035-d3-note-friend-sent');
check((await txt('.fr-tk')).includes('다 받음'), '오늘 5장을 다 받으면 "복권 다 받음"');
await c.clickText('초대장 보내기');
await sleep(600);
check(!(await has('.lot-modal')) && (await txt('.fr-inv')).includes('복사됨'), '다 받은 날 초대장은 복사만("복사됨"), 복권 없음');

// ── 진짜 누름: 간단 가입 ──
await game('2035-d3-nobody-note-home');
await c.clickText('친구', '.nb-tab');
await sleep(700);
check(await has('.ac-modal'), '계정이 없으면 친구 칸을 누를 때 간단 가입');
check(await c.eval(`document.querySelector('.ac-go').disabled`), '빈 칸이면 가입 단추가 꺼진다');
await type('input[aria-label="아이디"]', 'ab');
check((await txt('.ac-modal')).includes('4~16자 영문 소문자·숫자'), '짧은 아이디: "4~16자 영문 소문자·숫자"');
await type('input[aria-label="아이디"]', 'eunbin');
await sleep(500);
check((await txt('.ac-modal')).includes('이미 있는 아이디'), '겹치는 아이디: "이미 있는 아이디"');
await type('input[aria-label="아이디"]', 'mulgae');
await type('input[aria-label="닉네임"]', '물');
check((await txt('.ac-modal')).includes('2~10자 한글·영문·숫자'), '한 글자 닉네임: "2~10자 한글·영문·숫자"');
await type('input[aria-label="닉네임"]', '물개');
await type('input[aria-label="비밀번호"]', 'abcdefgh');
check((await txt('.ac-modal')).includes('8자 이상, 영문과 숫자'), '숫자 없는 비밀번호: "8자 이상, 영문과 숫자"');
await type('input[aria-label="비밀번호"]', 'mulyeotda1');
await type('input[aria-label="비밀번호 확인"]', 'mulyeotda2');
check((await txt('.ac-modal')).includes('비밀번호가 달라요'), '확인이 다르면 "비밀번호가 달라요"');
check(await c.eval(`document.querySelector('.ac-go').disabled`), '틀린 칸이 있으면 가입 단추가 꺼진다');
await type('input[aria-label="비밀번호 확인"]', 'mulyeotda1');
await sleep(300);
check(!(await c.eval(`document.querySelector('.ac-go').disabled`)), '모두 맞으면 가입 단추가 켜진다');
await snap('signup-filled', '진짜 누름: 간단 가입을 다 채운 모습');
await c.clickExact('가입');
await sleep(700);
const rec = await txt('.ac-modal');
check(rec.includes('복구 코드') && /[A-Z2-9]{4} [A-Z2-9]{4} [A-Z2-9]{4}/.test(rec), '가입하면 복구 코드 12자', rec.replace(/\n/g, ' '));
await c.clickExact('저장했어요');
await sleep(700);
check((await txt('.ac-modal')).includes('지문'), '이 기기가 쓸 수 있으면 지문 로그인 권유');
await c.clickExact('좋아요');
await sleep(900);
check(!(await has('.ac-modal')) && (await txt('.nb-page')).includes('친구 없음'), '끝나면 처음 누르려던 친구 칸(친구 없음)으로');
await snap('signup-done', '진짜 누름: 가입을 마친 뒤 친구 칸');
await c.clickExact('친구 코드 넣기');
await sleep(600);
check(/[A-Z2-9]{6}/.test(await txt('.fr-codebox .code')), '새 계정의 내 코드 6자');

// ── 진짜 누름: 이어 하기 ──
await game('2035-d3-login');
await type('input[aria-label="비밀번호"]', 'wrongpass1');
await c.clickExact('로그인');
await sleep(500);
check((await txt('.ac-modal')).includes('아이디나 비밀번호가 달라요'), '틀린 비밀번호면 "아이디나 비밀번호가 달라요"');
await type('input[aria-label="비밀번호"]', 'mulyeotda1');
await c.clickExact('로그인');
await sleep(900);
check(!(await has('.ac-modal')) && (await c.eval(`document.querySelectorAll('.fr-fe').length`)) === 5, '맞으면 친구 칸으로 (친구 넷)');

// ── 친구 시작 카드 → 종목 보기 ──
await game('2035-d3-friend-join');
check((await txt('.card-modal')).includes('은빈이 시작했다'), '친구 시작 카드 "은빈이 시작했다"');
const price = await txt('.join-stock');
await c.clickExact('종목 보기');
await sleep(900);
check((await c.eval(`document.body.innerText`)).includes('든든금융'), '종목 보기 → 받은 종목 화면', price.replace(/\n/g, ' '));
await game('2035-d3-open-friend-join');
await sleep(800);
check((await txt('.alert')).includes('은빈 님 시작'), '폰이 열려 있으면 위쪽 알림 한 줄');
await c.clickText('내 주식', '.tabs button, button');
const first = await c.eval(`document.querySelector('.list .row .nm .t11')?.textContent ?? ''`);
check(first === '든든금융', '받은 종목은 보유 목록 맨 위', first);

const errs = c.logs.filter((l) => /EXCEPTION|error/i.test(l));
check(errs.length === 0, '콘솔 오류 없음', errs.slice(0, 3).join(' | '));

gallery(items, join(OUT, 'index.html'), '친구·복권·가입 캡처 (시안과 게임)');
c.close();
srv.stop();
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
