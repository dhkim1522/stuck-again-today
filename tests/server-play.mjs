// 진짜 서버로 처음부터 끝까지 (V3 서버 잇기): 로컬 서버(wrangler dev, 새 자료)와 게임 개발 서버(vite)를 띄우고,
// 서로 다른 크롬 프로필 넷으로 실제 누름만으로 본다.
//   동현(A) 가입 → 은빈(B) 가입 → B가 A의 코드로 친구 추가 → 서로의 카드
//   → 지수(C)가 A의 초대 링크로 시작(손님) → 둘 다 같은 종목 1주, C가 가입하면 친구 칸에 A
//   → A가 초대장 다섯 번(복권 5장 긁고 받기) → 여섯 번째는 "복권 다 받음"
//   → 이미 하던 B가 C의 초대 링크를 열면 선물 없이 서로 친구 → B 로그아웃("이 기기의 기록은 남아요") → 이어 하기로 다시 → 친구 그대로
//   → 폰(D)에서 A로 이어 하기 → "어느 기록으로 할까요?" → 다른 기기 → A의 게임으로 다시 열림
//
// 배포한 주소로: PLAY_BASE=https://stuck-again-today.dhplay.workers.dev/ node tests/server-play.mjs
//   (로컬 서버를 띄우지 않고 그 주소의 게임·서버로. 아이디는 qa로 시작하는 새 것. 끝나면 그 서버 D1에서 qa 계정을 지운다:
//    server 폴더에서 npx wrangler d1 execute <D1 이름> --remote [--env test] --command "DELETE FROM users WHERE id IN (SELECT id FROM users WHERE login_id LIKE 'qa%')" )
//
//   export PATH="/c/Program Files/nodejs:$PATH"; (처음 한 번) npm --prefix server install
//   node tests/server-play.mjs
//
// 결과: 콘솔에 통과/실패, tests/out/server-play/*.png와 index.html. 실패가 있으면 종료 코드 1.
// 서버와 개발 서버는 빈 포트를 골라 띄우고, 게임에는 VITE_SERVER_URL로 그 서버를 알려 준다(다른 일꾼의 서버와 겹치지 않게).

