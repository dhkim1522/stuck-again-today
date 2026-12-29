// Verify market close reports, watercolor outcomes, and the AI investment story in the chapter release build.
//   npm run build:chapters
//   node tests/chapter-market-news-watercolors-check.mjs
// NEWS_SITE repeats against a deployed 2.0 origin. NEWS_BUILD and NEWS_SHOTS select the local build and captures.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const build = resolve(process.env.NEWS_BUILD ?? 'out/chapters');
const shots = resolve(process.env.NEWS_SHOTS ?? 'tests/out/market-news-watercolors');
const endpoint = { host: '127.0.0.1', port: 0 };
const site = process.env.NEWS_SITE ? new URL(process.env.NEWS_SITE).href : null;
const sourceMiddleware = { name: 'news-fixture-source', configurePreviewServer(server) {
  server.middlewares.use((request, response, next) => {
    if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) source.middlewares(request, response, next);
    else next();
  });
} };
let source, app, browser;

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(80);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1000)}`);
}

async function availablePort() {
  const probe = createPortProbe();
  return await new Promise((resolvePort, reject) => {
    probe.once('error', reject);
    probe.listen(0, endpoint.host, () => {
      const port = probe.address().port;
      probe.close(error => error ? reject(error) : resolvePort(port));
    });
  });
}

async function press(selector, match = []) {
  const point = await waitFor(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(node =>
      node.getClientRects().length && ${JSON.stringify(match)}.every(text => node.innerText.includes(text)));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, `화면 조작 ${match.join(' ') || selector}`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function setProgress(progress, date, minute, firstBreaking) {
  const day = dayIndexes[date];
  assert.ok(Number.isSafeInteger(day) && day >= progress.account.startDay, `날짜가 장 시작 이후: ${date} (${day})`);
  const next = structuredClone(progress);
  const at = { day, minute };
  next.account.at = at;
  next.play.clock.game = at;
  next.play.clock.real = 1_800_000_000_000;
  if (firstBreaking) {
    next.play.breaking = { day, minute: firstBreaking.minute, ids: [firstBreaking.id] };
    next.play.seen.push(firstBreaking.id);
  }
  if (next.play.lastSeen) next.play.lastSeen.at = at;
  await browser.goto(`${app.resolvedUrls.local[0]}fixture`);
  await browser.eval(`(async () => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    const db = await new Promise((resolve, reject) => { open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
    try { const tx = db.transaction('progress', 'readwrite'); tx.objectStore('progress').put(${JSON.stringify(next)}, 'current'); await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); }); }
    finally { db.close(); }
  })()`);
  return next;
}

async function launchState(date, minute, width, firstBreaking) {
  await browser.send('Emulation.setDeviceMetricsOverride', { width, height: width === 320 ? 568 : 844, deviceScaleFactor: 1, mobile: true });
  const progress = await setProgress(fixtureProgress, date, minute, firstBreaking);
  const gameUrl = site ?? app.resolvedUrls.local[0];
  await browser.goto(gameUrl);
  if (site) {
    await waitFor('!!document.querySelector(".lobby-start, .lobby-continue")', '공개 주소 게임 진입 화면');
    await browser.eval(`(async () => {
      const open = indexedDB.open('stuck-again-today-chapters', 1);
      const db = await new Promise((resolve, reject) => { open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
      try { const tx = db.transaction('progress', 'readwrite'); tx.objectStore('progress').put(${JSON.stringify(progress)}, 'current'); await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); }); }
      finally { db.close(); }
    })()`);
    await browser.send('Page.reload', { ignoreCache: true });
    await sleep(350);
  }
  await waitFor('!!document.querySelector(".lobby-continue")', '이어하기 로비');
  await press('.lobby-continue', ['이어하기']);
  const lifeCard = `!![...document.querySelectorAll('.modal')].some(node => node.getAttribute('aria-label')?.startsWith('생활:'))`;
  await waitFor(`${lifeCard} || !!document.querySelector(".sheet.open, .sheet:not(.open) .peek-row")`, '생활 카드 또는 장중 화면');
  if (await browser.eval(lifeCard)) {
    const choices = await browser.eval(`[...document.querySelectorAll('.modal[aria-label^="생활:"] button')].map(button => button.innerText.trim())`);
    const choice = ['지금대로 둔다', '사양한다', '흘려듣는다'].find(text => choices.includes(text));
    assert.ok(choice, `생활 카드를 중립 선택으로 닫을 수 있음: ${choices.join('|')}`);
    await press('.modal[aria-label^="생활:"] button', [choice]);
  }
  await waitFor('!!document.querySelector(".sheet.open, .sheet:not(.open) .peek-row")', '장중 화면');
  if (await browser.eval('!!document.querySelector(".sheet:not(.open) .peek-row")')) await press('.sheet:not(.open) .peek-row');
  await press('.sheet.open .tabs button', ['뉴스']);
  await waitFor('!!document.querySelector(".news-feed")', '뉴스 목록');
}

const outcomeCases = [
  { date: '2026-01-29', stock: '우주전자', stockId: 'woozu-elec', title: '우주전자, 발열 시험 탈락 발표 뒤 마감', scene: 'memoryReturn', alt: /붉은 꼬리표.*반송/ },
  { date: '2026-02-27', stock: '로봇친구', stockId: 'robot-chingu', title: '로봇친구, 로봇 500대 수주한 날 마감', scene: 'robotFleet', alt: /물류센터.*운반 로봇/ },
  { date: '2026-07-31', stock: '미래칩스', title: '미래칩스, 메모리 공급 계약 발표 뒤 마감', scene: 'memoryShipment', alt: /메모리 모듈 트레이.*출하 상자/ },
  { date: '2026-08-28', stock: '로봇친구', title: '로봇친구, 시범 운행 해명 뒤 마감', scene: 'robotTrialReturn', alt: /빈 통로.*로봇 한 대.*반환 상자/ },
];

const percent = new Intl.NumberFormat('ko-KR', { style: 'percent', signDisplay: 'exceptZero',
  minimumFractionDigits: 1, maximumFractionDigits: 1 });
const won = price => `${price.toLocaleString('ko-KR')}원`;

function expectedCloseReport({ close, base }) {
  const delta = close - base;
  const change = percent.format(close / base - 1);
  const move = delta > 0 ? '올랐다' : '내렸다';
  const body = delta === 0 ? `종가는 ${won(close)}으로 전 거래일 대비 보합(${change})이었다.`
    : `종가는 ${won(close)}으로 전 거래일보다 ${won(Math.abs(delta))}(${change}) ${move}.`;
  return { close, change, body };
}

let fixtureProgress;
let dayIndexes;
try {
  await mkdir(shots, { recursive: true });
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-market-news-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'news-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => { response.setHeader('Content-Type', 'text/html'); response.end('<!doctype html><title>News fixture</title>'); });
    } }],
  });
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint, plugins: [sourceMiddleware] });
  browser = await launch({ width: 390, height: 844, port: await availablePort() });
  await browser.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await browser.goto(app.resolvedUrls.local[0] + 'fixture');
  // 이 검사의 날짜별 발표(1월 29일 발열 시험 탈락 등)는 구판 회복 시장(recoveryLifeMarkets[0])의 확정 대본이다.
  // 바로 시작은 판마다 시드로 새 시장을 만들어 그 날짜에 발표가 없을 수 있으므로, 같은 순서로 고정 시장 저장을 만든다.
  const fixture = await browser.eval(`(async () => {
    const { recoveryLifeMarkets } = await import('/src/data/lifeMarkets.ts');
    const { openChapterMarket } = await import('/src/engine/chapterMarket.ts');
    const { createChapterProgress } = await import('/src/engine/chapterProgress.ts');
    const { FIRST_CHAPTER } = await import('/src/data/firstChapter.ts');
    const { TIME } = await import('/src/data/time.ts');
    const { newGame, playState } = await import('/src/ui/game.ts');
    const { loadChapter, saveChapter } = await import('/src/ui/chapterStore.ts');
    const market = recoveryLifeMarkets[0];
    const { world } = openChapterMarket(market);
    const game = newGame('마감 뉴스 검수', market.entryDate, world);
    game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
    game.account.firstDayDinner = true;
    game.account.firstWeekStories = true;
    game.account.lifeEventAge = FIRST_CHAPTER.age;
    const chapter = createChapterProgress(crypto.randomUUID(), { market, target: 0, age: FIRST_CHAPTER.age }, game.account);
    const saved = await saveChapter(null, { ...chapter, facts: [], play: playState(game) });
    if (!saved.ok) throw new Error(saved.reason);
    const loaded = await loadChapter();
    if (!loaded.ok || loaded.progress.phase !== 'playing') throw new Error('뉴스 검수 저장 상태 오류');
    const { calendar } = world;
    const dates = ['2026-01-14', '2026-01-20', '2026-01-22', '2026-01-23', '2026-01-29', '2026-02-27', '2026-07-31', '2026-08-28'];
    const dayIndexes = Object.fromEntries(dates.map(date => [date, calendar.indexOf(date)]));
    const priorEarningsNews = world.day(dayIndexes['2026-01-22']).news.filter(item =>
      item.date === '2026-01-22' && item.minute >= 540 && item.minute < 670);
    const closePrices = Object.fromEntries(${JSON.stringify(outcomeCases.slice(0, 2).map(({ date, stockId }) => ({ date, stockId })))}.map(({ date, stockId }) => {
      const day = dayIndexes[date];
      return [date, {
        close: world.price(stockId, { day, minute: 930 }),
        base: world.price(stockId, { day: day - 1, minute: 930 }),
      }];
    }));
    const cancelledAiPrice = world.price('kkaebi-ai', { day: dayIndexes['2026-01-23'], minute: 801 });
    return { progress: loaded.progress, dayIndexes, priorEarningsNews, closePrices, cancelledAiPrice };
  })()`);
  fixtureProgress = fixture.progress;
  dayIndexes = fixture.dayIndexes;
  const outcomes = outcomeCases.map(entry => fixture.closePrices[entry.date]
    ? { ...entry, ...expectedCloseReport(fixture.closePrices[entry.date]) } : entry);
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: 'Date.now = () => Number(sessionStorage.newsCheckTime ?? 1800000000000);' });

  // 15:30 has no report; at 15:31 the matching close report appears exactly once.
  for (const entry of [outcomes[0], outcomes[1]]) {
    await launchState(entry.date, 15 * 60 + 30, 390);
    const absent = await browser.eval(`[...document.querySelectorAll('.news-feed .article-title')].filter(e => e.textContent === ${JSON.stringify(entry.title)}).length`);
    assert.equal(absent, 0, `${entry.date} 15:30 마감 기사 미노출`);
    await press('.sheet.open .tabs button', ['종목']);
    await press('.discover-list button.stock-row', [entry.stock]);
    await waitFor(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent === ${JSON.stringify(entry.stock)}`, `${entry.stock} 15:30 종목 상세`);
    const closeQuote = await browser.eval(`(() => ({ label: document.querySelector('.stock-chart-price-label')?.textContent, price: document.querySelector('.stock-chart-detail-price .trade-main-price .total')?.textContent.replace(/\\D/g, ''), lastPrice: document.querySelector('.stock-chart-canvas')?.dataset.lastPrice, lastMinute: document.querySelector('.stock-chart-canvas')?.dataset.lastMinute }))()`);
    assert.equal(closeQuote.label, '정규장 종가', `${entry.stock} 15:30 정규장 종가 라벨`);
    assert.equal(Number(closeQuote.price), entry.close, `${entry.stock} quote 15:30 종가`);
    assert.equal(Number(closeQuote.lastPrice), entry.close, `${entry.stock} 마지막 1분봉 15:30 종가`);
    assert.equal(Number(closeQuote.lastMinute), 930, `${entry.stock} 마지막 1분봉 시각`);
    await press('.stock-chart-periods button', ['일']);
    await waitFor(`document.querySelector('.stock-chart-periods button[aria-pressed="true"]')?.textContent === '일' && Number(document.querySelector('.stock-chart-canvas')?.dataset.lastPrice) === ${entry.close}`, `${entry.stock} 15:30 일봉 종가`);
    await launchState(entry.date, 15 * 60 + 31, 390);
    const matches = await browser.eval(`[...document.querySelectorAll('.news-feed button.article-row')].filter(e => e.querySelector('.article-title')?.textContent === ${JSON.stringify(entry.title)}).length`);
    assert.equal(matches, 1, `${entry.date} 15:31 마감 기사 1회 노출`);
    const move = await browser.eval(`([...document.querySelectorAll('.news-feed button.article-row')].find(e => e.querySelector('.article-title')?.textContent === ${JSON.stringify(entry.title)})?.innerText ?? '')`);
    assert.ok(move.includes(entry.stock), `${entry.date} 관련 종목 표시`);
    if (entry.change) assert.ok(move.includes(entry.change), `${entry.date} 장중 등락 표시`);
  }

  for (const [index, entry] of outcomes.entries()) {
    const width = index === 0 ? 320 : 390;
    await launchState(entry.date, 15 * 60 + 31, width);
    await press('.news-feed button.article-row', [entry.title]);
    await waitFor('!!document.querySelector(".modal.nw")', `${entry.title} 기사 상세`);
    const article = await waitFor(`(() => { const img=document.querySelector('.modal.nw img'); return img && img.complete && img.naturalWidth > 0 ? { title: document.querySelector('.modal.nw .hd')?.textContent, body: document.querySelector('.modal.nw .txt')?.textContent, src: img.currentSrc, alt: img.alt, width: img.naturalWidth } : null; })()`, `${entry.title} 수채화 디코딩`);
    assert.match(article.src, new RegExp(entry.scene));
    assert.match(article.alt, entry.alt);
    assert.ok(article.alt.length > 15);
    if (entry.body) assert.ok(article.body.includes(entry.body));
    if (index < 2) await browser.shot(resolve(shots, index === 0 ? 'close-report-jan29-320.png' : 'close-report-feb27-390.png'));
    await press('.news-related');
    await waitFor(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent === ${JSON.stringify(entry.stock)}`, `${entry.stock} 종목 상세`);
    if (entry.close) {
      const quote = await browser.eval(`(() => ({ label: document.querySelector('.stock-chart-price-label')?.textContent, price: document.querySelector('.stock-chart-detail-price .trade-main-price .total')?.textContent.replace(/\\D/g, ''), after: document.querySelector('.stock-chart-detail-price .after')?.innerText }))()`);
      assert.equal(quote.label, '정규장 종가', `${entry.stock} 15:31 가격 라벨`);
      assert.equal(Number(quote.price), entry.close, `${entry.stock} 마감 기사와 quote 정규장 종가 일치`);
      assert.ok(quote.after?.includes('애프터'), `${entry.stock} 애프터 가격을 별도 라인으로 표시`);
      const canvas = await browser.eval(`(() => { const c=document.querySelector('.stock-chart-canvas'); c?.focus(); return c?.getAttribute('aria-valuenow'); })()`);
      assert.ok(canvas, `${entry.stock} 차트에 접근 가능`);
      await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
      await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
      const previousBar = await browser.eval(`document.querySelector('.stock-chart-canvas')?.getAttribute('aria-valuetext')`);
      assert.ok(previousBar.includes('15:30') && previousBar.includes(entry.close.toLocaleString('ko-KR') + '원'), `${entry.stock} 차트에서 선택한 15:30 정규장 봉 종가`);
    }
    await press('.stock-detail [aria-label="뉴스 목록으로"]');
    await waitFor('!!document.querySelector(".news-feed") && !document.querySelector(".stock-detail")', '뉴스 목록 복귀');
  }

  const aiArticles = [
    { date: '2026-01-20', minute: 621, width: 390, title: '생각회로, AI 가속기 공급 계약', scene: 'cleanRoom', direction: '▲ 호재', subject: '생각회로' },
    { date: '2026-01-22', minute: 671, width: 390, title: 'AI 구독 늘자 서버 사용량도 증가', scene: 'earningsDesk', direction: '▲ 호재' },
    { date: '2026-01-23', minute: 801, width: 320, title: '클라우드 업체, 2차 설비 발주 철회', scene: 'ai-order-cancelled', direction: '▼ 악재' },
  ];
  for (const entry of aiArticles) {
    const cancelling = entry.scene === 'ai-order-cancelled';
    const earnings = entry.scene === 'earningsDesk';
    const [first, second] = fixture.priorEarningsNews;
    if (earnings) assert.deepEqual(fixture.priorEarningsNews.map(item => item.minute), [585, 653]);
    const initial = earnings ? 652 : cancelling ? entry.minute - 1 : entry.minute;
    await launchState(entry.date, initial, entry.width, earnings ? first : undefined);
    const showsInFeed = title =>
      `[...document.querySelectorAll('.news-feed .article-title')].some(node => node.textContent === ${JSON.stringify(title)})`;
    const tick = async minute => {
      await browser.eval(`sessionStorage.newsCheckTime = "${1_800_000_000_000 + (minute - initial) * 1000}"`);
      const display = [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':');
      await waitFor(`document.querySelector('.hud .clock .crow .t14')?.textContent.trim() === "${display}"`, `시계 ${display}`);
    };
    if (earnings) {
      await tick(653);
      await waitFor(showsInFeed(second.title), '10:53 일반 기사는 뉴스 탭에 기록');
      assert.equal(await browser.eval('!!document.querySelector(".modal.nw")'), false, '09:45 이후 10:53 기사에는 두 번째 속보를 쓰지 않음');
      await tick(661);
      await tick(670);
    }
    if (cancelling || earnings) {
      assert.equal(await browser.eval(showsInFeed(entry.title)), false, '가격 반영 분에는 주요 기사를 공개하지 않음');
      await tick(entry.minute);
      await waitFor(`document.querySelector('.modal.nw .hd')?.textContent === ${JSON.stringify(entry.title)}`, `자동 속보 ${entry.title}`);
      await press('.modal.nw .news-actions button', ['닫기']);
      await waitFor('!document.querySelector(".modal.nw")', '자동 속보 닫기');
      await waitFor(showsInFeed(entry.title), '주요 기사가 뉴스 탭에도 남음');
    }
    await press('.news-feed button.article-row', [entry.title]);
    const image = await waitFor(`(() => {
      const img = document.querySelector('.modal.nw img');
      return img?.complete && img.naturalWidth > 0 ? { src: img.currentSrc, alt: img.alt } : null;
    })()`, `${entry.title} 수채화 디코딩`);
    assert.match(image.src, new RegExp(entry.scene));
    assert.equal(await browser.eval("document.querySelector('.modal.nw .vd')?.textContent"), entry.direction);
    if (earnings) {
      assert.match(await browser.eval("document.querySelector('.modal.nw .txt')?.textContent"), /추가 설비 발주는 아직 계약되지 않았다/);
      await browser.shot(resolve(shots, 'ai-investment-earnings-390.png'));
    }
    if (cancelling) {
      assert.match(image.alt, /빈 증설 서버 랙.*기존 서버/);
      const body = await browser.eval("document.querySelector('.modal.nw .txt')?.textContent");
      assert.match(body, /생각회로의 1차 공급은 이어진다/);
      await browser.shot(resolve(shots, 'ai-order-cancelled-320.png'));
    }

    await press('.news-related', ['관련 종목 보기']);
    if (entry.subject) {
      await waitFor(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent === ${JSON.stringify(entry.subject)}`, '공급 계약의 당사자 종목 상세');
      await sleep(300);
      await browser.shot(resolve(shots, 'ai-contract-company-390.png'));
      await press('.stock-detail [aria-label="뉴스 목록으로"]');
      await waitFor('!!document.querySelector(".news-feed:not([hidden])")', '계약 기사에서 뉴스 목록 복귀');
    } else {
      await waitFor(`document.querySelector('.discover-list .sectors [aria-pressed="true"]')?.textContent === '반도체·AI'`, '업종 기사는 반도체·AI가 선택된 종목 목록으로 이동');
      const names = await browser.eval(`[...document.querySelectorAll('.discover-list .stock-row .nm .t11')].map(node => node.textContent)`);
      for (const stock of ['깨비AI', '로봇친구', '생각회로', '미래칩스']) assert.ok(names.includes(stock), `반도체·AI 목록에 ${stock} 있음`);
      if (cancelling) {
        await sleep(300);
        await browser.shot(resolve(shots, 'ai-order-affected-stocks-320.png'));
        await press('.discover-list button.stock-row', ['깨비AI']);
        await waitFor("document.querySelector('.stock-detail .bar .nm .t11b')?.textContent === '깨비AI'", '깨비AI 종목 상세');
        assert.equal(Number(await browser.eval("document.querySelector('.stock-chart-canvas')?.dataset.lastPrice")), fixture.cancelledAiPrice);
        assert.equal(await browser.eval("document.querySelector('.stock-chart-canvas')?.dataset.lastMinute"), '801');
        assert.equal(await browser.eval("document.querySelector('.stock-news .article-title')?.textContent"), entry.title);
      }
    }
    await browser.eval('sessionStorage.removeItem("newsCheckTime")');
  }

  // The Jan 14 disclosure is after midnight, so there is no same-day close report.
  const late = outcomes[0];
  await launchState('2026-01-14', 15 * 60 + 31, 390);
  const lateTitle = '미래칩스, 메모리 공급 계약 발표 뒤 마감';
  assert.equal(await browser.eval(`document.querySelectorAll('.news-feed .article-title').length && [...document.querySelectorAll('.news-feed .article-title')].filter(e => e.textContent === ${JSON.stringify(lateTitle)}).length`), 0, '늦은 1/14 발표는 당일 마감 기사 없음');
  await press('.sheet.open [aria-label="주식 닫기"]');
  if (await browser.eval("!![...document.querySelectorAll('.modal')].some(node => node.getAttribute('aria-label')?.startsWith('생활:'))")) await press('.modal button', ['사양한다']);
  await press('button[aria-label="메뉴"]');
  const chapterTabs = await browser.eval(`[...document.querySelectorAll('.chapter-more-tabs button')].map(button => button.textContent.trim())`);
  assert.deepEqual(chapterTabs, ['내 정보', '자산', '일정', '설정'], '2.0 메뉴에는 구판의 수첩·사건 도감이 없음');
  assert.equal(browser.logs.filter(line => /^(error|EXCEPTION)/.test(line)).length, 0, '브라우저 콘솔 오류 없음');
  console.log(`PASS 실제 출시 빌드 ${site ?? app.resolvedUrls.local[0]} · 15:30/15:31 경계·중복 없음 · 기존 4개 수채화와 새 기사 3개 · 11:11·13:21 자동 속보 · 관련 종목과 분봉 · 320×568/390×844 · 캡처 ${shots}`);
} finally {
  browser?.close();
  await app?.close();
  await source?.close();
}
