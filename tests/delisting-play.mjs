// npm run build:chapters && node tests/delisting-play.mjs
// DELISTING_BUILD, DELISTING_SHOTS, DELISTING_REFERENCE select candidate, captures and an optional v1 reference build.
import assert from 'node:assert/strict';
import { createServer as netServer } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { recoverySlot } from './lib/recovery-fixtures.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const real = 1_800_000_000_000;
const runSeed = '00000000000000000000000000000009';
const endpoint = { host: '127.0.0.1', port: 0, strictPort: true };
const build = resolve(process.env.DELISTING_BUILD ?? 'out/chapters');
const shots = resolve(process.env.DELISTING_SHOTS ?? 'tests/out/delisting-play');
const reference = process.env.DELISTING_REFERENCE;
const article = '.event-layer.brk:not(.out) .modal.nw';
const detail = '.stock-detail';
const order = '.trade-order';
const settle = '.event-layer.settle:not(.out) .settle-modal';
const menu = '.sheet.open .tabs button';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const content = selector => `${select(selector)}?.innerText`;
const slot = value => `(${recoverySlot})(${value ? JSON.stringify(value) : ''})`;
const newsRow = id => `[data-news-id="${id}"]`;
let page, app, source, before, size;

async function availablePort() {
  const server = netServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function fixtureData(seed, now) {
  const [{ seededLifeMarkets, seededLifeMarketsV2 }, { openChapterMarket }, { chapterDelisting },
    { chapterDeadline }, { createChapterProgress, isChapterProgress },
    { buy, CHAPTER_TRADE_RULES, portfolio, sync }, { TIME }, { newGame, playState },
    { sourceDayNews }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/engine/chapterMarket.ts'), import('/src/engine/delisting.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/engine/player.ts'), import('/src/data/time.ts'), import('/src/ui/game.ts'),
    import('/src/ui/marketNews.ts'),
  ]);
  const market = seededLifeMarketsV2(seed)[0];
  const plan = chapterDelisting(market.seed);
  if (plan?.outcome !== 'exit') throw new Error('선택한 판의 첫 장에 상장폐지가 필요합니다.');
  const { stock, warningDay, decisionDay, exitDay } = plan;
  const articles = openChapterMarket(market).world;
  const story = day => sourceDayNews(articles, day).find(item => item.template === 'delisting' && item.stock === stock);
  const warning = story(warningDay);
  const decision = story(decisionDay);
  const exit = story(exitDay);
  if (!warning || !decision || !exit) throw new Error('경고, 확정, 거래 종료 기사가 필요합니다.');

  function fixture(config, at, unseen, heldStock = stock) {
    const { world } = openChapterMarket(config);
    const game = newGame('상장폐지 검수', config.entryDate, world);
    const { account } = game;
    account.lifeEventAge = 29;
    account.lifeEventDays = chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
    account.firstWeekStories = false;
    account.watch = [heldStock];
    const progress = createChapterProgress('delisting-browser', { market: config, age: 29, target: 0 }, account);
    const fill = buy(account, world, { day: account.startDay, minute: TIME.regularOpen + 1 }, heldStock, 2, 'cash', CHAPTER_TRADE_RULES);
    if (!fill.ok) throw new Error('검수용 주식을 마련하지 못함');
    sync(account, world, at);
    game.clock = { game: at, real: now, speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
    game.lastSeen = { at, total: portfolio(account, world, at).total };
    game.seen = [
      ...account.days.map(day => 'settle:' + day.day),
      ...account.cards.flatMap(card => ['card:' + card.key, 'alert:' + card.key]),
      ...sourceDayNews(world, at.day).map(item => item.id).filter(id => id !== unseen),
    ];
    const saved = { ...progress, account, play: playState(game) };
    if (!isChapterProgress(saved)) throw new Error('유효한 검수용 저장이 필요합니다.');
    return saved;
  }

  const warningAt = { day: warningDay, minute: warning.minute - 1 };
  const decisionAt = { day: decisionDay, minute: decision.minute - 1 };
  const finalAt = { day: exitDay, minute: exit.minute - 1 };
  const nextAt = { day: exitDay + 1, minute: TIME.regularOpen + 1 };
  const revivedMarket = seededLifeMarketsV2('00000000000000000000000000000004')[0];
  const revivePlan = chapterDelisting(revivedMarket.seed);
  if (revivePlan?.outcome !== 'revive') throw new Error('검수용 회생 발표가 필요합니다.');
  const revivedWorld = openChapterMarket(revivedMarket).world;
  const revival = sourceDayNews(revivedWorld, revivePlan.decisionDay)
    .find(item => item.template === 'delisting' && item.stock === revivePlan.stock && item.stage === 'market-revive');
  if (!revival) throw new Error('회생 발표 기사 없음');
  return {
    revival, revivedStock: revivedWorld.stocks.find(item => item.id === revivePlan.stock).name,
    revivalFixture: fixture(revivedMarket, { day: revivePlan.decisionDay, minute: revival.minute - 1 }, revival.id, revivePlan.stock),
    market, stock, name: articles.stocks.find(item => item.id === stock).name, warning, decision, exit, finalAt, nextAt,
    warningFixture: fixture(market, warningAt, warning.id),
    decisionFixture: fixture(market, decisionAt, decision.id),
    finalFixture: fixture(market, finalAt, exit.id),
    referenceFixture: fixture(seededLifeMarkets(seed)[0], finalAt),
    sellPrice: articles.price(stock, finalAt),
    nextDate: articles.calendar.dateOf(nextAt.day),
  };
}

async function waitFor(expression, label = expression) {
  for (let i = 0; i < 150; i++) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(100);
  }
  throw Error(`${size} ${label}\n${(await page.text()).slice(0, 2500)}\n${page.logs.slice(-4).join('\n')}`);
}

