// 배포한 주소에서 짧게 검수 (2026-11-16 첫 판): 친구 상세(진짜 서버, 초대 선물 1주의 평균 매수가),
// 첫날 아침과 출근하기·첫날 따라 하기·배속 단추(2026-11-17), 1인칭 손 장면(배포 판과 이 빌드를 나란히), 개미증권(총 자산·보유 숫자·상한가·애프터),
// 공개 판은 열림과 첫 흐름만(계정 만들지 않음).
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 손 장면을 이 빌드와 견주려고
//   node tests/deploy-check.mjs
//   (주소 바꾸기: TEST_BASE=… PUBLIC_BASE=…)
// 끝나면 테스트 판 D1에서 qa 계정을 지운다(server 폴더에서):
//   npx wrangler d1 execute stuck-again-today-test --remote --env test --command "DELETE FROM users WHERE login_id LIKE 'qa%'"
// 결과: 콘솔, tests/out/deploy/*.png와 index.html. 실패가 있으면 종료 코드 1.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const TEST = process.env.TEST_BASE ?? 'https://stuck-again-today-test.dhplay.workers.dev/';
const PUB = process.env.PUBLIC_BASE ?? 'https://stuck-again-today.dhplay.workers.dev/';
const OUT = join(import.meta.dirname, 'out', 'deploy');
rmSync(OUT, { recursive: true, force: true });
const items = [];
let bad = 0;
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const TAG = Date.now().toString(36).slice(-6);

function wrap(c, who) {
  const p = {
    c,
    eval: (e) => c.eval(e),
    has: (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`),
    txt: (sel) => c.eval(`[...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>e.innerText).join('\\n')`),
    async type(sel, text) {
      await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.select();})()`);
      await c.send('Input.insertText', { text });
      await sleep(400);
    },
    async snap(name, title, note = '') {
      const file = join(OUT, `${name}.png`);
      await c.shot(file);
      items.push({ file, title: `${who}: ${title}`, note });
    },
    async until(expr, ms = 10_000) {
      for (let t = 0; t < ms; t += 500) {
        if (await c.eval(expr).catch(() => false)) return true;
        await sleep(500);
      }
      return false;
    },
    async start(url, name, waitHud = true) {
      await c.send('Page.navigate', { url });
      await p.until(`!!document.querySelector('.lobby-start')`, 20_000);
      await c.clickExact('게임 시작');
      if (!(await p.until(`!!document.querySelector('input[aria-label="이름"]')`, 20_000))) throw new Error(`${who}: 시작 화면이 안 뜸`);
      await p.type('input[aria-label="이름"]', name);
      await c.clickExact('시작하기');
      // 오프닝 컷(2026-11-17)은 건너뛴다
      if (await p.until(`!!document.querySelector('.opening .skip')`, 5000)) {
        await sleep(400);
        await c.eval(`document.querySelector('.opening .skip').click()`);
        await sleep(800);
      }
      if (waitHud) await p.until(`!!document.querySelector('button.hbtn[aria-label^="수첩"]')`, 15_000);
      await sleep(1500);
    },
    async openFriends() {
      if (!(await p.has('.fw'))) await c.eval(`document.querySelector('button.hbtn[aria-label^="친구"]').click()`);
      await sleep(1000);
    },
    async signup(id, nick, pw) {
      await p.openFriends();
      if (await p.has('.fw-intro')) await c.clickExact('간단 가입');
      await sleep(600);
      await p.type('input[aria-label="아이디"]', id);
      await p.type('input[aria-label="닉네임"]', nick);
      await p.type('input[aria-label="비밀번호"]', pw);
      await p.type('input[aria-label="비밀번호 확인"]', pw);
      await p.until(`!document.querySelector('.ac-go').disabled`, 5000);
      await c.clickExact('가입');
      const ok = await p.until(`document.body.innerText.includes('저장했어요')`, 8000);
      await c.clickExact('저장했어요');
      await sleep(800);
      if (await c.eval(`document.body.innerText.includes('나중에')`)) await c.clickExact('나중에');
      await sleep(1200);
      return ok;
    },
  };
  return p;
}
/** 생활 카드가 장면을 덮으면 치운다 */
const clearLife = async (p) => {
  for (let i = 0; i < 4; i++) {
    if (!(await p.eval(`!!document.querySelector('.modal[aria-label^="생활:"] button')`))) break;
    await p.eval(`document.querySelector('.modal[aria-label^="생활:"] button').click()`);
    await sleep(900);
  }
  await sleep(1200);
};
const clock = (p) => p.eval(`document.querySelector('.hud .clock .t14')?.innerText ?? ''`);

