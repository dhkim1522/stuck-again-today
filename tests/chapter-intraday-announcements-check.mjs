// npm run build:chapters && node tests/chapter-intraday-announcements-check.mjs
// NEWS_SITE repeats against a deployed 2.0 origin. NEWS_BUILD and NEWS_SHOTS select the local build and captures.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { createServer as vite, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const endpoint = { host: '127.0.0.1', port: 0 };
const shots = resolve(process.env.NEWS_SHOTS ?? 'tests/out/intraday-announcements');
const baseTime = 1_800_000_000_000;
const won = value => value.toLocaleString('ko-KR') + '원';
const percent = new Intl.NumberFormat('ko-KR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const earnings = new Intl.NumberFormat('ko-KR', { signDisplay: 'exceptZero' });
const stock = '배달이요';
const stockId = 'baedal-iyo';
const rumor = '배달이요, 실적 발표 앞두고 목표가 줄상향';
const result = '배달이요, 실적 발표 뒤 목표가 줄하향';
const planned = '1월 16일(금) 14:22';
const detail = '.stock-detail';
const beforeArticleRows = process.env.NEWS_PRECHANGE === '1';
const stockArticle = beforeArticleRows
  ? `${detail} .company-announcement-link` : `${detail} .stock-announcement-article .article-row`;
const article = '.modal.nw';
const feed = '.news-feed';
const agenda = '.chapter-schedule';
const menu = '.chapter-more-button';
const scheduleTab = '.chapter-more [role="tab"][id$="-schedule-tab"]';
const settingsTab = '.chapter-more [role="tab"][id$="-settings-tab"]';
const menuClose = '.chapter-more [aria-label="메뉴 닫기"]';
const marker = '.announcement-marker:not([hidden])';
const lifeCard = '.modal[aria-label^="생활:"]';
const closeArticle = () => press(`${article} .news-actions button:not(.news-related)`);
const textAt = (selector) => `document.querySelector(${JSON.stringify(selector)})?.textContent`;
const has = (selector, text) => `${textAt(selector)}?.includes(${JSON.stringify(text)})`;
const exists = selector => `!!document.querySelector(${JSON.stringify(selector)})`;
const clock = '.hud .clock .crow .t14';
let source, app, browser, url;

async function waitFor(expression, label = expression) {
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    const value = await browser.eval(expression);
    if (value) return value;
    await sleep(75);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1800)}\n${browser.logs.slice(-5).join('\n')}`);
}

async function press(selector, label) {
  const point = await waitFor(`(() => {
    const title = ${JSON.stringify(label ?? null)};
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(node =>
      !node.disabled && node.getClientRects().length && (!title || node.textContent.includes(title)));
    if (!el) return null;
    el.scrollIntoView({ block: 'nearest' });
    const rect = el.getBoundingClientRect(), x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function touchAt(x, y) {
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function touchCenter(selector, hitSelector = selector) {
  const { x, y } = await waitFor(`(() => {
    const rect = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();
    if (!rect) return null;
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    return document.elementFromPoint(x, y)?.closest(${JSON.stringify(hitSelector)}) ? { x, y } : null;
  })()`, `${selector}의 가운데에서 ${hitSelector}가 터치를 받음`);
  await touchAt(x, y);
}

async function escape() {
  await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
  await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
}

function progressSlot(progress) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction('progress', progress ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('progress');
      const request = progress ? store.put(progress, 'current') : store.get('current');
      transaction.onabort = () => { db.close(); reject(transaction.error); };
      transaction.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}
const saved = `(${progressSlot})()`;

async function availablePort() {
  const server = createServer();
  return new Promise((resolvePort, reject) => {
    server.once('error', reject);
    server.listen(0, endpoint.host, () => {
      const port = server.address().port;
      server.close(error => error ? reject(error) : resolvePort(port));
    });
  });
}

async function resume(returnUrl) {
  if (returnUrl) await browser.goto(returnUrl, 350);
  else await browser.send('Page.reload', { ignoreCache: true });
  await press('.lobby-continue', '이어하기');
  await waitFor(`${exists(lifeCard)} || ${exists('.sheet.open, .sheet .peek-row')}`, '이어하기 뒤 생활 카드 또는 증권 앱');
  const back = '.back-summary-actions button:last-child';
  if (await browser.eval(exists(back))) await press(back);
  await dismissLifeCards();
}

async function dismissLifeCards() {
  for (let count = 0; count < 6; count++) {
    const title = await browser.eval(`document.querySelector('${lifeCard}')?.getAttribute('aria-label')`);
    if (!title) return;
    const choices = await browser.eval(`[...document.querySelectorAll(${JSON.stringify(lifeCard + ' button')})].map(button => button.textContent.trim())`);
    const skip = ['집에 간다', '사양한다', '지금대로 둔다', '흘려듣는다'].find(label => choices.includes(label));
    assert.ok(skip, choices.join(', '));
    await press(lifeCard + ' button', skip);
    await waitFor(`document.querySelector('${lifeCard}')?.getAttribute('aria-label') !== ${JSON.stringify(title)}`, title + ' 선택과 닫힘');
  }
  assert.equal(await browser.eval(exists(lifeCard)), false, '첫 주 생활 카드를 선택함');
}

async function loadScenario(progress, width) {
  await browser.send('Emulation.setDeviceMetricsOverride', {
    width, height: width === 320 ? 568 : 844, deviceScaleFactor: 1, mobile: true,
  });
  const localUrl = app.resolvedUrls.local[0];
  await browser.goto(new URL(url).origin === new URL(localUrl).origin ? localUrl + 'fixture' : url, 350);
  await browser.eval(`sessionStorage.intradayCheckClock = ${baseTime}; (${progressSlot})(${JSON.stringify(progress)})`);
  if (new URL(url).origin === new URL(localUrl).origin) await browser.goto(url, 350);
  await resume();
}

async function openPhone(tab) {
  if (!await browser.eval(exists('.sheet.open'))) {
    await waitFor(`document.querySelector('.sheet:not(.open)')?.getAnimations().every(animation => animation.playState === 'finished')`,
      '주식 시트 닫힘 연출 완료');
    await press('.sheet:not(.open) .peek-row');
  }
  await waitFor(`document.querySelector('.sheet.open')?.getAnimations().every(animation => animation.playState === 'finished')`,
    '주식 시트 열림 연출 완료');
  await press('.sheet.open .tabs button', tab);
}
async function captureScene(name) {
  await waitFor(`(() => {
    const context = document.querySelector('#scene')?.getContext('2d');
    if (!context || Number(getComputedStyle(document.querySelector('#stage .cover')).opacity) > 0) return false;
    const row = context.getImageData(0, 180, 195, 1).data;
    return row.some((value, i) => value !== row[i % 4]);
  })()`, '장면 배경 그리기');
  await browser.shot(resolve(shots, name + '.png'));
}

async function openSchedule() {
  await press(menu);
  await press(scheduleTab);
  await waitFor(exists(agenda));
}
async function closePhone() {
  await press('.sheet.open [aria-label="주식 닫기"]');
  await waitFor(`!${exists('.sheet.open')}`);
}

async function checkStockMenu(width) {
  const chart = `${detail} .stock-chart`;
  const detailScroll = `${detail} .stock-detail-scroll`;
  const resultLink = `${agenda} [data-news-id="2026-01-14-c0:miss"]`;
  await press(`${chart} .stock-chart-minute`);
  await press(`${chart} .stock-chart-options button`, '5분');
  await press(`${chart} .stock-chart-periods > button`, '주');
  const chartBefore = await browser.eval(`(() => {
    const scroll = document.querySelector('${detailScroll}');
    scroll.scrollTop = 97;
    window.stockBeforeMenu = document.querySelector('${detail}');
    return { top: scroll.scrollTop, caption: document.querySelector('${chart} h2').textContent };
  })()`);
  assert.equal(chartBefore.caption, '주봉');
  if (width === 320) assert.ok(chartBefore.top > 0, '320px에서는 종목 상세 스크롤 복귀 확인');

  await touchCenter(menu);
  await waitFor(`${exists('.chapter-more [aria-selected="true"][id$="-info-tab"]')} &&
    document.activeElement?.matches('.chapter-more [aria-selected="true"]')`, '종목 상세에서 첫 터치로 내 정보와 포커스');
  assert.equal(await browser.eval(exists('.hud .speed-toggle')), false, '종목 상세에서 메뉴를 열어도 HUD에 배속 없음');
  await waitFor(`window.stockBeforeMenu?.closest('[inert]') && getComputedStyle(window.stockBeforeMenu).visibility === 'hidden'`,
    '메뉴 아래에서 종목 상세는 같은 DOM을 유지하며 숨김과 비활성 상태');
  const menuArrived = `getComputedStyle(document.querySelector('.chapter-more')).opacity === '1'`;
  await waitFor(menuArrived, '내 정보 열기 연출 완료');
  await browser.shot(resolve(shots, `stock-menu-info-${width}.png`));
  await press(settingsTab);
  await waitFor(`${exists('.chapter-more [role="tabpanel"]:not([hidden]) .speed-toggle')} && !!window.stockBeforeMenu?.closest('[inert]')`,
    '종목 상세에서도 메뉴 설정의 진행 속도와 뒤에 보던 종목 유지');
  await press(scheduleTab);
  await press(resultLink);
  await waitFor(`${has(`${article} .hd`, result)} && !!window.stockBeforeMenu?.closest('[inert]')`, '일정 기사와 숨겨진 종목 상세');
  if (width === 320) await browser.eval('void history.back()');
  else await closeArticle();
  await waitFor(`document.activeElement === document.querySelector('${resultLink}')`, '기사에서 돌아오면 일정의 기사 링크에 초점');
  await waitFor(menuArrived, '일정 돌아오기 연출 완료');
  await browser.shot(resolve(shots, `stock-menu-schedule-${width}.png`));
  if (width === 320) await browser.eval('void history.back()');
  else await escape();

  async function restored() {
    await waitFor(`!${exists('.chapter-more')} && document.activeElement === document.querySelector('${menu}') &&
      window.stockBeforeMenu === document.querySelector('${detail}') && getComputedStyle(window.stockBeforeMenu).visibility === 'visible'`,
      '메뉴 닫기 뒤 보던 종목과 메뉴 버튼 초점 복귀');
    assert.equal(await browser.eval(textAt(`${chart} h2`)), chartBefore.caption);
    assert.equal(await browser.eval(`document.querySelector('${detailScroll}').scrollTop`), chartBefore.top);
    assert.match(await browser.eval(textAt(`${chart} .stock-chart-minute`)), /5분/);
  }
  await restored();
  await browser.shot(resolve(shots, `stock-menu-return-${width}.png`));

  await touchCenter(menu);
  await press(menuClose);
  await restored();
  await touchCenter(menu);
  await waitFor(exists('.chapter-more'));
  const backdrop = await waitFor(`(() => {
    const rect = document.querySelector('#stage').getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.bottom - 24;
    return document.elementFromPoint(x, y)?.classList.contains('nb-shade') ? { x, y } : null;
  })()`, '메뉴 밖은 메뉴 덮개가 터치를 받음');
  await touchAt(backdrop.x, backdrop.y);
  await restored();
  await touchCenter(menu);
  await touchCenter(menu);
  await restored();
}

async function trade(side, time, price) {
  const buying = side === 'buy';
  const label = buying ? '매수' : '매도';
  const root = '.trade-order';
  await press(`${detail} .act.${side}`);
  await press(`${root} .trade-quantity input`);
  await browser.send('Input.insertText', { text: '5' });
  await press(`${root} .acts button`, `5주 ${label}`);
  await waitFor(has('.trade-done', `5주를 ${label}했어요`));
  await press('.trade-done button', '확인');
  // Tick or reload only after the browser's trade is committed to IndexedDB.
  const line = await waitFor(`${saved}.then(progress => progress?.account.ledger.find(line =>
    line.kind === ${JSON.stringify(side)} && line.stock === ${JSON.stringify(stockId)}))`);
  assert.equal(line.minute, time);
  assert.equal(line.price, price);
  assert.equal(line.qty, 5);
}

async function checkArticle(name, width, buy, prices) {
  await waitFor(has(`${article} .hd`, result), result);
  const summary = `${article} .company-intraday`;
  for (const label of [won(prices.published), percent.format(prices.published / prices.before - 1),
    `14:21 발표 직전 ${won(prices.before)} 대비`]) {
    await waitFor(has(summary, label), label);
  }
  const values = await browser.eval(`[...document.querySelectorAll('${summary} dd')].map(node => node.textContent)`);
  const pnl = earnings.format((prices.published - prices.before) * 5) + '원';
  assert.deepEqual(values, buy ? ['5주', won(prices.before), pnl] : ['0주', '0원']);
  assert.equal(await browser.eval(has(`${article} .news-published-time`, planned)), true);
  assert.equal(await browser.eval(has(summary, '평균 매수가')), buy);
  const layout = await waitFor(`(() => {
    const result = document.querySelector('.company-intraday');
    const image = document.querySelector('${article} .cut img');
    const text = document.querySelector('${article} .why');
    const content = document.querySelector('${article} .news-article');
    const actions = document.querySelector('${article} .news-actions');
    if (!image?.complete || !image.naturalWidth) return null;
    const bounds = image.getBoundingClientRect();
    return {
      src: image.currentSrc, ratio: bounds.width / bounds.height, imageRatio: image.naturalWidth / image.naturalHeight,
      width: bounds.width, textWidth: text.getBoundingClientRect().width,
      resultBottom: result.getBoundingClientRect().bottom, bodyBottom: content.getBoundingClientRect().bottom,
      resultBeforeBody: result.nextElementSibling?.classList.contains('txt'),
      buttons: [...actions.querySelectorAll('button')].map(button => button.offsetHeight),
      actionsBottom: actions.getBoundingClientRect().bottom,
    };
  })()`, '결과 기사와 수채화 디코딩');
  assert.ok(layout.resultBeforeBody && layout.resultBottom <= layout.bodyBottom, '본문 길이와 관계없이 손익이 첫 화면에 보임');
  assert.ok(Math.abs(layout.width - layout.textWidth) < 1, '원래 본문 너비');
  assert.ok(Math.abs(layout.ratio - layout.imageRatio) < 0.02, '원본 비율');
  assert.ok(layout.buttons.every(height => height >= 52) && layout.actionsBottom < (width === 320 ? 568 : 844), `닫기와 관련 종목 조작 영역(디자인 높이 52): ${layout.buttons}`);
  assert.equal(Buffer.compare(Buffer.from(await (await fetch(layout.src)).arrayBuffer()), await readFile('src/assets/events/earningsMiss.png')), 0, '원본 그림 파일 일치');
  await browser.shot(resolve(shots, `${name}-${width}.png`));
  await browser.eval(`document.querySelector('${article} .cut').scrollIntoView({ block: 'end' })`);
  await browser.shot(resolve(shots, `${name}-art-${width}.png`));
}

try {
  await mkdir(shots, { recursive: true });
  source = await vite({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-intraday-check'),
    server: { ...endpoint, middlewareMode: true, ws: false, hmr: false, watch: null },
    plugins: [{ name: 'intraday-fixture', configureServer(server) {
      server.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>발표 검수</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: resolve(process.env.NEWS_BUILD ?? 'out/chapters') }, preview: endpoint,
    plugins: [{ name: 'intraday-fixture-source', configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) source.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  url = process.env.NEWS_SITE ?? app.resolvedUrls.local[0];
  browser = await launch({ port: await availablePort(), width: 390, height: 844 });
  await browser.goto(app.resolvedUrls.local[0] + 'fixture');
  const scenarios = await browser.eval(`(async () => {
    const { loadChapter, saveChapter } = await import('/src/ui/chapterStore.ts');
    const { newGame, playState } = await import('/src/ui/game.ts');
    const { recoveryLifeMarkets } = await import('/src/data/lifeMarkets.ts');
    const { openChapterMarket } = await import('/src/engine/chapterMarket.ts');
    const { createChapterProgress } = await import('/src/engine/chapterProgress.ts');
    const { HOLIDAYS } = await import('/src/data/holidays.ts');
    const { TIME } = await import('/src/data/time.ts');
    const { chooseCard, sync } = await import('/src/engine/player.ts');
    const { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES } = await import('/src/data/lifeCards.ts');
    // 47b0151부터 바로 시작(beginChapter의 true)은 판마다 시장을 새로 뽑는다.
    // 이 검사는 배달이요 1월 14일 소문과 1월 16일 발표가 고정된 예전 회복판 시장을 같은 방식으로 연다.
    const market = recoveryLifeMarkets[0];
    const { world } = openChapterMarket(market, HOLIDAYS);
    const game = newGame('장중 발표 검수', market.entryDate, world);
    game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
    game.account.firstDayDinner = game.account.firstWeekStories = true;
    game.account.lifeEventAge = 29;
    const fresh = { ...createChapterProgress(crypto.randomUUID(), { market, target: 0, age: 29 }, game.account),
      facts: [], play: playState(game) };
    const saved = await saveChapter(null, fresh, false);
    if (!saved.ok) throw new Error(saved.reason);
    const stored = await loadChapter();
    if (!stored.ok || stored.progress.phase !== 'playing') throw new Error('게임 저장을 만들지 못했어요.');
    function at(date, minute) {
      const day = world.calendar.indexOf(date);
      const time = { day, minute };
      const next = structuredClone(stored.progress);
      const earlyChoices = [
        { offset: 0, minute: COWORKER_DINNER_MINUTE, card: COWORKER_DINNER_ID },
        FIRST_WEEK_STORIES[0],
      ];
      for (const early of earlyChoices) {
        const choiceTime = { day: next.account.startDay + early.offset, minute: early.minute };
        sync(next.account, world, choiceTime);
        const card = next.account.cards.find(card => card.card === early.card && card.day === choiceTime.day);
        if (!card || !chooseCard(next.account, card.key, 1, choiceTime)) throw new Error('앞선 생활 선택을 재생하지 못했어요.');
      }
      sync(next.account, world, time);
      const consumed = world.day(day).news.filter(item => item.date === date && item.minute < minute).slice(0, 2);
      if (consumed.length !== 2) throw new Error('먼저 공개된 두 건의 일반 기사 필요');
      next.play.breaking = { day, minute: consumed[1].minute, ids: consumed.map(item => item.id) };
      next.play.seen = consumed.map(item => item.id);
      next.play.clock = { game: time, real: ${baseTime}, speed: 1 };
      next.play.lastSeen = undefined;
      return next;
    }
    const before = at('2026-01-16', 861);
    const day = before.play.clock.game.day;
    const prices = {
      before: world.price('${stockId}', { day, minute: 861 }),
      published: world.price('${stockId}', { day, minute: 862 }),
    };
    return { rumor: at('2026-01-14', 1037), before, prices };
  })()`);
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Date.now = () => Number(sessionStorage.intradayCheckClock ?? ${baseTime});
    window.markerEntrances = 0;
    document.addEventListener('animationstart', event => {
      if (event.animationName === 'announcement-marker-in') window.markerEntrances++;
    });
    const originalFetch = fetch.bind(window);
    window.fetch = (input, init) => String(input).includes('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : originalFetch(input, init);
  ` });

  const { prices } = scenarios;
  const pnl = earnings.format((prices.published - prices.before) * 5) + '원';
  const feedRow = `${feed} button:is(.article-row, .news)`;
  await loadScenario(scenarios.rumor, 390);
  await openPhone('뉴스');
  await press(feedRow, rumor);
  await waitFor(has(`${article} .company-announcement`, planned), '소문 속 공개 실적 일정');
  await waitFor(has(`${article} .company-announcement`, '회사가 실적 발표 일정을 공개했어요.'));
  assert.equal(await browser.eval(exists(`${article} .company-intraday`)), false);
  assert.equal(await browser.eval(`${has(article, result)} || ${has(article, won(prices.published))}`), false, '공시 제목과 시세는 예고에 미리 없음');
  await browser.shot(resolve(shots, 'rumor-390.png'));
  await press(`${article} .news-related`);
  await waitFor(has(`${detail} .company-announcement`, planned));
  await press(`${detail} [aria-label="뉴스 목록으로"]`);
  await waitFor(exists(feed), '관련 종목에서 뉴스 목록으로 복귀');
  await closePhone();

  for (const [width, buy] of [[390, true], [320, false]]) {
    await browser.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: buy ? 'no-preference' : 'reduce' }],
    });
    await loadScenario(scenarios.before, width);
    if (await browser.eval(exists('.sheet.open'))) await closePhone();
    await waitFor(`${exists(marker)} || ${exists(lifeCard)}`, '남아 있는 생활 카드 또는 발표 예정 표식');
    await dismissLifeCards();
    const initial = await browser.eval(saved);
    assert.equal(initial.play.seen.includes('2026-01-14-c0:rumor'), false);
    assert.equal(initial.account.watch.includes(stockId), false);
    assert.equal(initial.account.holdings[stockId], undefined);
    await waitFor(has(marker, '14:22'), '읽거나 관심을 등록하기 전에도 당일 공개 일정 표시');
    if (buy) {
      await waitFor('window.markerEntrances === 1', '표식이 다가올 때 한 번 등장');
      await waitFor(`!${exists(marker + '.entering')}`, '표식 등장 완료');
    } else {
      assert.equal(await browser.eval(`getComputedStyle(document.querySelector('${marker}')).animationName`), 'none', '동작 줄이기');
      assert.equal(await browser.eval('window.markerEntrances'), 0);
    }
    const layout = await browser.eval(`(() => {
      const marker = document.querySelector('${marker}').getBoundingClientRect();
      const clock = document.querySelector('.hud .clock').getBoundingClientRect();
      const menu = document.querySelector('${menu}').getBoundingClientRect();
      return { width: marker.width, height: marker.height, left: marker.left - clock.left,
        gap: marker.top - clock.bottom, belowMenu: marker.top > menu.bottom };
    })()`);
    assert.ok(Math.abs(layout.width - 220) < 1 && layout.height >= 47.9 && Math.abs(layout.left) < 1);
    assert.ok(layout.gap > 0 && layout.belowMenu, '시계 왼쪽 맞춤과 상단 조작 비겹침');
    await captureScene(`hud-pending-${width}`);
    if (width === 320) {
      assert.equal(await browser.eval(`(() => {
        const root = document.documentElement;
        root.style.fontSize = '150%';
        const marker = document.querySelector('${marker}');
        const rect = marker.getBoundingClientRect();
        const fits = rect.left >= 0 && rect.right <= visualViewport.width && marker.scrollWidth <= marker.clientWidth;
        root.style.removeProperty('font-size');
        return fits;
      })()`), true, '320px 150% 읽기 설정에서 표식이 화면을 넘지 않음');
    }
    await openSchedule();
    await waitFor(has(agenda, rumor), '공개 일정을 알린 원문 헤드라인');
    assert.equal(await browser.eval(has(agenda, result) + ' || false'), false);
    await browser.shot(resolve(shots, `schedule-pending-${width}.png`));
    if (buy) {
      await press(`${agenda} .company-announcement-link:not([data-news-id])`, stock);
      await waitFor(`${has(detail + ' .bar .nm', stock)} && !${exists(agenda)}`, '일정에서 종목 상세로 전환');
      await waitFor(`document.querySelector('.sheet.open').getAnimations().every(animation => animation.playState === 'finished')`,
        '일정에서 전환한 주식 시트 열기 연출 완료');
      await press(`${detail} [aria-label="종목 목록으로"]`);
      await waitFor(`!${exists(detail)}`);
      await closePhone();
    } else {
      await press('.chapter-more [aria-label="메뉴 닫기"]');
    }
    await openPhone('뉴스');
    await waitFor(exists(feed));
    assert.equal(await browser.eval(has(feed, result) + ' || false'), false, '14:21 뉴스 탭에 실적 결과 미공개');
    if (buy) {
      await press('.sheet.open .tabs button', '종목');
      const row = '.discover-list button:is(.stock-row, .row)';
      const other = await waitFor(`(() => {
        return [...document.querySelectorAll('${row} .nm .t11')].find(name => name.textContent !== '${stock}')?.textContent;
      })()`);
      await press(row, other);
      await waitFor(has(`${detail} .bar .nm`, other));
      await touchCenter(menu);
      await press(scheduleTab);
      await press(`${agenda} .company-announcement-link:not([data-news-id])`, stock);
      await waitFor(`${has(`${detail} .bar .nm`, stock)} && !${exists('.chapter-more')}`,
        '종목 상세에서 일정을 열고 다른 종목을 고르면 새 종목에 남음');
      await browser.eval('void history.back()');
      await waitFor(`${exists('.sheet.open .tabs')} && !${exists(detail)}`, '선택한 종목의 뒤로 가기는 주식 목록으로 이동');
    }
    await closePhone();
    if (buy) {
      await waitFor(exists(marker));
      assert.equal(await browser.eval('window.markerEntrances'), 1, '메뉴와 주식을 다녀와도 등장을 반복하지 않음');
    }
    await press(marker);
    await waitFor(has(detail + ' .bar .nm', stock), '표식에서 배달이요 종목 상세로 바로 이동');
    await waitFor(has(`${detail} .company-announcement`, planned));
    await waitFor(has(`${detail} .company-announcement`, '발표까지 1분'));
    await waitFor(has(`${detail} .trade-main-price`, won(prices.before)));
    await browser.shot(resolve(shots, `pending-${width}.png`));
    await closePhone();
    await press(marker);
    await press(`${detail} .act.buy`);
    await press('.trade-quantity input');
    await browser.send('Input.insertText', { text: '2' });
    await touchCenter(menu, '.chapter-phone-shade');
    await waitFor(`!${exists('.sheet.open, .chapter-more, .trade-order')}`, '주문 입력 중 메뉴 좌표는 기존처럼 주문과 주식 시트를 접음');
    assert.equal(await browser.eval(`${saved}.then(progress => progress.account.holdings[${JSON.stringify(stockId)}])`), undefined,
      '메뉴 좌표 터치로 주문이 체결되지 않음');
    await press(marker);
    if (buy) await trade('buy', 861, prices.before);

    await browser.eval(`sessionStorage.intradayCheckClock = ${baseTime + 1000}`);
    await waitFor(`${textAt(clock)} === '14:22'`);
    await waitFor(has(stockArticle, beforeArticleRows ? '실적 발표 기사 보기' : result), '자동 속보 한도가 찬 상태에서 종목 상세에 공시 진입 버튼');
    assert.equal(await browser.eval(exists(article)), false, '이미 사용한 자동 팝업 한도 유지');
    assert.equal(await browser.eval(has(detail, '발표까지') + ' || false'), false);
    await browser.shot(resolve(shots, `released-stock-${width}.png`));
    if (buy) await trade('sell', 862, prices.published);
    await checkStockMenu(width);

    await press(stockArticle);
    await checkArticle('release', width, buy, prices);
    await closeArticle();
    await waitFor(`!${exists(article)}`);
    await closePhone();
    await dismissLifeCards();
    assert.equal(await browser.eval(exists('.announcement-marker')), false, '당일 발표가 공개되면 표식 제거');
    await captureScene(`hud-released-${width}`);
    await openSchedule();
    const resultLink = `${agenda} [data-news-id="2026-01-14-c0:miss"]`;
    const noticeLink = `${agenda} [data-news-id="2026-01-14-c0:rumor"]`;
    await waitFor(has(resultLink, stock));
    await press(resultLink);
    await waitFor(has(`${article} .company-intraday`, buy ? pnl : '0주'));
    if (buy) await closeArticle();
    else await browser.eval('void history.back()');
    await waitFor(`document.activeElement === document.querySelector('${resultLink}')`, '기사를 닫으면 일정의 해당 링크로 초점 복귀');
    await press(noticeLink);
    await waitFor(has(`${article} .hd`, rumor));
    await escape();
    await waitFor(`document.activeElement === document.querySelector('${noticeLink}')`, 'Escape로 원문 링크에 초점 복귀');
    await press('.chapter-more [aria-label="메뉴 닫기"]');

    await waitFor(`!${exists('.chapter-more')}`, '메뉴를 닫은 뒤 재접속');
    await waitFor(`${saved}.then(progress => progress?.play.seen.includes('2026-01-14-c0:miss'))`, '공시 읽음이 저장됨');
    // 메뉴를 닫을 때의 화면 내 뒤로 가기와 구분해 새 방문으로 재접속한다.
    const returnUrl = new URL(url);
    returnUrl.searchParams.set('intraday-resume', String(width));
    await resume(returnUrl.href);
    await openPhone('뉴스');
    await press(feedRow, result);
    await waitFor(has(`${article} .company-intraday`, buy ? pnl : '0주'), '이어하기 뒤에도 공시 당시 평가 손익 유지');
    await waitFor(`document.querySelector('${article}')?.getAnimations().every(animation => animation.playState === 'finished')`,
      '관련 종목으로 들어가기 전 기사 연출 완료');
    await touchCenter(`${article} .news-related`);
    await waitFor(has(`${detail} .bar .nm`, stock));
    await press(`${detail} [aria-label="뉴스 목록으로"]`);
    await waitFor(`${exists(feed)} && !${exists(detail)}`);
    console.log(`PASS ${width}px ${buy ? '14:21 5주 매수·14:22 매도' : '관망'} · 종목 메뉴 첫 터치·설정·기사 및 차트 복귀·주문 입력 · 자동 속보 한도 · 장면과 일정에서 종목 열기 · 원문과 결과 기사 복귀 · 이어하기와 뉴스 복귀`);
  }
  console.log(`캡처 ${shots}`);
} finally {
  browser?.close();
  await app?.close();
  await source?.close();
}
