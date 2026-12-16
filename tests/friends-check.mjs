// 친구 화면·즉석 복권·간단 가입·친구 시작 카드 (V3-3, 친구 화면 2026-11-16, 가짜 자료 socialLocal). 시안과 나란히 캡처하고, 진짜 누름으로 흐름을 본다.
// 진짜 서버로 두 사람이 주고받는 것(메시지·차단·비공개·접속)은 tests/friends-server-check.mjs.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build; node docs/pixel/build.cjs   # 먼저 빌드(게임, 시안)
//   node tests/friends-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/friends/*.png, tests/out/friends/index.html. 실패가 있으면 종료 코드 1.
// 시각은 11:00(생활 카드가 아직 안 뜬 때)으로 둔다.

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
const count = (sel) => c.eval(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
const click = (sel) => c.eval(`document.querySelector(${JSON.stringify(sel)}).click()`);
/** 입력 칸에 글을 친다 (React가 알아듣게 진짜 입력으로) */
const type = async (sel, text) => {
  await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.select();})()`);
  await c.send('Input.insertText', { text });
  await sleep(400);
};
const enter = async () => {
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(500);
};
/** 친구 목록에서 그 이름의 줄 */
const row = (name) => `[...document.querySelectorAll('.fw-row')].find(e=>e.querySelector('.n span')?.textContent===${JSON.stringify(name)})`;
/** 은박 위를 마우스로 지그재그 긁는다 */
const scratch = async () => {
  const b = await c.eval(`(()=>{const r=document.querySelector('.foil').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}})()`);
  const at = (fx, fy) => ({ x: b.x + b.w * fx, y: b.y + b.h * fy });
  let p = at(0.03, 0.1);
  await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...p, button: 'left', buttons: 1, clickCount: 1 });
  for (let r = 0; r < 9; r++) {
    const fy = 0.08 + r * 0.11;
    for (let k = 0; k <= 12; k++) {
      const fx = r % 2 ? 0.97 - k * 0.078 : 0.03 + k * 0.078;
      p = at(fx, fy);
      await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p, button: 'left', buttons: 1 });
    }
  }
  await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...p, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(900);
};

// ── 시안과 나란히 ──
const mock = (file, hash) => pathToFileURL(resolve('docs/pixel/out', file)).href + '#' + hash;
const T = '1100-d8-hold';
const pairs = [
  ['closed', 'mock-friends.html', 'closed-still', `${T}-still`],
  ['list', 'mock-friends.html', 'list-still', `${T}-fr-still`],
  ['empty', 'mock-friends.html', 'empty-still', `${T}-fr-fresh-still`],
  ['detail', 'mock-friends.html', 'detail-still', `${T}-fr-eb-still`],
  ['chat', 'mock-friends.html', 'chat-still', `${T}-fr-eb-chat-still`],
  ['chat-empty', 'mock-friends.html', 'chat-empty-still', `${T}-fr-gw-chat-still`],
  ['detail-none', 'mock-friends.html', 'detail-none-still', `${T}-fr-yj-still`],
  ['private', 'mock-friends.html', 'private-still', `${T}-fr-jh-still`],
  ['menu', 'mock-friends.html', 'menu-still', `${T}-fr-gw-menu-still`],
  ['unfriend', 'mock-friends.html', 'unfriend-still', `${T}-fr-gw-unfriend-still`],
  ['block', 'mock-friends.html', 'block-still', `${T}-fr-gw-block-still`],
  ['add', 'mock-friends.html', 'add-still', `${T}-fr-add-still`],
  ['add-code', 'mock-friends.html', 'add-code-still', `${T}-fr-add-code-still`],
  ['me', 'mock-friends.html', 'me-still', `${T}-fr-me-still`],
  ['me-off', 'mock-friends.html', 'me-off-still', `${T}-fr-me-off-still`],
  ['intro', 'mock-friends.html', 'intro-still', `${T}-fr-nobody-still`],
  ['signup', 'mock-lottery.html', 'signup-still', `${T}-signup-still`],
  ['ticket', 'mock-lottery.html', 'ticket-still', `${T}-lottery-still`],
  ['scratch', 'mock-lottery.html', 'scratch-still', `${T}-lottery-50000-scratch-still`],
  ['win', 'mock-lottery.html', 'win-50000-still', `${T}-lottery-50000-still`],
  ['lose', 'mock-lottery.html', 'lose-still', `${T}-lottery-0-still`],
  ['join', 'mock-lottery.html', 'join-still', '2035-d3-friend-join-still'],
  ['join-new', 'mock-lottery.html', 'join-new-still', '2035-d3-friend-join-new-still'],
  ['join-alert', 'mock-lottery.html', 'alert-still', '2035-d3-open-friend-join-alert-still'],
  ['signup-taken', 'mock-lottery.html', 'signup-taken-still', `${T}-signup-taken-still`],
  ['recovery', 'mock-lottery.html', 'recovery-still', `${T}-recovery-still`],
  ['passkey', 'mock-lottery.html', 'passkey-still', `${T}-passkey-still`],
  ['login', 'mock-lottery.html', 'login-still', `${T}-login-still`],
  ['reset', 'mock-lottery.html', 'reset-still', `${T}-reset-still`],
];
for (const [name, file, mh, gh] of pairs) {
  if (existsSync(resolve('docs/pixel/out', file))) {
    await c.goto(mock(file, mh), 1500);
    await snap(`${name}-mock`, `시안 #${mh}`);
  }
  await game(gh);
  await snap(`${name}-game`, `게임 #${gh}`);
}
await game(`${T}-msg-still`, 3500);
await snap('msg-alert', `게임 #${T}-msg-still`, '새 메시지: 위쪽 알림 한 줄과 친구 아이콘 빨간 점');

