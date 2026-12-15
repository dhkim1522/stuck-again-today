// npm run build:chapters && node tests/chapter-account-copy-check.mjs
// BASE 또는 ACCOUNT_COPY_BUILD로 검수 빌드를 지정하고 ACCOUNT_COPY_SHOTS로 캡처를 남긴다.
// ACCOUNT_ID_REFERENCE=1이면 이전 빌드의 아이디 화면 비교 캡처만 남긴다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const { BASE, ACCOUNT_COPY_BUILD, ACCOUNT_COPY_SHOTS, ACCOUNT_ID_REFERENCE, CHROME_PORT } = process.env;
const idInput = '.ac-form input[aria-label="아이디"]';
const submit = '.ac-form button[type="submit"]';
const resetLink = '.ac-form .ui-text-button';
const sampleCode = 'TEST CODE 2345';
const failure = '복사하지 못했어요. 직접 복사해 주세요.';
const recovery = '.ac-modal[aria-label="복구 코드"]';
const copy = `${recovery} .fr-copy`;
const code = `${recovery} .code`;
const status = `${recovery} [role="status"]`;
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const active = selector => `document.activeElement === ${select(selector)}`;
const buttonText = label => `${select(copy)}?.textContent === ${JSON.stringify(label)}`;

function fixture(sampleCode) {
  const member = { id: 1, nickname: '검수계정', loginId: 'copyfixture', member: true, passkeys: 0 };
  const requests = window.accountRequests = [];
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if (url.pathname === '/api/life-rankings') return Promise.resolve(Response.json({ total: 0, entries: [], me: null }));
    if (url.pathname.startsWith('/api/login-id/')) {
      const loginId = decodeURIComponent(url.pathname.split('/').at(-1));
      requests.push({ path: 'available', loginId });
      return Promise.resolve(Response.json({ available: loginId !== 'takenuser' }));
    }
    const path = url.pathname.slice('/api/'.length);
    if (['/api/signup', '/api/login', '/api/recover'].includes(url.pathname)) {
      const { loginId } = JSON.parse(options.body);
      requests.push({ path, loginId });
      return Promise.resolve(Response.json({
        token: 'account-copy-fixture', me: member, recoveryCode: sampleCode.replaceAll(' ', ''),
      }));
    }
    if (url.pathname === '/api/me') return Promise.resolve(Response.json(member));
    if (url.pathname.startsWith('/api/') || url.origin !== location.origin) return Promise.resolve(Response.error());
    return originalFetch(input, options);
  };
  if (window.PublicKeyCredential) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable = async () => false;

  const probe = window.copyProbe = { writes: [], pending: [], manual: '' };
  probe.setClipboard = supported => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: supported ? {
    writeText(text) {
      probe.writes.push(text);
      return new Promise((resolve, reject) => probe.pending.push({ resolve, reject }));
    },
  } : undefined });
  probe.setClipboard(false);
  document.addEventListener('copy', event => {
    probe.manual = document.getSelection().toString();
    event.preventDefault();
  });
}

async function waitFor(page, expression, description) {
  const deadline = Date.now() + 10_000;
  do {
    const value = await page.eval(expression);
    if (value) return value;
    await sleep(40);
  } while (Date.now() < deadline);
  throw new Error(description);
}

