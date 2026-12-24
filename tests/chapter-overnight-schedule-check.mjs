// npm run build:chapters && node tests/chapter-overnight-schedule-check.mjs
// NEWS_SITE repeats against a deployed 2.0 origin. NEWS_BUILD and NEWS_SHOTS select the local build and captures.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer as netServer } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const local = { host: '127.0.0.1', port: 0 };
const shots = resolve(process.env.NEWS_SHOTS ?? 'tests/out/overnight-schedule');
const baseTime = 1_800_000_000_000;
const title = '배달이요, 실적 발표 뒤 목표가 줄하향';
const id = '2026-01-14-c0:miss';
const schedule = '.chapter-schedule';
const menu = '.chapter-more-button';
const closeMenu = '.chapter-more [aria-label="메뉴 닫기"]';
const scheduleTab = '.chapter-more [role="tab"][id$="-schedule-tab"]';
const clock = '.hud .clock .crow .t14';
const hudDate = '.hud .clock > .sub';
const scheduleDate = schedule + ' h2 time';
const feed = '.news-feed:not([hidden])';
const todayResult = schedule + ' h2:has(time) + ul [data-news-id="' + id + '"]';
const newsResult = feed + ' [data-news-id="' + id + '"]';
const peek = '.sheet .peek-row';
const phoneTabs = '.sheet.open .tabs button';
const result = schedule + ' [data-news-id="' + id + '"]';
const article = '.modal.nw';
const closeArticle = article + ' .news-actions button:not(.news-related)';
const summaryAction = '.back-summary-actions button:last-child';
const lifeCard = '.modal[aria-label^="생활:"]';
const element = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${element(selector)}`;
const content = selector => `${element(selector)}?.textContent`;
const includes = (selector, value) => `${content(selector)}?.includes(${JSON.stringify(value)})`;
const textIs = (selector, value) => `${content(selector)} === ${JSON.stringify(value)}`;
const won = value => value.toLocaleString('ko-KR') + '원';
const percent = new Intl.NumberFormat('ko-KR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
let source, app, browser, url;

async function waitFor(expression, label = expression) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(60);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1800)}\n${browser.logs.slice(-5).join('\n')}`);
}

