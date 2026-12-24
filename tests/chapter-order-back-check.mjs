// npm run prepare:chapter-markets && node tests/chapter-order-back-check.mjs
// 2.0 주식창의 뒤로 가기를 실제 화면에서 확인한다. 종목 화면 → 목록 → 주식창 닫기 순서와,
// 주문 저장이 늦어질 때 뒤로 가기를 눌러도 주문이 한 번만 되고 체결 창이 저절로 닫히지 않는지 본다.
// ORDER_BACK_SHOTS에 폴더를 주면 두 화면 폭의 캡처를 남긴다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkActionHeights } from './lib/ui-layout.mjs';

const shots = process.env.ORDER_BACK_SHOTS;
const server = await createServer({
  mode: 'chapters',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0 },
  plugins: [{ name: 'order-back-fixture', configureServer(vite) {
    vite.middlewares.use('/order-fixture', (_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Order back fixture</title>');
    });
  } }],
});

const exists = selector => `!!document.querySelector(${JSON.stringify(selector)})`;
const visibleButton = (selector, label) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})].find(el => el.getClientRects().length &&
    !el.disabled && ${label === undefined ? 'true' : `el.textContent.trim() === ${JSON.stringify(label)}`})`;

async function waitFor(page, expression, description, ms = 12_000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(50);
  }
  throw new Error(`${description} — ${(await page.text()).slice(0, 350)}`);
}

async function tap(page, selector, label) {
  const { x, y } = await waitFor(page, `(() => {
    const el = ${visibleButton(selector, label)};
    if (!el) return null;
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

const loadProgress = page => page.eval(`(async () =>
  (await (await import('/src/ui/chapterStore.ts')).loadChapter()).progress)()`);
const buys = progress => progress.account.ledger.filter(entry => entry.kind === 'buy');
// 브라우저 뒤로 가기와 같은 경로(popstate)를 탄다.
const back = async page => { await page.eval('history.back()'); await sleep(400); };
const shot = async (page, name) => { if (shots) await page.shot(join(shots, `${name}.png`)); };

async function seed(page, base) {
  await page.goto(new URL('order-fixture', base).href, 100);
  await page.eval(`(async () => {
    await new Promise((done, fail) => {
      const request = indexedDB.deleteDatabase('stuck-again-today-chapters');
      request.onsuccess = done; request.onerror = fail; request.onblocked = () => fail(new Error('저장소 삭제 막힘'));
    });
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { tick, save } = await import('/src/ui/game.ts');
    const start = await beginChapter('뒤로 가기 검수', null, reason => { throw new Error(reason); }, true);
    if (!start.ok) throw new Error(start.reason);
    const { game } = start.session;
    game.clock.game = { day: game.account.startDay, minute: 570 };
    game.clock.real = Date.now();
    tick(game);
    if (!(await save(game))) throw new Error('장중 계좌 준비 실패');
  })()`);
}

async function openStock(page, base) {
  await page.goto(base, 100);
  await tap(page, '.lobby-continue', '이어하기');
  await waitFor(page, exists('.sheet'), '이어하기로 장중 진입');
  if (!(await page.eval(exists('.sheet.open')))) await tap(page, '.sheet .peek-row');
  await tap(page, '.sheet.open .tabs button', '종목');
  await tap(page, '.sheet.open button.stock-row');
  await waitFor(page, exists('.sheet.open .stock-detail'), '종목 화면');
}

let chrome;
try {
  await server.listen();
  const base = server.resolvedUrls.local[0];
  const fixedTime = Date.now();
  if (shots) await mkdir(shots, { recursive: true });
  chrome = await launch({ width: 390, height: 844, port: Number(process.env.CHROME_PORT ?? 9547) });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixedTime}` });

  for (const [width, height] of [[390, 844], [390, 700], [320, 568]]) {
    await chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await seed(chrome, base);
    const original = await loadProgress(chrome);

    // 1. 종목 화면에서 뒤로: 목록 → 주식창 닫기. 게임 페이지를 떠나지 않는다.
    await openStock(chrome, base);
    await shot(chrome, `${width}x${height}-stock`);
    await back(chrome);
    await waitFor(chrome, `!document.querySelector('.sheet.open .stock-detail') && !!document.querySelector('.sheet.open button.stock-row')`,
      `${width}×${height} 종목 화면에서 뒤로 가면 목록`);
    await shot(chrome, `${width}x${height}-stock-back`);
    await back(chrome);
    await waitFor(chrome, `!document.querySelector('.sheet.open') && !!document.querySelector('#stage')`, `${width}×${height} 목록에서 뒤로 가면 주식창 닫힘`);
    assert.equal(await chrome.eval('location.pathname'), new URL(base).pathname, `${width}×${height} 게임 페이지 유지`);

    // 2. 주문 저장을 늦추고 저장 중에 뒤로 가기를 두 번 누른다.
    if (!(await chrome.eval(exists('.sheet.open')))) await tap(chrome, '.sheet .peek-row');
    await tap(chrome, '.sheet.open .tabs button', '종목');
    await tap(chrome, '.sheet.open button.stock-row');
    await tap(chrome, '.sheet.open .act.buy');
    await tap(chrome, '.trade-quantity input');
    await chrome.send('Input.insertText', { text: '1' });
    await waitFor(chrome, `!!(${visibleButton('.trade-order .acts button', '1주 매수')})`, '1주 매수 주문 대기');
    await checkActionHeights(chrome, `${width}×${height} 주문 확정`, '.trade-order .acts button');
    await chrome.eval(`(() => {
      const put = IDBObjectStore.prototype.put;
      let release = false;
      window.orderWrites = 0;
      window.releaseOrderWrite = () => { release = true; };
      IDBObjectStore.prototype.put = function(value, key) {
        const request = put.call(this, value, key);
        if (this.name === 'progress' && key === 'current' && value.account?.ledger?.some(entry => entry.kind === 'buy')) {
          window.orderWrites++;
          // 해제할 때까지 같은 거래를 붙잡아 저장 완료를 늦춘다.
          const holdOpen = () => { if (!release) this.get(key).onsuccess = holdOpen; };
          request.onsuccess = holdOpen;
        }
        return request;
      };
    })()`);
    await tap(chrome, '.trade-order .acts button', '1주 매수');
    await waitFor(chrome, 'window.orderWrites > 0', '주문 저장 시작');
    await back(chrome);
    await back(chrome);
    const during = await chrome.eval(`({
      order: !!document.querySelector('.trade-order'),
      done: !!document.querySelector('.trade-done'),
      writes: window.orderWrites,
    })`);
    await shot(chrome, `${width}x${height}-order-saving-back`);
    assert.ok(during.order && !during.done, `${width}×${height} 저장 중 뒤로 가기는 주문 창을 닫지 않음 ${JSON.stringify(during)}`);
    await chrome.eval('window.releaseOrderWrite()');
    await waitFor(chrome, `document.querySelector('.trade-done')?.textContent.includes('1주를 매수했어요')`, `${width}×${height} 저장이 끝나면 체결 완료`);
    // 체결 창은 저장 중에 누른 뒤로 가기로 저절로 닫히지 않는다.
    await sleep(1500);
    assert.equal(await chrome.eval(exists('.trade-done')), true, `${width}×${height} 체결 창이 저절로 닫히지 않음`);
    await shot(chrome, `${width}x${height}-order-done`);
    await checkActionHeights(chrome, `${width}×${height} 체결 확인`, '.trade-done button');
    const saved = await loadProgress(chrome);
    assert.equal(buys(saved).length, 1, `${width}×${height} 매수 장부 한 건`);
    assert.equal(saved.account.cash, original.account.cash - buys(saved)[0].price, `${width}×${height} 대금 한 번만 차감`);
    assert.equal(await chrome.eval('window.orderWrites'), 1, `${width}×${height} 매수 저장 한 번`);
    // 체결 창에서 뒤로 가면 종목 화면으로 돌아간다.
    await back(chrome);
    await waitFor(chrome, `!document.querySelector('.trade-done') && !!document.querySelector('.sheet.open .stock-detail')`, `${width}×${height} 체결 창에서 뒤로 가면 종목 화면`);
    console.log(`PASS ${width}×${height} 종목 화면 뒤로, 저장 중 뒤로 가기 두 번에도 주문 한 번·체결 창 유지`);
  }
} finally {
  chrome?.close();
  await server.close();
}