function buttonPoint(selector, text) {
  const element = [...document.querySelectorAll(selector)].find(button => !button.disabled && (!text || button.textContent.trim() === text));
  if (!element?.getClientRects().length) return null;
  element.scrollIntoView({ block: 'nearest' });
  const bounds = element.getBoundingClientRect();
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
  return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

async function tap(page, selector, text) {
  const point = await waitFor(page, `(${buttonPoint})(...${JSON.stringify([selector, text])})`, text ?? selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function press(page, key, code, modifiers = 0) {
  const event = { key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, modifiers, windowsVirtualKeyCode: code };
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : undefined });
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
}

async function signup(page, base, width, height) {
  await page.send('Storage.clearDataForOrigin', { origin: new URL(base).origin, storageTypes: 'all' });
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await page.goto(base, 100);
  const rankingButton = '.lobby-ranking-button';
  const heading = '.life-rank-header h1';
  await tap(page, rankingButton);
  await waitFor(page, active(heading), '랭킹 진입 시 제목 포커스');
  assert.equal(await page.eval(`document.getElementById(${select('.life-ranking')}.getAttribute('aria-labelledby')).textContent`), '자산 랭킹');
  await press(page, 'Escape', 27);
  await waitFor(page, active(rankingButton), '랭킹 뒤로 가기 후 로비 버튼 포커스');
  await tap(page, rankingButton);
  await tap(page, '.life-rank-own button', '로그인');
  await tap(page, '.ac-head [aria-label="닫기"]');
  await waitFor(page, active(heading), '계정 창 닫은 뒤 랭킹 제목 포커스');
  await tap(page, '.life-rank-own button', '로그인');
  await tap(page, '.ac-form button', '간단 가입');
  for (const [label, text] of [['아이디', 'CopyFixture'], ['닉네임', '검수계정'], ['비밀번호', 'fixture123'], ['비밀번호 확인', 'fixture123']]) {
    const field = `.ac-form input[aria-label="${label}"]`;
    await waitFor(page, select(field) + ' !== null', label);
    await page.eval(`${select(field)}.focus()`);
    await page.send('Input.insertText', { text });
  }
  await tap(page, '.ac-form button', '가입');
  await waitFor(page, buttonText('복사'), '가입 후 복구 코드');
  assert.equal(await page.eval(`${select(code)}.textContent`), sampleCode);
  assert.deepEqual(await page.eval('accountRequests'), [
    { path: 'available', loginId: 'copyfixture' },
    { path: 'signup', loginId: 'copyfixture' },
  ]);
}

async function replaceField(page, label, text) {
  const field = `.ac-form input[aria-label="${label}"]`;
  await waitFor(page, select(field) + ' !== null', label);
  await page.eval(`${select(field)}.focus(); ${select(field)}.select()`);
  await page.send('Input.insertText', { text });
}

function idAppearance() {
  const input = document.querySelector('.ac-form input[aria-label="아이디"]');
  const error = document.getElementById(input.getAttribute('aria-describedby'));
  const inputStyle = getComputedStyle(input);
  return {
    message: error?.textContent,
    invalid: input.getAttribute('aria-invalid'),
    autoComplete: input.autocomplete,
    autoCapitalize: input.getAttribute('autocapitalize'),
    spellCheck: input.spellcheck,
    focusShadow: inputStyle.boxShadow,
    backgroundColor: inputStyle.backgroundColor,
    textColor: inputStyle.color,
    fontSize: inputStyle.fontSize,
    height: input.getBoundingClientRect().height,
  };
}

async function verifyId(page, base, width, height, reference) {
  const valid = '  CopyFixture  ';
  const password = 'fixture123';
  const invalid = 'Ab Cd';
  const resetText = '비밀번호를 잊었어요';
  const requests = () => page.eval('accountRequests');
  const onlyIdRequests = path => page.eval(`accountRequests.filter(request => request.path === ${JSON.stringify(path)})`);
  let appearance;
  await page.send('Storage.clearDataForOrigin', { origin: new URL(base).origin, storageTypes: 'all' });
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await page.goto(base, 100);
  await tap(page, '.lobby-ranking-button');
  await tap(page, '.life-rank-own button', '로그인');

  const inspect = async (name, expectedValue = invalid) => {
    await replaceField(page, '아이디', invalid);
    assert.equal(await page.eval(`${select(idInput)}.value`), expectedValue);
    await shot(page, `${width}-${name}`);
    if (reference) return;
    const current = await page.eval(`(${idAppearance})()`);
    assert.equal(current.message, '공백을 빼 주세요');
    assert.equal(current.invalid, 'true');
    assert.equal(current.autoComplete, 'username');
    assert.equal(current.autoCapitalize, 'none');
    assert.equal(current.spellCheck, false);
    assert.notEqual(current.focusShadow, 'none');
    if (appearance) assert.deepEqual(current, appearance, '아이디 칸과 오류·초점 스타일 일치');
    appearance = current;
  };
  const checkBlocked = async () => {
    assert.equal(await page.eval(`${select(submit)}.disabled`), true);
    await page.eval(`${select(idInput)}.focus()`);
    await press(page, 'Enter', 13);
    await page.eval(`${select('.ac-form')}.requestSubmit()`);
    await sleep(300);
    assert.deepEqual(await requests(), [], '제출 및 가입 중복 확인에서 잘못된 아이디를 전송하지 않음');
  };
  const passwordPurpose = () => page.eval(`${select('.ac-form input[type="password"]')}.autocomplete`);

  await inspect('login-id');
  if (!reference) {
    assert.equal(await passwordPurpose(), 'current-password');
    await replaceField(page, '비밀번호', password);
    await checkBlocked();
  }

  await tap(page, resetLink, resetText);
  await inspect('reset-id');
  if (!reference) {
    assert.equal(await passwordPurpose(), 'new-password');
    await replaceField(page, '복구 코드', 'TESTCODE2345');
    await replaceField(page, '비밀번호', password);
    await checkBlocked();
  }
  const back = reference ? '.ac-head [aria-label="뒤로"]' : '.ac-head [aria-label="로그인으로"]';
  if (reference) await tap(page, back);
  else {
    const arrow = await page.eval(`${select(back + ' path')}.getAttribute('d')`);
    const rankBack = await page.eval(`${select('.life-rank-header button path')}.getAttribute('d')`);
    assert.equal(arrow, rankBack, '계정 복구와 랭킹의 뒤로 아이콘 일치');
    await page.eval(`${select(back)}.focus()`);
    await press(page, 'Enter', 13);
    await waitFor(page, `document.activeElement?.textContent.trim() === ${JSON.stringify(resetText)}`, '재설정에서 로그인 버튼으로 초점 복귀');
  }

  await tap(page, resetLink, '간단 가입');
  await inspect('signup-id', reference ? 'abcd' : invalid);
  if (reference) return;
  assert.equal(await passwordPurpose(), 'new-password');
  await replaceField(page, '닉네임', '검수계정');
  await replaceField(page, '비밀번호', password);
  await replaceField(page, '비밀번호 확인', password);
  await checkBlocked();
  const tooLong = 'copyfixture123456789';
  await replaceField(page, '아이디', tooLong);
  assert.equal(await page.eval(`${select(idInput)}.value`), tooLong, '16자를 넘는 입력 원문 유지');
  await checkBlocked();

  await replaceField(page, '아이디', 'TakenUser');
  await waitFor(page, `(${idAppearance})().message === '이미 있는 아이디'`, '가입 중복 검증');
  assert.equal(await page.eval(`${select(submit)}.disabled`), true);
  assert.deepEqual(await requests(), [{ path: 'available', loginId: 'takenuser' }]);

  await tap(page, resetLink, '로그인');
  await tap(page, resetLink, resetText);
  await replaceField(page, '아이디', valid);
  assert.equal(await page.eval(`${select(idInput)}.value`), valid, '복구 아이디 앞뒤 공백과 대문자 원문 유지');
  await replaceField(page, '복구 코드', 'TESTCODE2345');
  await replaceField(page, '비밀번호', password);
  await tap(page, submit, '다시 정하기');
  await waitFor(page, select('.ac-modal[aria-label="로그인"]') + ' !== null', '비밀번호 재설정 성공 후 로그인');
  assert.deepEqual(await onlyIdRequests('recover'), [{ path: 'recover', loginId: valid }]);
  await replaceField(page, '아이디', valid);
  await replaceField(page, '비밀번호', password);
  await tap(page, submit, '로그인');
  await waitFor(page, 'document.querySelector(".ac-modal") === null', '기존 아이디 로그인 성공 후 닫기');
  assert.deepEqual(await onlyIdRequests('login'), [{ path: 'login', loginId: valid }]);
  assert.deepEqual(await onlyIdRequests('available'), [{ path: 'available', loginId: 'takenuser' }]);
  console.log(`통과 · ${width}×${height} · 아이디 원문, 공백 오류, 제출 차단, 가입 중복, 비밀번호 자동 완성 및 계정 뒤로 초점`);
}

async function verifyFailure(page) {
  await waitFor(page, `${select(status)}?.textContent === ${JSON.stringify(failure)}`, '쓰기 실패 읽기 알림');
  assert.equal(await page.eval(`${select(copy)}.textContent`), '복사');
  assert.equal(await page.eval(active(code)), true);
  assert.equal(await page.eval('document.getSelection().toString()'), sampleCode);
  await press(page, 'Tab', 9);
  assert.equal(await page.eval(active(copy)), true);
  await press(page, 'Tab', 9, 8);
  assert.equal(await page.eval(active(code)), true);
  assert.equal(await page.eval('document.getSelection().toString()'), sampleCode);
  await page.eval(`copyProbe.manual = ''`);
  const key = { key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, modifiers: process.platform === 'darwin' ? 4 : 2 };
  await page.send('Input.dispatchKeyEvent', { ...key, type: 'rawKeyDown', commands: ['Copy'] });
  await page.send('Input.dispatchKeyEvent', { ...key, type: 'keyUp' });
  await waitFor(page, `copyProbe.manual === ${JSON.stringify(sampleCode)}`, '선택한 코드 직접 복사');
}

async function shot(page, name) {
  if (ACCOUNT_COPY_SHOTS) {
    await page.eval('document.fonts.ready.then(() => true)');
    await sleep(200);
    await page.shot(join(ACCOUNT_COPY_SHOTS, `${name}.png`));
  }
}

let server, page;
try {
  if (!BASE) server = await preview({ mode: 'chapters', logLevel: 'error',
    build: { outDir: ACCOUNT_COPY_BUILD ?? 'out/chapters' }, preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  const base = BASE ?? server.resolvedUrls.local[0];
  page = await launch({ port: Number(CHROME_PORT ?? 9561) });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${fixture})(${JSON.stringify(sampleCode)})` });

  if (ACCOUNT_COPY_SHOTS) await mkdir(ACCOUNT_COPY_SHOTS, { recursive: true });
  await verifyId(page, base, 320, 568, ACCOUNT_ID_REFERENCE);
  await verifyId(page, base, 390, 844, ACCOUNT_ID_REFERENCE);
  if (!ACCOUNT_ID_REFERENCE) await verifyClipboard(page, base);
} finally {
  page?.close();
  await server?.close();
}

async function verifyClipboard(page, base) {
  await signup(page, base, 320, 568);
  await tap(page, copy);
  await verifyFailure(page);
  assert.deepEqual(await page.eval('copyProbe.writes'), []);
  await shot(page, '320-clipboard-unavailable');
  await sleep(1600);
  assert.equal(await page.eval(`${select(status)}.textContent`), failure, '실패 안내 유지');
  await page.eval('copyProbe.setClipboard(true)');
  await tap(page, copy);
  await tap(page, copy);
  assert.deepEqual(await page.eval('copyProbe.writes'), [sampleCode], '쓰기 진행 중 연속 누름');
  assert.equal(await page.eval(`${select(status)}.textContent`), failure, '재시도 결과를 기다리는 동안 실패 안내 유지');
  await page.eval(`copyProbe.pending.shift().reject(new DOMException('permission denied', 'NotAllowedError'))`);
  await verifyFailure(page);
  await tap(page, copy);
  await page.eval('copyProbe.pending.shift().resolve()');
  await waitFor(page, buttonText('복사됨'), '실패 후 재시도 성공');
  assert.equal(await page.eval(`${select(status)}.textContent`), '복사됨');
  await waitFor(page, buttonText('복사'), '성공 표시 자연 만료');
  console.log('통과 · 320×568 · 미지원, 권한 거절, 직접 복사, 중복 방지, 재시도, 표시 만료');

  await signup(page, base, 390, 844);
  await page.eval('copyProbe.setClipboard(true)');
  await tap(page, copy);
  assert.deepEqual(await page.eval('copyProbe.writes'), [sampleCode]);
  assert.equal(await page.eval(buttonText('복사')), true, '쓰기 성공 전 표시 대기');
  assert.equal(await page.eval(`${select(status)}.textContent`), '');
  await page.eval('copyProbe.pending.shift().resolve()');
  await waitFor(page, buttonText('복사됨'), '정상 쓰기 성공');
  await shot(page, '390-clipboard-success');
  await sleep(850);
  await tap(page, copy);
  await page.eval('copyProbe.pending.shift().resolve()');
  await waitFor(page, buttonText('복사됨'), '연속 복사 성공');
  await sleep(700);
  assert.equal(await page.eval(buttonText('복사됨')), true, '이전 성공의 만료 시각이 새 성공에 영향을 주지 않음');
  await tap(page, copy);
  await tap(page, `${recovery} button`, '저장했어요');
  await waitFor(page, active('.life-rank-header h1'), '저장 확인 뒤 랭킹 제목으로 포커스 복귀');
  await page.eval('copyProbe.pending.shift().resolve()');
  await tap(page, '.life-rank-header [aria-label="뒤로"]');
  await waitFor(page, active('.lobby-ranking-button'), '뒤로 버튼으로 랭킹을 닫고 로비에 복귀');
  assert.equal(await page.eval(`!!${select(recovery)}`), false);
  console.log('통과 · 390×844 · 쓰기 성공 뒤 알림, 연속 성공 시간, 종료 중 쓰기 완료, 랭킹 제목과 로비 초점 복귀');
}
