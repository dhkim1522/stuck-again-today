// npm run build:chapters && node tests/chapter-account-copy-check.mjs
// 싱글 게임으로 바꾸며 로비와 엔딩의 랭킹·로그인 진입을 껐다. 이 검사는 그 부재와 서버 요청 0을 확인한다.
// 예전 계정 창 회귀(복구 코드 복사, 로그인 창 다시 열기)는 git 이력에서 되살릴 수 있다. AccountFlow는 1.x 친구 창에 남아 있다.
// BASE 또는 ACCOUNT_COPY_BUILD로 검수 빌드를 지정하고 ACCOUNT_COPY_SHOTS로 캡처를 남긴다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const { BASE, ACCOUNT_COPY_BUILD, ACCOUNT_COPY_SHOTS, CHROME_PORT } = process.env;
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const lobbyButtons = `[...document.querySelectorAll('.lobby-actions button')].map(button => button.textContent.trim())`;

// 게임이 부르는 서버 주소(/api 또는 다른 출처)를 모두 세고 막는다.
function fixture() {
  const requests = window.serverRequests = [];
  const external = url => {
    const target = new URL(url, location.href);
    return target.origin !== location.origin || target.pathname.startsWith('/api');
  };
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!external(url)) return original(input, init);
    requests.push(`fetch ${init?.method ?? 'GET'} ${url}`);
    return Response.error();
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (external(url)) requests.push(`xhr ${method} ${url}`);
    return open.call(this, method, url, ...rest);
  };
  const beacon = navigator.sendBeacon?.bind(navigator);
  if (beacon) navigator.sendBeacon = (url, data) => {
    if (external(url)) { requests.push(`beacon ${url}`); return true; }
    return beacon(url, data);
  };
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

// 예전 판의 완주 기록과 랭킹 증명을 넣어도 로비가 바뀌지 않아야 한다.
async function seedCompletedRecord(page) {
  await page.eval(`new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readwrite');
      const store = tx.objectStore('progress');
      store.put({ runId: 'single-fixture' }, ['completed', 'single-fixture']);
      store.put('example-proof', ['claim-proof', 'single-fixture']);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
    request.onerror = () => reject(request.error);
  })`);
}

// 서버 없이 기기에서 만든 새 판 시장의 시드를 읽는다.
async function currentSeed(page) {
  return page.eval(`new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters');
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction('progress').objectStore('progress').get('current');
      read.onsuccess = () => { db.close(); resolve(read.result?.market?.seed ?? null); };
      read.onerror = () => { db.close(); reject(read.error); };
    };
    request.onerror = () => reject(request.error);
  })`);
}

async function shot(page, name) {
  if (ACCOUNT_COPY_SHOTS) {
    await page.eval('document.fonts.ready.then(() => true)');
    await sleep(200);
    await page.shot(join(ACCOUNT_COPY_SHOTS, `${name}.png`));
  }
}

async function assertNoServerEntry(page, label) {
  assert.equal(await page.eval(`!!${select('.lobby-ranking-button')}`), false, `${label}: 랭킹 버튼이 없다`);
  assert.equal(await page.eval(`!!${select('.ac-modal')}`), false, `${label}: 계정 창이 없다`);
  const text = await page.eval('document.body.innerText');
  assert.doesNotMatch(text, /랭킹|로그인|완주 기록/, `${label}: 랭킹·로그인·완주 기록 문구가 없다`);
}

async function verifySingleLobby(page, base, width, height) {
  await page.send('Storage.clearDataForOrigin', { origin: new URL(base).origin, storageTypes: 'all' });
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await page.goto(base, 100);
  await waitFor(page, `!!${select('.lobby-start')}`, '로비 게임 시작');
  assert.deepEqual(await page.eval(lobbyButtons), ['게임 시작'], `${width}: 새 기기의 로비 버튼`);
  await assertNoServerEntry(page, `${width} 새 로비`);
  await shot(page, `single-lobby-${width}`);

  await seedCompletedRecord(page);
  await page.goto(base, 100);
  await waitFor(page, `!!${select('.lobby-start')}`, '완주 기록 뒤 로비 게임 시작');
  assert.deepEqual(await page.eval(lobbyButtons), ['게임 시작'], `${width}: 완주 기록만 있는 로비 버튼`);
  await assertNoServerEntry(page, `${width} 완주 기록 로비`);
  await shot(page, `single-lobby-records-${width}`);

  await tap(page, '.lobby-start');
  await tap(page, '#player-name');
  await page.send('Input.insertText', { text: '혼자검수' });
  await tap(page, '.lobby-name button[type=submit]');
  await tap(page, '.opening .skip');
  await tap(page, '.character-setup-start');
  await waitFor(page, `!!${select('.hud button[aria-label="메뉴"]')}`, '새 판 HUD');
  await sleep(500);
  assert.deepEqual(await page.eval('window.serverRequests'), [], `${width}: 로비부터 새 판까지 서버 요청 0`);
  const seed = await currentSeed(page);
  assert.match(seed ?? '', /^life-v3:[0-9a-f]{32}:1$/, `${width}: 새 판 시장을 기기 시드로 만든다`);
  console.log(`PASS ${width}x${height} 로비 게임 시작만, 완주 기록에도 같은 로비, 랭킹·로그인 없음, 서버 요청 0`);
  return seed;
}

let server, page;
try {
  if (!BASE) server = await preview({ mode: 'chapters', logLevel: 'error',
    build: { outDir: ACCOUNT_COPY_BUILD ?? 'out/chapters' }, preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  const base = BASE ?? server.resolvedUrls.local[0];
  page = await launch({ port: Number(CHROME_PORT ?? 9561) });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${fixture})()` });

  if (ACCOUNT_COPY_SHOTS) await mkdir(ACCOUNT_COPY_SHOTS, { recursive: true });
  const seeds = [await verifySingleLobby(page, base, 320, 568), await verifySingleLobby(page, base, 390, 844)];
  assert.notEqual(seeds[0], seeds[1], '새 판마다 다른 시드');
  console.log('PASS 새 판마다 다른 기기 시드', seeds.map(seed => seed.split(':')[1].slice(0, 8)).join(' / '));
} finally {
  page?.close();
  await server?.close();
}
