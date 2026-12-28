// npm run prepare:chapter-markets && node tests/chapter-order-drawer-check.mjs
// 정적 2.0 빌드는 BASE와 첫 실행에서 만든 ORDER_FIXTURE를 지정해 같은 경로를 검사한다.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const { BASE, ORDER_FIXTURE, ORDER_SHOTS, CHROME_PORT } = process.env;
const sheet = '.sheet.open';
const order = '.trade-order';
const input = `${order} input`;
const menu = '.hud [aria-label="메뉴"]';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;

async function waitFor(page, expression, description = expression) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(40);
  }
  throw new Error(`${description} — ${(await page.text()).slice(0, 350)}`);
}

async function point(page, selector, label, hitSelector = selector) {
  return waitFor(page, `(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el =>
      el.getClientRects().length && !el.disabled && (!${JSON.stringify(label ?? '')} ||
        el.textContent.trim() === ${JSON.stringify(label ?? '')}));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return (${hitSelector === selector ? 'el.contains(hit)' : `hit?.closest(${JSON.stringify(hitSelector)})`}) ? { x, y } : null;
  })()`, label ?? selector);
}

async function click(page, { x, y }) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

async function touch(page, { x, y }) {
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const tap = async (page, selector, label) => click(page, await point(page, selector, label));
async function capture(page, name) {
  if (!ORDER_SHOTS) return;
  await sleep(330);
  await page.shot(join(ORDER_SHOTS, name));
}

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = value ? store.put(value, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}

const progress = (page, value) => page.eval(`(${progressSlot})(${value ? JSON.stringify(value) : ''})`);
const account = async page => (await progress(page)).account;

// 주식창은 어떤 내용이 들어 있어도 같은 윗선에서 열린다. 화면 키보드가 올라온 주문만 예외다.
const SHEET_TOP = 96;
async function assertSheetTop(page, label) {
  const found = await page.eval(`(() => {
    const sheet = ${select(sheet)};
    const header = sheet.querySelector('.portfolio-header');
    return { top: sheet.offsetTop, bottom: sheet.offsetTop + sheet.offsetHeight - ${select('#stage')}.offsetHeight,
      header: !!header && header.offsetHeight > 0, close: !!sheet.querySelector('[aria-label="주식 닫기"]') };
  })()`);
  assert.deepEqual(found, { top: SHEET_TOP, bottom: 0, header: true, close: true }, `${label}에서도 주식창 자리와 머리줄이 같음`);
}

async function enterStock(page) {
  if (!(await page.eval(exists(sheet)))) await tap(page, '.sheet .peek-row');
  await waitFor(page, `(() => {
    const sheet = ${select(sheet)};
    return sheet && new DOMMatrix(getComputedStyle(sheet).transform).m42 === 0;
  })()`, '주식창 열림');
    await assertSheetTop(page, '목록');
  if (!(await page.eval(exists('.stock-detail')))) {
    await tap(page, `${sheet} .tabs button`, '종목');
    await tap(page, `${sheet} button.stock-row`);
  }
}

async function enterOrder(page, side) {
  await tap(page, `.stock-detail .act.${side}`);
  await waitFor(page, exists(order));
  await assertSheetTop(page, `주문(${side})`);
  assert.equal(await page.eval(`document.querySelectorAll('${order} .acts button').length`), 1);
  assert.equal(await page.eval(`(() => {
    const button = ${select(`${order} .acts button`)};
    const row = button.parentElement;
    const style = getComputedStyle(row);
    const inner = (row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) * row.getBoundingClientRect().width / row.clientWidth;
    return Math.abs(button.getBoundingClientRect().width - inner) < 1;
  })()`), true, '하단 실행 버튼이 좌우 여백 사이를 채움');
}

async function enterQuantity(page) {
  await tap(page, input);
  await page.send('Input.insertText', { text: '1' });
  assert.equal(await page.eval(`${select(input)}.value`), '1');
  await waitFor(page, `!${select(`${order} .acts button`)}.disabled`);
}

async function watchCloseMotion(page, content) {
  await page.eval(`(() => {
    const sheet = ${select('.sheet')};
    const stage = ${select('#stage')};
    const bounds = stage.getBoundingClientRect();
    window.dismissMotion = {
      start: sheet.getBoundingClientRect().top,
      end: bounds.bottom - 116 * bounds.height / stage.offsetHeight,
      frames: [],
      finished: false,
    };
    let settleFrames = 20;
    function sample() {
      window.dismissMotion.frames.push({
        top: sheet.getBoundingClientRect().top,
        hasContent: !!sheet.querySelector(${JSON.stringify(content)}),
        leaving: sheet.classList.contains('phone-leaving'),
      });
      if (!sheet.querySelector('.peek-row') || --settleFrames) requestAnimationFrame(sample);
      else window.dismissMotion.finished = true;
    }
    requestAnimationFrame(sample);
  })()`);
}

async function assertCloseMotion(page) {
  const { frames, start, end } = await waitFor(page, 'window.dismissMotion.finished && window.dismissMotion');
  assert.ok(frames.some(frame => frame.leaving && frame.hasContent && frame.top > start + 4),
    '열린 내용을 담은 시트가 실제로 아래로 이동');
  assert.ok(frames.every((frame, index) => frame.top <= end + 1 && (!index || frame.top + 1 >= frames[index - 1].top)),
    `접힌 자리까지 시트가 위로 튀지 않음: ${frames.map(frame => Math.round(frame.top)).join(', ')}`);
  assert.ok(Math.abs(frames.at(-1).top - end) < 1, '접힌 띠는 옮기기 전 계산한 위치에 머묾');
}

function holdOrderSave() {
  // 실제 저장은 별도의 readwrite 트랜잭션이므로 이 트랜잭션이 끝날 때까지 기다린다.
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', 'readwrite');
      const store = tx.objectStore('progress');
      const repeat = () => {
        store.get('current').onsuccess = () => {
          if (!window.releaseOrderSave) repeat();
          resolve();
        };
      };
      tx.oncomplete = () => db.close();
      repeat();
    };
  });
}