async function tap(selector, filter) {
  const point = await waitFor(`(() => {
    const filter = ${JSON.stringify(filter)};
    for (const node of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (node.disabled || node.closest('[hidden], [inert]') || !node.getClientRects().length
        || (filter && !node.textContent.trim().includes(filter))) continue;
      node.scrollIntoView({ block: 'nearest' });
      const { left, top, width, height } = node.getBoundingClientRect();
      const x = left + width / 2, y = top + height / 2;
      if (node.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, filter ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function clockAt(minute) {
  const expected = [Math.floor(minute / 60), minute % 60].map(n => String(n).padStart(2, '0')).join(':');
  await waitFor(`${content('.hud .clock .crow .t14')} === ${JSON.stringify(expected)}`, expected);
}

async function resume(url, saved, elapsed = 0) {
  await page.send('Page.navigate', { url });
  await waitFor(`location.href === ${JSON.stringify(url)} && !!${select('.lobby-start, .lobby-continue')}`);
  await page.eval(`sessionStorage.delistingElapsed = ${elapsed}`);
  if (saved) await page.eval(slot(saved));
  await page.eval('window.beforeDelistingReload = true');
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(`!window.beforeDelistingReload && !!${select('.lobby-continue')}`, '이어하기');
  await tap('.lobby-continue');
  const phoneClose = '.chapter-phone.open [aria-label="주식 닫기"]';
  await waitFor(`!!${select('.chapter-phone button.peek-row')} || !!${select(phoneClose)}`, '이어하기 뒤 주식');
  if (await page.eval(`!!${select(phoneClose)}`)) await tap(phoneClose);
}

async function showDetail(name) {
  await tap('.chapter-phone button.peek-row');
  await tap(menu, '내 주식');
  await tap('.mine-list .stock-row', name);
  await waitFor(`${content(`${detail} .nm .t11b`)} === ${JSON.stringify(name)}`);
}

async function readHeadline(item) {
  await waitFor(`${content(`${article} .hd`)} === ${JSON.stringify(item.title)}`, item.title);
}

async function capture(name) {
  await page.eval(`(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img => img.getClientRects().length).map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  })()`);
  await page.shot(resolve(shots, name + '-' + size + '.png'));
}

async function closeArticle() {
  await tap(`${article} .news-actions button`, '닫기');
  await waitFor(`!${select(article)}`, '기사 닫기');
}

async function openSell() {
  await tap(`${detail} .act.sell`, '매도');
  await tap(`${order} .trade-quantity input`);
  await page.send('Input.insertText', { text: '2' });
  await waitFor(`!${select(`${order} .acts button`)}?.disabled && ${content(`${order} .acts button`)} === '2주 매도'`);
}

const noDeadline = `!${content(detail)}.includes('남은 주식 0원')`;
const hasDeadline = `${content(detail)}.includes('20:00 거래 종료 · 남은 주식 0원')`;
const delistingRows = saved => saved.account.ledger.filter(line => line.kind === 'delisting');
const waitUntilSettled = () => waitFor(`!!${select(settle)} || !!${select(article)}`, '20시 기사 또는 결산');
const inspectChart = () => waitFor(`!!${select(`${detail} .stock-chart-canvas`)} && !/NaN|Infinity/.test(${content(detail)})`, '시세 차트');

async function play(url, data) {
  const { name, stock, warning, decision, exit, finalAt, nextAt, market, sellPrice } = data;
  const move = minutes => page.eval(`sessionStorage.delistingElapsed = ${minutes * 1000}`);
  if (before) {
    await resume(before.resolvedUrls.local[0], data.referenceFixture);
    await clockAt(finalAt.minute);
    await showDetail(name);
    assert.ok(await page.eval(noDeadline));
    await capture('reference-last-trade-stock');
    await openSell();
    await capture('reference-sell-order');
    await move(1);
    await clockAt(exit.minute);
    await waitFor(`${select(`${order} .acts button`)}?.disabled`, '기준판 마감 뒤 주문 비활성');
    await capture('reference-order-after-close');
    await tap(`${order} [aria-label="종목 화면으로"]`);
    await waitFor(`!!${select(settle)}`, '기준판 결산');
    await capture('reference-held-settlement');
  }

  await resume(url, data.warningFixture);
  await clockAt(warning.minute - 1);
  await showDetail(name);
  assert.ok(await page.eval(noDeadline));
  await move(1);
  await readHeadline(warning);
  assert.doesNotMatch(await page.text(), /최종 거래일|남은 주식 0원/);
  await capture('warning-news');
  await tap(`${article} .news-related`);
  await waitFor(`!${select(article)} && ${noDeadline}`, '경고 기사로 연 종목 상세에는 확정 시한이 없음');

  await resume(url, data.decisionFixture);
  await clockAt(decision.minute - 1);
  await showDetail(name);
  assert.ok(await page.eval(noDeadline));
  await move(1);
  await readHeadline(decision);
  await capture('decision-news');
  await tap(`${article} .news-related`);
  await waitFor(`!${select(article)} && ${hasDeadline}`, '확정 이후 시한');
  await checkLayout(page, '상장폐지 확정 종목 상세', { root: detail, targets: ['.stock-chart-detail-price .after'],
    touch: ['.act.sell', '.act.buy'], scroll: ['.stock-detail-scroll'] });
  await capture('decision-stock');

  await resume(url, data.finalFixture);
  await clockAt(finalAt.minute);
  await showDetail(name);
  await waitFor(hasDeadline);
  await capture('last-trade-stock');
  await openSell();
  await capture('sell-order');
  await tap(`${order} .acts button`, '2주 매도');
  await waitFor(`${content('.trade-done')}?.includes('2주를 매도했어요')`, '최종 거래일 장중 체결');
  const sold = await waitFor(`${slot()}.then(saved => saved?.account.ledger.some(line => line.kind === 'sell' && line.stock === ${JSON.stringify(stock)}) && saved)`);
  assert.equal(sold.account.ledger.find(line => line.kind === 'sell' && line.stock === stock).price, sellPrice);
  assert.equal(sold.account.holdings[stock], undefined);
  await tap('.trade-done .acts button', '확인');
  await move(1);
  await waitUntilSettled();
  if (await page.eval(`!!${select(article)}`)) await closeArticle();
  await waitFor(`!!${select(settle)}`, '매도한 판의 결산');
  assert.equal(await page.eval(`!!${select(settle + ' [aria-label="상장폐지 정산"]')}`), false);
  assert.equal(delistingRows(await page.eval(slot())).length, 0);
  await capture('sold-settlement');

  await resume(url, data.finalFixture);
  await showDetail(name);
  await openSell();
  await move(1);
  await clockAt(exit.minute);
  await waitFor(`${select(`${order} .acts button`)}?.disabled && ${content(order)}.includes('상장폐지로 거래가 종료됐어요.')`, '마감에 열린 주문은 거래 종료 안내와 함께 비활성');
  if (await page.eval(`!!${select(article)}`)) await closeArticle();
  await capture('order-after-close');
  await tap(`${order} [aria-label="종목 화면으로"]`);
  const section = settle + ' [aria-label="상장폐지 정산"]';
  await waitFor(`${content(section)}?.includes('2주')`, '보유한 판의 결산');
  const held = await waitFor(`${slot()}.then(saved => saved?.account.ledger.some(line => line.kind === 'delisting') && saved)`);
  const costBasis = data.finalFixture.account.holdings[stock].avg * 2;
  assert.deepEqual(delistingRows(held), [{ day: finalAt.day, minute: exit.minute, kind: 'delisting', amount: 0, stock, qty: 2, price: 0, pnl: -costBasis }]);
  assert.equal(held.account.holdings[stock], undefined);
  assert.equal(held.account.cash, data.finalFixture.account.cash);
  assert.ok((await page.eval(content(section))).includes((-costBasis).toLocaleString('ko-KR')));
  assert.ok((await page.eval(content(section))).includes(name));
  await capture('held-settlement');
  await tap(`${settle} [aria-label="결산 닫기"]`);

  // Keep the persisted account as written by the game and move the fixture clock to the next session.
  const afterClose = await waitFor(`${slot()}.then(saved => saved?.play.seen.includes('settle:${finalAt.day}') && saved)`, '결산을 읽은 저장');
  const nextFixture = structuredClone(afterClose);
  nextFixture.play.clock = { ...afterClose.play.clock, game: nextAt, real };
  nextFixture.play.lastSeen = { ...afterClose.play.lastSeen, at: nextAt };
  await resume(url, nextFixture);
  await clockAt(nextAt.minute);
  await tap('.chapter-phone button.peek-row');
  await tap(menu, '내 주식');
  assert.equal(await page.eval(`${content('.mine-list')}.includes(${JSON.stringify(name)})`), false);
  await tap('.mine-list-controls button', '관심 1');
  const watched = await page.eval(content('.mine-list .stock-row'));
  assert.ok(watched.includes(name) && watched.includes('거래 종료') && watched.includes('0원'));
  await capture('watch-after-close');
  await tap('.mine-list .stock-row', name);
  await inspectChart();
  assert.equal(await page.eval(`${select(detail + ' .stock-chart-canvas')}?.dataset.lastMinute`), String(exit.minute));
  assert.equal(await page.eval(`${content(detail + ' .acts button')} === '거래 종료' && ${select(detail + ' .acts button')}?.disabled`), true);
  await capture('stock-after-close');
  await tap(`${detail} [aria-label="종목 목록으로"]`);
  await tap(menu, '종목');
  await tap('.discover-list input');
  await page.send('Input.insertText', { text: name });
  await waitFor(`${content('.discover-list')}?.includes('검색 결과 없음')`, '폐지 종목은 종목 검색에서 제외');
  await tap(menu, '뉴스');
  await tap(newsRow(exit.id));
  await readHeadline(exit);
  await capture('reopened-exit-news');
  await closeArticle();
  await waitFor(`document.activeElement === ${select(newsRow(exit.id))}`, '기사 닫은 뒤 뉴스 행에 초점 복귀');
  await tap(newsRow(decision.id));
  await readHeadline(decision);
  await tap(`${article} .news-related`);
  await inspectChart();
  assert.equal(await page.eval(`${content(detail + ' .acts button')} === '거래 종료'`), true);
  await tap(`${detail} [aria-label="뉴스 목록으로"]`);
  await waitFor(`document.activeElement === ${select(newsRow(decision.id))}`, '관련 종목에서 결정 기사 행으로 초점 복귀');
  const resumed = await page.eval(slot());
  assert.deepEqual(delistingRows(resumed), delistingRows(held));
  assert.deepEqual(resumed.market, market);

  await resume(url, data.revivalFixture);
  await showDetail(data.revivedStock);
  await move(1);
  await readHeadline(data.revival);
  await capture('revival-news');
  await tap(`${article} .news-related`);
  await waitFor(`!${select(article)} && ${noDeadline} && !${select(detail + ' .act.sell')}?.disabled`, '회생 판은 거래 가능');
  assert.deepEqual(delistingRows(await page.eval(slot())), []);
  assert.deepEqual(page.logs.filter(line => line.startsWith('EXCEPTION:')), []);
  console.log('PASS', size, stock, 'warning, decision, 19:59 sell, 20:00 loss and open order, watch, discover and restored news', { sellPrice, costBasis });
}

try {
  source = await createServer({ mode: 'chapters', logLevel: 'error', server: endpoint });
  await source.listen();
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint });
  if (reference) before = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: resolve(reference) }, preview: endpoint });
  page = await launch({ port: await availablePort() });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${real} + Number(sessionStorage.delistingElapsed ?? 0)` });
  await page.goto(source.resolvedUrls.local[0], 400);
  const data = await page.eval(`(${fixtureData})(${JSON.stringify(runSeed)}, ${real})`);
  await source.close();
  source = undefined;
  for (const [width, height] of [[320, 568], [390, 844]]) {
    size = width;
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await play(app.resolvedUrls.local[0], data);
  }
  console.log({ build, reference, shots });
} catch (error) {
  await page?.shot(resolve(shots, 'failure-' + size + '.png')).catch(() => {});
  throw error;
} finally {
  page?.close();
  await Promise.all([source?.close(), app?.close(), before?.close()]);
}
