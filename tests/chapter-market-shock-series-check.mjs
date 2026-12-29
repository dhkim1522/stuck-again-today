// npm run build:chapters && node tests/chapter-market-shock-series-check.mjs
// NEWS_SITE targets a deployed 2.0 build. NEWS_BUILD and NEWS_SHOTS override local paths.
// NEWS_QUICK=1 covers currency swap and the full holiday route. "midchapter" checks the three late-age additions.
// A series id selects just that series. NEWS_QUICK=late checks just the five rescheduled articles.
// NEWS_MARKET=public opens previous-market fixtures. NEWS_NEW_MARKET=public checks a pre-update build.
// NEWS_PREVIOUS_SERIES=1 replays the July closure in a save made before the schedule changed.
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const build = resolve(process.env.NEWS_BUILD ?? 'out/chapters');
const shots = resolve(process.env.NEWS_SHOTS ?? 'tests/out/market-shock-series');
const site = process.env.NEWS_SITE ? new URL(process.env.NEWS_SITE).href : null;
const previousSeries = process.env.NEWS_PREVIOUS_SERIES === '1';
const fixtureMarket = process.env.NEWS_MARKET ?? (previousSeries ? 'public' : 'recovery');
const newGameMarket = process.env.NEWS_NEW_MARKET ?? 'recovery';
const quick = previousSeries ? 'emergency-market-reopen' : process.env.NEWS_QUICK;
const endpoint = { host: '127.0.0.1', port: 0 };
const initialReal = 1_800_000_000_000;
const clockKey = 'market-shock-series-check-time';
const news = '.news-feed:not([hidden])';
const discovery = '.discover-list:not([hidden])';
const detail = '.stock-detail';
const chart = '.stock-chart-canvas';
const article = '.modal.nw';
const database = 'stuck-again-today-chapters';
const marketClosure = 'emergency-market-reopen';
const closureAnchor = previousSeries ? '2064-07-07' : '2064-08-27';
const closedDate = previousSeries ? '2064-07-08' : '2064-08-28';
const reopenedDate = previousSeries ? '2064-07-09' : '2064-08-29';
const koreanDate = date => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;

