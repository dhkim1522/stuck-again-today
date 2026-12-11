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
const stock = '배달이요';
const stockId = 'baedal-iyo';
const rumor = '배달이요, 실적 발표 앞두고 목표가 줄상향';
const result = '배달이요, 실적 발표 뒤 목표가 줄하향';
const planned = '1월 16일(금) 14:22';
const detail = '.stock-detail';
const article = '.modal.nw';
const feed = '.news-feed';
const agenda = '.daily-attention';
const lifeCard = '.modal[aria-label^="생활:"]';
const closeArticle = () => press(`${article} .news-actions button:last-child`);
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

async function resume() {
  await browser.send('Page.reload', { ignoreCache: true });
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
  if (!await browser.eval(exists('.sheet.open'))) await press('.sheet:not(.open) .peek-row');
  await press('.sheet.open .tabs button', tab);
}
async function openStock() {
  await openPhone('발견');
  await press('.discover-list button.row', stock);
  await waitFor(has(detail + ' .bar .nm', stock), '배달이요 종목 상세');
}
async function closePhone() {
  await press('.sheet.open [aria-label="주식 닫기"]');
  await waitFor(`!${exists('.sheet.open')}`);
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

async function checkArticle(name, width, buy) {
  await waitFor(has(`${article} .hd`, result), result);
  const summary = `${article} .company-intraday`;
  for (const label of ['33,100원', '-6.6%', '14:21 발표 직전 35,450원 대비']) {
    await waitFor(has(summary, label), label);
  }
  const values = await browser.eval(`[...document.querySelectorAll('${summary} dd')].map(node => node.textContent)`);
  assert.deepEqual(values, buy ? ['5주', '35,450원', '-11,750원'] : ['0주', '0원']);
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
      buttons: [...actions.querySelectorAll('button')].map(button => button.getBoundingClientRect().height),
      actionsBottom: actions.getBoundingClientRect().bottom,
    };
  })()`, '결과 기사와 수채화 디코딩');
  assert.ok(layout.resultBeforeBody && layout.resultBottom <= layout.bodyBottom, '본문 길이와 관계없이 손익이 첫 화면에 보임');
  assert.ok(Math.abs(layout.width - layout.textWidth) < 1, '원래 본문 너비');
  assert.ok(Math.abs(layout.ratio - layout.imageRatio) < 0.02, '원본 비율');
  assert.ok(layout.buttons.every(height => height >= 44) && layout.actionsBottom < (width === 320 ? 568 : 844), '닫기와 관련 종목 조작 영역');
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
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const { chooseCard, sync } = await import('/src/engine/player.ts');
    const { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES } = await import('/src/data/lifeCards.ts');
    const started = await beginChapter('장중 발표 검수', null, reason => { throw new Error(reason); }, true);
    if (!started.ok) throw new Error(started.reason);
    const stored = await loadChapter();
    if (!stored.ok || stored.progress.phase !== 'playing') throw new Error('게임 저장을 만들지 못했어요.');
    const world = started.session.game.world;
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
    return { rumor: at('2026-01-14', 1037), before: at('2026-01-16', 861) };
  })()`);
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Date.now = () => Number(sessionStorage.intradayCheckClock ?? ${baseTime});
    const originalFetch = fetch.bind(window);
    window.fetch = (input, init) => String(input).includes('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : originalFetch(input, init);
  ` });

  await loadScenario(scenarios.rumor, 390);
  await openPhone('뉴스');
  await press(`${feed} button.news`, rumor);
  await waitFor(has(`${article} .company-announcement`, planned), '소문 속 공개 실적 일정');
  await waitFor(has(`${article} .company-announcement`, '회사가 실적 발표 일정을 공개했어요.'));
  assert.equal(await browser.eval(exists(`${article} .company-intraday`)), false);
  assert.equal(await browser.eval(`${has(article, result)} || ${has(article, '33,100원')}`), false, '공시 제목과 시세는 예고에 미리 없음');
  await browser.shot(resolve(shots, 'rumor-390.png'));
  await press(`${article} .news-related`);
  await waitFor(has(`${detail} .company-announcement`, planned));
  await press(`${detail} [aria-label="뉴스 목록으로"]`);
  await waitFor(exists(feed), '관련 종목에서 뉴스 목록으로 복귀');

  for (const [width, buy] of [[390, true], [320, false]]) {
    await loadScenario(scenarios.before, width);
    await openPhone('뉴스');
    await waitFor(exists(feed));
    assert.equal(await browser.eval(has(feed, result) + ' || false'), false, '14:21 뉴스 탭에 실적 결과 미공개');
    await openStock();
    await waitFor(has(`${detail} .company-announcement`, planned));
    await waitFor(has(`${detail} .company-announcement`, '발표까지 1분'));
    await waitFor(has(`${detail} .trade-main-price`, '35,450'));
    await browser.shot(resolve(shots, `pending-${width}.png`));
    if (buy) await trade('buy', 861, 35_450);
    else {
      await press(`${detail} [aria-label="관심 종목"]`);
      await waitFor(`${saved}.then(progress => progress?.account.watch.includes(${JSON.stringify(stockId)}))`);
    }

    await browser.eval(`sessionStorage.intradayCheckClock = ${baseTime + 1000}`);
    await waitFor(`${textAt(clock)} === '14:22'`);
    await waitFor(has(`${detail} .company-announcement-link`, '실적 발표 기사 보기'), '자동 속보 한도가 찬 상태에서 종목 상세에 공시 진입 버튼');
    assert.equal(await browser.eval(exists(article)), false, '이미 사용한 자동 팝업 한도 유지');
    assert.equal(await browser.eval(has(detail, '발표까지') + ' || false'), false);
    await browser.shot(resolve(shots, `released-stock-${width}.png`));
    if (buy) await trade('sell', 862, 33_100);

    await press(`${detail} .company-announcement-link`);
    await checkArticle('release', width, buy);
    await closeArticle();
    await waitFor(`!${exists(article)}`);
    await closePhone();
    await waitFor(`${exists(lifeCard)} || ${exists('.daily-agenda')}`, '달력 또는 남아 있는 생활 카드');
    await dismissLifeCards();
    await press('.daily-agenda');
    await waitFor(has(`${agenda} .company-announcement-link`, stock));
    await press(`${agenda} .company-announcement-link`, stock);
    await waitFor(has(`${article} .company-intraday`, buy ? '-11,750원' : '0주'));
    await closeArticle();
    await waitFor(exists(agenda), '공시를 닫으면 달력으로 복귀');
    await press(`${agenda} .daily-close`, '닫기');

    await waitFor(`${saved}.then(progress => progress?.play.seen.includes('2026-01-14-c0:miss'))`, '공시 읽음이 저장됨');
    await resume();
    await openPhone('뉴스');
    await press(`${feed} button.news`, result);
    await waitFor(has(`${article} .company-intraday`, buy ? '-11,750원' : '0주'), '이어하기 뒤에도 공시 당시 평가 손익 유지');
    await press(`${article} .news-related`);
    await waitFor(has(`${detail} .bar .nm`, stock));
    await press(`${detail} [aria-label="뉴스 목록으로"]`);
    await waitFor(`${exists(feed)} && !${exists(detail)}`);
    console.log(`PASS ${width}px ${buy ? '14:21 5주 매수·14:22 매도' : '관망'} · 자동 속보 한도 · 달력과 종목의 기사 링크 · 이어하기와 뉴스 복귀`);
  }
  console.log(`캡처 ${shots}`);
} finally {
  browser?.close();
  await app?.close();
  await source?.close();
}
