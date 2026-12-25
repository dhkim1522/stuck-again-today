// npm run build:chapters && node tests/chapter-settle-close-back-check.mjs
// 접속 전 페이지를 연 다음 게임에 들어가, 저녁 생활 카드를 연 채 20시에 카드 위로 뜬 결산을 닫는다(UI 2, 2026-12-25).
// 결산을 닫아도 게임에 남아 같은 카드로 돌아오고, 카드를 고른 뒤 아무것도 열리지 않았을 때의 뒤로 가기 한 번에야
// 앞 페이지로 가는지 본다.
// SETTLE_BACK_BUILD로 검수할 빌드 폴더를, SETTLE_BACK_SHOTS로 캡처 폴더를 정할 수 있다.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const shots = resolve(process.env.SETTLE_BACK_SHOTS ?? 'out/settle-close-back');
const card = '.event-layer.life [role="dialog"]';
const settlement = '.settle-modal';
const footerClose = `${settlement} .settle-btns button`;
const sleepButton = '.sleep:not(.work)';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;

let source, app, page;
try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null },
    plugins: [{ name: 'settle-back-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>접속 전 페이지</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: process.env.SETTLE_BACK_BUILD ?? 'out/chapters' },
    preview: { host: '127.0.0.1', port: 0 },
    plugins: [{ name: 'settle-back-fixture-origin', configurePreviewServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  page = await launch({ width: 390, height: 844, port: Number(process.env.CHROME_PORT ?? 19661) });

  await settlementAfterLateCard();
  await tap(footerClose, '닫기');
  await backToCard('결산 닫기 단추');
  await stayInGame('결산 닫기 단추');
  await page.shot(resolve(shots, 'after-close-button.png'));
  await leaveWithOneBack();
  console.log('PASS 생활 카드를 연 채 20시에 뜬 결산을 닫기 단추로 닫아도 게임에 남아 카드로 돌아오고, 카드를 고른 뒤 뒤로 가기 한 번에 앞 페이지');

  await settlementAfterLateCard();
  await page.eval('history.back()');
  await backToCard('결산을 뒤로 가기로 닫기');
  await stayInGame('결산을 뒤로 가기로 닫기');
  await leaveWithOneBack();
  console.log('PASS 같은 결산을 뒤로 가기로 닫아도 게임에 남고, 그다음 뒤로 가기 한 번에 앞 페이지');
  assert.deepEqual(page.logs.filter(line => line.startsWith('EXCEPTION:')), []);
} catch (error) {
  if (page) await page.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  page?.close();
  await Promise.all([source?.close(), app?.httpServer.close()]);
}

/** 접속 전 페이지 → 게임. 19:58 저장에서 저녁 카드가 뜨고, 카드를 연 채 20시가 되면 결산이 카드 위에 열린다 */
async function settlementAfterLateCard() {
  const origin = app.resolvedUrls.local[0];
  await page.goto(origin + 'fixture', 50);
  await page.eval(`(${seed})(${progressSlot})`);
  await page.goto(origin, 100);
  await tap('.lobby-continue', '이어하기');
  await waitFor(exists(card), '19:58 저녁 생활 카드');
  await page.eval('window.settleBackSamePage = true');
  await waitFor(`${query('.clock .crow .t14')}?.textContent >= '20:00'`, '카드를 연 채 20시');
  await waitFor(`${exists(settlement)} && ${exists(card)}`, '카드를 연 채 20시 결산');
  await sleep(300);
}

/** 결산을 닫으면 게임 주소에 남은 채 같은 카드로 돌아오고, 카드를 고르면 집 화면 */
async function backToCard(label) {
  await waitFor(`!${query(settlement)} && ${exists(card)}`, `${label} 뒤 카드`);
  assert.equal(await page.eval('location.pathname'), '/', `${label} 뒤 카드에서 게임 주소`);
  await tap(`${card} .ui-action`, '집에 간다');
  await waitFor(`!${query(card)}`, `${label} 뒤 카드 고르기`);
}

async function stayInGame(label) {
  await waitFor(`!${query(settlement)} && ${exists(sleepButton)}`, `${label} 뒤 집 화면`);
  await sleep(600);
  assert.equal(await page.eval('location.pathname'), '/', `${label} 뒤 게임 주소`);
  assert.equal(await page.eval('window.settleBackSamePage === true'), true, `${label} 뒤 같은 게임 문서`);
  assert.equal(await page.eval(exists(sleepButton)), true, `${label} 뒤 잠자기 단추`);
}

async function leaveWithOneBack() {
  await page.eval('history.back()');
  await waitFor(`location.pathname === '/fixture'`, '아무것도 열리지 않았을 때 뒤로 가기는 앞 페이지');
}

async function waitFor(expression, label = expression, timeout = 12_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await page.eval(expression).catch(() => undefined);
    if (result) return result;
    await sleep(40);
  }
  throw new Error(`${label}\n${await page.eval('location.href').catch(() => '')}\n${(await page.text().catch(() => '')).slice(0, 360)}`);
}

async function tap(selector, label) {
  const hit = await waitFor(`(() => {
    for (const element of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (element.disabled || !element.getClientRects().length ||
        (${JSON.stringify(label ?? null)} && element.firstChild?.textContent.trim() !== ${JSON.stringify(label ?? null)})) continue;
      const rect = element.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      if (element.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...hit, button: 'left', clickCount: 1 });
  }
}

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readwrite');
      const operation = value ? tx.objectStore('progress').put(value, 'current') : tx.objectStore('progress').get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(operation.result); };
    };
  });
}

async function seed(writeProgress) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'),
  ]);
  const market = lifeMarkets[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('결산 뒤로 가기 검수', market.entryDate, world);
  const { startDay } = game.account;
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.lifeEventAge = 29;
  game.account.lifeEventDays = chapterDeadline(world.calendar, startDay).day - startDay + 1;
  const original = createChapterProgress('settle-close-back', { market, age: 29, target: 0 }, game.account);
  const at = { day: startDay, minute: 19 * 60 + 58 };
  sync(game.account, world, at);
  // 게임 1분이 실제 1초: 카드가 뜨고 2초 뒤 20시
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1_000 };
  game.lastSeen = { at, total: game.account.cash };
  const fixture = { ...original, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(fixture)) throw new Error('결산 뒤로 가기 저장 검수값 오류');
  await writeProgress(fixture);
}
