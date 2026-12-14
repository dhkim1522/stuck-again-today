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
import { checkSideJobIcon, checkSideJobReceipt, sideJobReceipt } from './lib/side-job-receipt.mjs';
import {
  holdShiftClock, observeShift, resetShiftClock, runShiftClock, setShiftElapsed, shiftClockOut, shiftScene,
  verifyShiftCompletion, verifyShiftProgress, waitForShiftFrame,
} from './lib/shift-play.mjs';

const build = resolve(process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(process.env.DRIVE_SHOTS ?? 'out/designated-driver-check');
const endpoint = { host: '127.0.0.1', port: 0 };
const lifeButton = 'button[aria-label="생활하기"]';
const evening = '.evening-life-panel[role="dialog"]';
const driveCard = evening + ' [data-evening-action="designatedDrive"]';
const detail = evening + ' .evening-life-detail';
const kind = 'designatedDrive';
const drive = shiftScene(kind);
const receipt = sideJobReceipt(kind);
const database = 'stuck-again-today-chapters';
const elapsedKey = 'designated-drive-test-elapsed';
const clockText = minute => [Math.floor(minute / 60), minute % 60].map(value => String(value).padStart(2, '0')).join(':');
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
  activityEvidence['390'] = await playDrive(normal, '390', audio, driveMark, { manual: 120 });
  await verifyReceipt(normal, 120, 40_000, '390');
  await setFixtureClock((await storedProgress()).play.clock.real);
  assert.equal(await cueCount(1047, 'drive-receipt'), 1, '실제로 들어온 대리운전 입금을 한 번 확인');
  const receiptMark = await audio.mark();
  await audio.hear(musicOscillators, receiptMark, '운전 영수증에서도 집 배경음 진행');
  assert.ok((await audio.notes(musicOscillators, driveMark)).every(note => note.bus === home.bus),
    '운전과 영수증에서 밤의 집 배경음을 재시작하지 않음');
  audioEvidence.normal390 = await audio.notes({}, driveMark);
  await confirmWithKeyboard();
  await waitFor('document.activeElement?.innerText === "잠자기"', '정산 뒤 잠자기 초점');
  assert.equal(await browser.eval(`!!document.querySelector('${lifeButton}')`), false, '대리운전 완료 뒤 같은 저녁에 다른 활동 없음');
  const confirmed = await storedProgress();
  assert.equal(confirmed.play.designatedDrive, undefined);
  await reopen();
  await present('button.sleep');
  assert.equal(await browser.eval(`!!document.querySelector('${receipt}')`), false, '확인한 대리운전 완료 창을 재접속 때 다시 표시하지 않음');
  assert.deepEqual((await storedProgress()).account.ledger, confirmed.account.ledger, '완료 확인 후 이어하기에서 중복 입금 없음');
  const incomeAfter = await openIncome();
  await waitFor('document.querySelector(".nb-budget-details:not([hidden])")?.innerText.includes("대리운전")', '가계부 대리운전 항목');
  assert.equal(incomeAfter, incomeBefore + 40_000);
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
  await verifyReceipt(narrow, 240, 80_000, '320', '자정까지 30초 주행 정산');
  audioEvidence.normal320 = await audio.notes({});
  await setFixtureClock((await storedProgress()).play.clock.real);
  assert.equal(await browser.eval('document.documentElement.scrollWidth'), 320);
  await reopen();
  await verifyReceipt(narrow, 240, 80_000, undefined, '새로고침 후 미확인 정산');
  assert.equal(await cueCount(1047), 0, '다시 연 대리운전 영수증은 입금음을 반복하지 않음');
  assert.equal(await cueCount(520), 0, '다시 연 대리운전 영수증에는 깜빡이가 없음');
  for (const cue of [effects.driveStart, effects.driveRain]) {
    await audio.count(cue, 0, 0, '다시 연 대리운전 영수증에서는 장면 효과음 없음');
  }
  await browser.eval(`sessionStorage.setItem('${elapsedKey}', '121000')`);
  await reopen();
  await verifyReceipt(narrow, 240, 80_000, undefined, '다음 거래일 복귀 때 미확인 정산');
  assert.equal(await browser.eval('!!document.querySelector(".back")'), false);
  await press('확인', receipt);
  await present('.back');
  await waitFor(`!document.querySelector('${receipt}')`, '늦은 복귀 요약');

  await clearElapsed();
  activityEvidence.interrupted = await verifyInterruptedDrive(audio);

  await clearElapsed();
  await browser.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  const offset = await start({ runId: 'four-minutes-after-close', minute: 20 * 60 + 4, speed: 2 });
  activityEvidence.offset390 = await playDrive(offset, 'midnight-390', audio, await audio.mark(), { jumpToMidnight: true });
  await verifyReceipt(offset, 236, 60_000, 'midnight-390');
  await browser.eval(`sessionStorage.setItem('${elapsedKey}', '30500')`);
  await reopen();
  await verifyReceipt(offset, 236, 60_000, undefined, '한 시간 뒤 같은 저녁에 미확인 정산 먼저 보기');
  await press('확인', receipt);
  await present('.back');
  await waitFor('document.activeElement?.closest(".back") !== null', '복귀 요약에 초점');

  await clearElapsed();
  await browser.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const late = await start({ runId: 'late-drive' });
  activityEvidence.reducedMotion = await playDrive(late, 'reduced-320', audio, await audio.mark(), { manual: 59, reduced: true });
  await verifyReceipt(late, 59, 0, 'reduced-320');
  assert.equal(await cueCount(520), 0, '움직임 줄이기에서 깜빡이 없음');
  assert.equal(await cueCount(1047), 0, '59분 근무에서는 입금음 없음');
  audioEvidence.reducedMotion = await audio.notes({});
  await browser.eval(`sessionStorage.setItem('${elapsedKey}', '400000000')`);
  await reopen();
  await verifyReceipt(late, 59, 0, undefined, '장 마감 전환보다 미확인 0원 정산 우선');
  await reopen();
  await verifyReceipt(late, 59, 0, undefined, '마감 시각에 미확인 상태로 한 번 더 새로고침');
  assert.equal(await browser.eval('!!document.querySelector(".chapter-interlude")'), false);
  await press('확인', receipt);
  const resumeTarget = await waitFor(`document.querySelector('.chapter-interlude') ? 'interlude' :
    (${buttonPoint})({ label: '하루 시작하기', scope: '.back' })`, '장 전환 또는 복귀 요약', 25_000);
  if (resumeTarget !== 'interlude') await click(resumeTarget);
  await waitFor("document.querySelector('.chapter-interlude')?.innerText", '복귀 요약 뒤 장 전환', 25_000);

  await clearElapsed();
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await verifyLegacyDrive();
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
  console.log('대리운전 390×844 및 320×568 통과 (실시간 경과와 자정·수동 퇴근, 59·119·120분, 움직임 줄이기, 소리·장부·복구, 이전 완료 기록, 금요일 약속·경마장)');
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

async function playDrive(before, size, audio, mark, { manual, reduced = false, jumpToMidnight = false } = {}) {
  const useTestClock = manual !== undefined || jumpToMidnight;
  if (useTestClock) await holdShiftClock(browser);
  await observeShift(browser, kind, receipt);
  await startDrive(before, size);
  await waitFor(`(${slot})(${JSON.stringify(database)}).then(saved => saved.play.activeSideJob?.kind === "${kind}")`, '근무 시작 저장');
  const pending = await storedProgress();
  assert.equal(pending.account.cash, before.cash, '근무를 시작할 때 입금하지 않음');
  assert.equal(pending.account.ledger.some(entry => entry.kind === kind), false, '근무 중에 장부에 수입 없음');
  const options = {
    browser, waitFor, kind, from: before.minute,
    art: before.rain ? /designated-driver-night\.webp$/ : /designated-driver-night-clear\.webp$/,
  };
  if (useTestClock) {
    await waitForShiftFrame({ ...options, minutes: 0 });
    await runShiftClock(browser);
  }
  const frames = await verifyShiftProgress(options, { reduced, checkBack: !reduced });
  await browser.shot(resolve(shots, `drive-${size}.png`));
  await audio.count({ kind: 'effect', rate: 1047 }, mark, 0, '근무 중 입금음 없음');
  const duration = 1440 - before.minute;
  if (manual !== undefined) {
    await setShiftElapsed(browser, manual * 125);
    frames.push(await waitForShiftFrame({ ...options, minutes: manual }));
    await browser.shot(resolve(shots, `drive-${size}-clock-out.png`));
    await press('퇴근하기', drive);
  } else if (jumpToMidnight) {
    await setShiftElapsed(browser, (duration - 1) * 125);
    frames.push(await waitForShiftFrame({ ...options, minutes: duration - 1 }));
    await browser.shot(resolve(shots, `drive-${size}-near-end.png`));
    await setShiftElapsed(browser, duration * 125);
  } else {
    await waitFor('performance.now() - window.shiftObservation.state.startedAt >= 17_000', '17초 이후에도 주행', 20_000);
    frames.push(await waitForShiftFrame(options));
    await browser.shot(resolve(shots, `drive-${size}-middle.png`));
    await waitFor('performance.now() - window.shiftObservation.state.startedAt >= 27_000', '자정 직전 주행', 14_000);
    frames.push(await waitForShiftFrame(options));
    await browser.shot(resolve(shots, `drive-${size}-near-end.png`));
    assert.notEqual(frames[2].frame, frames[3].frame, '15초 이후에도 운전 그림이 움직임');
  }
  const timing = await verifyShiftCompletion({ ...options, audio, mark, income: manual === undefined || manual >= 60 });
  if (!useTestClock) assert.ok(timing.elapsed >= 29_900 && timing.elapsed <= 32_500, '자정까지 실제 30초 ' + timing.elapsed);
  await audio.count(effects.driveStart, mark, reduced ? 0 : 1, '시동음은 일반 근무에 한 번');
  await audio.count(effects.driveRain, mark, Number(!reduced && before.rain), '빗소리는 비 오는 일반 근무에 한 번');
  if (useTestClock) await resetShiftClock(browser);
  return { ...timing, frames, rain: before.rain };
}

async function verifyInterruptedDrive(audio) {
  const before = await start({ runId: 'interrupted-drive', appointment: true });
  await holdShiftClock(browser);
  await observeShift(browser, kind, receipt);
  await startDrive(before);
  const options = { browser, waitFor, kind, from: before.minute };
  await waitForShiftFrame({ ...options, minutes: 0 });
  await setShiftElapsed(browser, 5_000);
  await waitForShiftFrame({ ...options, minutes: 40 });
  const checkpoint = await waitFor(`(${slot})(${JSON.stringify(database)}).then(saved => saved.play.activeSideJob?.elapsedMs === 5000 && saved)`, '근무 40분 체크포인트 저장');
  assert.equal(checkpoint.account.cash, before.cash);
  assert.equal(checkpoint.account.ledger.some(entry => entry.kind === kind), false);
  assert.equal(await cueCount(1047), 0, '중단 전 입금음 없음');
  await setFixtureClock(await browser.eval('Date.now()') + 20 * 60_000);
  await browser.goto(url, 200);
  await holdShiftClock(browser);
  await observeShift(browser, kind, receipt);
  await press('이어하기');
  const resumed = await waitForShiftFrame({ ...options, minutes: 40 });
  assert.equal(resumed.clock, '20:40', '접속을 끊은 시간 없이 저장한 근무 시각부터 이어감');
  await browser.shot(resolve(shots, 'drive-interrupted-resume-320.png'));
  await setShiftElapsed(browser, 79 * 125);
  await waitForShiftFrame({ ...options, minutes: 119 });
  await press('퇴근하기', drive);
  const timing = await verifyShiftCompletion({ ...options, audio, mark: 0 });
  await verifyReceipt(before, 119, 20_000, 'interrupted-320');
  await reopen();
  await verifyReceipt(before, 119, 20_000, undefined, '재개 후 정산한 기록을 다시 열기');
  await audio.count({ kind: 'effect', rate: 1047 }, 0, 0, '저장한 완료 창을 다시 열면 입금음 반복 없음');
  await press('확인', receipt);
  await waitFor('document.activeElement?.innerText === "잠자기"', '재개 후 정산을 확인하면 잠자기로 복귀');
  return { ...timing, resumed };
}

async function verifyLegacyDrive() {
  const before = await start({ runId: 'legacy-paid-drive', legacy: true });
  await present(drive);
  assert.equal(await browser.eval(`!!document.querySelector(${JSON.stringify(shiftClockOut(kind))})`), false,
    '구판에서 기록한 유급 주행은 원래 연출대로 이어감');
  await browser.shot(resolve(shots, 'drive-legacy-resume-320.png'));
  await verifyReceipt(before, 30, 20_000, 'legacy-320', '구판 유급 주행의 미확인 정산', true);
  assert.equal(await cueCount(1047), 0, '구판에서 이미 처리한 입금음을 재생하지 않음');
  const saved = await storedProgress();
  await setFixtureClock(saved.play.clock.real);
  await press('확인', receipt);
  await reopen();
  await present('button.sleep');
  assert.deepEqual((await storedProgress()).account.ledger, saved.account.ledger, '구판 저장의 보수도 한 번만 지급됨');
}

async function startDrive({ minute }, size) {
  await press('생활하기');
  const offerText = await present(driveCard);
  assert.match(offerText, /대리운전/);
  assert.match(offerText, /자정까지 · 시급 20,000원/);
  await checkSideJobIcon(browser, driveCard + ' .evening-life-icon', kind);
  assert.equal(await browser.eval(`document.querySelector('${evening} [aria-selected="true"]')?.innerText.trim()`), '오늘');
  if (size) await browser.shot(resolve(shots, 'offer-' + size + '.png'));
  await press('부업', evening);
  assert.equal(await browser.eval(`document.querySelector('${evening} [aria-selected="true"]')?.innerText.trim()`), '부업');
  await press('대리운전', evening);
  const details = await present(detail);
  assert.match(details, new RegExp(`${clockText(minute)}\\s*→\\s*자정`));
  assert.match(details, /시급[\s\S]*20,000원/);
  await checkSideJobIcon(browser, detail + ' .evening-life-icon', kind);
  if (size) await browser.shot(resolve(shots, 'offer-detail-' + size + '.png'));
  await press('대리운전 한 건', detail);
}

async function press(label, scope = '#stage, #root') {
  const point = await waitFor(`(${buttonPoint})(${JSON.stringify({ label, scope })})`, label);
  await click(point);
}

async function click(point) {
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

async function verifyReceipt(before, minutes, amount, size, label = '대리운전 정산', legacy = false) {
  await waitFor(`document.querySelector('${receipt}')?.innerText`, label);
  const saved = await storedProgress();
  const minute = before.minute + minutes;
  assert.equal(saved.account.cash, before.cash + amount, label);
  assert.deepEqual(saved.play.designatedDrive, { day: before.day, minute: before.minute }, label);
  assert.equal(saved.play.activeSideJob, undefined, label);
  assert.deepEqual(saved.play.clock.game, { day: before.day, minute }, label);
  const entries = saved.account.ledger.filter(entry => entry.kind === kind);
  assert.deepEqual(entries, [{
    day: before.day, minute, kind, amount, ...(legacy ? {} : { startMinute: before.minute, elapsedMs: minutes * 125 }),
  }], label);
  await checkSideJobReceipt(browser, kind, entries[0], minutes);
  if (size) await browser.shot(resolve(shots, 'receipt-' + size + '.png'));
}

async function confirmWithKeyboard() {
  const focused = `document.activeElement === document.querySelector('${receipt} button')`;
  for (const modifiers of [0, 8]) {
    const tab = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers };
    await browser.send('Input.dispatchKeyEvent', { ...tab, type: 'rawKeyDown' });
    await browser.send('Input.dispatchKeyEvent', { ...tab, type: 'keyUp' });
    assert.equal(await browser.eval(focused), true, 'Tab은 완료 창의 확인에만 머묾');
  }
  const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
  await browser.send('Input.dispatchKeyEvent', { ...enter, type: 'keyDown', text: '\r' });
  await browser.send('Input.dispatchKeyEvent', { ...enter, type: 'keyUp' });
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
    { newGame, playState }, { sync, conditionsFor }, { weekday }, { chapterDeadline, LIFE_AGES }, { completeDesignatedDrive }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/calendar.ts'), import('/src/engine/chapterLife.ts'), import('/src/engine/designatedDriver.ts'),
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
  game.clock = { game: at, real: Date.now(), speed: options.speed ?? 1, msPerMinute: 1000 };
  const cash = game.account.cash;
  if (options.legacy) {
    const old = completeDesignatedDrive(game.account, at, cutoff);
    game.designatedDrive = at;
    game.clock.game = old.to;
    game.clock.real += 2_500;
    sync(game.account, world, old.to);
  }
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
  return { day, minute, cash, weather: weather(day), rain: weather(day) === 'rain' };
}
