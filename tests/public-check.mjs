// 공개 판 마무리 검수: 가입 검사 규칙, 수첩 네 칸과 친구 창, 설정(게임·소리·계정·테스트 도구),
// 배경음 켜고 끄기, 로그아웃/다시 로그인, 결산 카드 저장(PNG), 시험 단추가 없는지.
//   PLAY_BASE=https://stuck-again-today.dhplay.workers.dev/ node tests/public-check.mjs
// 끝나면 qa 계정을 지운다(server 폴더에서):
//   npx wrangler d1 execute stuck-again-today --remote --command "DELETE FROM users WHERE login_id LIKE 'qa%'"
// 결과: 콘솔, tests/out/public/*.png와 index.html. 실패가 있으면 종료 코드 1.
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { gallery, launch, sleep } from './lib/chrome.mjs';

const BASE = process.env.PLAY_BASE ?? 'https://stuck-again-today.dhplay.workers.dev/';
const OUT = join(import.meta.dirname, 'out', 'public');
const DL = join(OUT, 'download');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(DL, { recursive: true });
const items = [];
let bad = 0;
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const ID = `qa${Date.now().toString(36).slice(-6)}x7`; // 숫자를 꼭 넣어 "비밀번호=아이디" 검사가 규칙 검사에 먼저 걸리지 않게
const PW = 'mulyeotda1';