const fundingEvent = {
  id: 'funding-cost', chapter: 1, anchor: '2026-04-15', sector: '금융', stages: [
    { offset: 0, at: 635, title: '외화 조달 비용 상승, 금융주 동반 하락', art: 'marketBoard', stocks: { 든든금융: -1, 금고저축은행: -1 } },
    { offset: 2, at: 665, title: '든든금융 차환 성공, 금고저축은행 지연', art: 'marketBoard', stocks: { 든든금융: 1, 금고저축은행: -1 } },
  ],
};
const heatwaveEvent = {
  id: 'heatwave-cold-delivery', chapter: 2, anchor: '2032-06-02', sector: '식품·유통', stages: [
    { offset: 0, at: 630, title: '이른 폭염에 냉동식품 주문 급증', art: 'robotFleet', stocks: { 새벽배송: 1, 은빈제과: 1 } },
    { offset: 2, at: 790, title: '폭염 특수, 엇갈린 비용', art: 'earningsDesk', stocks: { 새벽배송: -1, 은빈제과: 1 } },
  ],
};
const midchapterEvents = [
  { id: 'ad-budget-shift', chapter: 3, anchor: '2042-06-09', resultDate: '2042-06-11', sector: '플랫폼', stages: [
    { offset: 0, at: 680, title: '앱 간 광고 추적 제한…검색 광고는 유지', art: 'appScreen', stocks: { 짤방SNS: -1, 온누리포털: 1 } },
    { offset: 2, at: 850, title: '광고비 검색으로 이동…짤방 계약 일부 유지', art: 'appScreen', stocks: { 짤방SNS: 1, 온누리포털: 1 } },
  ], choices: [
    { id: 'jjal-sns', name: '짤방SNS' },
    { id: 'onnuri-portal', name: '온누리포털' },
  ] },
  { id: 'clinical-safety-review', chapter: 4, anchor: '2052-06-03', resultDate: '2052-06-06', subject: '새싹바이오', stages: [
    { offset: 0, at: 640, title: '새싹바이오, 항암 후보 효능 공개', art: 'drugVial', stocks: { 새싹바이오: 1 } },
    { offset: 3, at: 770, title: '새싹바이오, 안전성 자료 추가 요청', art: 'drugSetback', stocks: { 새싹바이오: -1 } },
  ], choices: [{ id: 'saessak-bio', name: '새싹바이오', direction: -1 }] },
  { id: 'grocery-coupon-pilot', chapter: 5, anchor: '2064-06-05', resultDate: '2064-06-09', sector: '식품·유통', stages: [
    { offset: 0, at: 610, title: '장보기 쿠폰 시범안 발표…가맹 기준 예고', art: 'govBrief', stocks: { 큰마트: 1, 편의점24: 1 } },
    { offset: 2, at: 820, title: '장보기 쿠폰 사용처 공개…큰마트 제외', art: 'govBrief', stocks: { 큰마트: -1, 편의점24: 1 } },
  ], choices: [
    { id: 'keun-mart', name: '큰마트', direction: -1 },
    { id: 'pyeonuijeom-24', name: '편의점24', direction: 1 },
  ] },
];
const publicInvestmentEvents = [{
  ...heatwaveEvent, resultDate: '2032-06-04', choices: [
    { id: 'saebyeok-delivery', name: '새벽배송', direction: -1 },
    { id: 'dalkom-confect', name: '은빈제과', direction: 1 },
  ],
}, ...midchapterEvents];
const recoverySchedule = {
  'currency-swap': { resultDate: '2026-10-28', resultOffset: 72 },
  'battery-orders': { resultDate: '2032-11-02', resultOffset: 51 },
  'export-permits': { anchor: '2042-10-27', resultDate: '2042-10-27' },
  'clinical-safety-review': { resultDate: '2052-10-29', resultOffset: 106 },
  'grocery-coupon-pilot': { resultDate: '2064-10-30', resultOffset: 104 },
};
const events = [
  fundingEvent,
  ...publicInvestmentEvents,
  { id: 'currency-swap', chapter: 1, anchor: '2026-07-13', resultDate: '2026-07-16', stages: [
    { offset: 0, at: 680, title: '통화스와프 전격 발표', art: 'govBrief', stocks: { 동현증권: 1, 제비항공: 1, 미래칩스: 0 } },
    { offset: 1, at: 640, title: '은행·증권 외화 조달 숨통', art: 'marketBoard', stocks: { 동현증권: 1, 제비항공: -1 } },
    { offset: 3, at: 665, title: '원화 강세에 업종별 희비', art: 'marketBoard', stocks: { 제비항공: 1, 면세왕국: 1, 미래칩스: -1 } },
  ] },
  { id: 'credit-crunch', chapter: 2, anchor: '2032-03-08', stages: [
    { offset: 4, at: 790, title: '비상장 금융사 파산', art: 'earningsMiss', stocks: { 금고저축은행: -1, 든든금융: -1 } },
  ] },
  { id: 'battery-orders', chapter: 2, anchor: '2032-08-23', sector: '2차전지·자동차', stages: [
    { offset: 2, at: 690, title: '번개배터리 양산 승인', art: 'torchCell', stocks: { 번개배터리: 1 }, subject: '번개배터리' },
    { offset: 5, at: 620, title: '완성차 업체, 공급 발주 확정', art: 'flagSite', stocks: { 번개배터리: 1, 양극소재: 1 } },
  ] },
  { id: 'travel-reopening', chapter: 3, anchor: '2042-03-04', stages: [
    { offset: 2, at: 705, title: '이동 제한 조치 발표', art: 'govBrief', stocks: { 제비항공: -1, 진단키트나라: 1 } },
    { offset: 10, at: 680, title: '여행·공연 예약 다시 늘어', art: 'vacationCalendar', stocks: { 제비항공: 1, 진단키트나라: -1 } },
  ] },
  { id: 'export-permits', chapter: 3, anchor: '2042-09-02', stages: [
    { offset: 0, at: 670, title: '수출 허가 전격 재개', art: 'memoryShipment', stocks: { 미래칩스: 1, 힘찬자동차: 1 } },
  ] },
  { id: 'oil-supply-shock', chapter: 4, anchor: '2052-03-05', stages: [
    { offset: 2, at: 685, title: '기상 악화로 원유 터미널 중단', art: 'oilSign', stocks: { 큰바다정유: 1, 푸른하늘항공: -1 } },
    { offset: 5, at: 780, title: '비축유 방출 발표', art: 'govBrief', stocks: { 큰바다정유: -1, 푸른하늘항공: 1 } },
  ] },
  { id: 'index-inclusion', chapter: 4, anchor: '2052-08-26', stages: [
    { offset: 2, at: 850, title: '지수 첫 편입 진행', art: 'marketBoard', stocks: { 우주전자: 1, 구름저장소: 1 } },
    { offset: 5, at: 850, title: '지수 최종 편입 진행', art: 'marketBoard', stocks: { 우주전자: 1, 구름저장소: 1 } },
  ] },
  { id: 'fund-liquidation', chapter: 5, anchor: '2064-03-06', stages: [
    { offset: 0, at: 675, title: '대형 투자자 긴급 매도 공시', art: 'filingScreen', stocks: { 한빛반도체: -1, 으뜸은행: -1 } },
    { offset: 2, at: 630, title: '긴급 매도 종료 확인', art: 'marketBoard', stocks: { 한빛반도체: 1, 으뜸은행: 1 } },
  ] },
].map(event => {
  const revised = recoverySchedule[event.id];
  if (fixtureMarket !== 'recovery' || !revised) return event;
  const { resultOffset, ...dates } = revised;
  return {
    ...event, ...dates,
    stages: event.stages.map((stage, index) => index === event.stages.length - 1
      ? { ...stage, offset: resultOffset ?? stage.offset, date: revised.resultDate }
      : stage),
    // The article still moves its first bar in the expected direction. Months of other trades and news can affect holdings.
    ...(event.choices && resultOffset > 70 && { choices: event.choices.map(({ id, name }) => ({ id, name })) }),
  };
});
const investmentEvents = events.filter(event => event.choices);
const closureNotice = { title: '광역 침수로 내일 임시 휴장', art: 'govBrief' };
const recovery = { title: '휴장 중 복구 작업 이어져', art: marketClosure, alt: /배수구.*상점/ };
const reopening = { title: '오늘 거래 재개', art: marketClosure, alt: /배수구.*상점/ };
const selected = id => !quick || quick === id ||
  quick === '1' && ['currency-swap', marketClosure].includes(id) ||
  quick === 'midchapter' && midchapterEvents.some(event => event.id === id) ||
  quick === 'late' && Object.hasOwn(recoverySchedule, id);

let source, app, browser, fixture, local, url;
let real = initialReal;
let step = '실행 준비';

try {
  assert.ok(['public', 'recovery'].includes(fixtureMarket) && ['public', 'recovery'].includes(newGameMarket),
    'NEWS_MARKET 및 NEWS_NEW_MARKET은 public 또는 recovery');
  assert.ok(!previousSeries || fixtureMarket === 'public', '7월 임시 휴장은 이전 시장 fixture에서만 확인');
  assert.ok(!quick || ['1', 'midchapter', 'late'].includes(quick) || [...events.map(event => event.id), marketClosure].includes(quick),
    `알 수 없는 NEWS_QUICK 값 ${quick}`);
  if (!site) await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-market-shock-series-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: site ? 'public' : build }, preview: endpoint,
    plugins: [{ name: 'market-shock-fixture', configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url === '/fixture') {
          response.setHeader('Content-Type', 'text/html');
          response.end('<!doctype html><title>Market shock fixture</title>');
        } else if (/^\/(?:src\/|node_modules\/|@)/.test(request.url)) {
          source.middlewares(request, response, next);
        } else next();
      });
    } }],
  });
  local = app.resolvedUrls.local[0];
  url = site ?? local;
  browser = await launch({ width: 390, height: 844, port: await browserPort() });
  fixture = await browser.newWindow();
  await fixture.goto(local + 'fixture', 150);
  await browser.send('Page.bringToFront');
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `const liveFetch = window.fetch.bind(window);
      window.fetch = (request, ...options) => {
        const target = new URL(typeof request === 'string' || request instanceof URL ? request : request.url, location.href);
        return target.pathname.startsWith('/api/life-')
          ? Promise.resolve(new Response('{}', { status: 503 }))
          : liveFetch(request, ...options);
      };
      Date.now = () => Number(sessionStorage.getItem(${JSON.stringify(clockKey)}) ?? ${initialReal});`,
  });
  await resize(390);

  if (!quick || ['1', 'midchapter', fundingEvent.id, ...investmentEvents.map(event => event.id)].includes(quick)) await checkNewGame();
  for (const event of events.filter(({ id }) => selected(id))) {
    const stages = quick === 'late' ? event.stages.slice(-1) : event.stages;
    for (const stage of stages) await checkSession(event, stage);
  }
  if (selected(fundingEvent.id)) await checkFundingDecisions();
  if (quick !== 'late') {
    for (const event of investmentEvents.filter(({ id }) => selected(id))) await checkInvestmentDecisions(event);
    if (selected('currency-swap')) await checkSwapDecision();
  }
  if (selected(marketClosure)) await checkClosure();
  console.log(`시장 급등·급락 출시 빌드 브라우저 검사 통과 (${url})`);
} catch (error) {
  if (browser) await browser.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw new Error(step, { cause: error });
} finally {
  browser?.close();
  await app?.close();
  await source?.close();
}

