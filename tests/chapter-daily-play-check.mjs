// npm run build:chapters && node tests/chapter-daily-play-check.mjs
// DAILY_BUILD selects an alternate build. DAILY_SHOTS optionally retains screenshots.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

let source, app, page;
const endpoint = { host: '127.0.0.1', port: 0, strictPort: true };
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const clock = '.hud .clock .crow .t14';
const schedule = '.chapter-schedule';
const scheduleTab = '.chapter-more [role="tab"][id$="-schedule-tab"]';
const menu = '.chapter-more-button';
const menuClose = '.chapter-more [aria-label="메뉴 닫기"]';
const speed = '.hud .speed-toggle';
const speedAt = value => `${speed}[aria-label^="배속 ${value}배,"]`;
const work = '.daily-work';
const breaking = '.event-layer.brk .modal.nw';
const settlement = '.settle-modal';

function progressSlot(fixture) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', fixture ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = fixture ? store.put(fixture, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}
const slot = fixture => `(${progressSlot})(${fixture ? JSON.stringify(fixture) : ''})`;

async function waitFor(expression, label = expression) {
  for (let i = 0; i < 150; i++) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(100);
  }
  throw Error(`${label}\n${await page.text()}\n${page.logs.slice(-3).join('\n')}`);
}

async function tap(selector, label, touch = false) {
  const { x, y } = await waitFor(`(() => {
    for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (el.disabled || !el.getClientRects().length || (${JSON.stringify(label ?? null)} && el.firstChild?.textContent.trim() !== ${JSON.stringify(label ?? null)})) continue;
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      if (el.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  })()`, label ?? selector);
  if (touch) {
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return;
  }
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

async function capture(name) {
  if (!process.env.DAILY_SHOTS) return;
  await waitFor(`(() => {
    const context = ${select('#stage #scene')}?.getContext('2d');
    if (!context || Number(getComputedStyle(${select('#stage .cover')}).opacity) > 0) return false;
    const row = context.getImageData(0, 180, 195, 1).data;
    return row.some((value, i) => value !== row[i % 4]);
  })()`, '도트 배경 그리기');
  await page.shot(join(process.env.DAILY_SHOTS, name + '.png'));
}

async function reload() {
  await page.eval('window.beforeDailyReload = true');
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor('!window.beforeDailyReload');
  await waitFor(exists('.lobby-continue'));
}

async function resume() {
  await reload();
  await tap('.lobby-continue', '이어하기');
}

const removedControls = `[...document.querySelectorAll('button')].filter(button =>
  ['오늘 넘기기', '다음 할 일까지', '직접 시간 보내기', '오늘 신경 쓸 일'].includes(button.textContent.trim())
).map(button => button.textContent.trim())`;
async function checkNoTimeControls() {
  assert.deepEqual(await page.eval(removedControls), []);
  assert.equal(await page.eval(exists('.daily-actions, .daily-outline')), false, '이전 가로바 제거');
  assert(!(await page.text()).includes('소식이나 약속, 결산에서 멈춰요'));
}

async function checkHudLayout(width, morning = false) {
  await checkLayout(page, `${width}px 오른쪽 상단 버튼`, { root: '#stage', touch: morning ? [speed, menu, work] : [speed, menu] });
  const layout = await page.eval(`(() => {
    const stage = ${select('#stage')}.getBoundingClientRect();
    const button = ${select(speed)};
    const bounds = button.getBoundingClientRect();
    const menuBounds = ${select(menu)}.getBoundingClientRect();
    const clockBounds = ${select('.hud .clock')}.getBoundingClientRect();
    const icon = button.querySelector('.icon').getBoundingClientRect();
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const workBounds = ${select(work)}?.getBoundingClientRect();
    return {
      scale: stage.width / 390, width: bounds.width, height: bounds.height,
      menuWidth: menuBounds.width, menuHeight: menuBounds.height,
      menuTop: menuBounds.top - stage.top, menuRight: stage.right - menuBounds.right,
      topOffset: bounds.top - menuBounds.top, gap: menuBounds.left - bounds.right,
      clockOverlap: overlaps(bounds, clockBounds) || overlaps(menuBounds, clockBounds),
      speedOverlap: overlaps(menuBounds, bounds), iconWidth: icon.width,
      workLeft: workBounds && workBounds.left - stage.left,
      workRight: workBounds && stage.right - workBounds.right,
      count: document.querySelectorAll('${speed}').length,
      oldCalendar: !!document.querySelector('.daily-agenda, .daily-attention, [aria-label="오늘 신경 쓸 일"]'),
    };
  })()`);
  assert.equal(layout.count, 1);
  assert.equal(layout.oldCalendar, false);
  const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1, `${width}px ${label}: ${actual}`);
  for (const size of [layout.width, layout.height, layout.menuWidth, layout.menuHeight]) {
    assert.ok(size >= 44 - 0.1, `${width}px 최소 터치 크기: ${size}`);
  }
  assert.ok(layout.width >= 64 - 0.1, `${width}px 배속 가로 크기`);
  near(layout.iconWidth, 20, '배속 아이콘 크기');
  near(layout.topOffset, 0, '메뉴와 같은 높이에 배치');
  near(layout.gap, 5, '배속과 메뉴 사이 간격');
  near(layout.menuTop, 16 * layout.scale, '메뉴 위쪽 여백');
  near(layout.menuRight, 16 * layout.scale, '메뉴 오른쪽 여백');
  assert.equal(layout.clockOverlap, false, `${width}px 시계와 상단 버튼이 겹치지 않음`);
  assert.equal(layout.speedOverlap, false, `${width}px 배속과 상단 버튼이 겹치지 않음`);
  if (morning) {
    near(layout.workLeft, 16 * layout.scale, '출근 버튼 왼쪽 여백');
    near(layout.workRight, 16 * layout.scale, '출근 버튼 오른쪽 여백');
  }
  await checkNoTimeControls();
}

