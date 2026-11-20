// 진짜 서버로 처음부터 끝까지 (V3 서버 잇기): 로컬 서버(wrangler dev, 새 자료)와 게임 빌드(vite preview)를 띄우고,
// 서로 다른 크롬 프로필 넷으로 실제 누름만으로 본다.
//   동현(A) 가입 → 은빈(B) 가입 → B가 A의 코드로 친구 추가 → 서로의 카드
//   → 지수(C)가 A의 초대 링크로 시작(손님) → 둘 다 같은 종목 1주, C가 가입하면 친구 칸에 A
//   → A가 초대장 다섯 번(복권 5장 긁고 받기) → 여섯 번째는 "복권 다 받음"
//   → 이미 하던 B가 C의 초대 링크를 열면 선물 없이 서로 친구 → B 로그아웃("이 기기의 기록은 남아요") → 이어 하기로 다시 → 친구 그대로
//   → 폰(D)에서 A의 계정에 로그인 → D의 게임을 계속하고 계정 탭에서 두 기록 확인
//
// 배포한 주소로: PLAY_BASE=https://stuck-again-today.dhplay.workers.dev/ node tests/server-play.mjs
//   (로컬 서버를 띄우지 않고 그 주소의 게임·서버로. 아이디는 qa로 시작하는 새 것. 끝나면 그 서버 D1에서 qa 계정을 지운다:
//    server 폴더에서 npx wrangler d1 execute <D1 이름> --remote [--env test] --command "DELETE FROM users WHERE id IN (SELECT id FROM users WHERE login_id LIKE 'qa%')" )
//
//   export PATH="/c/Program Files/nodejs:$PATH"; (처음 한 번) npm --prefix server install
//   node tests/server-play.mjs
//
// 결과: 콘솔에 통과/실패, tests/out/server-play/*.png와 index.html. 실패가 있으면 종료 코드 1.
// 빈 포트와 임시 디렉터리를 사용하고, VITE_SERVER_URL로 게임을 로컬 서버에 연결한다.

