// npm run build:chapters && node tests/seeded-life-play.mjs
// SEEDED_BUILD and SEEDED_SHOTS select the build and capture directory.
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { tsImport } from 'tsx/esm/api';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const build = resolve(process.env.SEEDED_BUILD ?? 'out/chapters');
const shots = resolve(process.env.SEEDED_SHOTS ?? 'tests/out/seeded-life-play');
const runSeed = '0123456789abcdef0123456789abcdef';
const ruleset = 'life-cash-annual-v1';
const proof = { ruleset, marketGenerator: 'seeded-v2', runSeed, runId: '72cc2df0-2e2a-4c8c-b3ef-75cb243262a3', token: 'a'.repeat(43) };
const clock = '.hud .clock .crow .t14';
const article = '.event-layer.brk .modal.nw';
const openStock = '.stock-detail .bar .nm .t11b';
const position = id => `[data-news-id="${id}"]`;
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
let app, browser;

async function availablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

function readSlot() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readonly');
      const current = tx.objectStore('progress').get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(current.result); };
    };
  });
}
const slot = `(${readSlot})()`;

async function waitFor(expression, label) {
  const until = Date.now() + 15_000;
  while (Date.now() < until) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(75);
  }
  throw new Error(`${label ?? expression}\n${(await browser.text()).slice(0, 1200)}\n${browser.logs.slice(-5).join('\n')}`);
}