async function checkNewGame() {
  step = '새 게스트 게임과 최초 출근';
  const expectedExport = newGameMarket === 'recovery' ? 'recoveryLifeMarkets' : 'lifeMarkets';
  const expected = await fixture.eval(`import('/src/data/lifeMarkets.ts').then(module => module.${expectedExport}[0])`);
  await browser.goto(url, 250);
  await press('.lobby-start');
  await press('#player-name');
  await browser.send('Input.insertText', { text: '시장검수' });
  await press('.lobby-name [type=submit]');
  await press('.opening .skip');
  await press('.character-setup-start');
  await clock(420, '1월 12일');
  await press('button.daily-work');
  await clock(480, '1월 12일');
  const progress = await stored();
  assert.equal(progress.age, 29);
  // 새 게임은 life-v3 시장으로 시작한다. 아래 기사 검사는 이어 하던 판(life-v1)의 저장으로 본다.
  const { seed, dataVersion, ...dates } = progress.market;
  assert.match(seed, /^life-v3:/, '새 게스트의 시장 시드');
  assert.match(dataVersion, /^life-v3-/, '새 게스트의 시장 자료');
  assert.deepEqual(dates, { startDate: expected.startDate, entryDate: expected.entryDate }, '새 게스트의 시작 날짜');
  assert.deepEqual(orders(progress), []);
  await shotBoth('new-game-first-office');
  console.log(`29세 새 게스트 최초 출근 · ${progress.market.dataVersion}`);
}

async function checkSession(event, stage) {
  step = `${event.id} · ${stage.title}`;
  const state = await start({ id: event.id, chapter: event.chapter, anchor: event.anchor, offset: stage.offset, minute: stage.at });
  await openNews();
  assert.equal(await browser.eval(`(${findNews})(${JSON.stringify(stage.title)})?.date`), undefined, '첫 공개 분봉 전에는 기사가 없다');
  await advanceMinutes(1);
  await clock(stage.at + 1);

  // The timed announcement can appear as a breaking-news dialog before the player enters the feed.
  await dismissArticle(stage.title);
  await readFeedArticle(stage, stage.date ?? state.date);
  if (quick === 'late' || [fundingEvent.id, 'currency-swap', ...investmentEvents.map(({ id }) => id)].includes(event.id)) await shotBoth(`${event.id}-${stage.offset}-article`);
  const destination = stage.subject ? stage : event;
  const quotes = await relatedQuotes(stage.stocks, stage.at + 1, destination);
  if (destination.subject) {
    await shotBoth(`${event.id}-${stage.offset}-company-destination`);
    await press(`${detail} [aria-label="뉴스 목록으로"]`);
    await present(news);
  }
  if (event === fundingEvent && stage.offset) {
    await shotBoth('funding-cost-sector-destination');
    await press(`${discovery} .sectors button`, '반도체·AI');
    await checkSector('반도체·AI');
    await press(`${discovery} .sectors button`, '모든 업종');
    assert.equal(await present(`${discovery} .sectors [aria-pressed="true"]`), '모든 업종');
    const labels = await browser.eval(`[...document.querySelectorAll('${discovery} .stock-row .nm .sub')].map(el => el.textContent)`);
    for (const sector of ['반도체·AI', '금융']) assert.ok(labels.some(label => label.startsWith(sector)), `모든 업종에 ${sector} 표시`);
  }
  if (event.id === 'currency-swap' && stage.offset === 0) {
    assert.ok(quotes.동현증권 > quotes.미래칩스 && quotes.제비항공 > quotes.미래칩스, '금융·여행 반응이 수출 종목보다 크다');
    assert.ok(quotes.동현증권 >= .10 && quotes.제비항공 >= .10, '첫 기사에서 금융·항공이 두 자릿수로 오른다');
    await openStock('제비항공');
    await shotBoth('currency-swap-airline');
  }
  if (event.id === 'credit-crunch') assert.ok(quotes.금고저축은행 < quotes.든든금융, '저축은행 낙폭이 금융지주보다 크다');
  console.log(`${state.age}세 ${state.date} ${timeText(stage.at + 1)} ${stage.title} · ${moves(quotes)}`);
}