import { spawn, spawnSync, execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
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
process.on('exit', stopAll);

const REMOTE = process.env.PLAY_BASE;
/** 아이디: 배포한 주소면 qa + 이번 판 꼬리표 (실제 자료에 남지 않게 끝나고 지운다) */
const TAG = REMOTE ? Date.now().toString(36).slice(-6) : '';
const ID = (n) => (REMOTE ? `qa${TAG}${n[0]}` : n);
// ── 로컬 서버 (새 자료) ──
const SERVER_DIR = resolve(import.meta.dirname, '..', 'server');
const persist = REMOTE ? '' : mkdtempSync(join(tmpdir(), 'sat-d1-'));
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const m = REMOTE ? { status: 0 } : spawnSync(`npx wrangler d1 migrations apply stuck-again-today --local --persist-to "${persist}"`, { cwd: SERVER_DIR, shell: true, encoding: 'utf8', env });
if (m.status !== 0) throw new Error(`migrations 실패\n${m.stdout}\n${m.stderr}`);
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const API_PORT = REMOTE ? 0 : await freePort();
const API = `http://127.0.0.1:${API_PORT}`;
if (!REMOTE) procs.push(spawn(`npx wrangler dev --port ${API_PORT} --ip 127.0.0.1 --persist-to "${persist}"`, { cwd: SERVER_DIR, shell: true, env, stdio: 'ignore', detached: !isWin }));
// ── 게임 개발 서버 ──
const GAME_PORT = REMOTE ? 0 : await freePort();
if (!REMOTE) procs.push(spawn(isWin ? 'npx.cmd' : 'npx', ['vite', '--port', String(GAME_PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', shell: isWin, detached: !isWin, env: { ...process.env, VITE_SERVER_URL: API } }));
const BASE = REMOTE ?? `http://127.0.0.1:${GAME_PORT}/`;
for (let i = 0; i < 120 && !REMOTE; i++) {
  await sleep(500);
  try {
    if ((await fetch(`${API}/api/time`)).ok && (await fetch(BASE)).ok) break;
  } catch {}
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
      await c.send('Page.navigate', { url });
      if (!(await p.until(`!!document.querySelector('input[aria-label="이름"]')`, 20_000))) {
        throw new Error(`${who}: 시작 화면이 안 뜸 ${url}\n${await c.eval('document.body.innerText').catch(() => '')}\n${c.logs.slice(-5).join('\n')}`);
      }
      await p.type('input[aria-label="이름"]', name);
      await c.clickText('출근하기');
      // 첫 아침 연출이 끝나고 위쪽 아이콘이 나올 때까지
      await p.until(`!!document.querySelector('button.hbtn[aria-label^="수첩"]')`, 15_000);
      await sleep(1500);
    },
    async openNote() {
      if (!(await p.has('.nb'))) await c.eval(`document.querySelector('button.hbtn[aria-label^="수첩"]').click()`);
      await sleep(900);
    },
    async closeNote() {
      if (await p.has('.nb')) await c.eval(`document.querySelector('.nb-close').click()`);
      await sleep(900);
    },
    async friendTab() {
      await p.openNote();
      await c.clickText('가계부', '.nb-tab');
      await c.clickText('친구', '.nb-tab');
      await sleep(1500);
    },
    async signup(id, nick, pw) {
      await p.friendTab();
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
    /** 친구 추가 창의 내 코드 */
    async myCode() {
      await c.clickText(await p.has('.fr-add') ? '친구 추가' : '친구 코드 넣기');
      await sleep(800);
      const code = (await p.txt('.fr-codebox .code')).trim();
      return code;
    },
    async closeDialog() {
      await c.eval(`document.querySelector('.fr-layer .scrim')?.click()`);
      await sleep(800);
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
  check(await A.signup(ID('donghyun'), '동현', 'mulyeotda1'), 'A 가입 → 복구 코드 12자 → 친구 칸');
  check(await A.has('.fr-empty'), 'A 친구 칸: 친구 없음');
  const codeA = await A.myCode();
  check(/^[A-HJ-NP-Z2-9]{6}$/.test(codeA), 'A의 친구 코드 6자 (서버가 만든 것)', codeA);
  await A.snap('a-add', '친구 추가 창 (내 코드, 복권 5장 남음)');
  check((await A.txt('.fr-tk')).includes('5장 남음'), 'A 복권 5장 남음');
  await A.closeDialog();

  await B.start(BASE, '은빈');
  // 겹치는 아이디는 가입 창이 입력하는 동안 서버에 물어 막는다
  await B.friendTab();
  await B.type('input[aria-label="아이디"]', ID('donghyun').replace(/^./, (x) => x.toUpperCase()));
  await sleep(900);
  check((await B.txt('.ac-warn')).includes('이미 있는 아이디'), 'B: 겹치는 아이디(대소문자만 다름)는 "이미 있는 아이디"');
  await B.snap('b-taken', '가입: 이미 있는 아이디 (서버가 판단)');
  await B.c.eval(`document.querySelector('.ac-x').click()`);
  await sleep(800);
  await B.closeNote();
  check(await B.signup(ID('eunbin'), '은빈', 'pass5678a'), 'B 가입');

  // ── 친구 추가 → 서로의 카드 ──
  await B.myCode();
  await B.type('.fr-field', codeA.toLowerCase());
  check(await B.until(`document.querySelector('.fr-found')?.innerText.includes('동현')`, 6000), 'B: A의 코드로 찾음(소문자로 넣어도)');
  await B.c.clickExact('추가');
  await sleep(1500);
  check(await B.until(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('동현'))`, 8000), 'B 친구 칸에 A의 카드');
  await B.snap('b-friends', '친구 칸: A의 카드 (보유 금액·누적 수익률·기준 시각)');
  await A.friendTab();
  check(await A.until(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('은빈'))`, 8000), 'A 친구 칸에도 B의 카드 (서로 친구)');
  const bCard = await A.txt('.fr-fe');
  check(/보유 금액/.test(bCard) && /누적 수익률/.test(bCard), 'A가 보는 B의 카드에 보유 금액·누적 수익률 (B가 가입하자마자 올린 모습)', bCard.replace(/\n/g, ' / ').slice(0, 120));
  await A.snap('a-friends', '친구 칸: B의 카드');
  await A.closeNote();

  // ── 초대 링크로 새 사람 ──
  await C.start(`${BASE}?invite=${codeA}`, '지수');
  check(await C.until(`document.body.innerText.includes('동현의 초대장')`, 15_000), 'C: 초대 링크로 시작 → "동현의 초대장" 카드 (손님 계정)');
  const stockC = (await C.txt('.join-stock .nm .t11')).trim();
  await C.snap('c-join', '초대받아 시작: 주식 1주');
  check(!(await C.c.eval('location.search')), 'C: 주소에서 ?invite= 를 지움 (다시 열어도 또 받지 않게)');
  await C.c.clickExact('확인');
  await sleep(1000);
  // 손님은 친구 칸을 누르면 가입부터 (가입하면 같은 계정에 아이디가 붙어 A와 친구 그대로)
  check(await C.signup(ID('jisu'), '지수', 'jisu1234a'), 'C: 손님에서 가입');
  check(await C.until(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('동현'))`, 8000), 'C 친구 칸에 A (초대로 서로 친구)');
  await C.snap('c-friends', '가입 뒤 친구 칸: A');

  // ── 이미 하던 사람이 초대 링크를 열면: 선물 없이 서로 친구 (메인 결정) ──
  const codeC = await C.myCode();
  await C.closeDialog();
  await C.closeNote();
  await B.c.send('Page.navigate', { url: `${BASE}?invite=${codeC}` });
  await B.until(`!!document.querySelector('button.hbtn[aria-label^="수첩"]')`, 20_000);
  await sleep(2500);
  check(!(await B.c.eval('location.search')), 'B(하던 사람): 초대 링크를 열면 주소에서 ?invite= 를 지움');
  await B.friendTab();
  check(await B.until(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('지수'))`, 10_000), 'B 친구 칸에 C (초대 링크로 바로 친구)');
  check(!(await B.c.eval(`document.body.innerText.includes('초대장')&&!!document.querySelector('.join-stock')`)), 'B: 선물 카드는 없음 (선물은 처음 시작한 사람만)');
  await B.snap('b-invite-friend', '하던 사람이 초대 링크를 열면 서로 친구');
  await B.closeNote();
  await C.friendTab();
  check(await C.until(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('은빈'))`, 10_000), 'C 친구 칸에도 B (서로 친구)');
  await C.closeNote();

  // ── 로그아웃 → 다시 이어 하기 ──
  await B.c.eval(`document.querySelector('button.hbtn[aria-label="설정"]').click()`);
  await sleep(900);
  await B.c.clickText('기록', '.stab');
  check(await B.c.clickExact('로그아웃'), 'B: 설정 기록 탭에 로그아웃 단추');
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
  await B.friendTab();
  check(await B.has('input[aria-label="아이디"]'), 'B: 로그아웃 뒤 친구 칸은 가입부터');
  await B.c.clickExact('이어 하기');
  await sleep(800);
  await B.type('input[aria-label="아이디"]', ID('eunbin'));
  await B.type('input[aria-label="비밀번호"]', 'pass5678a');
  await B.c.clickExact('로그인');
  await sleep(2500);
  check(!(await B.c.eval(`document.body.innerText.includes('어느 기록으로 할까요?')`)), 'B: 같은 기기에서 다시 로그인하면 기록 고르기 없이');
  await B.friendTab();
  check(await B.until(`(()=>{const t=[...document.querySelectorAll('.fr-fe')].map(e=>e.innerText).join(' ');return t.includes('동현')&&t.includes('지수')})()`, 10_000), 'B: 다시 로그인하면 친구 그대로 (동현·지수)');
  await B.closeNote();

  // A는 1분마다(또는 다시 볼 때) 선물을 받아 온다
  check(await A.until(`document.body.innerText.includes('지수가 시작했다')`, 80_000), 'A: "지수가 시작했다" 카드');
  const stockA = (await A.txt('.join-stock .nm .t11')).trim();
  check(!!stockA && stockA === stockC, '둘 다 같은 종목 1주', `${stockA} / ${stockC}`);
  await A.snap('a-join', '초대한 쪽: 친구가 시작해 주식 1주');
  await A.c.clickExact('확인');
  await sleep(1000);

  // ── 복권 5장 ──
  await A.friendTab();
  await A.c.clickText('친구 추가');
  await sleep(800);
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
  await A.until(`!!document.querySelector('.fr-addm')`, 3000);
  if (!(await A.has('.fr-addm'))) {
    await A.c.clickText('친구 추가');
    await sleep(800);
  }
  check((await A.txt('.fr-tk')).includes('다 받음'), 'A: 다섯 장 뒤 "복권 다 받음"');
  await A.c.clickText('초대장 보내기');
  await sleep(1500);
  check(!(await A.has('.foil')), 'A: 여섯 번째 초대장은 복권 없이 (공유만)');
  await A.snap('a-sent', '복권 다 받음');
  await A.closeDialog();
  const lot = await A.c.eval(`(()=>{const s=JSON.parse(localStorage.getItem('stuck-again-today'));return s.account.ledger.filter(e=>e.kind==='lottery').length})()`);
  check(lot >= 0 && lot <= 5, `A 가계부의 복권 당첨 ${lot}번 (꽝은 장부에 안 남음)`);
  await A.closeNote();

  // ── 이어 하기: 폰에서 A로 로그인 ──
  await D.start(BASE, '폰');
  await D.friendTab();
  await D.c.clickExact('이어 하기');
  await sleep(800);
  await D.type('input[aria-label="아이디"]', ID('donghyun').toUpperCase());
  await D.type('input[aria-label="비밀번호"]', 'wrong1234');
  await D.c.clickExact('로그인');
  await sleep(1200);
  check((await D.txt('.ac-warn')).includes('아이디나 비밀번호가 달라요'), 'D: 틀린 비밀번호');
  await D.type('input[aria-label="비밀번호"]', 'mulyeotda1');
  await D.c.clickExact('로그인');
  check(await D.until(`document.body.innerText.includes('어느 기록으로 할까요?')`, 10_000), 'D: 로그인하자 "어느 기록으로 할까요?" (이 기기에도 하던 기록)');
  await D.snap('d-conflict', '기록 고르기');
  await D.c.clickText('다른 기기', '.cf-pick');
  await D.c.clickExact('이 기록으로 이어 하기');
  await sleep(5000);
  const nameD = await D.c.eval(`JSON.parse(localStorage.getItem('stuck-again-today')).name`);
  check(nameD === '동현', 'D: 다른 기기(A)의 게임으로 다시 열림', nameD);
  await D.friendTab();
  check(await D.until(`[...document.querySelectorAll('.fr-fe')].some(e=>e.innerText.includes('은빈'))`, 8000), 'D: A의 친구 칸 그대로 (은빈·지수)');
  await D.snap('d-friends', '이어 하기 뒤 친구 칸');

  for (const p of [A, B, C, D]) {
    const ex = p.c.logs.filter((l) => l.startsWith('EXCEPTION'));
    check(!ex.length, `${p.who} 화면 오류 없음`, ex.join(' | ').slice(0, 200));
  }
} catch (e) {
  bad++;
  console.log('실패  ', e);
} finally {
  gallery(items, join(OUT, 'index.html'), '서버 잇기: 두 사람 친구, 초대 링크, 복권 5장, 이어 하기');
  for (const p of [A, B, C, D]) p.c.close();
  stopAll();
  try {
    if (persist) rmSync(persist, { recursive: true, force: true });
  } catch {}
}
console.log(bad ? `\n실패 ${bad}개` : '\n모두 통과');
process.exit(bad ? 1 : 0);