let server, page;
try {
  if (!BASE) {
    server = await createServer({
      mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0 },
      plugins: [{ name: 'order-drawer-fixture', configureServer(vite) {
        vite.middlewares.use('/order-drawer-fixture', (_req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end('<!doctype html><title>Order drawer fixture</title>');
        });
      } }],
    });
    await server.listen();
  }
  const base = BASE ?? server.resolvedUrls.local[0];
  page = await launch({ width: 390, height: 844, port: Number(CHROME_PORT ?? 9469) });
  let fixture;
  if (BASE) {
    assert.ok(ORDER_FIXTURE, 'BASE를 쓰려면 ORDER_FIXTURE를 지정한다.');
    fixture = JSON.parse(await readFile(ORDER_FIXTURE, 'utf8'));
    await page.goto(base, 100);
    await waitFor(page, exists('.lobby-start'));
    await progress(page, fixture);
  } else {
    await page.goto(new URL('order-drawer-fixture', base).href, 100);
    fixture = await page.eval(`(async () => {
      const { beginChapter } = await import('/src/ui/chapterPlay.ts');
      const { tick, save } = await import('/src/ui/game.ts');
      const { loadChapter } = await import('/src/ui/chapterStore.ts');
      const start = await beginChapter('주문창 검수', null, reason => { throw new Error(reason); }, true);
      if (!start.ok) throw new Error(start.reason);
      const { game } = start.session;
      game.clock.game = { day: game.account.startDay, minute: 570 };
      game.clock.real = Date.now();
      tick(game);
      if (!(await save(game))) throw new Error('장중 계좌 준비 실패');
      return (await loadChapter()).progress;
    })()`);
    if (ORDER_FIXTURE) await writeFile(ORDER_FIXTURE, JSON.stringify(fixture));
  }
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixture.play.clock.real}` });
  await page.goto(base, 100);
  await tap(page, '.lobby-continue');
  await enterStock(page);

  await enterOrder(page, 'buy');
  await enterQuantity(page);
  await capture(page, 'buy-390.png');
  await tap(page, `${order} [aria-label="종목 화면으로"]`);
  assert.equal(await page.eval(exists(order)), false, '상단 뒤로가기는 상세로 돌아옴');
  assert.equal(await page.eval(exists(sheet)), true);
  await enterOrder(page, 'buy');
  await enterQuantity(page);
  const menuPoint = await point(page, menu, undefined, '.chapter-phone-shade');
  await watchCloseMotion(page, order);
  await click(page, menuPoint);
  await waitFor(page, exists('.sheet.phone-leaving'));
  await click(page, menuPoint);
  await assertCloseMotion(page);
  assert.equal(await page.eval(exists('[role="dialog"][aria-label="메뉴"]')), false, '닫는 동안 재탭해도 메뉴로 클릭 관통 없음');
  assert.deepEqual(await account(page), fixture.account, '뒤로가기와 바깥 탭에 계좌 유지');

  await enterStock(page);
  await assertSheetTop(page, '종목 상세');
  // 열린 주식창의 알림은 앱 머리 안에 겹친다. 상세에서도 주문에서도 시트를 밀지 않고 같은 자리에서 닫힌다.
  await page.eval(`(() => {
    const alert = document.createElement('div');
    alert.className = 'alert px6';
    alert.id = 'test-alert';
    alert.dataset.placement = 'phone';
    alert.innerHTML = '<span class="ttl-line">검수 알림</span>';
    ${select(sheet)}.append(alert);
  })()`);
  const alertInHeader = `(() => {
    const alert = ${select('#test-alert')}.getBoundingClientRect(), header = ${select(sheet + ' .portfolio-header')}.getBoundingClientRect();
    return alert.top >= header.top && alert.bottom <= header.bottom;
  })()`;
  await assertSheetTop(page, '알림이 있는 상세');
  assert.equal(await page.eval(alertInHeader), true, '상세의 알림이 앱 머리 안에 있음');
  await enterOrder(page, 'buy');
  // 제품의 알림은 늘 시트의 마지막 자식이다(Phone.tsx).
  await page.eval(`${select(sheet)}.append(${select('#test-alert')})`);
  await assertSheetTop(page, '알림이 있는 주문');
  assert.equal(await page.eval(alertInHeader), true, '주문 중 알림도 앱 머리 안에 있음');
  await capture(page, 'alert-390.png');
  await watchCloseMotion(page, order);
  await click(page, menuPoint);
  await assertCloseMotion(page);
  await page.eval(`${select('#test-alert')}?.remove()`);

  await enterStock(page);
  await enterOrder(page, 'buy');
  await enterQuantity(page);
  await page.eval(`(${holdOrderSave})()`);
  try {
    await tap(page, `${order} .acts button`, '1주 매수');
    await waitFor(page, exists(`${order}[aria-busy="true"]`), '실제 체결 저장 대기');
    await click(page, await point(page, menu, undefined, '.chapter-phone-shade'));
    assert.equal(await page.eval(exists(`${sheet} ${order}[aria-busy="true"]`)), true, '저장 대기 중 바깥 탭에 주문창 유지');
    assert.equal(await page.eval(exists('[role="dialog"][aria-label="메뉴"]')), false, '저장 대기 중에도 메뉴로 클릭 관통 없음');
  } finally {
    await page.eval('window.releaseOrderSave = true');
  }
  await waitFor(page, `${select('.trade-done')}?.textContent.includes('1주를 매수했어요')`);
  await assertSheetTop(page, '체결 완료');
  await tap(page, '.trade-done button', '확인');
  await waitFor(page, `!${select('.trade-done')}`, '매수 확인 뒤 종목 상세');

  await page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  await enterOrder(page, 'sell');
  await enterQuantity(page);
  await capture(page, 'sell-320.png');
  await page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 440, deviceScaleFactor: 1, mobile: false });
  await waitFor(page, exists('#stage[data-keyboard-panel="order"] .trade-order'), '수량 포커스에서 키보드가 열린 높이로 축소');
  assert.equal(await page.eval(`document.activeElement === ${select(input)}`), true);
  assert.equal(await page.eval(`!${select(sheet + ' .portfolio-header')} && ${select(sheet)}.offsetTop + ${select(sheet)}.offsetHeight < ${select('#stage')}.offsetHeight`), true, '키보드가 올라온 주문만 앱 머리를 접고 키보드 위에서 끝남');
  await capture(page, 'keyboard-320.png');
  await touch(page, await point(page, '.hud .clock', undefined, '.chapter-phone-shade'));
  await waitFor(page, `!${select(sheet)}`, '축소 화면에서 실제 터치로 접힘');
  assert.equal(await page.eval(exists(order)), false);
  assert.equal(await page.eval(`document.activeElement.tagName`), 'BODY');
  await page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  await enterStock(page);
  await assertSheetTop(page, '키보드를 접은 뒤');
  await enterOrder(page, 'sell');
  await enterQuantity(page);
  await tap(page, `${order} .acts button`, '1주 매도');
  await waitFor(page, `${select('.trade-done')}?.textContent.includes('1주를 매도했어요')`);

  const final = await account(page);
  assert.deepEqual(final.holdings, {}, '1주 매도 후 보유 종목 없음');
  assert.deepEqual(final.ledger.filter(entry => ['buy', 'sell'].includes(entry.kind)).map(({ kind, qty }) => [kind, qty]),
    [['buy', 1], ['sell', 1]], '실행 버튼으로 매수·매도 각 한 번만 저장');

  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await waitFor(page, 'document.documentElement.classList.contains("reduce-motion")');
  await click(page, await point(page, menu, undefined, '.chapter-phone-shade'));
  assert.equal(await page.eval(exists(sheet)), false, '움직임 줄이기에서는 체결 화면을 즉시 접음');
  console.log('PASS 390×844 매수·뒤로·바깥 닫기 모션 및 중복 탭·저장 대기, 320×568 매도·키보드 높이 터치·움직임 줄이기, 저장 장부');
} finally {
  page?.close();
  await server?.close();
}