const c = await launch({ port: 9391 });
const snap = async (name, title, note = '') => {
  const file = join(OUT, `${name}.png`);
  await c.shot(file);
  items.push({ file, title, note });
};
const until = async (expr, ms = 10000) => {
  for (let t = 0; t < ms; t += 400) {
    if (await c.eval(expr)) return true;
    await sleep(400);
  }
  return false;
};
const type = async (sel, text) => {
  await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.select();})()`);
  await c.send('Input.insertText', { text });
  await sleep(450);
};
const warns = () => c.eval(`[...document.querySelectorAll('.ac-warn')].map(e=>e.innerText.trim()).filter(Boolean)`);
const goDisabled = () => c.eval(`document.querySelector('.ac-go')?.disabled`);
const has = (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const openNote = async () => {
  if (!(await has('.nb'))) await c.eval(`document.querySelector('button.hbtn[aria-label^="수첩"]').click()`);
  await sleep(900);
};
const closeNote = async () => {
  if (await has('.nb')) await c.eval(`document.querySelector('.nb-close').click()`);
  await sleep(900);
};
const openFriends = async () => {
  if (!(await has('.fw'))) await c.eval(`document.querySelector('button.hbtn[aria-label^="친구"]').click()`);
  await sleep(1200);
};
const closeFriends = async () => {
  if (await has('.fw-hb.x')) await c.eval(`document.querySelector('.fw-hb.x').click()`);
  await sleep(900);
};
const openSet = async () => {
  await c.eval(`document.querySelector('button.hbtn[aria-label="설정"]').click()`);
  await sleep(900);
};
const closeSet = async () => {
  await c.eval(`document.querySelector('.wclose')?.click()`);
  await sleep(900);
};

try {
  // ── 시작 ──
  await c.send('Page.navigate', { url: BASE });
  check(await until(`!!document.querySelector('.lobby-start')`, 25000), '공개 판 로비');
  await snap('01-lobby', '공개 판 로비');
  await c.clickExact('게임 시작');
  check(await until(`!!document.querySelector('input[aria-label="이름"]')`, 25000), '공개 판 시작 화면');
  await snap('01-start', '공개 판 시작 화면');
  await type('input[aria-label="이름"]', '검수');
  await c.clickExact('시작하기');
  // 오프닝 컷(2026-11-17)은 건너뛰고, 첫날 따라 하기도 건너뛴다(이 검수는 수첩·설정·계정을 본다)
  if (await until(`!!document.querySelector('.opening .skip')`, 5000)) {
    await sleep(400);
    await c.eval(`document.querySelector('.opening .skip').click()`);
  }
  await until(`!!document.querySelector('button.hbtn[aria-label^="수첩"]')`, 15000);
  if (await until(`!!document.querySelector('.bubble.on .bskip')`, 12000)) {
    await c.eval(`document.querySelector('.bubble.on .bskip').click()`);
    await sleep(600);
  }
  await sleep(1500);
  check(!(await has('.ffchip, [aria-label^="테스트"]')), '장면에 시험 단추·빠르게 감기 딱지 없음');
  await snap('02-scene', '첫 아침 (시험 단추 없음)');

  // ── 수첩 네 칸 (친구는 친구 창으로, 2026-11-16) ──
  await openNote();
  const tabs = await c.eval(`[...document.querySelectorAll('.nb-tab')].map(e=>e.textContent.trim())`);
  check(JSON.stringify(tabs) === JSON.stringify(['가계부', '목표', '일기', '도감']), '수첩 칸 넷', tabs.join('|'));
  for (const [i, n] of ['가계부', '목표', '일기', '도감'].entries()) {
    await c.clickText(n, '.nb-tab');
    await sleep(1200);
    const ok = await c.eval(`document.querySelector('.nb-tab[aria-selected=true]')?.textContent.trim()`);
    check(ok === n, `수첩 ${n} 칸이 열린다`);
    await snap(`03-note-${i}`, `수첩 ${n}`);
  }

  // ── 가입 검사 규칙 ──
  await closeNote();
  await openFriends();
  check(await has('.fw-intro'), '친구 창: 가입 전 소개 한 장');
  await c.clickExact('간단 가입');
  await sleep(900);
  check(await has('input[aria-label="아이디"]'), '간단 가입 창');
  check(await goDisabled(), '빈 칸이면 가입 단추 비활성');
  await type('input[aria-label="아이디"]', 'ab');
  await type('input[aria-label="닉네임"]', 'a b');
  await type('input[aria-label="비밀번호"]', '12345678');
  await type('input[aria-label="비밀번호 확인"]', '1234');
  let w = await warns();
  await snap('04-signup-bad', '가입 검사: 잘못 넣은 모습', w.join(' / '));
  check(w.some((x) => x.includes('영문자로 시작하는 4~16자')), '아이디 "ab" → 4~16자 안내', w.join(' | '));
  check(w.some((x) => x.includes('2~10자')), '닉네임 "a b"(공백) → 2~10자 안내');
  check(w.some((x) => x.includes('영문자와 숫자를 모두 넣어 8~64자로')), '비밀번호 숫자만 → 영문과 숫자 안내');
  check(w.some((x) => x.includes('달라요')), '확인 칸 다름 → 안내');
  check(await goDisabled(), '틀린 칸이 있으면 가입 단추 비활성');
  await type('input[aria-label="아이디"]', ID);
  await type('input[aria-label="비밀번호"]', ID);
  await type('input[aria-label="비밀번호 확인"]', ID);
  w = await warns();
  check(w.some((x) => x.includes('아이디와 다르게')), '비밀번호=아이디 → "아이디와 다르게"', w.join(' | '));
  await type('input[aria-label="아이디"]', ID.toUpperCase());
  const lowered = await c.eval(`document.querySelector('input[aria-label="아이디"]').value`);
  check(lowered === ID, '대문자 아이디는 소문자로 다듬어짐', lowered);
  await type('input[aria-label="닉네임"]', '검수원');
  await type('input[aria-label="비밀번호"]', PW);
  await type('input[aria-label="비밀번호 확인"]', PW);
  await until(`!document.querySelector('.ac-go').disabled`, 6000);
  check(!(await goDisabled()), '올바르게 채우면 가입 단추 활성');
  await snap('05-signup-ok', '가입: 올바르게 채움');
  await c.clickExact('가입');
  check(await until(`document.body.innerText.includes('저장했어요')`, 10000), '가입되고 복구 코드 창');
  const code = await c.eval(`document.querySelector('.ac-rec .code')?.innerText.trim()`);
  check(/^[A-Z2-9]{4} [A-Z2-9]{4} [A-Z2-9]{4}$/.test(code ?? ''), '복구 코드 12자', code);
  await snap('06-recovery', '복구 코드 창');
  await c.clickExact('저장했어요');
  await sleep(900);
  if (await c.eval(`document.body.innerText.includes('나중에')`)) await c.clickExact('나중에');
  await sleep(1500);
  const fr = await c.eval(`document.querySelector('.fw')?.innerText`);
  check(/친구 없음/.test(fr ?? ''), '가입 뒤 친구 창: 친구 없음', (fr ?? '').replace(/\n/g, ' / ').slice(0, 100));
  await snap('07-friend-after', '가입 뒤 친구 창');
  await closeFriends();

  // ── 설정 ──
  await openSet();
  const stabs = await c.eval(`[...document.querySelectorAll('.stab')].map(e=>e.textContent.trim())`);
  check(JSON.stringify(stabs) === JSON.stringify(['게임', '소리', '계정', '테스트 도구']), '설정 탭 게임·소리·계정·테스트 도구', stabs.join('|'));
  await c.clickText('테스트 도구', '.stab');
  check(await c.eval(`!!document.querySelector('.set-win a[href^="https://stuck-again-today-test.dhplay.workers.dev/"]')`), '공개 설정에서 분리된 테스트판으로 가는 링크');
  check(!(await has('.set-win .tgrid')), '공개 설정에는 직접 시간을 바꾸는 버튼이 없음');
  await c.clickText('게임', '.stab');
  await snap('08-set-game', '설정 게임 탭');
  await c.clickText('소리', '.stab');
  await sleep(700);
  await snap('09-set-sound', '설정 소리 탭');
  const bgm = () => c.eval(`localStorage.getItem('stuck-again-today:bgm')`);
  const seg = (label, name) =>
    c.eval(`(()=>{const g=document.querySelector('[role=group][aria-label="${label}"]');const b=[...g.querySelectorAll('button')].find(b=>b.textContent.trim()==='${name}');b.click();return [...g.querySelectorAll('button')].map(b=>b.textContent.trim()+':'+(b.getAttribute('aria-pressed')??b.getAttribute('aria-checked')??b.className)).join(',')})()`);
  const s1 = await seg('배경음', '끔');
  await sleep(500);
  check((await bgm()) === 'off', '배경음 끔 → 기억 off', s1);
  await snap('10-bgm-off', '배경음 끔');
  const s2 = await seg('배경음', '켬');
  await sleep(500);
  check((await bgm()) === 'on', '배경음 켬 → 기억 on', s2);
  await c.clickText('계정', '.stab');
  await sleep(700);
  check(await has('.rec.acct'), '계정 탭에 "계정 · 닉네임" 줄과 로그아웃', await c.eval(`document.querySelector('.rec.acct')?.innerText.replace(/\\n/g,' ')`));
  const recordActions = await c.eval(`[...document.querySelectorAll('[role=tabpanel][aria-label="계정"] button')].map(b=>b.textContent.trim())`);
  check(JSON.stringify(recordActions) === JSON.stringify(['로그아웃']), '계정 탭에는 계정 동작만 있다', recordActions.join('|'));
  await snap('11-set-record', '설정 계정 탭');

  // ── 로그아웃 / 다시 로그인 ──
  await c.clickExact('로그아웃');
  await sleep(800);
  check(((await c.eval(`document.querySelector('.set-confirm')?.innerText`)) ?? '').includes('이 기기의 기록은 남아요'), '로그아웃 확인 창');
  await c.eval(`[...document.querySelectorAll('.set-confirm button')].find(b=>b.textContent.trim()==='로그아웃').click()`);
  await sleep(1500);
  check(!(await has('.rec.acct')), '로그아웃 뒤 계정 줄 사라짐');
  check(await c.eval(`document.querySelector('[role=tabpanel][aria-label="계정"]')?.textContent.includes('로그인한 계정 없음')`), '로그아웃 뒤 계정 탭에 빈 상태 표시');
  await closeSet();
  await openFriends();
  check(await has('.fw-intro'), '로그아웃 뒤 친구 창은 소개(가입 전)부터');
  await c.clickExact('이어 하기');
  await sleep(800);
  await type('input[aria-label="아이디"]', ID);
  await type('input[aria-label="비밀번호"]', 'wrongpass1');
  await c.clickExact('로그인');
  await sleep(2500);
  check(((await c.eval(`document.body.innerText`)) ?? '').includes('아이디나 비밀번호가 달라요'), '틀린 비밀번호 안내');
  await type('input[aria-label="비밀번호"]', PW);
  await c.clickExact('로그인');
  await sleep(3500);
  const afterLogin = await c.eval(`document.querySelector('.fw')?.innerText`);
  check(!(await has('input[aria-label="아이디"]')) && (await has('.fw-tabs')), '다시 로그인되어 친구 창으로', (afterLogin ?? '').replace(/\n/g, ' / ').slice(0, 80));
  await snap('12-relogin', '다시 로그인 뒤 친구 창');
  await closeFriends();
  await openSet();
  await c.clickText('계정', '.stab');
  await sleep(600);
  check(await has('.rec.acct'), '다시 로그인하면 계정 줄 돌아옴');
  await c.clickExact('게임');
  await sleep(500);
  await c.clickExact('로비로');
  check(await until(`!!document.querySelector('.lobby-continue')`, 5000), '설정에서 로비로 돌아오면 이어하기가 보인다');
  await snap('12-lobby-return', '설정에서 로비로');
  await c.clickExact('이어하기');
  check(await until(`!!document.querySelector('.hud')`, 5000), '로비에서 저장한 게임을 이어 한다');
  const errs = c.logs.filter((l) => /^(error|EXCEPTION)/.test(l));
  check(errs.length === 0, '화면 오류 없음', errs.slice(0, 3).join(' ; '));

  // ── 결산의 닫기와 화면 확인 주소의 카드 저장 ──
  await c.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await c.goto(`${BASE}#2030-d1-hold-still`, 2500);
  // 2026-11-17부터 세상 계산에 7초쯤 걸린다
  check(await until(`!!document.querySelector('.settle-modal')`, 25000), '20:30 결산이 뜬다 (꼬리표)');
  const settleButtons = await c.eval(`[...document.querySelectorAll('.settle-btns button')].map(b => b.textContent.trim())`);
  check(settleButtons.length === 1 && settleButtons[0] === '닫기', '결산 하단에는 닫기만 보인다');
  await snap('13-settle', '결산');
  await c.goto(`${BASE}#2030-d1-hold-card-still`, 2500);
  check(await until(`!!document.querySelector('.card-pv')`, 25000), '화면 확인 주소에서 카드 미리보기가 뜬다');
  await snap('14-card-preview', '결산 카드 미리보기');
  await c.clickText('이미지 저장', '.pv-modal .btns button');
  let got = [];
  for (let i = 0; i < 30 && !got.length; i++) {
    await sleep(300);
    got = readdirSync(DL).filter((f) => f.endsWith('.png'));
  }
  check(got.length === 1, 'PNG가 내려받아진다', got.join(','));
  if (got[0]) {
    const b = readFileSync(join(DL, got[0]));
    check(b.readUInt32BE(16) === 1080 && b.readUInt32BE(20) === 1350, '1080×1350', `${b.readUInt32BE(16)}×${b.readUInt32BE(20)}`);
  }
  check(!(await has('.ffchip')), '꼬리표 화면에도 시험 딱지 없음(공개 판)');
} catch (e) {
  bad++;
  console.log('멈춤', e);
  await snap('zz-error', '멈춘 자리').catch(() => {});
} finally {
  c.close();
  gallery(items, join(OUT, 'index.html'), '공개 판 마무리 검수');
}
console.log(bad ? `실패 ${bad}` : '모두 통과');
process.exit(bad ? 1 : 0);