// ── 위쪽 아이콘 셋과 시계 ──
await game(T);
const icons = await c.eval(`[...document.querySelectorAll('.row2 .hbtn')].map(b=>b.getAttribute('aria-label'))`);
check(icons.length === 3 && icons[0].startsWith('수첩') && icons[1].startsWith('친구') && icons[2] === '설정', '오른쪽 위 아이콘 셋 [수첩][친구][설정]', icons.join(' / '));
check(icons[1].includes('새 메시지') && (await has('.row2 .hbtn:nth-child(2) .new')), '안 읽은 메시지가 있으면 친구 아이콘에 빨간 점');
const clock = await c.eval(`(()=>{const k=document.querySelector('.clock');return [k.querySelector('.crow').innerText.replace(/\\s+/g,' '), k.lastElementChild.innerText, k.getBoundingClientRect().right, document.querySelector('.row2').getBoundingClientRect().left]})()`);
check(/^11:00 회사$/.test(clock[0]) && /월 \d+일 .$/.test(clock[1]) && clock[2] < clock[3], '시계: 첫 줄 시각·장소, 둘째 줄 날짜·요일, 아이콘과 겹치지 않음', JSON.stringify(clock));
await game('1830-d8-hold');
const clock2 = await c.eval(`document.querySelector('.clock .crow').innerText.replace(/\\s+/g,' ')`);
check(clock2 === '18:30 퇴근길', '퇴근길도 4자 안 (출근길 지하철 → 출근길처럼 줄임)', clock2);