import { spawn, spawnSync, execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { gallery, launch, sleep } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'server-play');
rmSync(OUT, { recursive: true, force: true });
const isWin = process.platform === 'win32';
const procs = [];
const stopAll = () => {
  for (const p of procs) {
    try {
      if (isWin) execSync(`taskkill /pid ${p.pid} /T /F`, { stdio: 'ignore' });
      else process.kill(-p.pid);
    } catch {}
  }
};
const REMOTE = process.env.PLAY_BASE;
/** 아이디: 배포한 주소면 qa + 이번 판 꼬리표 (실제 자료에 남지 않게 끝나고 지운다) */
const TAG = REMOTE ? Date.now().toString(36).slice(-6) : '';
const ID = (n) => (REMOTE ? `qa${TAG}${n[0]}` : n);
// ── 로컬 서버 (새 자료) ──
const PROJECT_DIR = resolve(import.meta.dirname, '..');
const SERVER_DIR = join(PROJECT_DIR, 'server');
const tempRoot = realpathSync(tmpdir());
const temp = REMOTE ? '' : mkdtempSync(join(tempRoot, 'sat-server-play-'));
const persist = join(temp, 'd1');
process.on('exit', () => {
  stopAll();
  if (temp && dirname(temp) === tempRoot) {
    try {
      rmSync(temp, { recursive: true, force: true });
    } catch {}
  }
});
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const m = REMOTE ? { status: 0 } : spawnSync(`npx wrangler d1 migrations apply stuck-again-today --local --persist-to "${persist}"`, { cwd: SERVER_DIR, shell: true, encoding: 'utf8', env });
if (m.status !== 0) throw new Error(`migrations 실패\n${m.stdout}\n${m.stderr}`);
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const API_PORT = REMOTE ? 0 : await freePort();
const API = `http://127.0.0.1:${API_PORT}`;
if (!REMOTE) procs.push(spawn(`npx wrangler dev --port ${API_PORT} --ip 127.0.0.1 --persist-to "${persist}"`, { cwd: SERVER_DIR, shell: true, env, stdio: 'ignore', detached: !isWin }));
// ── 게임 빌드 미리보기 ──
const GAME_PORT = REMOTE ? 0 : await freePort();
const BASE = REMOTE ?? `http://127.0.0.1:${GAME_PORT}/`;
if (!REMOTE) {
  const vite = join(PROJECT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const buildDir = join(temp, 'game');
  const gameEnv = { ...env, VITE_SERVER_URL: API };
  const build = spawnSync(process.execPath, [vite, 'build', '--mode', 'testing', '--outDir', buildDir, '--logLevel', 'warn'], {
    cwd: PROJECT_DIR,
    env: gameEnv,
    encoding: 'utf8',
    timeout: 120_000,
  });
  if (build.status !== 0) throw new Error(`게임 테스트 빌드 실패\n${build.error ?? ''}\n${build.stdout}\n${build.stderr}`);
  const entry = readFileSync(join(buildDir, 'index.html'), 'utf8').match(/<script type="module"[^>]*\bsrc="([^"]+)"/)?.[1];
  if (!entry) throw new Error('게임 테스트 빌드의 진입 파일을 찾을 수 없습니다.');
  procs.push(spawn(process.execPath, [vite, 'preview', '--mode', 'testing', '--outDir', buildDir, '--port', String(GAME_PORT), '--strictPort', '--host', '127.0.0.1'], {
    cwd: PROJECT_DIR,
    stdio: 'inherit',
    detached: !isWin,
    env: gameEnv,
  }));
  const ready = async ([url, type]) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
      await response.body?.cancel();
      return response.ok && response.headers.get('content-type')?.includes(type);
    } catch {
      return false;
    }
  };
  const deadline = Date.now() + 120_000;
  let pending = [[`${API}/api/time`, 'json'], [BASE, 'text/html'], [new URL(entry, BASE).href, 'javascript']];
  while (pending.length && Date.now() < deadline) {
    const status = await Promise.all(pending.map(ready));
    pending = pending.filter((_, i) => !status[i]);
    if (pending.length) await sleep(500);
  }
  if (pending.length) throw new Error(`테스트 서버 준비 시간 초과: ${pending.map(([url]) => url).join(', ')}`);
}

const items = [];
let bad = 0;
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};

