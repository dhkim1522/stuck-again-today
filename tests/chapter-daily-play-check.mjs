// npm run build:chapters && node tests/chapter-daily-play-check.mjs
// DAILY_SITE repeats against a deployed 2.0 origin. DAILY_BUILD and DAILY_SHOTS select the local build and captures. DAILY_SEED fixes the new-run market seed byte.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer, preview } from 'vite';
import { observeAudio } from './lib/audio.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

let source, app, page;
const { DAILY_SITE, DAILY_BUILD, DAILY_SHOTS, CHROME_PORT } = process.env;
const endpoint = { host: '127.0.0.1', port: 0, strictPort: true };
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const clock = '.hud .clock .crow .t14';
const schedule = '.chapter-schedule';
const scheduleTab = '.chapter-more [role="tab"][id$="-schedule-tab"]';
const settingsTab = '.chapter-more [role="tab"][id$="-settings-tab"]';
const menu = '.chapter-more-button';
const menuClose = '.chapter-more [aria-label="메뉴 닫기"]';
const hudSpeed = '.hud .speed, .hud .speed-toggle, .hud button[aria-label^="배속"]';
const speed = '.chapter-more-settings .speed-toggle';
const speedAt = value => `${speed}[aria-label="배속 ${value}배, 누르면 ${value === 1 ? 2 : 1}배"]`;
const exitButton = '.chapter-more-settings .set-lobby';
const exitConfirm = '.exit-confirm';
const work = '.daily-work';
const breaking = '.event-layer.brk .modal.nw';
const settlement = '.settle-modal';
const musicNotes = 'audioNotes.filter(n => n.kind === "music")';
// 새 판 시장 시드의 바이트. 5는 첫날 09:52 소문 기사(속보음 rumor)가 장중 단독 종목 기사이고 일정이 없는 판이다. DAILY_SEED로 바꿔 본다.
const SEED_BYTE = Number(process.env.DAILY_SEED ?? 5);
// 속보음의 첫 음(소음 제외). 효과음 데이터(src/data/sounds.ts)가 바뀌면 이 표도 함께 고쳐야 통과한다.
const NEWS_TONES = { rumor: { freq: 294, wave: 'square' }, official: { freq: 880, wave: 'square' }, breaking: { freq: 784, wave: 'square' } };
const effectCount = (frequency, wave) => `audioNotes.filter(n => n.kind === "effect" && n.rate === ${frequency} && n.wave === ${JSON.stringify(wave)}).length`;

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