async function checkFundingDecisions() {
  const [cost, refinancing] = fundingEvent.stages;
  const stocks = [
    { id: 'dundeun-bank', name: '든든금융' },
    { id: 'geumgo-savings', name: '금고저축은행' },
  ];
  const startAt = cost.at + 1;
  const followupAt = refinancing.at + 1;
  let marketQuotes;
  for (const choice of ['sell', 'hold', 'watch']) {
    step = `29세 외화 조달 비용 · ${choice}`;
    const state = await start({
      id: fundingEvent.id, chapter: fundingEvent.chapter, anchor: fundingEvent.anchor, offset: cost.offset, minute: startAt,
      positions: choice === 'watch' ? [] : stocks.map(({ id }) => id),
    });
    await openNews();
    await readFeedArticle(cost, state.date);
    await relatedQuotes(cost.stocks, startAt, fundingEvent);
    const initialOrders = orders(await stored());
    assert.equal(initialOrders.length, choice === 'watch' ? 0 : stocks.length);
    const openingPrices = {};
    const followupPrices = {};

    for (const stock of stocks) {
      await openStock(stock.name);
      const price = await stockPrice(startAt);
      openingPrices[stock.id] = price;
      if (choice === 'sell') await tradeOne('sell', price, `funding-cost-sold-${stock.id}`);
      await press(`${detail} .trade-header button:first-child`);
    }
    const sales = choice === 'sell' ? stocks.map(({ id }) => {
      const price = openingPrices[id];
      const cost = initialOrders.find(order => order.stock === id).price;
      return { day: state.day, minute: startAt, kind: 'sell', stock: id, qty: 1, price, amount: price, pnl: price - cost };
    }) : [];
    assert.deepEqual(orders(await stored()), [...initialOrders, ...sales]);

    await advanceMinutes(refinancing.offset * 19 * 60 + followupAt - startAt);
    await resume();
    await clock(followupAt, '4월 17일');
    await dismissReturnSummary();
    await openNews();
    await readFeedArticle(refinancing, '2026-04-17');
    await relatedQuotes(refinancing.stocks, followupAt, fundingEvent);
    const returned = await stored();
    assert.deepEqual(orders(returned), [...initialOrders, ...sales], '확정 주문이 이어하기에 유지된다');
    assert.ok(returned.account.days.some(day => day.day === state.day + 1), '사이 거래일의 결산이 이어진다');

    const results = [];
    for (const stock of stocks) {
      await openStock(stock.name);
      const price = await stockPrice(followupAt);
      followupPrices[stock.id] = price;
      const initial = initialOrders.find(order => order.stock === stock.id)?.price;
      const holding = returned.account.holdings[stock.id]?.qty ?? 0;
      assert.equal(holding, choice === 'hold' ? 1 : 0, `${stock.name} 보유`);
      const outcome = choice === 'hold' ? price : openingPrices[stock.id];
      const pnl = initial === undefined ? 0 : outcome - initial;
      const sinceDecision = choice === 'hold' ? price - openingPrices[stock.id] : 0;
      const holdingText = (await present(`${detail} .stock-hold`)).replaceAll('−', '-');
      if (choice === 'hold') assert.ok(holdingText.includes(pnl.toLocaleString('ko-KR') + '원'), '실제 보유 손익');
      if (choice === 'watch') assert.match(holdingText, /보유한 주식이 없어요/);
      await browser.eval(`document.querySelector('${detail} .stock-hold')?.scrollIntoView({ block: 'nearest' })`);
      await shotBoth(`funding-cost-${choice}-${stock.id}`);
      results.push({ stock: stock.name, before: initial ?? null, first: openingPrices[stock.id], followup: price, pnl, sinceDecision });
      await press(`${detail} .trade-header button:first-child`);
    }
    assert.ok(followupPrices['dundeun-bank'] > openingPrices['dundeun-bank'], '든든금융은 첫 기사 대비 반등한다');
    assert.ok(followupPrices['geumgo-savings'] < openingPrices['geumgo-savings'], '금고저축은행은 첫 기사 대비 추가 하락한다');
    const quotes = { openingPrices, followupPrices };
    if (marketQuotes) assert.deepEqual(quotes, marketQuotes, '모든 선택을 같은 시장과 가격으로 비교한다');
    marketQuotes = quotes;

    await advanceMinutes(1200 - followupAt);
    await clock(1200, '4월 17일');
    await present('.settle-modal');
    const settlement = await stored();
    assert.ok(settlement.account.days.some(day => day.day === state.day + refinancing.offset), '후속 기사 당일 결산');
    assert.deepEqual(orders(settlement), [...initialOrders, ...sales]);
    console.log(JSON.stringify({ choice, results }));
  }
}

async function checkInvestmentDecisions(event) {
  const [firstNews, resultNews] = event.stages;
  const budget = 1_000_000;
  const startAt = firstNews.at + 1;
  const followupAt = resultNews.at + 1;
  const stocks = event.choices;
  let reference;
  for (const stock of [...stocks, undefined]) {
    const choice = stock?.id ?? 'watch';
    step = `${event.id} · ${choice}`;
    const state = await start({
      id: event.id, chapter: event.chapter, anchor: event.anchor,
      offset: firstNews.offset, minute: startAt,
    });
    await openNews();
    await readFeedArticle(firstNews, state.date);
    const movesAtRelease = await relatedQuotes(firstNews.stocks, startAt, event);
    if (event.id === heatwaveEvent.id) {
      assert.ok(movesAtRelease.새벽배송 > movesAtRelease.은빈제과, '첫 기사에서 새벽배송이 더 크게 오른다');
    }
    const before = await stored();
    assert.deepEqual(orders(before), []);
    assert.equal(Object.keys(before.account.holdings).length, 0);
    assert.ok(before.account.cash >= budget, '같은 100만 원을 쓸 수 있다');

    const entry = {};
    for (const item of stocks) {
      await openStock(item.name);
      entry[item.id] = await stockPrice(startAt);
      if (stocks.length > 1) await press(`${detail} .trade-header button:first-child`);
    }
    const price = stock ? entry[stock.id] : null;
    const quantity = stock ? Math.floor(budget / price) : 0;
    const spent = quantity * (price ?? 0);
    const expectedOrders = stock ? [
      { day: state.day, minute: startAt, kind: 'buy', stock: stock.id, qty: quantity, price, amount: -spent },
    ] : [];
    const screenshotPrefix = event.id === heatwaveEvent.id ? 'heatwave' : event.id;
    if (stock) {
      await openStock(stock.name);
      await tradeShares('buy', quantity, price, `${screenshotPrefix}-bought-${choice}`);
    }
    const afterOrder = await stored();
    assert.deepEqual(orders(afterOrder), expectedOrders);
    assert.equal(afterOrder.account.cash, before.account.cash - spent);

    await advanceMinutes(resultNews.offset * 19 * 60 + followupAt - startAt);
    await resume();
    await clock(followupAt, koreanDate(event.resultDate));
    await dismissReturnSummary();
    await openNews();
    await readFeedArticle(resultNews, event.resultDate);
    await relatedQuotes(resultNews.stocks, followupAt, event);
    const result = {};
    for (const item of stocks) {
      await openStock(item.name);
      result[item.id] = await stockPrice(followupAt);
      if (stocks.length > 1) await press(`${detail} .trade-header button:first-child`);
    }
    const returned = await stored();
    assert.deepEqual(orders(returned), retainedOrders(returned, expectedOrders));
    assert.ok(returned.account.days.some(day => day.day === state.day + resultNews.offset - firstNews.offset - 1),
      '직전 거래일의 결산을 이어 받는다');
    assert.equal(Object.keys(returned.account.holdings).length, stock ? 1 : 0);
    if (stock) {
      assert.deepEqual(returned.account.holdings[stock.id], { qty: quantity, avg: price });
      assert.equal(returned.account.firstBuyDay, state.day, '장부 정리 이후에도 최초 주문일 유지');
    }
    for (const { id, name, direction } of stocks) {
      if (direction) assert.equal(Math.sign(result[id] - entry[id]), direction, `${name} 첫 기사부터 결과 기사까지의 방향`);
    }

    const sameConditions = { startingCash: before.account.cash, cashWithoutTrade: returned.account.cash + spent, entry, result };
    if (reference) assert.deepEqual(sameConditions, reference, '비교 세 판의 시작 자산, 생활비와 시세가 같다');
    reference = sameConditions;
    const lastPrice = stock ? result[stock.id] : null;
    const pnl = stock ? (lastPrice - price) * quantity : 0;
    await openStock(stock?.name ?? stocks[0].name);
    const holdingText = (await present(`${detail} .stock-hold`)).replaceAll('−', '-');
    if (stock) assert.ok(holdingText.includes(pnl.toLocaleString('ko-KR') + '원'), '실제 보유 손익');
    else assert.match(holdingText, /보유한 주식이 없어요/);
    await browser.eval(`document.querySelector('${detail} .stock-hold')?.scrollIntoView({ block: 'nearest' })`);
    await shotBoth(`${screenshotPrefix}-result-${choice}`);

    await advanceMinutes(1200 - followupAt);
    await clock(1200, koreanDate(event.resultDate));
    await present('.settle-modal');
    const settlement = await stored();
    assert.ok(settlement.account.days.some(day => day.day === state.day + resultNews.offset), '후속 기사 당일 결산');
    assert.deepEqual(orders(settlement), retainedOrders(settlement, expectedOrders));
    console.log(JSON.stringify({
      event: event.id, choice, startingCash: before.account.cash, budget, quantity, spent, cashLeft: budget - spent,
      price, lastPrice, pnl, budgetReturnPercent: pnl / budget * 100,
    }));
  }
}

