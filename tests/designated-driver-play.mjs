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

const build = resolve(process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(process.env.DRIVE_SHOTS ?? 'out/designated-driver-check');
const endpoint = { host: '127.0.0.1', port: 0 };
const lifeButton = 'button[aria-label="생활하기"]';
const evening = '.evening-life-panel[role="dialog"]';
const driveCard = evening + ' [data-evening-action="designatedDrive"]';
const detail = evening + ' .evening-life-detail';
const drive = '.designated-drive-scene';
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
  const normal = await start({ runId: 'friday-drive', showSettlement: true, appointment: true });
  await present('.settle-modal');
  assert.equal(await browser.eval(`!!document.querySelector('${lifeButton}')`), false);
  await press('결산 닫기', '.settle-modal');
  await present(lifeButton);
  await waitFor('document.activeElement?.innerText === "잠자기"', '결산 뒤 잠자기 초점');
  const incomeBefore = await openIncome();
  await press('메뉴 닫기', '.chapter-more');
  const [home] = await audio.hear(musicOscillators, await audio.mark(), '대리운전 선택 전 밤의 집 다음 마디');
  const driveMark = await audio.mark();
  await startDrive('390');
  await present(drive);
  await waitFor(`document.querySelector('${drive} img')?.naturalWidth === 390`, '주행 그림이 내려받아짐');
  assert.match(await browser.eval(`document.querySelector('${drive} img').src`),
    normal.rain ? /designated-driver-night\.webp/ : /designated-driver-night-clear\.webp/);
  await waitFor('audioNotes.filter(n => n.kind === "effect" && n.rate === 520 && n.scene === "drive").length === 1', '주행 그림이 뜬 뒤 한 번만 깜빡이');
  await audio.hear({ ...effects.driveStart, scene: 'drive' }, driveMark, '운전석 장면 시동음');
  if (normal.rain) await audio.hear({ ...effects.driveRain, scene: 'drive' }, driveMark, '비가 오는 대리운전의 빗소리');
  await audio.count(effects.driveRain, driveMark, Number(normal.rain), '빗소리는 비 오는 날 장면에만 한 번');
  await waitFor('document.activeElement?.innerText === "정산 바로 보기"', '주행 건너뛰기 초점');
  await waitFor(`!document.querySelector('${drive} .clock').innerText.startsWith('20:00')`, '주행 중 게임 시계 경과');
  await browser.shot(resolve(shots, 'drive-390.png'));
  await press('정산 바로 보기', drive);
  await verifyReceipt(normal, '390');
  assert.equal(await cueCount(1047, 'drive-receipt'), 1, '실제로 들어온 대리운전 입금을 한 번 확인');
  const receiptMark = await audio.mark();
  await audio.hear(musicOscillators, receiptMark, '운전 영수증에서도 집 배경음 진행');
  assert.ok((await audio.notes(musicOscillators, driveMark)).every(note => note.bus === home.bus),
    '운전과 영수증에서 밤의 집 배경음을 재시작하지 않음');
  await audio.count(effects.driveStart, driveMark, 1, '운전을 건너뛰어도 시동을 중복 재생하지 않음');
  audioEvidence.skipped = await audio.notes({}, driveMark);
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
  const narrow = await start({ runId: 'narrow-drive', rain: !normal.rain });
  await present(lifeButton);
  await waitFor(`(() => {
    const scene = document.querySelector('#scene');
    const cover = document.querySelector('.cover');
    if (!scene || !cover || Number(getComputedStyle(cover).opacity) > 0.05) return false;
    return scene.getContext('2d').getImageData(25, 70, 24, 24).data
      .some((channel, index) => index % 4 !== 3 && channel > 45);
  })()`, '320px 저녁 본편 그림');
  await startDrive('320');
  await waitFor(`document.querySelector('${drive} img')?.naturalWidth === 390`, '좁은 폰의 다른 날씨 주행');
  assert.match(await browser.eval(`document.querySelector('${drive} img').src`),
    narrow.rain ? /designated-driver-night\.webp/ : /designated-driver-night-clear\.webp/);
  await audio.hear({ ...effects.driveStart, scene: 'drive' }, 0, '좁은 화면의 정상 운전에도 시동음');
  if (narrow.rain) await audio.hear({ ...effects.driveRain, scene: 'drive' }, 0, '좁은 화면의 비 오는 운전에서 빗소리');
  await audio.count(effects.driveRain, 0, Number(narrow.rain), '다른 날씨의 빗소리 적용 확인');
  await browser.shot(resolve(shots, 'drive-320.png'));
  await verifyReceipt(narrow, '320', '자동 주행 정산');
  await audio.count(effects.driveStart, 0, 1, '자동 주행의 시동음 한 번');
  audioEvidence.automatic = await audio.notes({});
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
  await startDrive();
  await verifyReceipt(late, undefined, '동작 줄이기에서 즉시 정산');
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
  console.log('대리운전의 집 BGM 유지와 비·맑음의 장면 효과음, 건너뛰기·복원·중복 방지 통과');
  console.log('대리운전 390×844 및 320×568 통과 (결산, 선택, 비/맑음, 자동 주행, 건너뛰기, 확인, 가계부, 이어하기, 금요일 약속·경마장, 시기 제한)');
} finally {
  browser?.close();
  await app?.close();
  await fixtures?.close();
}

async function cueCount(rate, scene) {
  return browser.eval(`audioNotes.filter(note => note.kind === 'effect' && note.rate === ${rate} ${scene ? `&& note.scene === ${JSON.stringify(scene)}` : ''}).length`);
}

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(100);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1500)}`);
}

function present(selector) {
  return waitFor(`document.querySelector(${JSON.stringify(selector)})?.innerText`, selector);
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
  const saved = await storedProgress();
  assert.equal(saved.account.cash, before.cash + 20_000);
  assert.deepEqual(saved.play.designatedDrive, { day: before.day, minute: before.minute });
  assert.deepEqual(saved.play.clock.game, { day: before.day, minute: before.minute + 30 });
  assert.equal(saved.account.ledger.filter(entry => entry.kind === 'designatedDrive').length, 1);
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
  const rain = day => conditionsFor(game.account, world, { day, minute }).weather === 'rain';
  let day = game.account.startDay;
  if (options.lastDay) day = cutoff.day;
  else if (!options.firstDay) {
    day++;
    if (options.rain === undefined) {
      while (weekday(world.calendar.epochDayOf(day)) !== 5) day++;
    } else {
      while (rain(day) !== options.rain) day++;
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
  return { day, minute, cash: game.account.cash, rain: rain(day) };
}
