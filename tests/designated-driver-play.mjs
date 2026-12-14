// npm run build:chapters && node tests/designated-driver-play.mjs
// DRIVE_SITE can exercise a deployed 2.0 build with the same isolated save fixtures.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { observeAudio } from './lib/audio.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { effects, musicOscillators, placeAudio } from './lib/place-audio.mjs';
import { observeShift, shiftScene, verifyReducedShift, verifyShiftLoop } from './lib/shift-play.mjs';

const build = resolve(process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(process.env.DRIVE_SHOTS ?? 'out/designated-driver-check');
const endpoint = { host: '127.0.0.1', port: 0 };
const lifeButton = 'button[aria-label="생활하기"]';
const evening = '.evening-life-panel[role="dialog"]';
const driveCard = evening + ' [data-evening-action="designatedDrive"]';
const detail = evening + ' .evening-life-detail';
const kind = 'designatedDrive';
const drive = shiftScene(kind);
const receipt = '.designated-drive-result';
const database = 'stuck-again-today-chapters';
const elapsedKey = 'designated-drive-test-elapsed';
let browser;
let app;
let fixtures;
let fixtureUrl;
let url;

try {
  await access(resolve(build, 'index.html'));
  fixtures = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-drive-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'drive-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Designated driver test fixture</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-drive-fixtures-on-game-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  fixtureUrl = app.resolvedUrls.local[0];
  url = process.env.DRIVE_SITE ? new URL(process.env.DRIVE_SITE).href : fixtureUrl;
  const probe = createPortProbe();
  const port = await new Promise((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, endpoint.host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
  browser = await launch({ width: 390, height: 844, port });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${observeAudio})(); Date.now = () => ${Date.now()} + Number(sessionStorage.getItem(${JSON.stringify(elapsedKey)}) ?? 0)`,
  });

  const audio = placeAudio(browser, waitFor);
  const audioEvidence = {};
  const activityEvidence = {};
  const normal = await start({ runId: 'friday-drive', showSettlement: true, appointment: true });
  assert.ok(['rain', 'clear'].includes(normal.weather), '금요일 검수 저장에서 비 또는 맑음 필요');
  await present('.settle-modal');
  assert.equal(await browser.eval(`!!document.querySelector('${lifeButton}')`), false);
  await press('결산 닫기', '.settle-modal');
  await present(lifeButton);
  await waitFor('document.activeElement?.innerText === "잠자기"', '결산 뒤 잠자기 초점');
  const incomeBefore = await openIncome();
  await press('메뉴 닫기', '.chapter-more');
  const [home] = await audio.hear(musicOscillators, await audio.mark(), '대리운전 선택 전 밤의 집 다음 마디');
  const driveMark = await audio.mark();
  activityEvidence['390'] = await playDrive(normal, '390', audio, driveMark);
  await verifyReceipt(normal, '390');
  await setFixtureClock((await storedProgress()).play.clock.real);
  assert.equal(await cueCount(1047, 'drive-receipt'), 1, '실제로 들어온 대리운전 입금을 한 번 확인');
  const receiptMark = await audio.mark();
  await audio.hear(musicOscillators, receiptMark, '운전 영수증에서도 집 배경음 진행');
  assert.ok((await audio.notes(musicOscillators, driveMark)).every(note => note.bus === home.bus),
    '운전과 영수증에서 밤의 집 배경음을 재시작하지 않음');
  audioEvidence.normal390 = await audio.notes({}, driveMark);
  await press('확인', receipt);
  await waitFor('document.activeElement?.innerText === "잠자기"', '정산 뒤 잠자기 초점');
  assert.equal(await browser.eval(`!!document.querySelector('${lifeButton}')`), false, '대리운전 완료 뒤 같은 저녁에 다른 활동 없음');
  assert.equal((await storedProgress()).play.designatedDrive, undefined);
  const incomeAfter = await openIncome();
  await waitFor('document.querySelector(".nb-budget-details:not([hidden])")?.innerText.includes("대리운전")', '가계부 대리운전 항목');
  assert.equal(incomeAfter, incomeBefore + 20_000);
  await press('메뉴 닫기', '.chapter-more');
  await press('잠자기');
  await present('.weekend-places');
  assert.match(await browser.text(), /경마장 가기/);
  assert.match(await browser.text(), /소개팅/);

  await clearElapsed();
  const skip = await start({ runId: 'friday-sleep' });
  await present(lifeButton);
  await press('잠자기');
  await present('.weekend-places');
  assert.match(await browser.text(), /경마장 가기/);
  const skipped = await storedProgress();
  assert.equal(skipped.account.cash, skip.cash);
  assert.equal(skipped.play.clock.game.minute, skip.minute);
  assert.equal(skipped.account.ledger.some(entry => entry.kind === 'designatedDrive'), false);

  await browser.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  const narrow = await start({ runId: 'narrow-drive', weather: normal.rain ? 'clear' : 'rain' });
  await present(lifeButton);
  await waitFor(`(() => {
    const scene = document.querySelector('#scene');
    const cover = document.querySelector('.cover');
    if (!scene || !cover || Number(getComputedStyle(cover).opacity) > 0.05) return false;
    return scene.getContext('2d').getImageData(25, 70, 24, 24).data
      .some((channel, index) => index % 4 !== 3 && channel > 45);
  })()`, '320px 저녁 본편 그림');
  activityEvidence['320'] = await playDrive(narrow, '320', audio, 0);
  await verifyReceipt(narrow, '320', '30초 주행 정산');
  audioEvidence.normal320 = await audio.notes({});
  await setFixtureClock((await storedProgress()).play.clock.real);
  assert.equal(await browser.eval('document.documentElement.scrollWidth'), 320);
  await reopen();
  await verifyReceipt(narrow, undefined, '새로고침 후 미확인 정산');
  assert.equal(await cueCount(1047), 0, '다시 연 대리운전 영수증은 입금음을 반복하지 않음');
  assert.equal(await cueCount(520), 0, '다시 연 대리운전 영수증에는 깜빡이가 없음');
  for (const cue of [effects.driveStart, effects.driveRain]) {
    await audio.count(cue, 0, 0, '다시 연 대리운전 영수증에서는 장면 효과음 없음');
  }
  await browser.eval(`sessionStorage.setItem('${elapsedKey}', '1450000')`);
  await reopen();
  await verifyReceipt(narrow, undefined, '다음 거래일 복귀 때 미확인 정산');
  assert.equal(await browser.eval('!!document.querySelector(".back")'), false);
  await press('확인', receipt);
  await present('.back');
  await waitFor(`!document.querySelector('${receipt}')`, '늦은 복귀 요약');

  await clearElapsed();
  activityEvidence.interrupted = await verifyInterruptedDrive(audio);

  await clearElapsed();
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const sameEvening = await start({ runId: 'same-evening-return' });
  await startDrive();
  await verifyReceipt(sameEvening, undefined, '같은 저녁 미확인 정산');
  await browser.eval(`sessionStorage.setItem('${elapsedKey}', '3660000')`);
  await reopen();
  await verifyReceipt(sameEvening, undefined, '한 시간 뒤 같은 저녁에 정산 먼저 보기');
  await press('확인', receipt);
  await present('.back');
  await waitFor('document.activeElement?.closest(".back") !== null', '복귀 요약에 초점');
  await clearElapsed();

  const late = await start({ runId: 'late-drive' });
  await observeShift(browser, kind, receipt);
  await startDrive();
  activityEvidence.reducedMotion = await verifyReducedShift({ browser, waitFor, kind, audio, mark: 0 });
  await verifyReceipt(late, 'reduced-320', '동작 줄이기에서 즉시 정산');
  assert.equal(await browser.eval(`!!document.querySelector('${drive}')`), false);
  assert.equal(await cueCount(520), 0, '동작 줄이기로 주행 장면을 건너뛰면 깜빡이가 없음');
  assert.equal(await cueCount(1047, 'drive-receipt'), 1, '동작 줄이기에서도 확정 입금음');
  for (const cue of [effects.driveStart, effects.driveRain]) {
    await audio.count(cue, 0, 0, '동작 줄이기로 운전석을 건너뛰면 장면 효과음 없음');
  }
  audioEvidence.reducedMotion = await audio.notes({});
  await browser.eval(`sessionStorage.setItem('${elapsedKey}', '400000000')`);
  await reopen();
  await verifyReceipt(late, undefined, '장 마감 전환보다 미확인 정산 우선');
  await reopen();
  await verifyReceipt(late, undefined, '마감 시각에 미확인 상태로 한 번 더 새로고침');
  assert.equal(await browser.eval('!!document.querySelector(".chapter-interlude")'), false);
  await press('확인', receipt);
  await present('.chapter-interlude');

  await clearElapsed();
  for (const options of [
    { runId: 'first-evening', firstDay: true },
    { runId: 'after-cutoff', minute: 23 * 60 },
    { runId: 'retired', chapter: 5 },
  ]) {
    await start(options);
    await present('button.sleep');
    assert.equal(await browser.eval(`!!document.querySelector('${lifeButton}')`), false, options.runId);
  }
  await start({ runId: 'chapter-end', lastDay: true });
  await present('.chapter-interlude');
  assert.equal(await browser.eval(`!!document.querySelector('${lifeButton}')`), false);
  await mkdir(shots, { recursive: true });
  await writeFile(resolve(shots, 'drive-audio.json'), JSON.stringify(audioEvidence, null, 2));
  await writeFile(resolve(shots, 'drive-activity.json'), JSON.stringify(activityEvidence, null, 2));
  console.log('대리운전 390×844 및 320×568 통과 (비·맑음, 실제 30초 주행, 움직임 줄이기, 효과음, 가계부, 이어하기, 금요일 약속·경마장, 시간 제한)');
} catch (error) {
  await browser?.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  browser?.close();
  await app?.close();
  await fixtures?.close();
}

async function cueCount(rate, scene) {
  return browser.eval(`audioNotes.filter(note => note.kind === 'effect' && note.rate === ${rate} ${scene ? `&& note.scene === ${JSON.stringify(scene)}` : ''}).length`);
}

async function waitFor(expression, label, timeout = 10_000) {
  const until = performance.now() + timeout;
  do {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(70);
  } while (performance.now() < until);
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1500)}`);
}

function present(selector) {
  return waitFor(`document.querySelector(${JSON.stringify(selector)})?.innerText`, selector);
}

async function playDrive(before, size, audio, mark) {
  await observeShift(browser, kind, receipt);
  await startDrive(size);
  const evidence = await verifyShiftLoop({
    browser, waitFor, kind, audio, mark, from: before.minute, minutes: 30,
    art: before.rain ? /designated-driver-night\.webp$/ : /designated-driver-night-clear\.webp$/,
    capture: step => browser.shot(resolve(shots, step === 'start' ? `drive-${size}.png` : `drive-${size}-${step}.png`)),
    async onScene() {
      const pending = await verifyStoredDrive(before, '연출을 시작하기 전에 운전 결과가 저장됨');
      assert.equal(pending.play.clock.real - await browser.eval('Date.now()'), 30_000, '대리운전의 현실 30초 저장 기준');
      await audio.hear({ ...effects.driveStart, scene: 'drive' }, mark, '운전석 장면 시동음');
      if (before.rain) await audio.hear({ ...effects.driveRain, scene: 'drive' }, mark, '비가 오는 대리운전의 빗소리');
    },
  });
  await audio.count(effects.driveStart, mark, 1, '시동음 한 번');
  await audio.count(effects.driveRain, mark, Number(before.rain), '빗소리는 비 오는 날 장면에만 한 번');
  return { ...evidence, rain: before.rain };
}

async function verifyInterruptedDrive(audio) {
  const before = await start({ runId: 'interrupted-drive', appointment: true });
  await observeShift(browser, kind, receipt);
  await startDrive();
  await waitFor('window.shiftObservation.state.startedAt !== null', '중단 검사의 운전 장면');
  const saved = await verifyStoredDrive(before, '중단 전 저장');
  const sceneStartedAt = await browser.eval('window.shiftObservation.state.startedAt');
  await waitFor(`performance.now() - ${sceneStartedAt} >= 10_000`, '운전 시작 현실 10초', 13_000);
  assert.equal(await browser.eval('window.shiftObservation.state.completedAt'), null);
  assert.equal(await cueCount(1047), 0, '작업 도중에 입금음 없음');
  await setFixtureClock(saved.play.clock.real - 20_000);
  await browser.goto(url, 200);
  await observeShift(browser, kind, receipt);
  await press('이어하기');
  await waitFor('window.shiftObservation.state.startedAt !== null', '재접속 뒤 남은 주행 재개');
  const resumedClock = await waitFor(`document.querySelector(${JSON.stringify(drive + ' .clock .crow .t14')})?.innerText`, '재개된 주행 시계');
  assert.match(resumedClock, /^20:(?:09|1[0-2])$/, '주행을 저장된 중간 시각에서 재개');
  await browser.shot(resolve(shots, 'drive-interrupted-resume-320.png'));
  await waitFor('window.shiftObservation.state.completedAt !== null', '남은 20초 뒤 운전 정산', 24_000);
  const timing = await browser.eval('window.shiftObservation.state');
  const elapsed = timing.completedAt - timing.startedAt;
  assert.ok(elapsed >= 19_900 && elapsed <= 22_500, '재접속 뒤 남은 현실 주행 시간 ' + elapsed);
  await verifyReceipt(before, 'interrupted-320', '중단한 주행의 영수증');
  assert.deepEqual((await storedProgress()).account.ledger, saved.account.ledger, '다시 열린 연출에서 수입 재기록 없음');
  await audio.count({ kind: 'effect', rate: 1047 }, 0, 0, '다시 열린 저장에 입금음 재생 없음');
  await browser.eval('window.shiftObservation.disconnect()');
  await setFixtureClock(saved.play.clock.real);
  await press('확인', receipt);
  await waitFor('document.activeElement?.innerText === "잠자기"', '재개 후 정산을 확인하면 잠자기로 복귀');
  return { ...timing, elapsed, resumedClock };
}

async function startDrive(size) {
  await press('생활하기');
  const offerText = await present(driveCard);
  assert.match(offerText, /대리운전/);
  assert.match(offerText, /30분 · \+2(?:0,000원|만 원)/);
  assert.equal(await browser.eval(`document.querySelector('${evening} [aria-selected="true"]')?.innerText.trim()`), '오늘');
  if (size) await browser.shot(resolve(shots, 'offer-' + size + '.png'));
  await press('부업', evening);
  assert.equal(await browser.eval(`document.querySelector('${evening} [aria-selected="true"]')?.innerText.trim()`), '부업');
  await press('대리운전', evening);
  const details = await present(detail);
  assert.match(details, /20:00\s*→\s*20:30/);
  assert.match(details, /\+20,000원/);
  if (size) await browser.shot(resolve(shots, 'offer-detail-' + size + '.png'));
  await press('대리운전 한 건', detail);
}

async function press(label, scope = '#stage, #root') {
  const point = await waitFor(`(${buttonPoint})(${JSON.stringify({ label, scope })})`, label);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

function buttonPoint({ label, scope }) {
  const controls = [...document.querySelectorAll(scope)].flatMap(root => [...root.querySelectorAll('button')]);
  const button = controls.find(el => !el.disabled && el.getClientRects().length &&
    (el.getAttribute('aria-label') ?? el.innerText).trim().includes(label));
  if (!button) return null;
  button.scrollIntoView({ block: 'nearest' });
  const box = button.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

async function verifyReceipt(before, size, label = '대리운전 정산') {
  const str = await waitFor(`document.querySelector('${receipt}')?.innerText`, label);
  assert.match(str, /\+20,000원/);
  assert.match(str, /30분 · 20:30 도착/);
  assert.match(str, /손님을 아파트 앞에 내려 드렸다/);
  await verifyStoredDrive(before, label);
  const action = await browser.eval(`(() => {
    const layer = document.querySelector('${receipt}');
    const row = layer.querySelector('.btns').getBoundingClientRect();
    const button = layer.querySelector('button').getBoundingClientRect();
    return { width: button.width, height: button.height, rowWidth: row.width,
      focused: layer.contains(document.activeElement) };
  })()`);
  assert.ok(action.focused && action.height >= 44 && Math.abs(action.width - action.rowWidth) <= 1, JSON.stringify(action));
  if (size) await browser.shot(resolve(shots, 'receipt-' + size + '.png'));
}

async function verifyStoredDrive(before, label) {
  const saved = await storedProgress();
  assert.equal(saved.account.cash, before.cash + 20_000, label);
  assert.deepEqual(saved.play.designatedDrive, { day: before.day, minute: before.minute }, label);
  assert.deepEqual(saved.play.clock.game, { day: before.day, minute: before.minute + 30 }, label);
  const entries = saved.account.ledger.filter(entry => entry.kind === kind);
  assert.deepEqual(entries.map(({ day, minute, amount }) => [day, minute, amount]),
    [[before.day, before.minute + 30, 20_000]], label);
  return saved;
}

async function openIncome() {
  await press('메뉴');
  await press('자산', '.chapter-more');
  await press('이번 달 수입', '.chapter-more');
  const label = await waitFor('document.querySelector(".nb-budget-total[aria-selected=true] strong")?.innerText', '가계부 수입 합계');
  return Number(label.replace(/[^\d+-]/g, ''));
}

async function reopen() {
  await browser.goto(url, 200);
  await press('이어하기');
}

async function setFixtureClock(real) {
  await browser.eval(`sessionStorage.setItem(${JSON.stringify(elapsedKey)},
    String(Number(sessionStorage.getItem(${JSON.stringify(elapsedKey)}) ?? 0) + ${real} - Date.now()))`);
}

async function clearElapsed() {
  await browser.eval(`sessionStorage.removeItem('${elapsedKey}')`);
}

async function start(options) {
  await browser.goto(fixtureUrl + 'fixture', 150);
  const state = await browser.eval(`(${seed})(${JSON.stringify(database)}, ${JSON.stringify(options)}, (${slot}))`);
  if (url !== fixtureUrl) {
    const isolatedSave = await storedProgress();
    await browser.goto(url, 300);
    await browser.eval(`(${slot})(${JSON.stringify(database)}, ${JSON.stringify(isolatedSave)})`);
  }
  if (options.lastDay) await browser.goto(url, 200);
  else await reopen();
  return state;
}

function storedProgress() {
  return browser.eval(`(${slot})(${JSON.stringify(database)})`);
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
      const result = value ? store.put(value, 'current') : store.get('current');
      transaction.oncomplete = () => done(result.result);
      transaction.onabort = () => fail(transaction.error);
      transaction.onerror = () => fail(transaction.error);
    });
  } finally { db.close(); }
}