async function dismissReturnSummary() {
  if (await browser.eval('!!document.querySelector(".back-summary-actions")')) {
    await press('.back-summary-actions button:last-child');
  }
  if (await browser.eval('!!document.querySelector(".settle-btns")')) {
    await press('.settle-btns button', '닫기');
  }
}

async function checkSwapDecision() {
  const swap = events.find(({ id }) => id === 'currency-swap');
  const [, funding, currency] = swap.stages;
  const startAt = funding.at + 1;
  const followupAt = currency.at + 1;
  for (const buy of [true, false]) {
    step = `29세 외화 조달 기사 이후 제비항공 ${buy ? '1주 매수' : '관망'} 후 이어하기`;
    const state = await start({
      id: swap.id, chapter: swap.chapter, anchor: swap.anchor, offset: funding.offset, minute: startAt,
    });
    await openNews();
    await readFeedArticle(funding, state.date);
    await relatedQuotes(funding.stocks, startAt);
    await openStock('제비항공');
    const entryPrice = await stockPrice(startAt);
    if (buy) await buyOne(entryPrice);
    const order = { day: state.day, minute: startAt, kind: 'buy', stock: 'jebi-air', qty: 1, price: entryPrice, amount: -entryPrice };
    assert.deepEqual(orders(await stored()), buy ? [order] : []);

    // The game clock runs from 07:00 to 26:00 per trading day. Advancing the guest clock
    // through the intermediate day exercises the ordinary return summary and settlement.
    await advanceMinutes((currency.offset - funding.offset) * 19 * 60 + followupAt - startAt);
    await resume();
    await clock(followupAt, koreanDate(swap.resultDate));
    await dismissReturnSummary();
    await openNews();
    await readFeedArticle(currency, swap.resultDate);
    await relatedQuotes(currency.stocks, followupAt);
    await openStock('제비항공');
    const followupPrice = await stockPrice(followupAt);
    const returned = await stored();
    assert.ok(returned.account.days.some(day => day.day === state.day + currency.offset - funding.offset - 1),
      '직전 거래일의 결산을 이어 받는다');
    assert.deepEqual(orders(returned), retainedOrders(returned, buy ? [order] : []));
    assert.equal(returned.account.holdings['jebi-air']?.qty ?? 0, buy ? 1 : 0);
    if (buy) {
      const pnl = (followupPrice - entryPrice).toLocaleString('ko-KR');
      const priceText = (await present(detail)).replaceAll('−', '-');
      assert.ok(priceText.includes(pnl + '원'), '후속 기사 시세가 보유 평가 손익에 반영된다');
    }
    await browser.eval(`document.querySelector('${detail} .stock-hold')?.scrollIntoView({ block: 'nearest' })`);
    await shotBoth(`currency-swap-${buy ? 'holding' : 'watching'}`);
    console.log(`29세 외화 조달 보도 뒤 ${buy ? '1주 매수' : '관망'} · ${entryPrice}원 → ${followupPrice}원 · 이어하기 및 손익 확인`);
  }
}

