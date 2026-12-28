// npm run build:chapters && node tests/chapter-budget-check.mjs
// BUDGET_BEFORE_BUILD compares an unchanged 2.0 build. BUDGET_SITE checks a deployed 2.0 origin.
// BUDGET_EXPECT_BEFORE=1 verifies the original behavior on the selected build or site.
// BUDGET_BUILD and BUDGET_SHOTS select the local build and screenshot directory.
import assert from 'node:assert/strict';
import { createServer as netServer } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const address = { host: '127.0.0.1', port: 0 };
const fixtureTime = 1_800_000_000_000;
const shots = resolve(process.env.BUDGET_SHOTS ?? 'out/balance-audit/budget-shots');
const menu = '.chapter-more-button';
const assetsTab = '.chapter-more-tabs [id$="-assets-tab"]';
const budget = '.chapter-more [id$="-assets"]:not([hidden])';
// 2.0 자산 탭은 수입·지출을 「이번 달」 요약 하나에 접어 두고, 펼치면 수입 목록과 지출 목록을 함께 보인다.
const monthSummary = `[...document.querySelectorAll(${JSON.stringify(`${budget} .summary-details > button`)})]
  .find(button => button.querySelector('.summary-pair > strong')?.innerText === '이번 달')`;
const monthContent = `${budget} .summary-content:not([hidden])`;
const details = `${monthContent} .nb-budget-details`;
const settings = '.chapter-more-tabs [id$="-settings-tab"]';
const festival = '.card-modal[aria-label="생활: 명절이 코앞이다"]';
const dinner = '.card-modal[aria-label="생활: 동기가 저녁을 먹자고 했다"]';
const settlement = '.settle-modal';
const incomeList = 0;
const expenseList = 1;
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${select(selector)})`;
const previews = [];
let source, browser;

function progressSlot(progress) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', progress ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = progress ? store.put(progress, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}

async function budgetFixtures(real) {
  const { resumeChapter, enterNextAge } = await import('/src/ui/chapterPlay.ts');
  const { loadChapter, saveChapter } = await import('/src/ui/chapterStore.ts');
  const { newGame, playState } = await import('/src/ui/game.ts');
  const { recoveryLifeMarkets } = await import('/src/data/lifeMarkets.ts');
  const { openChapterMarket } = await import('/src/engine/chapterMarket.ts');
  const { createChapterProgress } = await import('/src/engine/chapterProgress.ts');
  const { HOLIDAYS } = await import('/src/data/holidays.ts');
  const { TIME } = await import('/src/data/time.ts');
  const { chooseCard, sync } = await import('/src/engine/player.ts');
  const { chapterDeadline } = await import('/src/engine/chapterLife.ts');
  const { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES } = await import('/src/data/lifeCards.ts');
  // 47b0151부터 바로 시작(beginChapter의 true)은 판마다 시장을 새로 뽑는다.
  // 이 검사의 연휴 날짜와 금액은 예전 회복판 시장 기준이라 그 시장으로 같은 첫 저장을 만든다.
  const market = recoveryLifeMarkets[0];
  const game = newGame('가계부 검수', market.entryDate, openChapterMarket(market, HOLIDAYS).world);
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  game.account.firstDayDinner = game.account.firstWeekStories = true;
  game.account.lifeEventAge = 29;
  const created = await saveChapter(null, { ...createChapterProgress(crypto.randomUUID(), { market, target: 0, age: 29 },
    game.account), facts: [], play: playState(game) }, false);
  if (!created.ok) throw new Error('검수용 저장 생성 실패: ' + created.reason);
  const started = await resumeChapter(reason => { throw new Error(reason); });
  const saved = await loadChapter();
  if (!started.ok || !saved.ok || saved.progress?.phase !== 'playing') throw new Error('검수용 저장 생성 실패');
  const { progress } = saved;
  const { account } = progress;
  const { world } = started.session.game;
  const firstDay = structuredClone(progress);
  const at = { day: account.startDay, minute: COWORKER_DINNER_MINUTE };
  sync(firstDay.account, world, at);
  firstDay.play.clock = { ...firstDay.play.clock, game: at, real };
  firstDay.play.seen = world.day(at.day).news.map(item => item.id);
  const earlyChoices = [
    { offset: 0, minute: COWORKER_DINNER_MINUTE, card: COWORKER_DINNER_ID },
    FIRST_WEEK_STORIES[0],
    { ...FIRST_WEEK_STORIES[1], offset: 6 },
  ];
  account.lifeEventDays = chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
  const friday = world.calendar.indexOf('2026-02-13');
  for (let day = account.startDay; day <= friday; day++) {
    const choice = earlyChoices.find(item => item.offset === day - account.startDay);
    if (choice) {
      const at = { day, minute: choice.minute };
      sync(account, world, at);
      const card = account.cards.find(item => item.day === day && item.card === choice.card);
      if (!card || !chooseCard(account, card.key, 1, at)) throw new Error('이전 생활 카드: ' + choice.card);
    }
    sync(account, world, { day, minute: 1200 });
  }
  const pending = account.cards.find(card => card.day === friday && card.card === 'festival' && card.pending);
  if (!pending) throw new Error('연휴 전 명절 카드가 열려 있어야 함');
  progress.play.clock = { ...progress.play.clock, game: { day: friday, minute: 1200 }, real };
  progress.play.seen = [
    ...account.cards.filter(card => card !== pending).map(card => 'card:' + card.key),
    ...world.day(friday).news.map(item => item.id),
  ];
  const { session } = started;
  session.game.clock = { ...session.game.clock, game: session.game.life.deadline, real: Date.now() };
  const firstClose = await session.advance();
  if (!firstClose.ok) throw new Error('29세 정산: ' + firstClose.reason);
  const arrival = await enterNextAge(firstClose.stage);
  if (!arrival.ok) throw new Error('35세 도착: ' + arrival.reason);
  const next = await arrival.stage.start();
  if (!next.ok) throw new Error('35세 시작: ' + next.reason);
  const later = await loadChapter();
  if (!later.ok || later.progress?.phase !== 'playing' || later.progress.age !== 35) throw new Error('35세 저장 생성 실패');
  const wardrobe = later.progress;
  wardrobe.play.clock.real = real;
  wardrobe.play.seen = next.session.game.world.day(wardrobe.account.startDay).news.map(item => item.id);
  return { friday: progress, firstDay, wardrobe };
}

async function freePort() {
  const server = netServer();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, address.host, () => {
      const { port } = server.address();
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function waitFor(expression, label = expression) {
  const until = Date.now() + 10_000;
  do {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(60);
  } while (Date.now() < until);
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1400)}\n${browser.logs.slice(-4).join('\n')}`);
}

