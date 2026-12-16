// npm run prepare:chapter-markets && NEWS_FIXTURE=/tmp/news-progress.json node tests/chapter-news-return-check.mjs
// BASE를 지정하면 같은 NEWS_FIXTURE로 배포용 2.0 빌드를 검사한다. NEWS_SHOTS로 캡처 경로를 지정할 수 있다.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const { BASE, NEWS_FIXTURE, NEWS_SHOTS, NEWS_VIEWPORT, CHROME_PORT } = process.env;
const sectors = ['반도체·AI', '방산', '정유', '제약·바이오', '플랫폼', '엔터', '항공·여행', '2차전지·자동차', '금융', '식품·유통'];
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const feed = select('.news-feed');
const newsRow = '.news-feed button.article-row';
const discover = select('.discover-list');
const discoverRow = '.discover-list button.stock-row';
const discoverSearch = '.discover-list input[type="search"]';
const related = '.news-actions .news-related';
const newsBack = '.stock-detail [aria-label="뉴스 목록으로"]';
const stockBack = '.stock-detail [aria-label="종목 목록으로"]';

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = value ? store.put(value, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}

async function waitFor(page, expression, label = expression) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(50);
  }
  throw new Error(`${label} — ${(await page.text()).slice(0, 350)}`);
}

function hitTarget(selector, label, subjects, excludeSubjects) {
  for (const el of document.querySelectorAll(selector)) {
    const subject = el.querySelector('.article-move .sub')?.textContent;
    const name = el.querySelector('.nm .t11')?.textContent ?? el.textContent.trim();
    if (el.disabled || !el.getClientRects().length || (label && name !== label)) continue;
    if (subjects && !subjects.includes(subject)) continue;
    if (excludeSubjects && excludeSubjects.includes(subject)) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (el.contains(document.elementFromPoint(x, y))) return { x, y, subject };
  }
  return null;
}

const point = (page, selector, label = null, subjects = null, excludeSubjects = null) => waitFor(page,
  `(${hitTarget})(...${JSON.stringify([selector, label, subjects, excludeSubjects])})`, label ?? selector);

async function click(page, { x, y }) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

const tap = async (page, selector, label) => click(page, await point(page, selector, label));

async function scrollPoint(page, selector) {
  return page.eval(`(() => {
    const { left, top, width, height } = ${select(selector)}.getBoundingClientRect();
    return { x: left + width / 2, y: top + height * .78, bottom: top + height * .4 };
  })()`);
}

async function swipe(page, selector) {
  const { x, y, bottom } = await scrollPoint(page, selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let step = 1; step <= 8; step++) {
    await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (bottom - y) * step / 8 }] });
    await sleep(20);
  }
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const progress = (page, value) => page.eval(`(${progressSlot})(${value ? JSON.stringify(value) : ''})`);
const tab = (page, label) => tap(page, '.sheet.open .tabs button', label);
const browserBack = async page => {
  await waitFor(page, 'history.state?.inGame', '게임 브라우저 방문 기록');
  await page.eval('history.back()');
};

async function initGame(page, fixture, minute, offset = 0) {
  const saved = structuredClone(fixture);
  const at = { day: saved.account.startDay + offset, minute };
  saved.runId = `${saved.runId}-${offset}-${minute}`;
  saved.account.at = at;
  saved.play.clock = { ...saved.play.clock, game: at, speed: 1 };
  saved.play.lastSeen.at = at;
  await progress(page, saved);
  await page.send('Page.reload', { ignoreCache: true });
  await tap(page, '.lobby-continue');
}

async function capture(page, name) {
  if (NEWS_SHOTS) await page.shot(join(NEWS_SHOTS, name));
}