async function checkClosure() {
  const options = { id: marketClosure, chapter: 5, anchor: closureAnchor, offset: 0, closedDate };
  step = `67세 ${closureAnchor} 임시 휴장 예고`;
  await start({ ...options, minute: 861 });
  await openNews();
  await readFeedArticle(closureNotice, closureAnchor);
  assert.match(await browser.eval(`document.querySelector('${article} .txt').textContent`), /내일 하루 임시 휴장/);
  await dismissArticle(closureNotice.title);

  step = `67세 ${closureAnchor} 결산과 잠자기 → ${reopenedDate} 07:00 휴장 요약`;
  const previous = await start({ ...options, minute: 1200, holding: 'jebi-air', settlement: true });
  assert.equal(previous.closedIndex, -1, '임시 휴장일은 거래일 번호가 없다');
  assert.equal(previous.following, reopenedDate, '휴장일을 건너뛰고 재개장한다');
  await clock(1200, koreanDate(closureAnchor));
  await press('.settle-modal .summary-details > button', '보유 종목', 'strong');
  assert.match(await present('.settle-modal'), /제비항공/);
  await press('.settle-btns button', '닫기');
  await closeSheet();
  const before = await stored();
  await press('button.sleep', '잠자기');
  const summary = '.back [aria-label="휴장 요약"]';
  await present(summary);
  await clock(420, koreanDate(reopenedDate));
  const summaryHeader = await present(summary + ' .m');
  assert.ok(summaryHeader.includes(koreanDate(closedDate)), '휴장 요약에 실제 휴장일이 나온다');
  assert.equal(previous.closedReason, '거래소 임시 휴장');
  assert.match(summaryHeader, /거래소 임시 휴장/);
  await shotBoth('market-closure-summary');
  await press('.back-summary-actions button', '지난 소식 다시 보기');
  const recap = '.back [role="dialog"][aria-label="지난 소식"]';
  await present(recap);
  const headline = recap + ' .cap .t11b';
  const firstHeadline = await present(headline);
  for (const width of [320, 390]) {
    await resize(width);
    await sleep(340);
    assert.equal(await browser.eval(`(() => {
      const card = document.querySelector('${recap}');
      const controls = card.querySelectorAll('.ui-header, .ui-header button, .cap .t11b, .back-card-actions button');
      return controls.length >= 5 && [...controls].every(control => {
        const {top, bottom, left, right} = control.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight && left >= 0 && right <= innerWidth;
      });
    })()`), true, `${width}px에서 지난 소식 제목·기사명과 조작부가 화면 안에 있음`);
    await browser.shot(resolve(shots, `market-closure-recap-${width}.png`));
  }
  await press(recap + ' button', '다음 소식');
  await waitFor(`(() => {
    const next = document.querySelector('${headline}')?.textContent.trim();
    return !!next && next !== ${JSON.stringify(firstHeadline)};
  })()`, '다음 소식으로 전환');
  await press(recap + ' button', '요약으로');
  await present(summary);
  await press(summary + ' .article-row', recovery.title, '.article-title');
  await checkArticle(recovery);
  await shotBoth('market-closure-recovery');
  await press(article + ' .news-actions button', '요약으로');
  await waitFor(`!document.querySelector('${article}')`, '휴장 기사에서 요약으로');
  await press('.back-summary-actions button:last-child');

  step = `67세 ${reopenedDate} 07:00 개장 전과 08:01 재개장`;
  const morning = await stored();
  assert.equal(morning.play.clock.game.day, previous.day + 1);
  assert.equal(morning.play.clock.game.minute, 420);
  assert.deepEqual(orders(morning), orders(before), '휴장 중 거래가 기록되지 않는다');
  assert.deepEqual(morning.account.holdings, before.account.holdings, '휴장 전 보유가 유지된다');
  await openNews();
  await readFeedArticle(recovery, closedDate);
  await dismissArticle(recovery.title);
  assert.equal(await browser.eval(`(${findNews})(${JSON.stringify(reopening.title)})?.date`), undefined, '07:00에는 재개장 기사가 없다');
  await press('.sheet.open .tabs button', '종목');
  await openStock('제비항공');
  const blocked = await browser.eval(`[...document.querySelectorAll('${detail} .acts button')].map(button => [button.innerText, button.disabled])`);
  assert.ok(blocked.length === 1 && blocked[0][1], `07:00 주문 제한 ${JSON.stringify(blocked)}`);
  await press(`${detail} .trade-header button:first-child`);
  await closeSheet();
  await press('button', '하루 시작하기');
  await clock(480, koreanDate(reopenedDate));
  await openNews();
  assert.equal(await browser.eval(`(${findNews})(${JSON.stringify(reopening.title)})?.date`), undefined, '08:00에는 첫 분봉이 아직 공개되지 않았다');
  await advanceMinutes(1);
  await clock(481, koreanDate(reopenedDate));
  await dismissArticle(reopening.title);
  await readFeedArticle(reopening, reopenedDate);
  assert.match(await browser.eval(`document.querySelector('${article} .txt').textContent`), /거래소가 설비 점검을 마치고 오늘 장을 다시 연다/);
  await shotBoth('market-reopen-article');

  step = `67세 ${reopenedDate} 실제 체결과 재접속·결산`;
  const quotes = await relatedQuotes({ 제비항공: -1, 푸른가스: 1 }, 481);
  assert.ok(Object.values(quotes).some(move => move > 0) && Object.values(quotes).some(move => move < 0), '재개장 첫 거래가에서 업종별 방향이 갈린다');
  await openStock('제비항공');
  const price = await stockPrice(481);
  await buyOne(price, 'market-reopen-bought');
  const bought = await stored();
  const expectedOrder = { day: previous.day + 1, minute: 481, kind: 'buy', stock: 'jebi-air', qty: 1, price, amount: -price };
  assert.deepEqual(orders(bought), [...orders(morning), expectedOrder]);
  assert.equal(bought.account.cash, morning.account.cash - price);
  assert.equal(bought.account.holdings['jebi-air'].qty, 2);
  await resume();
  await clock(481, koreanDate(reopenedDate));
  const reconnected = await stored();
  assert.deepEqual(orders(reconnected), orders(bought));
  assert.deepEqual(reconnected.account.holdings, bought.account.holdings);
  assert.equal(reconnected.account.cash, bought.account.cash);
  await advanceMinutes(1200 - 481);
  await clock(1200, koreanDate(reopenedDate));
  await press('.settle-modal .summary-details > button', '보유 종목', 'strong');
  assert.match(await present('.settle-modal'), /제비항공/);
  const closed = await stored();
  const reopeningSettlement = closed.account.days.find(day => day.day === previous.day + 1);
  assert.equal(reopeningSettlement.holdings.find(item => item.stock === 'jebi-air').qty, 2);
  assert.deepEqual(orders(closed), orders(bought));
  console.log(`67세 ${closedDate} ${previous.closedReason} → ${reopenedDate} 08:01 ${moves(quotes)} · 제비항공 1주 ${price}원 체결 및 이어하기·결산`);
}

async function buyOne(price, screenshot) {
  await tradeOne('buy', price, screenshot);
}

async function tradeOne(side, price, screenshot) {
  await tradeShares(side, 1, price, screenshot);
}

async function tradeShares(side, quantity, price, screenshot) {
  const count = quantity.toLocaleString('ko-KR');
  const action = side === 'buy' ? '매수' : '매도';
  await press(`${detail} .acts button`, action);
  await press('.trade-order input');
  await browser.send('Input.insertText', { text: String(quantity) });
  await press('.trade-order .acts button', `${count}주 ${action}`);
  const receipt = await present('.trade-done');
  assert.ok(receipt.includes(`${count}주를 ${action}했어요`), '주문 수량만큼 체결');
  assert.ok(receipt.includes(`1주 ${price.toLocaleString('ko-KR')}원`), '시세와 실제 체결가가 같다');
  assert.ok(receipt.includes(`총 ${(price * quantity).toLocaleString('ko-KR')}원`), '총 체결가가 일치한다');
  if (screenshot) await shotBoth(screenshot);
  await press('.trade-done .acts button', '확인');
}