async function tap(selector, label = null) {
  const point = await waitFor(`(() => {
    for (const node of document.querySelectorAll(${JSON.stringify(selector)})) {
      const label = ${JSON.stringify(label)};
      if (node.disabled || !node.getClientRects().length || (label && node.textContent.trim() !== label)) continue;
      node.scrollIntoView({ block: 'nearest' });
      const rect = node.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      if (node.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function start(name) {
  await tap('#player-name');
  await browser.send('Input.insertText', { text: name });
  await tap('.lobby-name [type="submit"]');
  await tap('.opening .skip');
  await tap('.character-setup-start');
  return waitFor(`${slot}.then(saved => saved?.phase === 'playing' && saved.play.name === ${JSON.stringify(name)} && saved)`);
}

async function clockAt(minute) {
  const expected = [Math.floor(minute / 60), minute % 60].map(n => String(n).padStart(2, '0')).join(':');
  await waitFor(`${query(clock)}?.textContent === ${JSON.stringify(expected)}`, expected);
}

async function moveClock(minutes, msPerMinute) {
  await browser.eval(`sessionStorage.seededGameClock = Date.now() + ${minutes * msPerMinute}`);
}

async function readArticle(item, label) {
  await waitFor(`${query(`${article} .hd`)}?.textContent === ${JSON.stringify(item.title)}`, label);
}

async function captureArticle(name) {
  await waitFor(`(async () => {
    const illustration = ${query(article)}?.querySelector('.cut');
    if (!illustration) return false;
    const image = illustration.querySelector('img');
    if (image) {
      await image.decode().catch(() => {});
      const bounds = image.getBoundingClientRect();
      return image.naturalWidth > 0 && bounds.width > 0 && bounds.height > 0;
    }
    const canvas = illustration.querySelector('canvas');
    const context = canvas?.getContext('2d');
    if (!context || canvas.width === 0 || canvas.height === 0) return false;
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels.some((value, index) => index % 4 === 3 && value > 0);
  })()`, '기사 그림 디코딩');
  await browser.eval('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  await browser.shot(resolve(shots, name + '.png'));
}

try {
  const { seededLifeMarketsV2 } = await tsImport('../src/data/lifeMarkets.ts', import.meta.url);
  const { openChapterMarket } = await tsImport('../src/engine/chapterMarket.ts', import.meta.url);
  const { publishedDayNews } = await tsImport('../src/ui/marketNews.ts', import.meta.url);
  const market = seededLifeMarketsV2(runSeed)[0];
  const { world, entryDay } = openChapterMarket(market);
  const articles = publishedDayNews(world, entryDay);
  const item = articles.find(item => item.id === `${market.entryDate}-fixed-${item.template}:rumor`);
  assert.ok(item?.stock && item.headline);
  const stock = world.stocks.find(({ id }) => id === item.stock);

  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build },
    preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  browser = await launch({ width: 390, height: 844, port: await availablePort() });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    Date.now = () => Number(sessionStorage.seededGameClock ?? 1800000000000);
    const normal = fetch.bind(window);
    window.lifeRequests = [];
    window.fetch = (input, options) => {
      const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
      if (path === '/api/life-runs') {
        window.lifeRequests.push(JSON.parse(options.body));
        return Promise.resolve(Response.json(sessionStorage.seededReject ? { ...${JSON.stringify(proof)}, runSeed: 'invalid' }
          : ${JSON.stringify(proof)}, { status: 201 }));
      }
      if (path.startsWith('/api/life-')) return Promise.resolve(new Response(null, { status: 503 }));
      return normal(input, options);
    };
  })()` });
  await browser.goto(app.resolvedUrls.local[0], 200);
  await tap('.lobby-start');
  const first = await start('시장검수');
  assert.deepEqual(first.market, market);
  assert.equal(first.runId, proof.runId);
  assert.equal(first.verification.token, proof.token);
  assert.deepEqual(await browser.eval('lifeRequests'), [{ ruleset, marketGenerator: 'seeded-v2' }]);
  const msPerMinute = first.play.clock.msPerMinute;

  await tap('.daily-work');
  await clockAt(480);
  await moveClock(item.minute - 481, msPerMinute);
  await clockAt(item.minute - 1);
  assert.equal(await browser.eval(`!!${query(article)}`), false);
  await moveClock(1, msPerMinute);
  await readArticle(item, '생성 시장의 첫날 속보');
  await captureArticle('opening-article');
  await tap(`${article} .news-related`);
  await waitFor(`${query(openStock)}?.textContent === ${JSON.stringify(stock.name)}`, '기사의 실제 종목 상세');
  await tap('.stock-detail .act.buy');
  await tap('.trade-quantity input');
  await browser.send('Input.insertText', { text: '1' });
  await tap('.trade-order .acts button', '1주 매수');
  await waitFor(`${query('.trade-done')}?.textContent.includes('1주를 매수했어요')`, '매수 결과');
  await browser.shot(resolve(shots, 'opening-fill.png'));
  const order = await waitFor(`${slot}.then(saved => saved?.account.holdings[${JSON.stringify(stock.id)}]?.qty === 1 && saved)`);
  const [fill] = order.account.ledger.filter(line => line.kind === 'buy');
  assert.ok(fill);
  assert.equal(fill.price, world.price(stock.id, fill));
  assert.equal(fill.stock, stock.id);
  assert.ok(order.play.seen.includes(item.id));
  await tap('.trade-done .acts button', '확인');
  await tap('.sheet.open [aria-label="주식 닫기"]');

  await browser.goto(app.resolvedUrls.local[0], 200);
  await tap('.lobby-continue');
  await clockAt(item.minute);
  assert.deepEqual((await browser.eval(slot)).account, order.account);
  assert.deepEqual((await browser.eval(slot)).market, market);
  await tap('.chapter-phone button.peek-row');
  await tap('.sheet.open .tabs button', '뉴스');
  await tap(position(item.id));
  await readArticle(item, '이어하기 뒤 뉴스 목록의 같은 기사');
  await captureArticle('resumed-article');
  await tap(`${article} .news-actions button`, '닫기');
  assert.ok(await waitFor(`${query(position(item.id))} === document.activeElement`, '뉴스 목록으로 초점 복귀'));

  await browser.goto(app.resolvedUrls.local[0], 200);
  await browser.eval("sessionStorage.seededReject = '1'");
  await tap('.lobby-restart');
  await tap('.set-layer [role="dialog"] button', '새로 시작');
  const other = await start('다른시장');
  assert.match(other.market.seed, /^life-v2:[0-9a-f]{32}:1$/);
  assert.notEqual(other.market.seed, market.seed);
  assert.notEqual(other.runId, proof.runId);
  assert.equal(other.verification, undefined);
  const second = openChapterMarket(other.market);
  assert.ok(world.stocks.some(({ id }) =>
    world.price(id, { day: entryDay, minute: 540 }) !== second.world.price(id, { day: second.entryDay, minute: 540 })));
  console.log('PASS seeded life start, actual opening article and fill, resume and reopen, invalid enrollment fallback', {
    build, shots, article: item.id, stock: stock.id, price: fill.price,
  });
} catch (error) {
  if (browser) await browser.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  browser?.close();
  await app?.close();
}