async function tap(selector, label) {
  const point = await waitFor(`(() => {
    const text = ${JSON.stringify(label ?? null)};
    const button = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el =>
      !el.disabled && el.getClientRects().length && (!text || el.textContent.trim() === text));
    if (!button) return null;
    button.scrollIntoView({ block: 'nearest' });
    const { left, top, width, height } = button.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, label ?? selector);
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function escape() {
  for (const type of ['keyDown', 'keyUp']) {
    await browser.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  }
}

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
const saved = `(${progressSlot})()`;

async function fridayFixture(real) {
  const { beginChapter } = await import('/src/ui/chapterPlay.ts');
  const { loadChapter } = await import('/src/ui/chapterStore.ts');
  const { chooseCard, sync } = await import('/src/engine/player.ts');
  const { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES } = await import('/src/data/lifeCards.ts');
  const started = await beginChapter('주말 발표 검수', null, reason => { throw new Error(reason); });
  const stored = await loadChapter();
  if (!started.ok || !stored.ok || stored.progress?.phase !== 'playing') throw new Error('검수용 저장을 만들 수 없어요.');
  const { progress } = stored;
  const { world } = started.session.game;
  const earlyChoices = [{ offset: 0, minute: COWORKER_DINNER_MINUTE, card: COWORKER_DINNER_ID }, FIRST_WEEK_STORIES[0]];
  for (const early of earlyChoices) {
    const at = { day: progress.account.startDay + early.offset, minute: early.minute };
    sync(progress.account, world, at);
    const card = progress.account.cards.find(card => card.card === early.card && card.day === at.day);
    if (!card || !chooseCard(progress.account, card.key, 1, at)) throw new Error('첫 주 생활 선택을 재생할 수 없어요. ' + early.card);
  }
  const day = world.calendar.indexOf('2026-01-16');
  const at = { day, minute: 1439 };
  sync(progress.account, world, at);
  const consumed = world.day(day).news.filter(item => item.date === '2026-01-16' && item.minute < 862).slice(0, 2);
  if (consumed.length !== 2) throw new Error('공시 전에 일반 속보 두 건이 필요해요.');
  progress.play.breaking = { day, minute: consumed.at(-1).minute, ids: consumed.map(item => item.id) };
  progress.play.seen = [...consumed.map(item => item.id), `settle:${day}`];
  progress.play.clock = { ...progress.play.clock, game: at, real, speed: 1 };
  progress.play.lastSeen = undefined;
  const prices = {
    before: world.price('baedal-iyo', { day, minute: 861 }),
    published: world.price('baedal-iyo', { day, minute: 862 }),
  };
  return { progress, prices };
}

async function availablePort() {
  const server = netServer();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, local.host, () => {
      const { port } = server.address();
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function resume() {
  await browser.send('Page.reload', { ignoreCache: true });
  await tap('.lobby-continue', '이어하기');
  await waitFor(exists(menu), '이어하기 뒤 플레이 HUD');
  if (await browser.eval(exists(summaryAction))) await tap(summaryAction);
  for (let count = 0; count < 6; count++) {
    const card = await browser.eval(`${element(lifeCard)}?.getAttribute('aria-label')`);
    if (!card) break;
    const actions = lifeCard + ' .life-choice-actions button';
    const choices = await browser.eval(`[...document.querySelectorAll(${JSON.stringify(actions)})].map(button => ({
      label: button.firstChild?.textContent.trim(), text: button.textContent.trim(),
    }))`);
    const skipLabels = ['집에 간다', '사양한다', '지금대로 둔다', '흘려듣는다', '지나친다'];
    const skip = choices.find(({ label }) => skipLabels.includes(label));
    assert.ok(skip, `${card}: ${choices.map(({ text }) => text).join(', ')}`);
    await tap(actions, skip.text);
    await waitFor(`${element(lifeCard)}?.getAttribute('aria-label') !== ${JSON.stringify(card)}`);
  }
}

async function setClock(minutes) {
  await browser.eval(`sessionStorage.overnightCheckClock = ${baseTime + minutes * 1000}`);
}

async function loadFixture(fixture, minutes = 0) {
  const progress = structuredClone(fixture);
  await browser.goto(url, 300);
  await browser.eval('localStorage.removeItem("stuck-again-today-chapters:open")');
  await browser.eval(`(${progressSlot})(${JSON.stringify(progress)})`);
  await setClock(minutes);
  await resume();
}

async function openSchedule() {
  await tap(menu);
  await tap(scheduleTab);
  await waitFor(exists(schedule));
}

// 장면 시계는 '1월 17일 토', 일정 창은 '1월 17일(토)'로 같은 날을 쓴다.
async function checkDate(time, date) {
  const windowDate = date.replace(/ (.)$/, '($1)');
  await waitFor(`${textIs(clock, time)} && ${textIs(hudDate, date)} && (!${exists(scheduleDate)} || ${textIs(scheduleDate, windowDate)})`,
    `${time} HUD와 표시된 일정의 날짜 ${date}`);
}

async function capture(name, width) {
  await waitFor(`!document.querySelector('.chapter-more.in') ||
    getComputedStyle(document.querySelector('.chapter-more.in')).opacity === '1'`, '메뉴 연출 완료');
  await browser.shot(resolve(shots, `${name}-${width}.png`));
}

async function openNews() {
  await tap(closeMenu);
  await tap(peek);
  await tap(phoneTabs, '뉴스');
  await waitFor(exists(feed));
}

async function checkScheduleAfterMidnight() {
  assert.equal(await browser.eval(exists(result)), false, '지난 날짜 발표는 일정에서 사라짐');
  const headers = await browser.eval(`[...${element(schedule)}.querySelectorAll('h2')].map(el => el.textContent)`);
  assert.ok(headers.every(header => /^(오늘 |다가오는 일정$|선택 가능한 생활 이벤트$)/.test(header)), headers);
  assert.equal(await browser.eval(exists(article)), false, '지난 발표는 자동 속보로 열리지 않음');
  assert.equal(await browser.eval(exists('.announcement-marker:not([hidden])')), false);
}

async function checkNewsRow(unread = true) {
  await waitFor(textIs(newsResult + ' .article-title', title), '뉴스에서 지난 날짜 발표 찾기');
  assert.equal(await browser.eval(content(newsResult + ' .ui-status-badge')), '공식 발표');
  assert.equal(await browser.eval(`${element(newsResult)}.closest('.news-day').querySelector('h3 time').dateTime`), '2026-01-16');
  assert.ok(await browser.eval(includes(newsResult, '14:22')), '뉴스에도 원래 공개 시각 표시');
  assert.equal(await browser.eval(exists(newsResult + ' .article-unseen')), unread, '발표의 읽음이 뉴스에 반영');
  assert.equal(await browser.eval(`document.querySelectorAll(${JSON.stringify(newsResult)}).length`), 1);
  assert.ok(await browser.eval(`(() => {
    const button = ${element(newsResult)};
    return button.scrollWidth <= button.clientWidth && button.getBoundingClientRect().height >= 44;
  })()`), '좁은 화면의 발표 행 조작 영역');
}

async function checkArticle(width, prices) {
  await tap(newsResult);
  await waitFor(textIs(article + ' .hd', title));
  assert.equal(await browser.eval(content(article + ' .news-published-time')), '1월 16일(금) 14:22');
  const move = percent.format(prices.published / prices.before - 1);
  assert.equal(await browser.eval(content(article + ' .company-intraday-price')), `${won(prices.published)} ${move}`);
  assert.ok(await browser.eval(includes(article + ' .company-intraday', `14:21 발표 직전 ${won(prices.before)} 대비`)));
  assert.deepEqual(await browser.eval(`[...document.querySelectorAll('${article} .company-intraday dd')].map(el => el.textContent)`), ['0주', '0원']);
  assert.match(await browser.eval(content(article + ' .txt')), /보고서 날짜만 바뀌었다/);
  const image = await waitFor(`(() => {
    const image = document.querySelector('${article} .cut img');
    return image?.complete && image.naturalWidth && image.currentSrc;
  })()`, '공시의 원본 수채화');
  assert.deepEqual(Buffer.from(await (await fetch(image)).arrayBuffer()), await readFile('src/assets/events/earningsMiss.png'));
  await capture('article', width);
  await browser.eval(`document.querySelector('${article} .cut').scrollIntoView({ block: 'end' })`);
  await capture('article-art', width);

  const exits = [() => tap(closeArticle), escape, () => browser.eval('void history.back()')];
  for (const [index, exit] of exits.entries()) {
    if (index > 0) await tap(newsResult);
    await waitFor(exists(closeArticle));
    await exit();
    await waitFor(`!${exists(article)} && document.activeElement === ${element(newsResult)}`, '뉴스의 같은 기사 행으로 초점 복귀');
    await checkNewsRow(false);
  }
  await capture('confirmed', width);
  await waitFor(`${saved}.then(progress => progress?.play.seen.includes(${JSON.stringify(id)}))`, '기사 읽음 저장');
  await tap(newsResult);
  await tap(article + ' .news-related', '관련 종목 보기');
  await waitFor(includes('.stock-detail .bar .nm', '배달이요'));
  await tap('.stock-detail [aria-label="뉴스 목록으로"]');
  await waitFor(`document.activeElement === ${element(newsResult)} && !${exists('.stock-detail')}`,
    '관련 종목에서 뉴스의 같은 기사 행으로 초점 복귀');
  await checkNewsRow(false);
}

try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { ...local, ws: false, hmr: false, watch: null },
    plugins: [{ name: 'overnight-fixture', configureServer(server) {
      server.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>주말 발표 검수</title>');
      });
    } }],
  });
  await source.listen();
  if (!process.env.NEWS_SITE) app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: resolve(process.env.NEWS_BUILD ?? 'out/chapters') }, preview: local,
  });
  url = process.env.NEWS_SITE ?? app.resolvedUrls.local[0];
  browser = await launch({ port: await availablePort() });
  await browser.goto(source.resolvedUrls.local[0] + 'fixture', 300);
  const { progress: fixture, prices } = await browser.eval(`(${fridayFixture})(${baseTime})`);
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Date.now = () => Number(sessionStorage.overnightCheckClock ?? ${baseTime});
    const originalFetch = fetch.bind(window);
    window.fetch = (input, init) => String(input).includes('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : originalFetch(input, init);
  ` });

  for (const [width, height] of [[320, 568], [390, 844]]) {
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: width === 320 ? 'reduce' : 'no-preference' }] });
    await loadFixture(fixture);
    assert.equal(fixture.account.holdings['baedal-iyo'], undefined);
    assert.equal(fixture.account.watch.includes('baedal-iyo'), false);
    assert.equal(fixture.play.seen.includes(id), false);
    await openSchedule();
    await checkDate('23:59', '1월 16일 금');
    assert.equal(await browser.eval(exists(todayResult)), true, '금요일 결과가 오늘 일정에 남음');
    await capture('2359', width);
    await browser.eval(`window.observedDates = [];
      new MutationObserver(() => {
        if (${exists(scheduleDate)}) window.observedDates.push([${content(hudDate)}, ${content(scheduleDate)}]);
      }).observe(document.querySelector('#stage'), { subtree: true, childList: true }); void 0`);
    await setClock(1);
    await checkDate('00:00', '1월 17일 토');
    const observed = await browser.eval('window.observedDates');
    assert.ok(observed.every(([hud, today]) => hud.replace(/ (.)$/, '($1)') === today), '일정의 오늘 제목이 표시된 동안 HUD와 날짜 일치');
    await checkScheduleAfterMidnight();
    await capture('0000', width);
    await setClock(6);
    await checkDate('00:05', '1월 17일 토');
    await checkScheduleAfterMidnight();
    await capture('0005', width);

    if (width === 320) {
      await setClock(120);
      await checkDate('01:59', '1월 17일 토');
      await setClock(121);
    } else {
      await tap(closeMenu);
      await tap('button', '잠자기');
      await tap('.weekend-place-actions button', '월요일로 넘기기');
    }
    await waitFor(`!${exists(menu)} && ${textIs(hudDate, '1월 17일 토')}`,
      '취침 연출의 출발 시계는 자정이 지난 토요일');
    await waitFor(`${exists(menu)} && ${textIs(clock, '07:00')} && ${textIs(hudDate, '1월 19일 월')}`, '주말을 넘긴 월요일 07:00');
    if (await browser.eval(exists(summaryAction))) await tap(summaryAction);
    await openSchedule();
    await checkDate('07:00', '1월 19일 월');
    await checkScheduleAfterMidnight();
    await capture('monday', width);
    await resume();
    if (await browser.eval(exists(summaryAction))) await tap(summaryAction);
    await openSchedule();
    await checkDate('07:00', '1월 19일 월');
    await checkScheduleAfterMidnight();
    await openNews();
    await checkNewsRow();
    await checkArticle(width, prices);

    await loadFixture(fixture);
    await openSchedule();
    await checkDate('23:59', '1월 16일 금');
    await tap(todayResult);
    await waitFor(textIs(article + ' .hd', title), '당일 일정에서 실제 발표 열기');
    await tap(closeArticle);
    await waitFor(`!${exists(article)} && document.activeElement === ${element(todayResult)}`,
      '당일에 읽은 발표도 일정에 남고 같은 행으로 초점 복귀');
    await setClock(1);
    await checkDate('00:00', '1월 17일 토');
    await checkScheduleAfterMidnight();
    await openNews();
    await checkNewsRow(false);
    await capture('weekend-news', width);
    console.log(`${width}×${height} 당일 일정·자정 이후 뉴스·취침과 이어하기·읽음 공유·기사와 관련 종목 초점 복귀 통과`);
  }
  console.log(`캡처 ${shots}`);
} finally {
  browser?.close();
  await source?.close();
  await new Promise(resolve => app ? app.httpServer.close(resolve) : resolve());
}