async function tap(selector, label) {
  const point = await waitFor(`(() => {
    const label = ${JSON.stringify(label ?? null)};
    const button = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el =>
      !el.disabled && el.getClientRects().length &&
      (!label || el.textContent.trim() === label || el.firstChild?.textContent?.trim() === label));
    if (!button) return null;
    button.scrollIntoView({ block: 'nearest' });
    const { x, y, width, height } = button.getBoundingClientRect();
    const point = { x: x + width / 2, y: y + height / 2 };
    return button.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
  })()`, label ?? selector);
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function openAssets(month = '2월') {
  await tap(menu);
  await tap(assetsTab, '자산');
  await waitFor(`(${monthSummary})?.getAttribute('aria-expanded') === 'false'`, '이번 달 요약 기본 접힘');
  await browser.eval(`(${monthSummary}).click(); true`);
  await waitFor(`(${monthSummary}).getAttribute('aria-expanded') === 'true'`, '이번 달 요약 펼침');
  assert.equal(await browser.eval(`${select(monthContent + ' > strong')}.textContent`), `${month} 수입·지출`);
}

async function budgetList(list, expectedRow, name) {
  const pane = `document.querySelectorAll(${JSON.stringify(details)})[${list}]`;
  const rows = await browser.eval(`[...${pane}.querySelectorAll('.nb-led')].map(row => ({
    label: row.querySelector('.kv span').textContent,
    amount: row.querySelector('.kv span:nth-child(2)').textContent,
    count: row.querySelector('.kv + .kv span').textContent,
  }))`);
  assert.deepEqual(rows.filter(row => row.label === '생활 카드'), expectedRow ? [{ label: '생활 카드', ...expectedRow }] : []);
  assert.equal(await browser.eval(`[...${select(monthContent)}.querySelectorAll('.summary-values, .nb-led')].every(el =>
    el.scrollWidth <= el.clientWidth + 1)`), true, '합계와 내역 가로 넘침 없음');
  if (!name) return;
  await browser.shot(resolve(shots, name + '.png'));
  const scrolled = await browser.eval(`(() => {
    const row = [...${pane}.querySelectorAll('.nb-led')].find(el => el.textContent.startsWith('생활 카드'));
    const pane = ${select(budget)};
    if (!row || row.getBoundingClientRect().bottom <= pane.getBoundingClientRect().bottom) return false;
    row.scrollIntoView({ block: 'end' });
    return true;
  })()`);
  if (scrolled) await browser.shot(resolve(shots, name + '-detail.png'));
}

async function checkBudget(before, cash, shotName) {
  await openAssets();
  const snapshot = await browser.eval(`({
    totals: [...document.querySelectorAll(${JSON.stringify(details + ' > .summary-values > span')})].map(el => el.textContent),
    summary: (${monthSummary}).querySelector('.summary-pair > span').textContent,
    balance: ${select(budget + ' .nb-balance strong')}.textContent,
    cash: ${select(budget + ' .asset-amounts > div:first-child dd')}.textContent,
  })`);
  assert.deepEqual(snapshot.totals, before ? ['120,000원', '1,125,000원'] : ['320,000원', '1,325,000원']);
  assert.equal(snapshot.summary, '1,005,000원 더 씀');
  assert.equal(snapshot.balance, cash.toLocaleString('ko-KR') + '원');
  assert.equal(snapshot.cash, snapshot.balance);
  await budgetList(expenseList, before ? null : { amount: '-200,000원', count: '1번' }, shotName && shotName + '-expense');
  await budgetList(incomeList, { amount: before ? '+120,000원' : '+320,000원', count: before ? '2번' : '1번' }, shotName && shotName + '-income');
}

async function resumeFixture(site, fixture) {
  await browser.goto(site, 300);
  await browser.eval(`localStorage.removeItem('stuck-again-today-chapters:open');
    sessionStorage.removeItem('budgetFixtureElapsed'); (${progressSlot})(${JSON.stringify(fixture)})`);
  await browser.send('Page.reload', { ignoreCache: true });
  await tap('.lobby-continue', '이어하기');
}

async function checkLateDinner(site, fixture, before, suffix) {
  await resumeFixture(site, fixture);
  await waitFor(exists(dinner), '첫날 저녁 선택');
  const paymentMinute = 20 * 60 + 28;
  const elapsed = (paymentMinute - fixture.play.clock.game.minute) * fixture.play.clock.msPerMinute;
  await browser.eval(`sessionStorage.budgetFixtureElapsed = ${elapsed}`);
  await waitFor(`${select('.hud .clock .crow .t14')}?.textContent === '20:28'`, '결산 시간이 지난 뒤 저녁 선택');
  if (before) return checkLateDinnerBefore(paymentMinute, suffix);
  // UI 2(2026-12-25): 카드를 연 채 20시가 지나면 결산이 카드 위에 먼저 뜨고, 결산은 20시까지의 기록이다.
  // 닫은 뒤 카드에서 고른 저녁은 저장과 가계부에 남고, 결산을 다시 띄우지 않는다.
  await waitFor(`${exists(settlement)} && ${exists(dinner)}`, '카드 위 20시 결산');
  assert.equal(await browser.eval(exists(settlement + ' .settle-expense')), false, '결산에 첫 아침 및 마감 후 비용이 들어가지 않음');
  assert.match(await browser.eval(`${select(settlement + ' .settle-assets')}.innerText`), /4,975,000원/);
  assert.match(await browser.eval(`${select(settlement + ' .top')}.textContent`), / · 20:00 장 마감$/);
  assert.equal(await browser.eval(`[...document.querySelectorAll('${settlement} .settle-group .r')].some(row =>
    row.textContent.includes('동기와 저녁을 먹었다'))`), false, '고르기 전의 저녁은 결산에 없음');
  await browser.shot(resolve(shots, suffix + '-dinner-top.png'));
  await tap(settlement + ' [aria-label="결산 닫기"]');
  await waitFor(`!${exists(settlement)} && ${exists(dinner)}`, '결산을 닫으면 같은 저녁 카드');
  await tap(dinner + ' button', '같이 먹는다');
  const saved = await waitFor(`(${progressSlot})().then(progress =>
    progress?.account.ledger.some(entry => entry.card === 'coworker-dinner') && progress)`, '늦은 저녁 저장');
  assert.equal(saved.account.cash, 4_947_000);
  assert.ok(saved.account.ledger.some(entry => entry.card === 'coworker-dinner' && entry.minute === paymentMinute && entry.amount === -28_000));
  await waitFor(`!${exists(dinner)} && !${exists('.card-modal')}`, '저녁을 고른 뒤 카드 닫힘');
  await sleep(1500);
  assert.equal(await browser.eval(exists(settlement)), false, '저녁을 고른 뒤 결산을 다시 띄우지 않음');
  await openAssets('1월');
  const rows = await browser.eval(`[...document.querySelectorAll(${JSON.stringify(details)})[${expenseList}].querySelectorAll('.nb-led')].map(row => ({
    label: row.querySelector('.kv span').textContent,
    amount: row.querySelector('.kv span:nth-child(2)').textContent,
    count: row.querySelector('.kv + .kv span').textContent,
  }))`);
  assert.deepEqual(rows.filter(row => row.label === '생활 카드'), [{ label: '생활 카드', amount: '-28,000원', count: '1번' }],
    '가계부 지출에 늦은 저녁 28,000원');
  await browser.shot(resolve(shots, suffix + '-dinner.png'));
  assert.equal(await browser.eval(exists(settlement)), false, '가계부를 본 뒤에도 결산이 다시 뜨지 않음');
}

// 고치기 전 빌드(BUDGET_BEFORE_BUILD)는 카드를 고를 때까지 결산을 미루고, 고른 저녁을 그 결산에 보여 준다.
async function checkLateDinnerBefore(paymentMinute, suffix) {
  await tap(dinner + ' button', '같이 먹는다');
  await waitFor(exists(settlement), '늦은 저녁 뒤 결산');
  assert.equal(await browser.eval(exists(settlement + ' .settle-expense')), false, '결산에 첫 아침 및 마감 후 비용이 들어가지 않음');
  assert.match(await browser.eval(`${select(settlement + ' .settle-assets')}.innerText`), /4,975,000원/);
  const saved = await waitFor(`(${progressSlot})().then(progress =>
    progress?.account.ledger.some(entry => entry.card === 'coworker-dinner') && progress)`, '늦은 저녁 저장');
  assert.equal(saved.account.cash, 4_947_000);
  assert.ok(saved.account.ledger.some(entry => entry.card === 'coworker-dinner' && entry.minute === paymentMinute && entry.amount === -28_000));
  const row = await waitFor(`[...document.querySelectorAll('${settlement} .settle-group .r')].find(row =>
    row.textContent.includes('동기와 저녁을 먹었다'))?.textContent`, '저녁 결과 행');
  assert.equal(row, '생활동기와 저녁을 먹었다');
  assert.match(await browser.eval(`${select(settlement + ' .top')}.textContent`), / · 장 마감$/);
  await browser.shot(resolve(shots, suffix + '-dinner-top.png'));
  await browser.eval(`[...document.querySelectorAll('${settlement} .settle-group .r')].find(row =>
    row.textContent.includes('동기와 저녁을 먹었다')).scrollIntoView({ block: 'end' })`);
  await browser.shot(resolve(shots, suffix + '-dinner.png'));
}

async function checkWardrobe(site, fixture, before, suffix) {
  await resumeFixture(site, fixture);
  await tap(menu);
  await tap('.character-info-content .wardrobe-shop-entry', '상점');
  await tap('button[data-item="sage-sweatshirt"]');
  await tap('.wardrobe-shop-actions button', '구매');
  const purchased = await waitFor(`(${progressSlot})().then(progress =>
    progress?.ownedWardrobe?.includes('sage-sweatshirt') && progress)`, '첫 아침 옷장 구매 저장');
  assert.equal(purchased.account.cash, fixture.account.cash - 25_000);
  assert.deepEqual(purchased.account.ledger.filter(entry => entry.kind === 'wardrobePurchase').map(entry =>
    [entry.minute, entry.amount]), [[420, -25_000]]);
  await tap('.wardrobe-shop-actions button', '계속 둘러보기');
  await tap('[aria-label="상점 닫기"]');
  await tap('[aria-label="메뉴 닫기"]');
  const elapsed = (1200 - fixture.play.clock.game.minute) * fixture.play.clock.msPerMinute;
  await browser.eval(`sessionStorage.budgetFixtureElapsed = ${elapsed}`);
  await waitFor(exists(settlement), '35세 첫날 결산');
  const expense = await browser.eval(`${select(settlement + ' .settle-expense')}?.textContent`);
  // 35세 첫날의 휴대전화 수리비와, 고친 판의 세이지 맨투맨 구매 금액.
  assert.equal(expense, before ? '생활 지출-180,000원' : '생활 지출-205,000원');
  await browser.shot(resolve(shots, suffix + '-wardrobe.png'));
}

async function checkBuild(site, fixtures, before, width, height) {
  const suffix = (before ? 'before-' : 'after-') + width;
  await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await resumeFixture(site, fixtures.friday);
  await tap(settlement + ' [aria-label="결산 닫기"]');
  await tap(festival + ' [aria-label="생활 카드 닫기"]');
  await tap('button.sleep', '잠자기');
  await tap('.weekend-place-actions button', '목요일로 넘기기');
  await waitFor(`${select('.hud .clock > .sub')}?.textContent === '2월 19일 목'`, '연휴 다음 거래일');
  await tap('.back-summary-actions button:last-child', '목요일 시작하기');
  const slot = `(${progressSlot})()`;
  const committed = await waitFor(`${slot}.then(progress =>
    progress?.account.ledger.some(entry => entry.card === 'festival') && progress)`, '연휴 뒤 명절 용돈 저장');
  assert.equal(committed.play.clock.game.minute, 420);
  assert.deepEqual(committed.account.holdings, {});
  assert.deepEqual(committed.account.ledger.filter(entry => ['tax-refund', 'festival'].includes(entry.card)).map(entry =>
    [entry.card, entry.day, entry.amount]), [
    ['tax-refund', fixtures.friday.account.ledger.find(entry => entry.card === 'tax-refund').day, 320_000],
    ['festival', committed.play.clock.game.day, -200_000],
  ]);
  assert.equal(committed.account.cash, 5_875_000);
  await checkBudget(before, committed.account.cash, suffix);

  await tap(settings, '설정');
  await tap('.chapter-more-settings .set-lobby', '게임 나가기');
  await tap('.exit-confirm button', '로비로 나가기');
  await waitFor(exists('.lobby-continue'), '저장 후 로비');
  const onExit = await browser.eval(slot);
  assert.ok(onExit.revision > committed.revision);
  assert.deepEqual(onExit.account, committed.account);
  await browser.send('Page.reload', { ignoreCache: true });
  await tap('.lobby-continue', '이어하기');
  await checkBudget(before, committed.account.cash);
  assert.deepEqual((await browser.eval(slot)).account, committed.account);
  await checkLateDinner(site, fixtures.firstDay, before, suffix);
  await checkWardrobe(site, fixtures.wardrobe, before, suffix);
  console.log(`${suffix} ${width}×${height} · 2월 19일 수입·지출과 저장·복귀, 마감 뒤 저녁, 35세 첫날 옷장 지출 통과`);
}

async function buildSite(outDir) {
  const server = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: resolve(outDir) }, preview: address,
  });
  previews.push(server);
  return server.resolvedUrls.local[0];
}

try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { ...address, ws: false, watch: null },
    plugins: [{ name: 'budget-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>가계부 검수</title>');
      });
    } }],
  });
  await source.listen();
  browser = await launch({ port: await freePort() });
  await browser.goto(source.resolvedUrls.local[0] + 'fixture', 300);
  const fixtures = await browser.eval(`(${budgetFixtures})(${fixtureTime})`);
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `Date.now = () => ${fixtureTime} + Number(sessionStorage.budgetFixtureElapsed ?? 0);`,
  });

  const site = process.env.BUDGET_SITE ?? await buildSite(process.env.BUDGET_BUILD ?? 'out/chapters');
  const beforeBuild = process.env.BUDGET_BEFORE_BUILD;
  const variants = beforeBuild ? [[await buildSite(beforeBuild), true]] : [];
  variants.push([site, process.env.BUDGET_EXPECT_BEFORE === '1']);
  for (const [url, before] of variants) {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      await checkBuild(url, fixtures, before, width, height);
    }
  }
  console.log(`캡처 ${shots}`);
} finally {
  browser?.close();
  await Promise.all([source?.close(), ...previews.map(app => new Promise(resolve => app.httpServer.close(resolve)))]);
}