/** 크롬 한 대 (프로필이 따로: 저장·토큰이 따로) */
async function player(port, who) {
  const c = await launch({ port });
  const p = {
    c,
    who,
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
    /** 기다리며 확인 (ms 안에 참이 되면) */
    async until(expr, ms = 10_000) {
      for (let t = 0; t < ms; t += 500) {
        if (await c.eval(expr)) return true;
        await sleep(500);
      }
      return false;
    },
    async start(url, name) {
      if (url) await c.send('Page.navigate', { url });
      await p.until(`!!document.querySelector('.lobby-start')`, 20_000);
      await c.clickExact('게임 시작');
      if (!(await p.until(`!!document.querySelector('input[aria-label="이름"]')`, 20_000))) {
        throw new Error(`${who}: 시작 화면이 안 뜸 ${url}\n${await c.eval('document.body.innerText').catch(() => '')}\n${c.logs.slice(-5).join('\n')}`);
      }
      await p.type('input[aria-label="이름"]', name);
      await c.clickExact('시작하기');
      const hud = `!!document.querySelector('button.hbtn[aria-label^="수첩"]')`;
      await p.until(`!!document.querySelector('.opening .skip') || ${hud}`, 20_000);
      if (await p.has('.opening .skip')) await c.clickText('건너뛰기', '.opening .skip');
      if (!(await p.until(hud, 20_000))) {
        throw new Error(`${who}: 오프닝 뒤 게임 화면이 안 뜸\n${c.logs.slice(-5).join('\n')}`);
      }
      await sleep(1500);
    },
    async openNote() {
      if (!(await p.has('.nb'))) await c.eval(`document.querySelector('button.hbtn[aria-label^="수첩"]').click()`);
      await sleep(900);
    },
    /** 친구 창 (오른쪽 위 셋째 아이콘, 2026-11-16) */
    async openFriends() {
      if (!(await p.has('.fw'))) await c.eval(`document.querySelector('button.hbtn[aria-label^="친구"]').click()`);
      await sleep(1000);
    },
    async closeFriends() {
      if (await p.has('.fw-hb.x')) await c.eval(`document.querySelector('.fw-hb.x').click()`);
      await sleep(900);
    },
    /** 친구 창의 친구(목록) 탭. 상세가 열려 있으면 목록으로 */
    async friendTab() {
      await p.openFriends();
      if (await p.has('.fw-hb.bk')) {
        await c.eval(`document.querySelector('.fw-hb.bk').click()`);
        await sleep(700);
      }
      if (await p.has('.fw-tab')) await c.clickText('친구', '.fw-tab');
      await sleep(1200);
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
      const rec = await p.until(`document.body.innerText.includes('저장했어요')`, 8000);
      const code = await p.txt('.ac-rec .code');
      await c.clickExact('저장했어요');
      await sleep(800);
      if (await c.eval(`document.body.innerText.includes('나중에')`)) await c.clickExact('나중에');
      await sleep(1200);
      return rec && /^[A-Z2-9]{4} [A-Z2-9]{4} [A-Z2-9]{4}$/.test(code.trim());
    },
    /** 추가 탭의 내 코드 */
    async myCode() {
      await p.openFriends();
      await c.clickText('추가', '.fw-tab');
      await sleep(800);
      return (await p.txt('.fw-codebox .code')).trim();
    },
    /** 목록에 그 이름의 줄이 있나 (ms 안에) */
    hasFriend: (name, ms = 10_000) => p.until(`[...document.querySelectorAll('.fw-sc .fw-row')].some(e=>e.querySelector('.n span')?.textContent===${JSON.stringify(name)})`, ms),
    /** 목록에서 그 이름의 줄 글 */
    rowText: (name) => c.eval(`[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.querySelector('.n span')?.textContent===${JSON.stringify(name)})?.innerText ?? ''`),
    /** 목록에서 그 친구를 눌러 상세 → 메시지 */
    async openChat(name) {
      await p.friendTab();
      await c.eval(`[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.querySelector('.n span')?.textContent===${JSON.stringify(name)}).click()`);
      await sleep(900);
      if (!(await p.has('.fw-thread'))) await c.clickExact('메시지');
      await sleep(900);
    },
    async send(text) {
      await p.type('.fw-send input', text);
      await c.eval(`document.querySelector('.fw-sendbtn').click()`);
      await sleep(1200);
    },
    /** 은박을 마우스로 지그재그 긁는다 */
    async scratch() {
      const b = await c.eval(`(()=>{const r=document.querySelector('.foil').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}})()`);
      const at = (fx, fy) => ({ x: b.x + b.w * fx, y: b.y + b.h * fy });
      let q = at(0.03, 0.1);
      await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...q, button: 'left', buttons: 1, clickCount: 1 });
      for (let row = 0; row < 9; row++) {
        const fy = 0.08 + row * 0.11;
        for (let k = 0; k <= 12; k++) {
          q = at(row % 2 ? 0.97 - k * 0.078 : 0.03 + k * 0.078, fy);
          await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...q, button: 'left', buttons: 1 });
        }
      }
      await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...q, button: 'left', buttons: 0, clickCount: 1 });
      await sleep(1200);
    },
  };
  return p;
}

