// npm run prepare:chapter-markets && node tests/chapter-order-conflict-check.mjs
// 같은 로컬 2.0 저장을 연 두 창에서 실제 주문 버튼과 이어하기를 검증한다.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const server = await createServer({
  mode: 'chapters',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0 },
  plugins: [{ name: 'order-conflict-fixture', configureServer(vite) {
    vite.middlewares.use('/order-fixture', (_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Order conflict fixture</title>');
    });
  } }],
});

const exists = selector => `!!document.querySelector(${JSON.stringify(selector)})`;
const buttons = (selector, label) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})].find(el => el.getClientRects().length &&
    !el.disabled && ${label === undefined ? 'true' : `el.textContent.trim() === ${JSON.stringify(label)}`})`;

async function waitFor(page, expression, description) {
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(50);
  }
  throw new Error(`${description} — ${(await page.text()).slice(0, 350)}`);
}

async function tap(page, selector, label) {
  const { x, y } = await waitFor(page, `(() => {
    const el = ${buttons(selector, label)};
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

async function prepareOrder(page, base) {
  await page.goto(base, 100);
  await tap(page, '.lobby-continue', '이어하기');
  await waitFor(page, exists('.sheet'), '이어하기로 장중 진입');
  if (!(await page.eval(exists('.sheet.open')))) await tap(page, '.sheet .peek-row');
  await tap(page, '.sheet.open .tabs button', '발견');
  await tap(page, '.sheet.open button.stock-row');
  await tap(page, '.sheet.open .act.buy');
  await tap(page, '.trade-quantity input');
  await page.send('Input.insertText', { text: '1' });
  await waitFor(page, `!!(${buttons('.trade-order .acts button', '1주 매수')})`, '1주 매수 주문 대기');
  return page.eval(`({
    title: document.querySelector('.trade-order .trade-header .t11b').textContent,
    price: Number(document.querySelector('.trade-price').textContent.replace(/^1주 /, '').replace(/[^0-9]/g, '')),
  })`);
}

const loadProgress = page => page.eval(`(async () =>
  (await (await import('/src/ui/chapterStore.ts')).loadChapter()).progress)()`);
const buyLedger = progress => progress.account.ledger.filter(entry => entry.kind === 'buy');
const orderState = progress => ({
  cash: progress.account.cash, holdings: progress.account.holdings, ledger: progress.account.ledger,
});

let chrome;
try {
  await server.listen();
  const base = server.resolvedUrls.local[0];
  const fixedTime = Date.now();
  chrome = await launch({ width: 390, height: 844, port: Number(process.env.CHROME_PORT ?? 9538) });
  const other = await chrome.newWindow();
  for (const page of [chrome, other]) {
    // 장중 시세와 자동 시각 저장을 고정한다. 두 창은 실제 IndexedDB를 공유한다.
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixedTime}` });
  }

  // 별도 페이지에서 장중 빈 계좌만 준비한다. 주문과 복구는 모두 게임 UI로 진행한다.
  await chrome.goto(new URL('order-fixture', base).href, 100);
  await chrome.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { tick, save } = await import('/src/ui/game.ts');
    const start = await beginChapter('두 창 주문 검수', null, reason => { throw new Error(reason); }, true);
    if (!start.ok) throw new Error(start.reason);
    const { game } = start.session;
    game.clock.game = { day: game.account.startDay, minute: 570 };
    game.clock.real = Date.now();
    tick(game);
    if (!(await save(game))) throw new Error('장중 계좌 준비 실패');
  })()`);
  const original = await loadProgress(chrome);
  assert.deepEqual(original.account.holdings, {});
  assert.equal(buyLedger(original).length, 0);

  const firstOrder = await prepareOrder(chrome, base);
  const secondOrder = await prepareOrder(other, base);
  assert.ok(firstOrder.price > 0);
  assert.deepEqual(firstOrder, secondOrder, '같은 종목의 같은 장중 가격');
  assert.equal(await chrome.eval(exists('.trade-order')), true, '다른 창에서 준비해도 첫 주문 화면 유지');
  assert.deepEqual(orderState(await loadProgress(other)), orderState(original), '주문 확인 전에는 계좌 불변');

  // 주식창을 나중에 연 창이 최신 저장 순번을 갖는다. 두 주문을 실제 화면에서 시작한다.
  await Promise.all([
    tap(other, '.trade-order .acts button', '1주 매수'),
    tap(chrome, '.trade-order .acts button', '1주 매수'),
  ]);
  await waitFor(other, `document.querySelector('.trade-done')?.textContent.includes('1주를 매수했어요')`, '한 창에 1주 매수 완료');
  await waitFor(chrome, `document.querySelector('.chapter-save-status [role="alert"]')?.textContent.includes('더 최근에 저장된 기록')`, '다른 창에 충돌 안내');
  assert.equal(await chrome.eval(exists('.trade-done')), false, '충돌 창은 체결 완료를 표시하지 않음');

  const confirmed = await loadProgress(other);
  const entries = buyLedger(confirmed);
  assert.equal(entries.length, 1, '매수 장부 한 건');
  const [{ stock, qty, price, amount }] = entries;
  assert.equal(qty, 1);
  assert.equal(price, secondOrder.price);
  assert.equal(amount, -price);
  assert.equal(confirmed.account.cash, original.account.cash - price, '주문 대금 한 번만 차감');
  assert.deepEqual(Object.keys(confirmed.account.holdings), [stock]);
  assert.equal(confirmed.account.holdings[stock].qty, 1, '한 종목 1주만 보유');

  await tap(chrome, '.chapter-save-status button', '최신 기록 불러오기');
  await tap(chrome, '.lobby-continue', '이어하기');
  if (!(await chrome.eval(exists('.sheet.open')))) await tap(chrome, '.sheet .peek-row');
  await waitFor(chrome, exists('.sheet.open [aria-label="주식 메뉴"]'), '이어하기로 주식 화면 복구');
  // 투자 목록에서 같은 종목을 다시 열어 보유 수량을 읽는다.
  await tap(chrome, '.sheet.open .tabs button', '발견');
  await tap(chrome, '.sheet.open button.stock-row');
  await waitFor(chrome, `document.querySelector('.stock-hold')?.textContent.includes('1주')`, '종목 화면에서 보유 1주 복구');
  assert.deepEqual(orderState(await loadProgress(chrome)), orderState(confirmed), '이어하기 뒤 보유·현금·장부 유지');
  console.log('PASS 두 창 중 한 주문만 체결, 충돌 안내 및 이어하기 뒤 1주·현금·장부 유지');
} finally {
  chrome?.close();
  await server.close();
}