async function seed(database, options, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress },
    { newGame, playState }, { sync, conditionsFor }, { weekday }, { chapterDeadline, LIFE_AGES }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/calendar.ts'), import('/src/engine/chapterLife.ts'),
  ]);
  const chapter = options.chapter ?? 1;
  const market = lifeMarkets[chapter - 1];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('대리운전 검수', market.entryDate, world);
  const cutoff = chapterDeadline(world.calendar, game.account.startDay);
  const age = LIFE_AGES[chapter - 1];
  game.account.lifeEventAge = age;
  game.account.lifeEventDays = cutoff.day - game.account.startDay + 1;
  game.account.retired = chapter === 5;
  const minute = options.minute ?? 20 * 60;
  const weather = day => conditionsFor(game.account, world, { day, minute }).weather;
  let day = game.account.startDay;
  if (options.lastDay) day = cutoff.day;
  else if (!options.firstDay) {
    day++;
    if (options.weather === undefined) {
      while (weekday(world.calendar.epochDayOf(day)) !== 5 || !['rain', 'clear'].includes(weather(day))) day++;
    } else {
      while (weather(day) !== options.weather) day++;
    }
  } else game.firstDayPhase = 'settle';
  const at = { day, minute };
  sync(game.account, world, at);
  const start = createChapterProgress(options.runId, { market, age, target: 0 }, game.account);
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 };
  game.lastSeen = { at, total: game.account.cash };
  game.seen.push(...game.account.days.filter(rec => !options.showSettlement || rec.day < day).map(rec => 'settle:' + rec.day));
  const facts = options.appointment ? [{
    id: 'blind-date-offer-yes', storyId: 'blind-date', kind: 'choice', chapter, age,
    date: world.calendar.dateOf(day - 3), text: '소개팅을 하기로 했다.',
  }] : [];
  const history = lifeMarkets.slice(0, chapter - 1).map((previous, index) => {
    const opened = openChapterMarket(previous, HOLIDAYS);
    const at = chapterDeadline(opened.world.calendar, opened.entryDay);
    const cash = start.startCash;
    return {
      chapter: index + 1, age: LIFE_AGES[index], market: previous, startCash: cash, target: 0,
      date: opened.world.calendar.dateOf(at.day), reason: 'deadline', annual: true,
      quote: { at, target: 0, cashBefore: cash, cashAfter: cash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
      choice: { id: 'keep', cost: 0 },
    };
  });
  await writeSlot(database, { ...start, chapter, history, revision: 3 * history.length, account: game.account, facts, play: playState(game) });
  return { day, minute, cash: game.account.cash, weather: weather(day), rain: weather(day) === 'rain' };
}