async function readCompany(page) {
  const candidate = await point(page, newsRow, null, null, ['시장 전체', ...sectors]);
  const before = await page.eval(`(() => {
    const row = document.elementFromPoint(${candidate.x}, ${candidate.y}).closest('button.article-row');
    window.newsReturnContext = { feed: ${feed}, row };
    return { top: ${feed}.scrollTop, title: row.querySelector('.article-title').textContent, unread: !!row.querySelector('.article-unseen') };
  })()`);
  assert.ok(before.top > 0, '뉴스 목록이 실제로 내려가 있는 상태에서 기사를 선택');
  await click(page, candidate);
  await waitFor(page, `${select('.modal.nw[data-scope="company"] .hd')}?.textContent === ${JSON.stringify(before.title)}`, '선택한 기업 기사');
  await tap(page, related);
  await waitFor(page, `${select('.stock-detail .bar .nm .t11b')}?.textContent === ${JSON.stringify(candidate.subject)}`, '기사에 나온 종목 상세');
  assert.equal(await page.eval(`${feed}.hidden && !${feed}.getClientRects().length`), true, '상세에서는 숨겨진 뉴스 목록');
  return before;
}

async function verifyNewsReturn(page, before, filter) {
  await waitFor(page, `${feed} && !${feed}.hidden && !${select('.stock-detail')}`, '뉴스 목록으로 복귀');
  const result = await page.eval(`(() => {
    const { feed, row } = window.newsReturnContext || {};
    return {
      sameFeed: ${feed} === feed,
      focused: document.activeElement === row,
      top: feed?.scrollTop,
      filter: feed?.querySelector('.ui-filter-group [aria-pressed="true"]')?.textContent,
      unread: !!row?.querySelector('.article-unseen'),
      newsTab: ${select('.sheet.open .tabs [aria-current="page"]')}?.textContent.trim(),
    };
  })()`);
  assert.deepEqual(result, { sameFeed: true, focused: true, top: before.top, filter, unread: false, newsTab: '뉴스' });
}

function discoverState() {
  const list = document.querySelector('.discover-list');
  const sectors = list.querySelector('.sectors');
  return {
    query: list.querySelector('input').value,
    sort: list.querySelector('.sort').textContent,
    sector: sectors.querySelector('[aria-pressed="true"]').textContent,
    top: list.scrollTop,
    left: sectors.scrollLeft,
  };
}

async function openDiscoverStock(page, keyboard = false) {
  const candidate = await point(page, discoverRow);
  const name = await page.eval(`(() => {
    const row = document.elementFromPoint(${candidate.x}, ${candidate.y}).closest('button.stock-row');
    window.discoverReturnContext = { list: ${discover}, row };
    return row.querySelector('.nm .t11').textContent;
  })()`);
  const before = await page.eval(`(${discoverState})()`);
  if (keyboard) {
    assert.equal(await page.eval(`(() => {
      const row = window.discoverReturnContext.row;
      row.focus({ preventScroll: true });
      return document.activeElement === row;
    })()`), true, '스크롤을 유지하며 보이는 종목에 초점');
    for (const type of ['keyDown', 'keyUp']) {
      await page.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
    }
  } else await click(page, candidate);
  await waitFor(page, `${select('.stock-detail .bar .nm .t11b')}?.textContent === ${JSON.stringify(name)}`, '선택한 종목 상세');
  assert.equal(await page.eval(`${discover}?.hidden === true && !${discover}.getClientRects().length`), true, '상세에서는 숨겨진 종목 목록');
  return before;
}

async function verifyDiscoverReturn(page, before) {
  await waitFor(page, `${discover} && !${discover}.hidden && !${select('.stock-detail')}`, '종목 목록으로 복귀');
  assert.deepEqual(await page.eval(`(${discoverState})()`), before, '검색어·정렬·업종·가로와 세로 스크롤 복원');
  assert.equal(await page.eval(`${discover} === window.discoverReturnContext?.list &&
    document.activeElement === window.discoverReturnContext.row`), true, '같은 목록에서 선택한 종목에 초점 복원');
}