async function checkSector(sector, directlyAffected = 0) {
  assert.equal(await present(`${discovery} .sectors [aria-pressed="true"]`), sector);
  const rows = await browser.eval(`[...document.querySelectorAll('${discovery} .stock-row .nm .sub')].map(el => el.textContent)`);
  assert.ok(rows.length > directlyAffected && rows.every(label => label.startsWith(sector)), `${sector} 업종 전체 목록`);
}

async function relatedQuotes(stocks, minute, { sector, subject } = {}) {
  await press(article + ' .news-related', '관련 종목 보기');
  const moves = {};
  const entries = Object.entries(stocks);
  if (subject) {
    assert.equal(await present(`${detail} .bar .nm .t11b`), subject, '기사의 주인공 종목 상세로 바로 이동');
    assert.deepEqual(Object.keys(stocks), [subject]);
  } else if (sector) {
    await checkSector(sector, entries.length);
  } else {
    assert.equal(await present(`${discovery} .sectors [aria-pressed="true"]`), '관련 종목', '거시·복수 업종 기사에 영향 종목 목록 유지');
  }
  for (const [name, direction] of entries) {
    await openStock(name);
    const price = await stockPrice(minute);
    const chartLabel = await browser.eval(`document.querySelector('${chart}').getAttribute('aria-valuetext')`);
    const prior = Number(chartLabel.match(/직전가 ([\d,]+)원/)?.[1]?.replaceAll(',', ''));
    assert.ok(prior > 0, `${name} 직전 분봉 가격 ${chartLabel}`);
    const change = price / prior - 1;
    if (direction) assert.equal(Math.sign(change), direction, `${name}: ${prior} → ${price}`);
    moves[name] = change;
    if (!subject) await press(`${detail} .trade-header button:first-child`);
  }
  return moves;
}

async function openStock(name) {
  const opened = `document.querySelector('${detail} .bar .nm .t11b')?.textContent === ${JSON.stringify(name)}`;
  if (!await browser.eval(opened)) await press(discovery + ' button.stock-row', name, '.nm .t11');
  await waitFor(opened, `${name} 상세`);
}

async function stockPrice(minute) {
  const price = await waitFor(`(() => {
    const bar = document.querySelector('${chart}');
    return bar?.dataset.lastMinute === '${minute}' && Number(bar.dataset.lastPrice);
  })()`, `시세 마지막 1분봉 ${timeText(minute)}`);
  const shown = Number((await present(detail + ' .trade-main-price .total')).replace(/\D/g, ''));
  assert.equal(shown, price, '종목 현재가와 차트 끝 가격이 같다');
  return price;
}

async function readFeedArticle(stage, date) {
  const row = await waitFor(`(${findNews})(${JSON.stringify(stage.title)})`, `뉴스 목록 ${stage.title}`);
  assert.equal(row.count, 1, '기사가 중복 표시되지 않는다');
  assert.equal(row.date, date, '뉴스 목록에 실제 기사 날짜가 표시된다');
  await press(news + ' button.article-row', stage.title, '.article-title');
  await checkArticle(stage);
}

function findNews(title) {
  const entries = [...document.querySelectorAll('.news-feed:not([hidden]) button.article-row')].filter(
    row => row.querySelector('.article-title')?.textContent === title);
  if (entries.length) return { count: entries.length, date: entries[0].closest('.news-day').querySelector('time')?.dateTime };
}

async function checkArticle(stage) {
  const content = await waitFor(`(() => {
    const el = document.querySelector('${article}');
    const img = el?.querySelector('img');
    if (el?.querySelector('.hd')?.textContent !== ${JSON.stringify(stage.title)} || !img?.complete || !img.naturalWidth) return null;
    return { src: img.currentSrc, alt: img.alt, body: el.querySelector('.txt')?.textContent };
  })()`, `기사 본문과 수채화 ${stage.title}`);
  assert.ok(new URL(content.src).pathname.includes(stage.art), content.src);
  assert.ok(content.body?.length > 20 && content.alt.length > 15, '본문과 그림 대체 설명을 제공한다');
  if (stage.alt) assert.match(content.alt, stage.alt);
}

async function dismissArticle(expectedTitle) {
  if (!await browser.eval(`!!document.querySelector('${article}')`)) return;
  const title = await present(article + ' .hd');
  assert.equal(title, expectedTitle, '장중 속보 선택');
  await press(article + ' .news-actions button', '닫기');
  await waitFor(`!document.querySelector('${article}')`, '속보가 닫힌다');
}

async function openNews() {
  await waitFor('!!document.querySelector(".sheet .peek-row, .sheet.open .tabs")', '개미증권 진입');
  if (await browser.eval('!document.querySelector(".sheet.open .tabs")')) await press('.sheet .peek-row');
  await press('.sheet.open .tabs button', '뉴스');
  await present(news);
}

async function closeSheet() {
  if (await browser.eval('!!document.querySelector(".sheet.open")')) {
    await press('.sheet.open .portfolio-header button', '주식 닫기');
  }
}

function moves(quotes) {
  return Object.entries(quotes).map(([name, change]) => `${name} ${(100 * change).toFixed(2)}%`).join(', ');
}

function orders(progress) {
  return progress.account.ledger.filter(entry => entry.kind === 'buy' || entry.kind === 'sell');
}

function retainedOrders(progress, entries) {
  const earliestDay = progress.account.days[0]?.day ?? progress.account.startDay;
  return entries.filter(order => order.day >= earliestDay);
}