// 건우는 2시간 5분 전, 윤재는 어제 22:40에 접속했다.
for (const [hour, minute, expectedOrder] of [
  [0, 15, '은빈,윤재,건우,정환'],
  [14, 0, '은빈,건우,윤재,정환'],
]) {
  // Date.now()와 새 Date()가 같은 기준으로 어제와 몇 시간 전을 계산하게 한다.
  const { identifier } = await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const BrowserDate = Date;
    const now = new BrowserDate(2026, 0, 14, ${hour}, ${minute}).getTime();
    BrowserDate.now = () => now;
    globalThis.Date = new Proxy(BrowserDate, {
      apply: () => new BrowserDate(now).toString(),
      construct: (target, args, newTarget) => Reflect.construct(target, args.length ? args : [now], newTarget),
    });
  })()` });
  try {
    await game(`${T}-fr`);
    const order = await c.eval(`[...document.querySelectorAll('.fw-sc .fw-row')].slice(1).map(e=>e.querySelector('.n span').textContent)`);
    const time = [hour, minute].map((part) => String(part).padStart(2, '0')).join(':');
    check(order.join() === expectedOrder, `순서: 접속 중 → 최근 접속 → 비공개 (${time})`, order.join());
  } finally {
    await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }
}

// ── 진짜 누름: 열고 닫기, 목록 → 상세 → 메시지 ──
await game(T);
await click('.row2 .hbtn:nth-child(2)');
await sleep(700);
check((await has('.fw')) && (await c.eval(`document.querySelector('.row2 .hbtn:nth-child(2)').getAttribute('aria-pressed')`)) === 'true', '친구 아이콘을 누르면 친구 창, 아이콘은 눌린 모양');
check((await count('.fw-sc .fw-row')) === 5, '목록: 내 줄 + 친구 넷');
check(!(await c.eval(`${row('정환')}.innerText.includes('원')`)) && (await c.eval(`${row('정환')}.innerText.includes('비공개')`)), '비공개 친구는 이름과 "비공개"만 (금액 없음)');
check(!(await has('.nb-tabs')), '수첩은 닫혀 있다 (셋 중 하나만)');
await c.eval(`${row('은빈')}.click()`);
await sleep(700);
check((await has('.fw-d')) && (await has('.fw-thread')), '안 읽은 메시지가 있는 친구를 누르면 메시지가 골라진 채 상세');
await type('.fw-send input', '가'.repeat(45));
check((await c.eval(`document.querySelector('.fw-send input').value.length`)) === 40 && (await txt('.fw-send .cnt')) === '40/40', '40자까지만 들어가고 "40/40"');
await type('.fw-send input', '나는 손절했다');
await enter();
const last = await c.eval(`[...document.querySelectorAll('.fw-msg.me .bub')].pop()?.textContent`);
check(last === '나는 손절했다' && (await c.eval(`document.querySelector('.fw-send input').value`)) === '', '엔터로 보내면 내 말풍선이 오른쪽에, 칸은 비워진다', last);
check(await c.eval(`document.querySelector('.fw-sendbtn').disabled`), '빈 글이면 보내기 단추가 꺼진다');
await snap('flow-chat', '진짜 누름: 메시지를 보낸 뒤');
await c.clickExact('보유 3');
await sleep(400);
check((await count('.fw-hrow')) === 3 && (await txt('.fw-hrow')).includes('원'), '보유: 종목마다 평균 매수가·수익률');
await click('.fw-hb.bk');
await sleep(600);
check(!(await has('.fw-d')) && (await has('.fw-tabs')), '뒤로 → 목록');
check(!(await c.eval(`!!${row('은빈')}.querySelector('.fw-dot')`)) && (await c.eval(`!!${row('정환')}.querySelector('.fw-dot')`)), '대화를 연 은빈은 빨간 점이 꺼지고, 안 연 정환은 그대로');

// ── 진짜 누름: 차단 → 나 탭에서 풀기 → 코드로 다시 추가 ──
await c.eval(`${row('건우')}.click()`);
await sleep(600);
await click('.fw-hb.more');
await sleep(300);
check((await txt('.fw-menu')).includes('친구 끊기') && (await txt('.fw-menu')).includes('차단'), '⋯ 차림표: 친구 끊기·차단');
await c.clickText('차단', '.fw-menu button');
await sleep(500);
check((await txt('.set-confirm')).includes('건우를 차단할까요?'), '차단 확인 창 "건우를 차단할까요?"');
await c.clickExact('차단', '.set-confirm button');
await sleep(800);
check(!(await has('.fw-d')) && !(await c.eval(`!!${row('건우')}`)), '차단하면 목록으로, 건우가 빠진다');
await c.clickExact('나', '.fw-tab');
await sleep(500);
check((await txt('.fw-me')).includes('건우'), '나 탭의 차단한 사람에 건우');
await c.eval(`[...document.querySelectorAll('.fw-blk')].find(e=>e.innerText.includes('건우')).querySelector('.fw-sbtn').click()`);
await sleep(400);
check(!(await txt('.fw-me')).includes('건우'), '풀기 → 차단 목록에서 빠진다');
await c.clickText('추가', '.fw-tab');
await sleep(400);
await type('.fw-inrow input', 'g4wq7n');
check((await txt('.fw-found')).includes('건우'), '풀면 코드로 다시 찾을 수 있다');
await click('.fw-inrow button');
await sleep(600);
check((await c.eval(`!!${row('건우')}?.querySelector('.nw')`)), '추가하면 목록에 "새" 딱지로');

// ── 진짜 누름: 친구 끊기 ──
await c.eval(`${row('윤재')}.click()`);
await sleep(600);
await click('.fw-hb.more');
await sleep(300);
await c.clickText('친구 끊기', '.fw-menu button');
await sleep(500);
check((await txt('.set-confirm')).includes('윤재와 친구를 끊을까요?'), '끊기 확인 창 "윤재와 친구를 끊을까요?"');
await c.clickExact('끊기', '.set-confirm button');
await sleep(800);
check(!(await c.eval(`!!${row('윤재')}`)), '끊으면 목록에서 빠진다');

// ── 진짜 누름: 공개 끄기 ──
await c.clickExact('나', '.fw-tab');
await sleep(400);
await c.clickExact('끔', '.fw-me .seg button');
await sleep(400);
check((await txt('.fw-me .fw-row')).includes('비공개') && !(await txt('.fw-me .fw-row')).includes('원'), '끄면 친구에게 보이는 모습이 이름과 "비공개"만');
await c.clickText('친구', '.fw-tab');
await sleep(400);
check((await txt('.fw-row.mine')).includes('나 · 비공개'), '목록 내 줄에 "나 · 비공개"');
await snap('flow-private', '진짜 누름: 공개를 끈 뒤 목록');
// 수첩으로 바로 바꾸기
await click('.row2 .hbtn:nth-child(1)');
await sleep(800);
check((await has('.nb')) && !(await has('.fw')), '수첩 아이콘을 누르면 친구 창 대신 수첩');
const tabs = await c.eval(`[...document.querySelectorAll('.nb-tab')].map(e=>e.innerText).join()`);
check(tabs === '가계부,목표,일기,도감', '수첩 칸은 넷 (친구 칸 없음)', tabs);

// ── 새 메시지 알림 한 줄 → 그 대화로 ──
await game(`${T}-msg`, 1000);
const messageAlert = '.alert[aria-label="친구 · 은빈: 나 또 물렸어 보기"]';
const alertDeadline = Date.now() + 8000;
while (!(await has(messageAlert)) && Date.now() < alertDeadline) await sleep(100);
const alertTitle = await txt('.alert .ttl-line');
if (check(alertTitle === '은빈: 나 또 물렸어', '게임을 켜 둔 동안 새 메시지가 오면 위쪽 알림 한 줄 "은빈: 나 또 물렸어"', alertTitle)) {
  await click(messageAlert);
}
await sleep(900);
const friendTitle = await txt('.fw-head.detail .ui-header-title > span:last-child');
const received = await txt('.fw-thread .fw-msg.them:last-child .bub');
check((await has('.fw-d')) && friendTitle === '은빈' && received === '나 또 물렸어', '알림을 누르면 은빈과의 대화에 새 메시지가 보인다');

// ── 진짜 누름: 초대장 → 복권 → 긁기 → 받기 → 가계부 ──
await game(`${T}-fr-add`);
check((await txt('.fw-add .fr-tk')).includes('5장'), '초대장 단추의 복권 딱지 "복권 5장 남음"');
await c.clickText('초대장 보내기');
await sleep(800);
check(await has('.lot-modal'), '초대장을 보내면(PC: 복사) 복권 창');
await c.eval(`document.querySelector('.lot-layer .scrim').click()`);
await sleep(500);
check(await has('.lot-modal'), '긁기 전에는 덮개를 눌러도 닫히지 않는다');
await scratch();
check(await has('.lot-res'), '은박을 55% 넘게 긁으면 결과가 올라온다');
const won = (await txt('.lot-res')).includes('받기');
await c.clickText(won ? '받기' : '확인', '.lot-res button');
await sleep(800);
check((await has('.fw-add')) && (await txt('.fw-add .fr-tk')).includes('4장'), '받기 뒤 추가 탭, "4장 남음"', await txt('.fw-add .fr-tk'));
await game(`${T}-lottery-50000-scratch`);
await scratch();
await c.clickText('받기', '.lot-res button');
await sleep(800);
await click('.row2 .hbtn:nth-child(1)');
await sleep(800);
await c.clickText('가계부', '.nb-tab');
await click('button[aria-controls="nb-income"]');
await sleep(600);
const home = await txt('.nb-page');
check(home.includes('복권') && home.includes('+50,000원'), '당첨금이 가계부 수입 "복권 +50,000원"', home.replace(/\n/g, ' ').slice(0, 160));
await game(`${T}-fr-add-sent`);
check((await txt('.fw-add .fr-tk')).includes('다 받음'), '오늘 5장을 다 받으면 "복권 다 받음"');
await c.clickText('초대장 보내기');
await sleep(600);
check(!(await has('.lot-modal')) && (await txt('.fw-inv')).includes('복사됨'), '다 받은 날 초대장은 복사만("복사됨")');

// ── 진짜 누름: 가입 전 소개 → 간단 가입 ──
await game(`${T}-nobody`);
await click('.row2 .hbtn:nth-child(2)');
await sleep(800);
check((await has('.fw-intro')) && !(await has('.ac-modal')), '가입 전에 누르면 소개 한 장 (가입 창이 바로 뜨지 않는다)');
await c.clickExact('간단 가입');
await sleep(700);
check(await has('.ac-modal'), '간단 가입 → 가입 창');
await type('input[aria-label="아이디"]', 'eunbin');
await sleep(500);
check((await txt('.ac-modal')).includes('이미 있는 아이디'), '겹치는 아이디: "이미 있는 아이디"');
await type('input[aria-label="아이디"]', 'mulgae');
await type('input[aria-label="닉네임"]', '물개');
await type('input[aria-label="비밀번호"]', 'mulyeotda1');
await type('input[aria-label="비밀번호 확인"]', 'mulyeotda1');
await sleep(300);
await c.clickExact('가입');
await sleep(700);
check(/[A-Z2-9]{4} [A-Z2-9]{4} [A-Z2-9]{4}/.test(await txt('.ac-modal')), '가입하면 복구 코드 12자');
await c.clickExact('저장했어요');
await sleep(700);
await c.clickExact('나중에');
await sleep(900);
check(!(await has('.ac-modal')) && (await txt('.fw')).includes('친구 없음'), '끝나면 친구 창의 친구 없음');
await c.clickExact('친구 코드 넣기');
await sleep(600);
check((await has('.fw-add')) && (await c.eval(`document.activeElement?.getAttribute('aria-label')`)) === '친구 코드', '"친구 코드 넣기" → 추가 탭, 칸에 포커스');

// ── 진짜 누름: 이어 하기 ──
await game(`${T}-login`);
const loginForm = '.ac-modal[aria-label="로그인"] form';
const submitLogin = async (password) => {
  await type(`${loginForm} input[aria-label="비밀번호"]`, password);
  return c.eval(`(() => {
    const form = document.querySelector(${JSON.stringify(loginForm)});
    const submit = form.querySelector('button[type="submit"]:enabled');
    if (!submit || submit.textContent.trim() !== '로그인'
      || form.querySelector('input[aria-label="아이디"]').value !== 'donghyun'
      || form.querySelector('input[aria-label="비밀번호"]').value !== ${JSON.stringify(password)}) return false;
    submit.click();
    return true;
  })()`);
};
const wrongSubmitted = await submitLogin('wrongpass1');
await sleep(500);
check(wrongSubmitted && (await txt(`${loginForm} .ac-warn`)) === '아이디나 비밀번호가 달라요', '틀린 비밀번호면 "아이디나 비밀번호가 달라요"');
const correctSubmitted = await submitLogin('mulyeotda1');
await sleep(900);
check(correctSubmitted && !(await has('.ac-modal')) && (await count('.fw-sc .fw-row')) === 5, '맞으면 친구 목록 (친구 넷)');

// ── 친구 시작 카드 → 종목 보기 (그대로) ──
await game('2035-d3-friend-join');
check((await txt('.card-modal')).includes('은빈이 시작했다'), '친구 시작 카드 "은빈이 시작했다"');
await c.clickExact('종목 보기');
await sleep(900);
check((await c.eval(`document.body.innerText`)).includes('든든금융'), '종목 보기 → 받은 종목 화면');

const errs = c.logs.filter((l) => /EXCEPTION|error/i.test(l));
check(errs.length === 0, '콘솔 오류 없음', errs.slice(0, 3).join(' | '));

gallery(items, join(OUT, 'index.html'), '친구 화면·복권·가입 캡처 (시안과 게임)');
c.close();
srv.stop();
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