const menuPosition = `(() => {
  const { top, right } = ${select(menu)}.getBoundingClientRect();
  return { top, right };
})()`;

async function checkMenu(touch = false) {
  const position = await page.eval(menuPosition);
  await tap(menu, undefined, touch);
  await waitFor(exists('.chapter-more[aria-label="메뉴"]'));
  assert.equal(await page.eval(`${select(speed)}.disabled`), true, '메뉴 동안 배속 비활성');
  assert.deepEqual(await page.eval(menuPosition), position, '메뉴 위치 고정');
  await tap(menuClose, undefined, touch);
  await waitFor(`document.activeElement === ${select(menu)}`);
}

async function openSchedule(touch = false) {
  await tap(menu, undefined, touch);
  await tap(scheduleTab, undefined, touch);
  await waitFor(exists(schedule));
  await waitFor(`document.activeElement === ${select(scheduleTab)}`);
}

async function resize(width, height) {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await waitFor(`Math.abs(${select('#stage')}.getBoundingClientRect().width - ${width}) < 1`, `${width}px 장면 배치`);
}

async function advance(minutes, msPerMinute) {
  await page.eval(`sessionStorage.dailyReal = Date.now() + ${minutes * msPerMinute}`);
}
async function waitForMinute(minute) {
  const time = [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':');
  await waitFor(`${select(clock)}?.textContent === ${JSON.stringify(time)}`, time);
}