function timeText(minute) {
  return [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function clock(minute, date) {
  return waitFor(`document.querySelector('.hud .clock .crow .t14')?.textContent === '${timeText(minute)}' &&
    ${date ? `document.querySelector('.hud .clock > .sub')?.textContent.includes(${JSON.stringify(date)})` : 'true'}`,
  `게임 시각 ${date ?? ''} ${timeText(minute)}`);
}

async function advanceMinutes(minutes) {
  real += minutes * 1000;
  await browser.eval(`sessionStorage.setItem(${JSON.stringify(clockKey)}, ${real})`);
}

async function resize(width) {
  await browser.send('Emulation.setDeviceMetricsOverride', {
    width, height: width === 320 ? 568 : 844, deviceScaleFactor: 1, mobile: true,
  });
}

async function shotBoth(name) {
  for (const width of [320, 390]) {
    await resize(width);
    await sleep(300);
    await browser.shot(resolve(shots, `${name}-${width}.png`));
  }
}

async function start(options) {
  const { progress, ...info } = await fixture.eval(`(${seed})(${JSON.stringify({ ...options, previousSeries, fixtureMarket })}, ${initialReal})`);
  await browser.goto(site ?? local + 'fixture', 180);
  if (site) await waitFor('!!document.querySelector(".lobby-start, .lobby-continue")', 'NEWS_SITE 진입');
  await browser.eval(`sessionStorage.removeItem(${JSON.stringify(clockKey)})`);
  real = initialReal;
  await browser.eval(`(${slot})(${JSON.stringify(database)}, ${JSON.stringify(progress)})`);
  await resume();
  return info;
}

async function resume() {
  await browser.goto(url, 250);
  await press('.lobby-continue', '이어하기');
}

function stored() {
  return browser.eval(`(${slot})(${JSON.stringify(database)})`);
}

async function seed(options, real) {
  const [{ lifeMarkets, previousSeriesLifeMarkets, recoveryLifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync, buy, CHAPTER_TRADE_RULES }, { chapterDeadline, LIFE_AGES }, { dateToEpochDay }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/calendar.ts'),
  ]);
  const { anchor, chapter, closedDate, holding, id, minute, offset, settlement } = options;
  const currentMarkets = options.fixtureMarket === 'recovery' ? recoveryLifeMarkets : lifeMarkets;
  const markets = options.previousSeries ? previousSeriesLifeMarkets : currentMarkets;
  const market = markets[chapter - 1];
  const age = LIFE_AGES[chapter - 1];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const calendar = world.calendar;
  const game = newGame('시장 사건 검수', market.entryDate, world);
  const day = calendar.indexOf(anchor) + offset;
  const at = { day, minute };
  const date = calendar.dateOf(day);
  const startCash = chapter === 5 ? 50_000_000 : game.account.cash;
  const history = markets.slice(0, chapter - 1).map((previous, index) => {
    const opened = openChapterMarket(previous, HOLIDAYS);
    const cutoff = chapterDeadline(opened.world.calendar, opened.entryDay);
    return {
      chapter: index + 1, age: LIFE_AGES[index], market: previous, startCash, target: 0,
      date: opened.world.calendar.dateOf(cutoff.day), reason: 'deadline', annual: true,
      quote: { at: cutoff, target: 0, cashBefore: startCash, cashAfter: startCash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
      choice: { id: 'keep', cost: 0 },
    };
  });
  game.account.cash = game.account.base = startCash;
  game.account.lifeEventAge = age;
  game.account.lifeEventDays = chapterDeadline(calendar, game.account.startDay).day - game.account.startDay + 1;
  game.account.retired = chapter === 5;
  const start = createChapterProgress('market-shock-check-' + id, { market, age, target: 0 }, game.account);
  if (holding) {
    const trade = buy(game.account, world, { day, minute: 780 }, holding, 1, 'cash', CHAPTER_TRADE_RULES);
    if (!trade.ok) throw new Error('휴장 전 보유 종목 fixture 실패');
  }
  for (const stock of options.positions ?? []) {
    const trade = buy(game.account, world, { day, minute: minute - 1 }, stock, 1, 'cash', CHAPTER_TRADE_RULES);
    if (!trade.ok) throw new Error('첫 기사 직전 보유 종목 fixture 실패');
  }
  sync(game.account, world, at);
  game.clock = { game: at, real, speed: 1, msPerMinute: 1000 };
  game.lastSeen = { at, total: game.account.cash };
  game.seen.push(...game.account.days.filter(rec => !settlement || rec.day < day).map(rec => 'settle:' + rec.day));
  const progress = { ...start, chapter, history, revision: history.length * 3, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(progress)) throw new Error('시장 사건 fixture 무효 ' + id);
  let closure;
  if (closedDate) {
    closure = {
      closedIndex: calendar.indexOf(closedDate), following: calendar.dateOf(day + 1),
      closedReason: calendar.closedReason(dateToEpochDay(closedDate)),
    };
  }
  return { progress, day, date, age, ...closure };
}

async function slot(database, value) {
  const db = await new Promise((done, fail) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
  try {
    return await new Promise((done, fail) => {
      const transaction = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('progress');
      const request = value ? store.put(value, 'current') : store.get('current');
      transaction.oncomplete = () => done(request.result);
      transaction.onabort = transaction.onerror = () => fail(transaction.error);
    });
  } finally { db.close(); }
}

function browserPort() {
  return new Promise((ready, fail) => {
    const probe = createPortProbe();
    probe.once('error', fail);
    probe.listen(0, endpoint.host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : ready(port));
    });
  });
}

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const value = await browser.eval(expression);
    if (value) return value;
    await sleep(80);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1500)}`);
}

function present(selector) {
  return waitFor(`document.querySelector(${JSON.stringify(selector)})?.innerText.trim()`, selector);
}

async function press(selector, text, content) {
  const point = await waitFor(`(${buttonPoint})(${JSON.stringify({ selector, text, content })})`, `화면 조작 ${text ?? selector}`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function buttonPoint({ selector, text, content }) {
  const button = [...document.querySelectorAll(selector)].find(node => {
    if (node.disabled || node.closest('[inert]') || !node.getClientRects().length) return false;
    const label = content ? node.querySelector(content)?.textContent : node.getAttribute('aria-label') ?? node.innerText;
    return !text || label?.trim() === text;
  });
  if (!button) return null;
  const current = button.getBoundingClientRect();
  // 이미 누를 수 있는 버튼을 중앙으로 옮기면 게임 틀 자체가 스크롤될 수 있다.
  if (!button.contains(document.elementFromPoint(current.left + current.width / 2, current.top + current.height / 2))) {
    button.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  const start = button.getBoundingClientRect();
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const box = button.getBoundingClientRect();
  if (!button.isConnected || Math.abs(start.top - box.top) > 0.5 || Math.abs(start.left - box.left) > 0.5) return null;
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}