const A = await player(9341, '동현(A)');
const B = await player(9342, '은빈(B)');
const C = await player(9343, '지수(C)');
const D = await player(9344, '폰(D)');
try {
  // ── 가입 ──
  await A.start(BASE, '동현');
  check(await A.signup(ID('donghyun'), '동현', 'mulyeotda1'), 'A 가입 → 복구 코드 12자 → 친구 창');
  check(await A.has('.fw-empty'), 'A 친구 창: 친구 없음');
  const codeA = await A.myCode();
  check(/^[A-HJ-NP-Z2-9]{6}$/.test(codeA), 'A의 친구 코드 6자 (서버가 만든 것)', codeA);
  await A.snap('a-add', '추가 탭 (내 코드, 복권 5장 남음)');
  check((await A.txt('.fw-add .fr-tk')).includes('5장 남음'), 'A 복권 5장 남음');
  await A.closeFriends();

  await B.start(BASE, '은빈');
  // 겹치는 아이디는 가입 창이 입력하는 동안 서버에 물어 막는다
  await B.openFriends();
  check(await B.has('.fw-intro'), 'B: 가입 전에는 친구 창에 소개 한 장');
  await B.c.clickExact('간단 가입');
  await sleep(600);
  await B.type('input[aria-label="아이디"]', ID('donghyun').replace(/^./, (x) => x.toUpperCase()));
  await sleep(900);
  check((await B.txt('.ac-warn')).includes('이미 있는 아이디'), 'B: 겹치는 아이디(대소문자만 다름)는 "이미 있는 아이디"');
  await B.snap('b-taken', '가입: 이미 있는 아이디 (서버가 판단)');
  await B.c.eval(`document.querySelector('.ac-x').click()`);
  await sleep(800);
  check(await B.signup(ID('eunbin'), '은빈', 'pass5678a'), 'B 가입');

  // ── 친구 추가 → 서로의 목록 ──
  await B.myCode();
  await B.type('.fw-inrow input', codeA.toLowerCase());
  check(await B.until(`document.querySelector('.fw-found')?.innerText.includes('동현')`, 6000), 'B: A의 코드로 찾음(소문자로 넣어도)');
  await B.c.eval(`document.querySelector('.fw-inrow button').click()`);
  await sleep(1500);
  check(await B.hasFriend('동현'), 'B 친구 목록에 A');
  await B.snap('b-friends', '친구 목록: A (보유 금액·누적 수익률·접속)');
  await A.friendTab();
  check(await A.hasFriend('은빈'), 'A 친구 목록에도 B (서로 친구)');
  check(await A.until(`(()=>{const r=[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.innerText.includes('은빈'));return !!r&&/원/.test(r.innerText)&&/%/.test(r.innerText)})()`, 10_000), 'A가 보는 B의 줄에 보유 금액·누적 수익률 (B가 가입하자마자 올린 모습)', await A.rowText('은빈'));
  check(await A.until(`(()=>{const r=[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.innerText.includes('은빈'));return !!r&&r.innerText.includes('접속 중')&&!!r.querySelector('.on')})()`, 20_000), 'A가 보는 B: "접속 중"과 초록 점 (게임 화면을 보고 있다)', await A.rowText('은빈'));
  await A.snap('a-friends', '친구 목록: B 접속 중');
  await A.closeFriends();

  // ── 초대 링크로 새 사람 ──
  const inviteContext = '?from=friend%20link&from=share#referral';
  await C.c.send('Page.navigate', { url: `${BASE}?from=friend%20link&invite=${codeA}&from=share#referral` });
  await C.until(`!!document.querySelector('.lobby-start')`, 20_000);
  const cleanInvite = `location.search + location.hash === ${JSON.stringify(inviteContext)}`;
  check(await C.c.eval(cleanInvite), 'C: 이름을 입력하기 전 초대 코드만 주소에서 지움');
  await C.c.clickExact('게임 시작');
  await C.c.eval('history.back()');
  check(await C.until(`!!document.querySelector('.lobby-start') && ${cleanInvite}`), 'C: 브라우저 뒤로 가기 후에도 초대 코드 없는 주소');
  await C.c.clickExact('게임 시작');
  const pageStarted = await C.c.eval('performance.timeOrigin');
  await C.c.send('Page.reload', { ignoreCache: true });
  check(await C.until(`performance.timeOrigin !== ${pageStarted} && !!document.querySelector('.lobby-start') && ${cleanInvite}`), 'C: 이름 화면에서 새로고침 후에도 초대 코드 없는 주소');
  await C.start(null, '지수');
  check(await C.until(`document.body.innerText.includes('동현의 초대장')`, 15_000), 'C: 초대 링크로 시작 → "동현의 초대장" 카드 (손님 계정)');
  const stockC = (await C.txt('.join-stock .nm .t11')).trim();
  await C.snap('c-join', '초대받아 시작: 주식 1주');
  check(await C.c.eval(cleanInvite), 'C: 게임이 시작된 뒤에도 초대 코드 없는 주소, 다른 쿼리와 해시 유지');
  await C.c.clickExact('확인');
  await sleep(1000);
  // 손님은 친구 창을 누르면 소개부터 (가입하면 같은 계정에 아이디가 붙어 A와 친구 그대로)
  check(await C.signup(ID('jisu'), '지수', 'jisu1234a'), 'C: 손님에서 가입');
  check(await C.hasFriend('동현'), 'C 친구 목록에 A (초대로 서로 친구)');
  await C.snap('c-friends', '가입 뒤 친구 목록: A');

  // ── 이미 하던 사람이 초대 링크를 열면: 선물 없이 서로 친구 (메인 결정) ──
  const codeC = await C.myCode();
  await C.closeFriends();
  await B.c.send('Page.navigate', { url: `${BASE}?from=friend%20link&invite=${codeC}&from=share#referral` });
  await B.until(`!!document.querySelector('button.hbtn[aria-label^="수첩"]')`, 20_000);
  await sleep(2500);
  check(await B.c.eval(cleanInvite), 'B(하던 사람): 초대 링크를 열면 초대 코드만 주소에서 지움');
  await B.friendTab();
  check(await B.hasFriend('지수'), 'B 친구 목록에 C (초대 링크로 바로 친구)');
  check(!(await B.c.eval(`document.body.innerText.includes('초대장')&&!!document.querySelector('.join-stock')`)), 'B: 선물 카드는 없음 (선물은 처음 시작한 사람만)');
  await B.snap('b-invite-friend', '하던 사람이 초대 링크를 열면 서로 친구');
  await B.closeFriends();
  await C.friendTab();
  check(await C.hasFriend('은빈'), 'C 친구 목록에도 B (서로 친구)');
  await C.closeFriends();

  // ── 로그아웃 → 다시 이어 하기 ──
  await B.c.eval(`document.querySelector('button.hbtn[aria-label="설정"]').click()`);
  await sleep(900);
  await B.c.clickText('계정', '.stab');
  check(await B.c.clickExact('로그아웃'), 'B: 설정 계정 탭에 로그아웃 단추');
  await sleep(800);
  check((await B.txt('.set-confirm')).includes('이 기기의 기록은 남아요'), 'B: 로그아웃 확인 "이 기기의 기록은 남아요"');
  await B.snap('b-logout', '로그아웃 확인');
  await B.c.eval(`[...document.querySelectorAll('.set-confirm button')].find(b=>b.textContent.trim()==='로그아웃').click()`);
  await sleep(1500);
  check(!(await B.has('.rec.acct')), 'B: 로그아웃하면 계정 줄이 사라짐');
  const afterOut = await B.c.eval(`(()=>{const s=JSON.parse(localStorage.getItem('stuck-again-today'));return s&&s.name})()`);
  check(afterOut === '은빈', 'B: 이 기기의 게임 기록은 그대로', afterOut);
  await B.c.eval(`document.querySelector('.wclose').click()`);
  await sleep(900);
  await B.openFriends();
  check(await B.has('.fw-intro'), 'B: 로그아웃 뒤 친구 창은 소개(가입 전)부터');
  await B.c.clickText('로그인', '.fw-intro .fw-lnk');
  await sleep(800);
  await B.type('input[aria-label="아이디"]', ID('eunbin'));
  await B.type('input[aria-label="비밀번호"]', 'pass5678a');
  await B.c.clickText('로그인', '.ac-form button[type="submit"]');
  await sleep(2500);
  check(!(await B.has('.cloud-layer')), 'B: 같은 기기에서 다시 로그인하면 바로 계속');
  await B.friendTab();
  check((await B.hasFriend('동현')) && (await B.hasFriend('지수')), 'B: 다시 로그인하면 친구 그대로 (동현·지수)');
  await B.closeFriends();

  // ── 친구 화면: 1:1 메시지, 새 메시지 알림, 비공개, 접속, 차단 (2026-11-16) ──
  // C는 창을 닫는다 (3분 뒤 A에게 "접속 중"이 아니라 마지막 접속으로 보여야 한다)
  await C.c.send('Page.navigate', { url: 'about:blank' });
  const cGone = Date.now();
  await A.openChat('은빈');
  check(await A.has('.fw-mempty'), 'A→B 대화: 처음에는 "메시지 없음"');
  await A.send('나 또 물렸어');
  check((await A.c.eval(`[...document.querySelectorAll('.fw-msg.me .bub')].map(e=>e.textContent).join('|')`)) === '나 또 물렸어', 'A: 보낸 말풍선이 오른쪽에');
  check(await B.until(`(document.querySelector('.alert')?.innerText??'').includes('동현: 나 또 물렸어')`, 30_000), 'B: 게임을 켜 둔 동안 위쪽 알림 한 줄 "동현: 나 또 물렸어"', await B.txt('.alert'));
  check(await B.has('button.hbtn[aria-label="친구, 새 메시지 있음"] .new'), 'B: 친구 아이콘에 빨간 점');
  await B.snap('b-msg-alert', '새 메시지 알림 한 줄과 친구 아이콘 빨간 점');
  await B.c.eval(`document.querySelector('.alert').click()`);
  await sleep(1500);
  check((await B.txt('.fw-dname')).includes('동현') && (await B.txt('.fw-thread')).includes('나 또 물렸어'), 'B: 알림을 누르면 동현과의 대화');
  check(await B.until(`!document.querySelector('button.hbtn[aria-label="친구, 새 메시지 있음"]')`, 10_000), 'B: 대화를 열면 빨간 점이 꺼진다 (읽음)');
  await B.send('나도');
  check(await A.until(`[...document.querySelectorAll('.fw-msg.them .bub')].some(e=>e.textContent==='나도')`, 15_000), 'A: 열어 둔 대화에 B의 답장 "나도"가 몇 초 안에');
  await A.snap('a-chat', '주고받은 메시지');
  await B.snap('b-chat', '주고받은 메시지 (B 쪽)');
  await B.type('.fw-send input', '가'.repeat(45));
  check((await B.c.eval(`document.querySelector('.fw-send input').value.length`)) === 40, 'B: 40자까지만');
  await B.type('.fw-send input', '');

  // 비공개: B가 끄면 A에게는 이름만
  await B.friendTab();
  await B.c.clickExact('나');
  await sleep(600);
  await B.c.clickExact('끔');
  await sleep(1500);
  check((await B.txt('.fw-me .fw-row')).includes('비공개'), 'B: 친구에게 보이는 모습이 "비공개"');
  await A.friendTab();
  check(await A.until(`(()=>{const r=[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.innerText.includes('은빈'));return !!r&&r.innerText.includes('비공개')&&!/원|접속 중/.test(r.innerText)})()`, 15_000), 'A: B가 기록을 끄면 이름과 "비공개"만 (금액·접속 숨김)', await A.rowText('은빈'));
  await A.snap('a-private', 'B가 비공개로 바꾼 뒤 A의 목록');
  await B.c.clickExact('켬');
  await sleep(1000);
  check(await A.until(`(()=>{const r=[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.innerText.includes('은빈'));return !!r&&/원/.test(r.innerText)})()`, 15_000), 'A: 다시 켜면 다시 보인다');

  // 접속: 창을 닫은 C는 3분이 지나면 마지막 접속으로
  const waitC = 200_000 - (Date.now() - cGone);
  if (waitC > 0) await sleep(waitC);
  await A.friendTab();
  check(await A.until(`(()=>{const r=[...document.querySelectorAll('.fw-sc .fw-row')].find(e=>e.innerText.includes('지수'));return !!r&&/분 전/.test(r.innerText)&&!r.querySelector('.on')})()`, 20_000), 'A: 창을 닫은 C는 3분 뒤 "N분 전" (접속 중 아님)', await A.rowText('지수'));
  await A.snap('a-presence', 'C가 창을 닫고 3분 뒤');

  // 차단: B가 A를 막으면 서로 친구에서 빠지고, A는 B의 코드로 찾을 수 없다. 풀면 다시 찾는다
  const codeB = await B.myCode();
  await B.openChat('동현');
  await B.c.eval(`document.querySelector('.fw-hb.more').click()`);
  await sleep(500);
  await B.c.clickText('차단', '.fw-menu button');
  await sleep(700);
  check((await B.txt('.set-confirm')).includes('동현을 차단할까요?'), 'B: "동현을 차단할까요?"');
  await B.c.eval(`[...document.querySelectorAll('.set-confirm button')].find(b=>b.textContent.trim()==='차단').click()`);
  await sleep(1500);
  check(!(await B.hasFriend('동현', 3000)), 'B: 차단하면 목록에서 빠진다');
  check(await A.until(`![...document.querySelectorAll('.fw-sc .fw-row')].some(e=>e.innerText.includes('은빈'))`, 15_000), 'A: 상대 목록에서도 빠진다');
  await A.myCode();
  await A.type('.fw-inrow input', codeB);
  check(await A.until(`(document.querySelector('.fw-add')?.innerText??'').includes('없는 코드')`, 6000), 'A: 차단당하면 B의 코드로 찾을 수 없다');
  await B.c.clickExact('나', '.fw-tab');
  await sleep(1200);
  check((await B.txt('.fw-me')).includes('동현'), 'B: 나 탭의 차단한 사람에 동현');
  await B.snap('b-blocked', '차단한 사람');
  await B.c.eval(`[...document.querySelectorAll('.fw-blk')].find(e=>e.innerText.includes('동현')).querySelector('.fw-sbtn').click()`);
  await sleep(1500);
  await A.type('.fw-inrow input', '');
  await A.type('.fw-inrow input', codeB);
  check(await A.until(`(document.querySelector('.fw-found')?.innerText??'').includes('은빈')`, 6000), 'A: 풀면 다시 코드로 찾는다');
  await A.c.eval(`document.querySelector('.fw-inrow button').click()`);
  await sleep(1500);
  check(await A.hasFriend('은빈'), 'A: 다시 추가');
  await A.closeFriends();
  await B.closeFriends();

  // A는 1분마다(또는 다시 볼 때) 선물을 받아 온다
  check(await A.until(`document.body.innerText.includes('지수가 시작했다')`, 80_000), 'A: "지수가 시작했다" 카드');
  const stockA = (await A.txt('.join-stock .nm .t11')).trim();
  check(!!stockA && stockA === stockC, '둘 다 같은 종목 1주', `${stockA} / ${stockC}`);
  await A.snap('a-join', '초대한 쪽: 친구가 시작해 주식 1주');
  await A.c.clickExact('확인');
  await sleep(1000);

  // ── 복권 5장 ──
  await A.myCode();
  for (let i = 1; i <= 5; i++) {
    await A.c.clickText('초대장 보내기');
    const got = await A.until(`!!document.querySelector('.foil')`, 6000);
    if (!check(got, `A 초대장 ${i}번째 → 복권 창`)) break;
    if (i === 1) await A.snap('a-ticket', '복권 (서버가 뽑음)');
    await A.scratch();
    const res = await A.txt('.lot-res');
    check(/받기|확인/.test(res), `A 복권 ${i}장째 긁음`, res.replace(/\n/g, ' / '));
    if (i === 5) await A.snap('a-ticket5', '다섯째 복권 결과');
    await A.c.clickText(res.includes('받기') ? '받기' : '확인', '.lot-res button');
    await sleep(1500);
  }
  await A.myCode();
  check((await A.txt('.fw-add .fr-tk')).includes('다 받음'), 'A: 다섯 장 뒤 "복권 다 받음"');
  await A.c.clickText('초대장 보내기');
  await sleep(1500);
  check(!(await A.has('.foil')), 'A: 여섯 번째 초대장은 복권 없이 (공유만)');
  await A.snap('a-sent', '복권 다 받음');
  const lot = await A.c.eval(`(()=>{const s=JSON.parse(localStorage.getItem('stuck-again-today'));return s.account.ledger.filter(e=>e.kind==='lottery').length})()`);
  check(lot >= 0 && lot <= 5, `A 가계부의 복권 당첨 ${lot}번 (꽝은 장부에 안 남음)`);
  await A.closeFriends();

  // ── 폰에서 A로 로그인: D의 플레이와 A의 계정 백업을 모두 보관 ──
  await D.start(BASE, '폰');
  await D.openFriends();
  await D.c.clickText('로그인', '.fw-intro .fw-lnk');
  await sleep(800);
  await D.type('input[aria-label="아이디"]', ID('donghyun').toUpperCase());
  await D.type('input[aria-label="비밀번호"]', 'wrong1234');
  await D.c.clickText('로그인', '.ac-form button[type="submit"]');
  await sleep(1200);
  check((await D.txt('.ac-warn')).includes('아이디나 비밀번호가 달라요'), 'D: 틀린 비밀번호');
  await D.type('input[aria-label="비밀번호"]', 'mulyeotda1');
  await D.c.clickText('로그인', '.ac-form button[type="submit"]');
  await D.friendTab();
  check(await D.hasFriend('은빈'), 'D: 로그인한 A의 친구 목록을 이용할 수 있음');
  check(!(await D.has('.cloud-layer')), 'D: 로그인 후 기록 선택 화면 없이 계속');
  await D.closeFriends();
  await D.c.eval(`document.querySelector('button.hbtn[aria-label="설정"]').click()`);
  await D.c.clickText('계정', '.stab');
  check(await D.until(`document.querySelector('.set-pane')?.innerText.includes('저장 기록')`), 'D: 계정 탭에 저장 기록 확인 표시');
  await D.c.clickExact('확인');
  const recordText = await D.txt('.cloud-records');
  check(recordText.includes('현재 플레이 기록') && recordText.includes('계정 기록') && recordText.includes('총자산'), 'D: 두 기록의 상세 확인');
  await D.snap('d-records', '저장 기록 확인');
  await D.c.clickExact('닫기');
  check(!(await D.has('.cloud-layer')), 'D: 저장 기록을 닫아 계정 탭으로 돌아옴');
  await D.c.eval(`document.querySelector('button[aria-label="설정 닫기"]').click()`);
  await sleep(400);
  await D.c.send('Page.navigate', { url: BASE });
  check(await D.until(`document.querySelector('.lobby-save strong')?.textContent === '폰'`), 'D: 로비에 로컬 기록을 표시');
  await D.c.clickExact('이어하기');
  check(await D.until(`!!document.querySelector('button.hbtn[aria-label="설정"]')`) && !(await D.has('.cloud-layer')), 'D: 이어하기로 바로 로컬 게임에 진입');
  await D.friendTab();
  check(await D.hasFriend('은빈'), 'D: 다시 열어도 A의 친구 목록을 이용할 수 있음');
  await D.snap('d-friends', '이어하기 뒤 친구 목록');

  for (const p of [A, B, C, D]) {
    const ex = p.c.logs.filter((l) => l.startsWith('EXCEPTION'));
    check(!ex.length, `${p.who} 화면 오류 없음`, ex.join(' | ').slice(0, 200));
  }
} catch (e) {
  bad++;
  console.log('실패  ', e);
} finally {
  gallery(items, join(OUT, 'index.html'), '서버 잇기: 두 사람 친구, 메시지·비공개·접속·차단, 초대 링크, 복권 5장, 이어 하기');
  for (const p of [A, B, C, D]) p.c.close();
}
console.log(bad ? `\n실패 ${bad}개` : '\n모두 통과');
process.exit(bad ? 1 : 0);