const srv = await startPreview();
const X = wrap(await launch({ port: 9451 }), '테스트 판 X');
const Y = wrap(await launch({ port: 9452 }), '테스트 판 Y');
try {
  // ───────── 1. 친구 상세: 종목·평균 매수가 (진짜 서버) ─────────
  await X.start(TEST, '엑스');
  check(await X.signup(`qa${TAG}x`, '엑스', 'mulyeotda1'), 'X 가입');
  await X.openFriends();
  await X.c.clickText('추가', '.fw-tab');
  await sleep(800);
  const code = (await X.txt('.fw-codebox .code')).trim();
  check(/^[A-HJ-NP-Z2-9]{6}$/.test(code), 'X 친구 코드', code);
  await X.eval(`document.querySelector('.fw-hb.x')?.click()`);
  await Y.start(`${TEST}?invite=${code}`, '와이');
  check(await Y.until(`document.body.innerText.includes('엑스의 초대장')`, 15_000), 'Y: 초대 링크로 시작 → 초대장 카드');
  const stockY = (await Y.txt('.join-stock .nm .t11')).trim();
  await Y.c.clickExact('확인');
  await sleep(1000);
  check(await Y.signup(`qa${TAG}y`, '와이', 'mulyeotda2'), 'Y 가입');
  // X 쪽에서 Y의 상세
  await X.openFriends();
  await X.c.clickText('친구', '.fw-tab');
  const rowY = `[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.querySelector('.n span')?.textContent==='와이')`;
  check(await X.until(`!!${rowY}&&/원/.test(${rowY}.innerText)`, 90_000), 'X 목록에 Y(보유 금액이 보임)', (await X.eval(`${rowY}?.innerText??''`)).replace(/\n/g, ' / '));
  await X.snap('fr-list', '친구 목록에 Y');
  await X.eval(`${rowY}.click()`);
  await sleep(1200);
  if (await X.has('.fw-thread')) { await X.c.clickText('보유'); await sleep(900); }
  const head = await X.txt('.fw-hhead');
  const hrow = await X.txt('.fw-hrow');
  check(head.includes('평균 매수가'), '상세 머리 "종목 · 평균 매수가"', head.replace(/\n/g, ' '));
  check(hrow.includes(stockY) && /[\d,]+원/.test(hrow), '상세 보유 줄: 선물 받은 종목과 평균 매수가', hrow.replace(/\n/g, ' / '));
  await X.snap('fr-detail', 'Y의 상세: 보유 종목·평균 매수가', `선물 종목 ${stockY}`);
} catch (e) {
  check(false, '친구 상세 흐름', String(e).slice(0, 200));
} finally {
  X.c.close();
  Y.c.close();
}