async function readScope(page, subjects) {
  const subject = await page.eval(`(() => {
    const row = [...document.querySelectorAll(${JSON.stringify(newsRow)})].find(el =>
      ${JSON.stringify(subjects)}.includes(el.querySelector('.article-move .sub').textContent));
    row?.scrollIntoView({ block: 'center' });
    return row?.querySelector('.article-move .sub').textContent;
  })()`);
  assert.ok(subject, `재현용 뉴스 목록에 ${subjects.join(', ')} 기사 있음`);
  await click(page, await point(page, newsRow, null, [subject]));
  await tap(page, related);
  return subject;
}

let server, page;
try {
  if (!BASE) {
    server = await createServer({ mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
    await server.listen();
  }
  const base = BASE ?? server.resolvedUrls.local[0];
  const [width, height] = NEWS_VIEWPORT === '320' ? [320, 568] : [390, 844];
  page = await launch({ width, height, port: Number(CHROME_PORT ?? 9457) });
  await page.goto(base, 100);
  await waitFor(page, exists('.lobby-start'));
  let fixture;
  if (BASE) {
    assert.ok(NEWS_FIXTURE, 'BASE를 쓰려면 NEWS_FIXTURE를 지정한다.');
    fixture = JSON.parse(await readFile(NEWS_FIXTURE, 'utf8'));
  } else {
    fixture = await page.eval(`(async () => {
      const { beginChapter } = await import('/src/ui/chapterPlay.ts');
      const { loadChapter } = await import('/src/ui/chapterStore.ts');
      const { tick, touch, save } = await import('/src/ui/game.ts');
      const { STOCKS } = await import('/src/data/stocks.ts');
      const { lifeAlertKey, lifeCardKey } = await import('/src/ui/popups.ts');
      const start = await beginChapter('뉴스 복귀 검수', null, reason => { throw new Error(reason); });
      if (!start.ok) throw new Error(start.reason);
      const { game } = start.session;
      game.clock.game = { day: game.account.startDay + 5, minute: 570 };
      game.clock.real = Date.now();
      game.account.holdings = Object.fromEntries(STOCKS.filter(stock => ['semi', 'defense'].includes(stock.sector))
        .map(stock => [stock.id, { qty: 1, avg: 10000 }]));
      touch(game, tick(game));
      // Keep unrelated life popups out of the way without marking market articles read.
      game.seen.push(...game.account.cards.flatMap(card => [lifeCardKey(card), lifeAlertKey(card)]));
      if (!(await save(game))) throw new Error('장중 계좌 준비 실패');
      return (await loadChapter()).progress;
    })()`);
    if (NEWS_FIXTURE) await writeFile(NEWS_FIXTURE, JSON.stringify(fixture));
  }
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.newsClock = ${fixture.play.clock.real}; Date.now = () => window.newsClock;`,
  });
  await initGame(page, fixture, 570, 5);
  await tap(page, '.sheet .peek-row');
  await tab(page, '뉴스');
  let allCount;
  for (const filter of ['전체', '내 종목 관련']) {
    await tap(page, '.news-feed .ui-filter-group button', filter);
    const count = await page.eval(`document.querySelectorAll(${JSON.stringify(newsRow)}).length`);
    if (filter === '전체') allCount = count;
    else assert.ok(count > 5 && count < allCount, '보유 종목 필터로 표시하는 기사 수가 줄어듦');
    if (width === 320) {
      const beforeSwipe = await page.eval(`${feed}.scrollTop`);
      await swipe(page, '.news-feed');
      await waitFor(page, `${feed}.scrollTop > ${beforeSwipe}`, '터치 스크롤이 반영된 뉴스 목록');
      await sleep(260);
    } else {
      const deltaY = filter === '전체' ? 125 : 110;
      const targetTop = await page.eval(`Math.min(${feed}.scrollTop + ${deltaY}, ${feed}.scrollHeight - ${feed}.clientHeight)`);
      const { x, y } = await scrollPoint(page, '.news-feed');
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY });
      await waitFor(page, `${feed}.scrollTop >= ${targetTop - 1}`, '휠 입력이 반영된 뉴스 목록');
    }
    const first = await readCompany(page);
    if (filter === '전체') assert.equal(first.unread, true, '처음 여는 기사에 읽지 않음 표시가 있었음');
    await capture(page, filter === '전체' ? `detail-${width}.png` : `filtered-detail-${width}.png`);
    await tap(page, newsBack);
    await verifyNewsReturn(page, first, filter);
    const second = await readCompany(page);
    await browserBack(page);
    await verifyNewsReturn(page, second, filter);
    await capture(page, filter === '전체' ? `all-return-${width}.png` : `filtered-return-${width}.png`);
  }
  console.log(`PASS Chrome ${width}×${height} 전체·내 종목 관련, 실제 스크롤, 상단·브라우저 뒤로, 동일 문서와 기사 읽음·초점`);

  const trade = await readCompany(page);
  await tap(page, '.stock-detail .act.buy');
  await waitFor(page, exists('.trade-order'));
  await browserBack(page);
  await waitFor(page, `!${select('.trade-order')} && ${exists(newsBack)}`, '주문 뒤로가기는 종목 상세');
  await tap(page, '.stock-detail .act.buy');
  await tap(page, '.trade-order input');
  await page.send('Input.insertText', { text: '1' });
  await tap(page, '.trade-order .acts button', '1주 매수');
  await waitFor(page, `${select('.trade-done')}?.textContent.includes('1주를 매수했어요')`, '1주 체결');
  await tap(page, '.trade-done button', '확인');
  assert.equal((await progress(page)).account.ledger.filter(entry => entry.kind === 'buy').length, 1, '1주 매수 기록');
  await tap(page, newsBack);
  await verifyNewsReturn(page, trade, '내 종목 관련');
  console.log('PASS 뉴스에서 열린 종목의 주문 브라우저 뒤로, 실제 1주 체결과 확인 뒤 뉴스 목록 복귀');

  await tab(page, '종목');
  await tap(page, '.discover-list .sectors button', '반도체·AI');
  await tap(page, '.discover-list .sort', '상승률순');
  await tap(page, discoverSearch);
  await page.send('Input.insertText', { text: '미래' });
  await waitFor(page, `${select(`${discoverRow} .nm .t11`)}?.textContent === '미래칩스'`, '업종 안에서 검색한 미래칩스');
  const filtered = await openDiscoverStock(page);
  assert.deepEqual(filtered, { query: '미래', sort: '하락률순', sector: '반도체·AI', top: 0, left: 0 });
  await tap(page, stockBack);
  await verifyDiscoverReturn(page, filtered);
  await capture(page, `discover-filtered-return-${width}.png`);

  await tap(page, '.discover-list .sectors button', '모든 업종');
  await tap(page, discoverSearch);
  await page.eval('document.activeElement.select()');
  await page.send('Input.insertText', { text: 'ㄱ' });
  await waitFor(page, `${select(discoverSearch)}?.value === 'ㄱ'`, '여러 종목을 찾는 초성 검색');
  const { x, y } = await point(page, '.discover-list .sectors');
  await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 180, deltaY: 0 });
  const scroll = await scrollPoint(page, '.discover-list');
  await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: scroll.x, y: scroll.y, deltaX: 0, deltaY: 550 });
  await waitFor(page, `${discover}.scrollTop >= 500 && ${select('.discover-list .sectors')}.scrollLeft > 0`, '종목 목록과 업종 줄의 실제 스크롤');
  const scrolled = await openDiscoverStock(page, true);
  await browserBack(page);
  await verifyDiscoverReturn(page, scrolled);
  await capture(page, `discover-scrolled-return-${width}.png`);

  await tab(page, '내 주식');
  await tab(page, '종목');
  assert.deepEqual(await page.eval(`(${discoverState})()`), { query: '', sort: '상승률순', sector: '모든 업종', top: 0, left: 0 });
  console.log('PASS 종목 검색·정렬·업종·양방향 스크롤, 상단·브라우저 뒤로에서 선택한 종목 초점, 일반 탭 이동');

  // 여섯째 거래일에는 업종 기사와 이미 공개된 거시 기사를 함께 볼 수 있다.
  await initGame(page, fixture, 960, 5);
  if (!(await page.eval(exists('.sheet.open')))) await tap(page, '.sheet .peek-row');
  await tab(page, '뉴스');
  for (const subjects of [sectors, ['시장 전체']]) {
    const subject = await readScope(page, subjects);
    const expected = subject === '시장 전체' ? '모든 업종' : subject;
    await waitFor(page, `${select('.discover-list .sectors [aria-pressed="true"]')}?.textContent === ${JSON.stringify(expected)}`, '관련 업종이 선택된 종목 목록');
    const { query, sort, top } = await page.eval(`(${discoverState})()`);
    assert.deepEqual({ query, sort, top }, { query: '', sort: '상승률순', top: 0 }, '관련 종목으로 들어온 종목 목록은 기본 검색과 정렬로 시작');
    if (subject !== '시장 전체') {
      await tap(page, '.discover-list .sort', '상승률순');
      await tap(page, discoverSearch);
      await page.send('Input.insertText', { text: '미래' });
      await tab(page, '뉴스');
    }
  }
  await tap(page, '.discover-list button.stock-row');
  await tap(page, stockBack);
  assert.ok(await page.eval(exists('.discover-list')));
  await tab(page, '내 주식');
  await page.eval(`(() => {
    const row = [...document.querySelectorAll('.mine-list button.stock-row')].find(el => el.querySelector('.nm .t11')?.textContent === '미래칩스');
    row?.scrollIntoView({ block: 'center' });
  })()`);
  await tap(page, '.mine-list button.stock-row', '미래칩스');
  await page.eval(`${select('.stock-detail .stock-news .article-row')}?.scrollIntoView({ block: 'center' })`);
  const recent = '.stock-detail .stock-news .article-row';
  await page.eval(`window.recentArticle = ${select(recent)}; window.recentArticle.scrollIntoView({ block: 'center' })`);
  await tap(page, recent);
  await tap(page, '.news-actions button', '닫기');
  await waitFor(page, `document.activeElement === window.recentArticle && !${select('.modal.nw')}`, '최근 소식 기사 닫기 후 같은 행에 초점');
  await tap(page, recent);
  await tap(page, related);
  await tap(page, stockBack);
  assert.ok(await page.eval(exists('.mine-list')));
  console.log('PASS 업종·거시 뉴스, 일반 종목·내 주식 상세, 종목 상세에서 다시 연 기사');

  await initGame(page, fixture, 501);
  if (await page.eval(exists('.sheet.open'))) await tap(page, '.sheet.open [aria-label="주식 닫기"]');
  await waitFor(page, '!document.querySelector(".sheet.open, .event-layer.brk")', '08:21 장면에 속보 없음');
  await page.eval(`window.newsClock += ${fixture.play.clock.msPerMinute ?? 1000}`);
  await waitFor(page, `${select('.modal.nw[data-scope="company"] .hd')}?.textContent.includes('미래칩스')`, '장면에서 08:22에 자동으로 뜬 기업 속보');
  await tap(page, related);
  await waitFor(page, `${select('.stock-detail .bar .nm .t11b')}?.textContent === '미래칩스'`);
  await browserBack(page);
  await waitFor(page, exists('.mine-list'), '장면 속보로 들어간 상세는 내 주식으로');
  console.log('PASS 장면 자동 기업 속보 → 미래칩스 상세 → 브라우저 뒤로 내 주식');
} finally {
  page?.close();
  await server?.close();
}