try {
  source = await createServer({ mode: 'chapters', logLevel: 'error', server: endpoint });
  await source.listen();
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: process.env.DAILY_BUILD ?? 'out/chapters' }, preview: endpoint });
  page = await launch({ width: 390, height: 844, port: Number(process.env.CHROME_PORT ?? 19630) });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Date.now = () => Number(sessionStorage.dailyReal ?? ${Date.now()});
    const normal = fetch.bind(window);
    window.fetch = (url, init) => String(url).includes('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : normal(url, init);
  ` });
  await page.goto(source.resolvedUrls.local[0], 150);
  await waitFor(exists('.lobby-start'));
  const { fixture, item, stock, preOpen, dinnerMinute, settleMinute } = await page.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const { save } = await import('/src/ui/game.ts');
    const { publishedDayNews } = await import('/src/ui/marketNews.ts');
    const { TIME } = await import('/src/data/time.ts');
    const { COWORKER_DINNER_MINUTE } = await import('/src/data/lifeCards.ts');
    const started = await beginChapter('하루 검수', null, reason => { throw Error(reason); }, true);
    if (!started.ok) throw Error(started.reason);
    const { game } = started.session;
    const day = game.account.startDay;
    const news = publishedDayNews(game.world, day, TIME.regularClose).filter(n => n.date === game.world.calendar.dateOf(day));
    const item = news.find(n => n.stock && n.minute >= TIME.regularOpen && news.filter(other => other.minute === n.minute).length === 1);
    if (!item) throw Error('장중 단독 종목 기사 없음');
    game.account.watch = [item.stock];
    game.account.firstWeekStories = false;
    if (!await save(game)) throw Error('아침 저장 실패');
    return { fixture: (await loadChapter()).progress, item, stock: game.world.stocks.find(s => s.id === item.stock).name,
      preOpen: TIME.preOpen, dinnerMinute: COWORKER_DINNER_MINUTE, settleMinute: TIME.afterClose };
  })()`);
  await page.goto(app.resolvedUrls.local[0], 150);
  await source.close();
  source = undefined;
  await waitFor(exists('.lobby-start'));
  await page.eval(slot(fixture));
  await resume();
  await waitFor(exists(menu));
  await checkHudLayout(390, true);
  await capture('morning-390');
  await checkMenu();
  await openSchedule();
  await checkNoTimeControls();
  const panel = await page.eval(`${select(schedule)}.innerText`);
  assert.match(panel, /확정된 생활 약속이 없어요/);
  assert.ok(!panel.includes(item.title));
  await checkLayout(page, '390px 메뉴 일정', { root: '.chapter-more', touch: [scheduleTab, menuClose] });
  await capture('schedule-390');
  await tap(menuClose);
  await waitFor(`document.activeElement === ${select(menu)}`, '닫기 버튼에서 메뉴 아이콘으로 초점 복귀');
  await resize(320, 568);
  await checkHudLayout(320, true);
  await capture('morning-320');
  await checkMenu(true);
  await openSchedule(true);
  await checkLayout(page, '320px 메뉴 일정', { root: '.chapter-more', touch: [scheduleTab, menuClose] });
  await capture('schedule-320');
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
  await waitFor(`document.activeElement === ${select(menu)}`, 'Escape에서 메뉴 아이콘으로 초점 복귀');
  await openSchedule(true);
  await page.eval('void history.back()');
  await waitFor(`document.activeElement === ${select(menu)} && !${exists(schedule)}`, '뒤로 가기에서 메뉴 아이콘으로 초점 복귀');
  await resize(390, 844);

  await tap(work, '출근하기');
  await waitForMinute(preOpen);
  await checkNoTimeControls();
  assert.ok(!(await page.eval(exists(work))), '장중에는 출근 버튼이 없음');
  await waitFor(exists(speedAt(1)));
  for (const value of [2, 3, 4, 5, 1, 2]) {
    await tap(speed);
    await waitFor(exists(speedAt(value)));
    assert.equal(await page.eval(exists('.speed-choices')), false, '별도 배속 선택 팝업 없음');
  }
  await waitFor(`${slot()}.then(saved => saved?.play?.clock?.speed === 2)`, '선택한 2배속 저장');
  const msPerMinute = fixture.play.clock.msPerMinute / 2;

  // 장중 다른 소식을 건너뛴 뒤, 대상 기사의 공개 경계는 정상 시계 갱신으로 통과한다.
  await advance(item.minute - 1 - preOpen, msPerMinute);
  await waitForMinute(item.minute - 1);
  assert.ok(!(await page.eval(exists(breaking))));
  await checkHudLayout(390);
  await capture('office-390');
  await resize(320, 568);
  await checkHudLayout(320);
  await capture('office-320');
  await resize(390, 844);
  await advance(1, msPerMinute);
  await waitFor(`${select(breaking + ' .hd')}?.textContent === ${JSON.stringify(item.title)}`, '공개 시각에 속보 표시');
  await capture('news');
  const read = await waitFor(`${slot()}.then(saved => saved.play.breaking?.ids.includes(${JSON.stringify(item.id)}) && saved)`);
  assert.equal(read.play.dailyArrival, undefined);
  await tap(`${breaking} .news-related`, '관련 종목 보기');
  await waitFor(`${select('.stock-detail .bar .nm .t11b')}?.textContent === ${JSON.stringify(stock)}`, '속보에서 종목 상세 열기');
  await tap('.sheet.open [aria-label="주식 닫기"]');

  await advance(dinnerMinute - 1 - item.minute, msPerMinute);
  await waitForMinute(dinnerMinute - 1);
  assert.ok(!(await page.eval(exists('.card-modal'))));
  await advance(1, msPerMinute);
  await waitFor(exists('.card-modal'));
  await tap('.card-modal button', '집에 간다');
  await waitFor(`${slot()}.then(saved => saved.account.cards.some(card => card.card === 'coworker-dinner' && card.choice === 1 && !card.pending))`);

  await advance(settleMinute - 1 - dinnerMinute, msPerMinute);
  await waitForMinute(settleMinute - 1);
  assert.ok(!(await page.eval(exists(settlement))));
  await advance(1, msPerMinute);
  await waitFor(exists(settlement));
  const settle = await waitFor(`${slot()}.then(saved => saved.account.at.minute === ${settleMinute} && saved)`);
  assert.equal(settle.account.days.filter(day => day.day === settle.account.at.day).length, 1);
  await resume();
  await waitFor(exists(settlement));
  assert.deepEqual((await page.eval(slot())).account, settle.account);
  await tap(`${settlement} [aria-label="결산 닫기"]`);
  await tap('.sleep:not(.work)', '잠자기');
  await waitFor(`${slot()}.then(saved => saved.play.clock.game.day === ${settle.account.at.day + 1})`);
  await waitFor(exists(speedAt(2)));

  // 예전 시간 이동으로 도착한 기사는 기존 저장을 열었을 때 계속 읽을 수 있다.
  await reload();
  const legacy = structuredClone(fixture);
  const at = { day: legacy.account.startDay, minute: item.minute };
  legacy.play.clock.game = at;
  legacy.play.clock.real = await page.eval('Date.now()');
  legacy.play.breaking = { ...at, ids: ['earlier1', 'earlier2'] };
  legacy.play.dailyArrival = { kind: 'news', id: item.id, at };
  await page.eval(slot(legacy));
  await resume();
  await waitFor(`${select(breaking + ' .hd')}?.textContent === ${JSON.stringify(item.title)}`, '기존 저장 기사 복구');
  await tap(`${breaking} button`, '닫기');
  await waitFor(`${slot()}.then(saved => !saved.play.dailyArrival)`);
  console.log('PASS 320·390px 상단 메뉴·배속 터치와 배치, 메뉴 일정과 닫기·Escape·뒤로 가기 초점, 1~5배 순환과 2배 저장, 출근·속보·생활·결산·잠자기, 이어하기와 기존 기사 복구');
} finally {
  page?.close();
  await app?.close();
  await source?.close();
}