function abortNextProgressWrite() {
  const originalPut = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value, key) {
    const request = originalPut.call(this, value, key);
    if (this.name === 'progress' && key === 'current') {
      IDBObjectStore.prototype.put = originalPut;
      this.transaction.abort();
    }
    return request;
  };
}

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
  if (!DAILY_SHOTS) return;
  await waitFor(`(() => {
    const context = ${select('#stage #scene')}?.getContext('2d');
    if (!context || Number(getComputedStyle(${select('#stage .cover')}).opacity) > 0) return false;
    const row = context.getImageData(0, 180, 195, 1).data;
    return row.some((value, i) => value !== row[i % 4]);
  })()`, '도트 배경 그리기');
  await page.shot(join(DAILY_SHOTS, name + '.png'));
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
  await checkLayout(page, `${width}px 오른쪽 상단 버튼`, { root: '#stage', touch: morning ? [menu, work] : [menu] });
  const layout = await page.eval(`(() => {
    const stage = ${select('#stage')}.getBoundingClientRect();
    const menuBounds = ${select(menu)}.getBoundingClientRect();
    const clockBounds = ${select('.hud .clock')}.getBoundingClientRect();
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const workBounds = ${select(work)}?.getBoundingClientRect();
    const peekTop = ${select('.chapter-phone:not(.open)')}?.getBoundingClientRect().top;
    return {
      scale: stage.width / 390,
      menuTop: menuBounds.top - stage.top, menuRight: stage.right - menuBounds.right,
      clockOverlap: overlaps(menuBounds, clockBounds),
      workLeft: workBounds && workBounds.left - stage.left,
      workRight: workBounds && stage.right - workBounds.right,
      workHeight: workBounds?.height,
      workGap: workBounds && peekTop - workBounds.bottom,
      peekHeight: stage.bottom - peekTop,
      oldCalendar: !!document.querySelector('.daily-agenda, .daily-attention, [aria-label="오늘 신경 쓸 일"]'),
    };
  })()`);
  assert.equal(await page.eval(exists(hudSpeed)), false, `${width}px HUD에 진행 속도 조작 없음`);
  assert.equal(layout.oldCalendar, false);
  const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1, `${width}px ${label}: ${actual}`);
  near(layout.menuTop, 16 * layout.scale, '메뉴 위쪽 여백');
  near(layout.menuRight, 16 * layout.scale, '메뉴 오른쪽 여백');
  assert.equal(layout.clockOverlap, false, `${width}px 시계와 상단 버튼이 겹치지 않음`);
  if (morning) {
    near(layout.workLeft, 16 * layout.scale, '출근 버튼 왼쪽 여백');
    near(layout.workRight, 16 * layout.scale, '출근 버튼 오른쪽 여백');
    near(layout.workHeight, 56 * layout.scale, '출근 버튼 높이');
    near(layout.workGap, 24 * layout.scale, '출근 버튼과 접힌 주식 시트 간격');
    near(layout.peekHeight, 116 * layout.scale, '접힌 주식 시트 높이');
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
  assert.equal(await page.eval(exists(hudSpeed)), false, '메뉴 동안 HUD에 진행 속도 조작 없음');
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

async function openSettings(value) {
  await tap(menu);
  await tap(settingsTab);
  await waitFor(`${select(speedAt(value))}?.getClientRects().length`, `설정에서 x${value} 표시`);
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
  if (!DAILY_SITE) {
    app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: DAILY_BUILD ?? 'out/chapters' }, preview: endpoint });
  }
  const site = DAILY_SITE ?? app.resolvedUrls.local[0];
  page = await launch({ width: 390, height: 844, port: Number(CHROME_PORT ?? 19630) });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    (${observeAudio})();
    Date.now = () => Number(sessionStorage.dailyReal ?? ${Date.now()});
    const normal = fetch.bind(window);
    window.fetch = (input, init) => {
      const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
      return path.startsWith('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : normal(input, init);
    };
  })()` });
  await page.goto(source.resolvedUrls.local[0], 150);
  await waitFor(exists('.lobby-start'));
  const { fixture, item, cue, tone, stock, preOpen, dinnerMinute, settleMinute } = await page.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const { save } = await import('/src/ui/game.ts');
    const { publishedDayNews } = await import('/src/ui/marketNews.ts');
    const { newsCue } = await import('/src/ui/breaking.ts');
    const { TIME } = await import('/src/data/time.ts');
    const { COWORKER_DINNER_MINUTE } = await import('/src/data/lifeCards.ts');
    const { SOUNDS } = await import('/src/data/sounds.ts');
    // 새 판의 시장 시드를 고정해 매번 같은 날을 검수한다.
    Object.defineProperty(crypto, 'getRandomValues', { configurable: true, value: bytes => bytes.fill(${SEED_BYTE}) });
    const started = await beginChapter('하루 검수', null, reason => { throw Error(reason); }, true)
      .finally(() => delete crypto.getRandomValues);
    if (!started.ok) throw Error(started.reason);
    const { game } = started.session;
    const day = game.account.startDay;
    const news = publishedDayNews(game.world, day, TIME.regularClose).filter(n => n.date === game.world.calendar.dateOf(day));
    const item = news.find(n => n.stock && n.minute >= TIME.regularOpen && n.minute < TIME.regularClose &&
      news.filter(other => other.minute === n.minute).length === 1);
    if (!item) throw Error('장중 단독 종목 기사 없음');
    game.account.watch = [item.stock];
    game.account.firstWeekStories = false;
    if (!await save(game)) throw Error('아침 저장 실패');
    const cue = newsCue({ day, item }, game.account, { day, minute: item.minute }, game.world);
    const tone = SOUNDS[cue].tones.find(t => t.wave !== 'noise');
    return { fixture: (await loadChapter()).progress, item, cue, tone, stock: game.world.stocks.find(s => s.id === item.stock).name,
      preOpen: TIME.preOpen, dinnerMinute: COWORKER_DINNER_MINUTE, settleMinute: TIME.afterClose };
  })()`);
  assert.equal(fixture.verification, undefined, '브라우저 로컬 저장에 검증 서버 토큰이 없음');
  if (process.env.DAILY_SEED === undefined) assert.equal(cue, 'rumor', '기본 시드 5의 장중 기사는 소문 속보음');
  assert.deepEqual({ freq: tone.freq, wave: tone.wave }, NEWS_TONES[cue], `${cue} 속보음의 첫 음`);
  await page.goto(site, 150);
  await source.close();
  source = undefined;
  await waitFor(exists('.lobby-start'));
  await page.eval(slot(fixture));
  await reload();
  assert.equal(await page.eval('audioNotes.length'), 0, '첫 조작 전에는 소리 없음');
  await tap('.lobby-continue', '이어하기');
  await waitFor(`${musicNotes}.length > 0`, '첫 조작 뒤 현재 아침 BGM 시작');
  await waitFor(exists(menu));
  await checkHudLayout(390, true);
  await capture('morning-390');
  await checkMenu();
  await openSchedule();
  await checkNoTimeControls();
  const panel = await page.eval(`${select(schedule)}.innerText`);
  assert.equal(panel.trim(), '일정 없음');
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

  // 일부 휴대폰은 오디오 컨텍스트가 멈춘 뒤 탭 숨김 신호를 보낸다.
  await page.eval(`(async () => {
    await observedAudioContext.suspend();
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  const hiddenSounds = await page.eval('audioNotes.length');
  await sleep(850);
  assert.equal(await page.eval('audioNotes.length'), hiddenSounds, '숨겨진 동안 새 음을 예약하지 않음');
  assert.ok(await page.eval(`${musicNotes}.some(n => n.until <= n.when)`), '숨겨진 탭의 예약 BGM을 멈춤');
  await page.eval(`(async () => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    await observedAudioContext.resume();
  })()`);
  await waitFor(`audioNotes.length > ${hiddenSounds}`, '다시 보이는 장면의 BGM 예약');

  await tap(work, '출근하기');
  await waitForMinute(preOpen);
  await checkNoTimeControls();
  assert.ok(!(await page.eval(exists(work))), '장중에는 출근 버튼이 없음');
  await openSettings(1);
  await tap(speed);
  await waitFor(exists(speedAt(2)), '설정에서 2배속 표시');
  await waitFor(`${slot()}.then(saved => saved?.play?.clock?.speed === 2)`, '선택한 2배속 저장');
  await tap(menuClose);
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
  // 기사 종류별 속보음은 위 표(NEWS_TONES)의 첫 음으로 센다. 실제로 울린 음이 표와 다르면 실패한다.
  const newsCues = effectCount(NEWS_TONES[cue].freq, NEWS_TONES[cue].wave);
  const newsCuesBefore = await page.eval(newsCues);
  await advance(1, msPerMinute);
  await waitFor(`${select(breaking + ' .hd')}?.textContent === ${JSON.stringify(item.title)}`, '공개 시각에 속보 표시');
  await waitFor(`${newsCues} > ${newsCuesBefore}`, '새 기사 표시에서 해당 속보음 예약');
  await capture('news');
  const read = await waitFor(`${slot()}.then(saved => saved.play.breaking?.ids.includes(${JSON.stringify(item.id)}) && saved)`);
  assert.equal(read.play.dailyArrival, undefined);
  await tap(`${breaking} .news-related`, '관련 종목 보기');
  await waitFor(`${select('.stock-detail .bar .nm .t11b')}?.textContent === ${JSON.stringify(stock)}`, '속보에서 종목 상세 열기');
  const orderCuesBefore = await page.eval(effectCount(660, 'square'));
  await tap('.stock-detail .act.buy');
  await tap('.trade-quantity input');
  await page.send('Input.insertText', { text: '1' });
  assert.equal(await page.eval(effectCount(660, 'square')), orderCuesBefore, '주문 열기와 수량 입력에는 체결음 없음');
  await tap('.trade-order .acts button', '1주 매수');
  await waitFor(`${select('.trade-done')}?.textContent.includes('1주를 매수했어요')`, '속보 종목 1주 체결');
  await waitFor(`${effectCount(660, 'square')} === ${orderCuesBefore + 1}`, '실제 매수에 체결음 한 번');
  await tap('.trade-done .acts button', '확인');
  await tap('.sheet.open [aria-label="주식 닫기"]');
  const order = await waitFor(`${slot()}.then(saved => saved?.account.holdings[${JSON.stringify(item.stock)}]?.qty === 1 && saved)`, '매수 장부 저장');
  assert.equal(order.account.ledger.filter(line => line.kind === 'buy' && line.stock === item.stock).length, 1);
  const clockDate = `${select('.hud .clock > .sub')}?.textContent`;
  const dayOfOrder = await waitFor(clockDate);
  await openSettings(2);
  await tap(exitButton, '게임 나가기');
  await waitFor(exists(exitConfirm));
  const committed = await page.eval(slot());
  await page.eval(`(${abortNextProgressWrite})()`);
  await tap(`${exitConfirm} button`, '로비로 나가기');
  await waitFor(`${select(`${exitConfirm} [role="alert"]`)}?.textContent.includes('기록을 저장할 수 없어요. 다시 시도해 주세요.')`,
    '저장에 실패하면 확인창에서 다시 시도 안내');
  assert.equal(await page.eval(exists('.lobby-continue')), false, '저장 실패 후 게임에 머무름');
  assert.deepEqual(await page.eval(slot()), committed, '실패한 저장은 직전 확정 기록을 보존함');
  await capture('exit-save-failed');
  await tap(`${exitConfirm} button`, '로비로 나가기');
  await waitFor(exists('.lobby-continue'), '재시도해 저장한 뒤 로비 도착');
  const savedOnExit = await page.eval(slot());
  assert.ok(savedOnExit.revision > committed.revision, '로비에 도착하기 전에 새 기록을 저장함');
  assert.equal(await page.eval(`${select('.lobby-save strong')}.textContent`), fixture.play.name);
  // 장면 시계는 '1월 12일 월', 로비 저장 줄은 '1월 12일(월)'로 같은 날을 쓴다.
  assert.equal(await page.eval(`${select('.lobby-save span')}.textContent`), dayOfOrder.replace(/ (.)$/, '($1)'));
  await resume();
  await waitForMinute(item.minute);
  assert.equal(await page.eval(clockDate), dayOfOrder, '이어하기 뒤 HUD의 같은 날짜 및 시각');
  await openSettings(2);
  const restored = await page.eval(slot());
  assert.deepEqual(restored.account, order.account, '이어하기 뒤 현금, 보유, 거래 장부와 날짜 복구');
  assert.deepEqual(restored.play.clock.game, order.play.clock.game);
  await tap(menuClose);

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
  assert.equal(await page.eval(effectCount(330, 'square')), 1, '첫 20시 결산의 도장음');
  const settle = await waitFor(`${slot()}.then(saved => saved.account.at.minute === ${settleMinute} && saved)`);
  assert.equal(settle.account.days.filter(day => day.day === settle.account.at.day).length, 1);
  await resume();
  await waitFor(exists(settlement));
  assert.deepEqual((await page.eval(slot())).account, settle.account);
  assert.equal(await page.eval(effectCount(330, 'square')), 0, '미확인 일일 결산을 다시 열면 도장음 생략');
  await tap(`${settlement} [aria-label="결산 닫기"]`);
  await tap('.sleep:not(.work)', '잠자기');
  await waitFor(`${slot()}.then(saved => saved.play.clock.game.day === ${settle.account.at.day + 1})`);
  await openSettings(2);
  await tap(menuClose);

  // 예전 시간 이동으로 도착한 기사는 기존 저장을 열었을 때 계속 읽을 수 있다.
  await reload();
  const legacy = structuredClone(fixture);
  const at = { day: legacy.account.startDay, minute: item.minute };
  legacy.play.clock.game = at;
  legacy.play.clock.real = await page.eval('Date.now()');
  legacy.play.clock.speed = 4;
  legacy.play.breaking = { ...at, ids: ['earlier1', 'earlier2'] };
  legacy.play.dailyArrival = { kind: 'news', id: item.id, at };
  await page.eval(slot(legacy));
  await resume();
  await waitFor(`${select(breaking + ' .hd')}?.textContent === ${JSON.stringify(item.title)}`, '기존 저장 기사 복구');
  await waitFor(`${newsCues} > 0`, '아직 읽지 않은 구형 저장 기사에서 한 번 울림');
  await waitFor(`${slot()}.then(saved => saved.play.seen.includes(${JSON.stringify(item.id)}))`, '구형 기사 표시 기록 저장');
  await resume();
  await waitFor(`${select(breaking + ' .hd')}?.textContent === ${JSON.stringify(item.title)}`, '열어 본 구형 저장 기사를 다시 표시');
  assert.equal(await page.eval(newsCues), 0, '저장에 표시 기록이 있는 기사에 속보음 반복 없음');
  await tap(`${breaking} button`, '닫기');
  await waitFor(`${slot()}.then(saved => !saved.play.dailyArrival && saved.play.clock.speed === 2)`, '구형 4배 저장을 2배로 복구');
  await openSettings(2);
  await tap(menuClose);
  await waitForMinute(item.minute);

  // 설정을 실제로 누른 뒤 같은 19:59 저장에서 기본 BGM과 20:00 확정음을 확인한다.
  for (const [bgm, effect] of [[false, false], [true, false], [false, true], [true, true]]) {
    await reload();
    const audioFixture = structuredClone(settle);
    audioFixture.runId += `-sound-${Number(bgm)}${Number(effect)}`;
    const beforeClose = { day: settle.account.at.day, minute: settleMinute - 1 };
    audioFixture.play.clock = { ...audioFixture.play.clock, speed: 1, game: beforeClose, real: await page.eval('Date.now()') };
    audioFixture.play.lastSeen.at = beforeClose;
    await page.eval(slot(audioFixture));
    await resume();
    await waitForMinute(beforeClose.minute);
    await openSettings(1);
    await tap('[aria-label="배경음"] button', bgm ? '켬' : '끔');
    await tap('[aria-label="효과음"] button', effect ? '켬' : '끔');
    await tap(menuClose);
    const beforeMusic = await page.eval(`${musicNotes}.length`);
    if (bgm) await waitFor(`${musicNotes}.length > ${beforeMusic}`, '배경음 켬에서 다음 마디 재생');
    else {
      await sleep(1300);
      assert.equal(await page.eval(`${musicNotes}.length`), beforeMusic, '배경음 끔에는 음 예약 없음');
    }
    await advance(1, audioFixture.play.clock.msPerMinute);
    await waitFor(exists(settlement), `배경음 ${bgm}, 효과음 ${effect}의 결산 표시`);
    assert.equal(await page.eval(effectCount(330, 'square')), Number(effect), '효과음 설정과 실제 결산 도장음');
  }
  console.log(`PASS ${site} · 320·390px HUD와 일정, 설정의 2배속 저장, 장중 주문 후 나가기 저장 실패·재시도·이어하기, 생활·결산·잠자기, 구형 4배속 및 기존 기사 복구 · 첫 조작, 음향 설정 네 조합, 숨김/복귀, 속보(${cue} ${tone.freq}Hz ${tone.wave})·체결·결산 및 복원 무음`);
} finally {
  page?.close();
  await app?.close();
  await source?.close();
}