const T = wrap(await launch({ port: 9453 }), '테스트 판');
try {
  // ───────── 2. 첫날 아침 → 처음 안내 → 출근하기 → 08:00 ─────────
  await T.start(`${TEST}#start`, '물개', false);
  await T.until(`(document.querySelector('.hud .clock .t14')?.innerText??'')==='07:00'`, 15_000);
  check((await clock(T)) === '07:00', '첫날: 아침 연출 뒤 07:00', await clock(T));
  const guideOk = await T.until(`(document.querySelector('.bubble.on .btxt')?.innerText??'').includes('오전 8시로 넘어가요.')`, 8000);
  check(guideOk, '첫날 따라 하기 첫 단계의 출근 안내', await T.txt('.bubble .btxt'));
  check(await T.has('.hud .speed'), '시계 아래 배속 단추');
  await T.snap('first-0700', '첫날 07:00, 따라 하기와 출근하기 단추');
  check(await T.c.clickExact('출근하기'), '첫날 이불 속 출근하기 단추');
  await sleep(1500);
  await T.snap('first-work-mid', '출근하기 1.5초, 출근길 빨리 감기');
  await sleep(3000);
  check((await clock(T)) === '08:00', '출근하기 뒤 08:00', await clock(T));
  const place = await T.txt('.hud .clock');
  check(place.includes('회사'), '08:00 장소 회사', place.replace(/\n/g, ' '));
  await T.snap('first-0800', '출근하기 뒤 08:00 회사');
  // 매수 켜짐: 폰을 열어 시장의 첫 종목
  await T.eval(`document.querySelector('.peek-row')?.click()`);
  await sleep(1000);
  await T.c.clickText('발견');
  await sleep(800);
  await T.eval(`document.querySelector('.scroll .stock-row .main, .scroll .stock-row, .scroll button.stock-row')?.click()`);
  await sleep(1000);
  check(await T.eval(`!!document.querySelector('.act.buy')&&!document.querySelector('.act.buy').disabled`), '08:00 종목 화면 매수 켜짐');
  await T.snap('first-buy', '08:00 종목 화면, 매수 켜짐');

  // ───────── 3. 손: 배포 판과 이 빌드를 나란히 ─────────
  const hands = [
    ['0710', '아침 이불 속'],
    ['0750', '출근길 지하철 손잡이'],
    ['0750-d1', '출근길 지하철(다음 날)'],
    ['1045', '화장실 칸'],
    ['1840', '퇴근길 편의점'],
    ['1540', '책상 아래 몰래'],
  ];
  for (const [h, name] of hands) {
    await T.c.goto(`${TEST}#${h}-still`, 3000);
    await clearLife(T);
    await T.snap(`hand-${h}-deploy`, `배포 판 ${name}`, `#${h}-still`);
    await T.c.goto(`${srv.base}#${h}-still`, 3000);
    await clearLife(T);
    await T.snap(`hand-${h}-local`, `이 빌드(main) ${name}`, `#${h}-still`);
  }
  // 새 둥근 손(kit.js K.mitt·gripPhone)이 배포한 묶음에 들어 있는지. 장면은 움직임(고양이·불빛) 때문에 캡처끼리 똑같지 않아 그림은 눈으로 본다.
  for (const base of [TEST, PUB]) {
    const html = await (await fetch(base)).text();
    const js = html.match(/assets\/[^"]+\.js/)?.[0];
    const code = js ? await (await fetch(base + js)).text() : '';
    check(code.includes('gripPhone') && code.includes('.mitt('), `새 둥근 손 코드가 배포 묶음에 있다 (${base})`, js ?? '');
  }

  // ───────── 4. 개미증권 ─────────
  await T.c.goto(`${TEST}#1410-hold-still`, 3000);
  check((await T.txt('.peek-row')).includes('총 자산'), '아래 띠 "총 자산"');
  await T.c.goto(`${TEST}#1410-open-hold-still`, 3000);
  await sleep(800);
  const hd = await T.txt('.scroll .head');
  check(hd.includes('총 자산'), '내 주식 머리 "총 자산"', hd.split('\n')[0]);
  check((await T.txt('.account-summary')).includes('주문에 쓸'), '주문에 쓸 현금');
  await T.eval(`document.querySelector('.account-summary').click()`);
  await sleep(300);
  const cash = await T.txt('.cash');
  check(cash.includes('주식 평가 금액') && cash.includes('보유 현금'), '계좌 상세의 주식 평가 금액·보유 현금');
  const nums = await T.eval(`(()=>{const n=s=>Number(s.replace(/[^0-9-]/g,''));const t=document.querySelector('.scroll .head .total').innerText;const kv=[...document.querySelectorAll('.cash .kv .t11')].map(e=>e.innerText);return [n(t),n(kv[0]),n(kv[1])]})()`);
  check(Math.abs(nums[0] - nums[1] - nums[2]) <= 2, '신용이 없을 때 총 자산 = 주식 평가 금액 + 보유 현금', nums.join(' / '));
  await T.eval(`document.querySelector('.account-summary').click()`);
  // 처음 숫자가 오늘 등락이면(브라우저 기억) 평가 손익으로 돌려놓는다
  if ((await T.txt('.numhead .on')) === '오늘 등락') { await T.eval(`document.querySelector('.numhead button').click()`); await sleep(500); }
  const r0 = await T.txt('.mine-list .stock-row .pr');
  await T.snap('mine', '내 주식(평가 손익)');
  const b = await T.eval(`(()=>{const r=document.querySelector('.mine-list .stock-row .pr').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await T.c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b[0], y: b[1], button: 'left', buttons: 1, clickCount: 1 });
  await T.c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b[0], y: b[1], button: 'left', buttons: 0, clickCount: 1 });
  await sleep(800);
  check(await T.has('.stock-detail .price'), '보유 줄의 오른쪽 금액으로 종목 상세를 열 수 있다');
  await T.eval(`document.querySelector('[aria-label="종목 목록으로"]').click()`);
  await sleep(400);
  await T.eval(`document.querySelector('.numhead button').click()`);
  await sleep(400);
  const r1 = await T.txt('.mine-list .stock-row .pr');
  check(/원 \(\d+\.\d%\)/.test(r0) && /^[+-]?\d+\.\d%$/.test(r1.split('\n')[1] ?? '') && (await T.txt('.numhead .on')) === '오늘 등락', '표시 전환 버튼으로 평가 손익에서 오늘 등락으로', `${r0.replace('\n', ' ')} → ${r1.replace('\n', ' ')}`);
  await T.snap('mine-today', '표시를 전환한 뒤(오늘 등락)');
  await T.c.goto(`${TEST}#1830-moment-upper-open-still`, 3000);
  await sleep(800);
  if ((await T.txt('.numhead .on')) !== '오늘 등락') { await T.eval(`document.querySelector('.numhead button').click()`); await sleep(500); }
  const ups = await T.eval(`[...document.querySelectorAll('.mine-list .stock-row')].filter(r=>r.innerText.includes('상한가')).map(r=>r.querySelector('.pr').innerText.split('\\n')[1])`);
  check(ups.length > 0 && ups.every((x) => x === '+30.0%'), '상한가 종목 +30.0%', ups.join(', '));
  await T.snap('upper', '상한가 날 보유(오늘 등락)');
  await T.c.goto(`${TEST}#1800-open-s0-still`, 3000);
  await T.until(`(document.querySelector('.price')?.innerText??'').includes('애프터')`, 8000);
  await sleep(800);
  const pr = await T.txt('.price');
  check(pr.includes('종가') && pr.includes('애프터'), '18:00 종목 화면 "종가"와 애프터 줄', pr.replace(/\n/g, ' / '));
  await T.snap('after', '18:00 종목 화면 애프터 줄');
  await T.c.goto(`${TEST}#0730-d1-hold-open-s0-still`, 3000);
  await sleep(800);
  const pre = await T.txt('.price');
  check(pre.includes('어제 종가') && pre.includes('애프터'), '07:30 장 열기 전 "어제 종가"와 애프터 줄', pre.replace(/\n/g, ' / '));
  // 친구 화면의 가입 전 소개 한 장 (화면 확인 꼬리표)
  await T.c.goto(`${TEST}#1100-d8-hold-fr-nobody-still`, 3000);
  await sleep(800);
  check(await T.has('.fw-intro'), '가입 전 친구 창 소개 한 장');
  await T.snap('fr-intro', '가입 전 소개');
  const errs = T.c.logs.filter((l) => l.startsWith('EXCEPTION') || l.startsWith('error'));
  check(errs.length === 0, '테스트 판 콘솔 오류 없음', errs.slice(0, 3).join(' | '));
} catch (e) {
  check(false, '테스트 판 흐름', String(e).slice(0, 300));
} finally {
  T.c.close();
}

// ───────── 공개 판: 열림·첫 흐름만 (계정 만들지 않음) ─────────
const P = wrap(await launch({ port: 9454 }), '공개 판');
try {
  await P.start(PUB, '물개', false);
  await P.until(`(document.querySelector('.hud .clock .t14')?.innerText??'')==='07:00'`, 15_000);
  check((await clock(P)) === '07:00', '공개 판: 처음 시작 → 07:00', await clock(P));
  await P.until(`!!document.querySelector('button.hbtn[aria-label^="친구"]')&&!!document.querySelector('.bubble.on .btxt')`, 20_000);
  check((await P.txt('.bubble .btxt')).includes('오전 8시로 넘어가요.'), '공개 판: 첫날 따라 하기', await P.txt('.bubble .btxt'));
  check(await P.has('.hud .speed'), '공개 판: 시계 아래 배속 단추');
  check(await P.has('button.hbtn[aria-label^="친구"]'), '공개 판: 위쪽 친구 아이콘');
  await P.snap('pub-0700', '공개 판 첫 아침');
  check(await P.c.clickExact('출근하기'), '공개 판: 출근하기');
  await sleep(4500);
  check((await clock(P)) === '08:00', '공개 판: 08:00', await clock(P));
  await P.snap('pub-0800', '공개 판 08:00');
  await P.openFriends();
  check(await P.has('.fw-intro'), '공개 판: 가입 전 친구 창 소개');
  await P.snap('pub-intro', '공개 판 친구 창(가입 전)');
  const errs = P.c.logs.filter((l) => l.startsWith('EXCEPTION') || l.startsWith('error'));
  check(errs.length === 0, '공개 판 콘솔 오류 없음', errs.slice(0, 3).join(' | '));
} catch (e) {
  check(false, '공개 판 흐름', String(e).slice(0, 300));
} finally {
  P.c.close();
  srv.stop();
  gallery(items, join(OUT, 'index.html'), '배포 판 검수');
}
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
