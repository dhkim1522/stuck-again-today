// npm run build:chapters && node tests/weekend-race-play.mjs
// TEST_BUILD may point to another 2.0 build. RACE_SITE can check a deployed build with the same local fixtures.
// Both paths use fresh, isolated Chrome storage with no ranking enrollment.
// Staked races show the win or lose grandstand art for about 1.8 s between the finish and the summary (2.1 B1·B2).
// The fixture races on a January Friday, so the winter course (B4) and the winter win/lose art (B5·B6) are expected;
// one March race checks that the other seasons keep the old course and art.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { observeAudio } from './lib/audio.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { checkActionHeights } from './lib/ui-layout.mjs';
import { effects, musicOscillators, placeAudio, raceMusic } from './lib/place-audio.mjs';

const build = resolve(process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(process.env.RACE_SHOTS ?? 'out/weekend-race-check');
// 겨울 그림 이름이 앞에 와야 race-win-winter-*가 race-win으로 읽히지 않는다
const RACE_ART = ['race-win-winter', 'race-lose-winter', 'race-win', 'race-lose'];
const endpoint = { host: '127.0.0.1', port: 0 };
const race = '.weekend-race';
const receipt = '.back-race-result';
const database = 'stuck-again-today-chapters';
let browser;
let app;
let fixtures;
let fixtureUrl;
const elapsedKey = 'weekend-race-test-elapsed';
const outcomeHold = 1800;
const outcomeTimes = {};
const placeScroll = {};

try {
  await access(resolve(build, 'index.html'));
  fixtures = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-race-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'race-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Weekend race test fixture</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-race-fixtures-on-game-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  fixtureUrl = app.resolvedUrls.local[0];
  const url = process.env.RACE_SITE ? new URL(process.env.RACE_SITE).href : fixtureUrl;
  browser = await launch({ width: 390, height: 844, port: await freePort() });
  const now = Date.now();
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${observeAudio})(); Date.now = () => ${now} + Number(sessionStorage.getItem(${JSON.stringify(elapsedKey)}) ?? 0)`,
  });

  const audio = placeAudio(browser, waitFor);
  const audioEvidence = {};
  const normal = await start(url, 'race-ticket');
  await press('잠자기');
  await waitFor(`!!document.querySelector('.weekend-place-actions .btn')`, '주말 카드');
  await checkActionHeights(browser, '390 주말 카드', '.weekend-place-modal .weekend-place-actions .btn');
  await checkPlaceScroll('390 주말 카드');
  await browser.shot(resolve(shots, 'weekend-card-390.png'));
  await press('경마장 가기', '.weekend-places', true);
  await waitFor(`!!document.querySelector('${race}[data-phase="entries"]')`, '출전표 열기');
  await waitForRaceArt();
  await checkActionHeights(browser, '390 출전표', `${race} .weekend-race-controls .btn`);
  await checkBackButton();
  const [firstRace] = await audio.hear({ ...raceMusic, scene: 'entries' }, 0, '출전표에서 경마장 배경음');
  await audio.hear({ ...effects.raceCrowd, scene: 'entries' }, 0, '출전표 입장 관중음');
  await audio.count(effects.raceCrowd, 0, 1, '처음 출전표 입장에 관중음 한 번');
  assert.equal(await raceCues(), 0, '출전표를 보기만 하면 출발음 없음');
  await browser.shot(resolve(shots, 'entries-390.png'));
  await press('뒤로', race, true);
  await waitFor('document.activeElement?.classList.contains("weekend-race-place")', '경마장 행 포커스 복귀');
  const abandoned = await storedProgress();
  assert.equal(abandoned.account.cash, normal.cash);
  assert.equal(abandoned.play.clock.game.day, normal.day);
  const reentryMark = await audio.mark();
  await press('경마장 가기', '.weekend-places', true);
  const [returnRace] = await audio.hear({ ...raceMusic, scene: 'entries' }, reentryMark, '뒤로 갔다 다시 열 때 경마장 곡');
  assert.notEqual(returnRace.bus, firstRace.bus, '경마장에서 나갔다 다시 입장하면 새 재생');
  await audio.count(effects.raceCrowd, reentryMark, 1, '다시 입장할 때 관중음 한 번');
  await press('푸른별', race, true);
  await press('금액 정하기', race);
  await checkActionHeights(browser, '390 베팅 금액', `${race} .weekend-race-controls .btn`);
  const [stakeMusic] = await audio.hear({ ...musicOscillators, scene: 'stake' }, reentryMark, '베팅 금액 선택 중에도 배경음 진행');
  assert.equal(stakeMusic.bus, returnRace.bus, '출전표에서 금액을 정할 때 같은 곡이 이어짐');
  await press('5,000원', race);
  await press('5,000원 베팅하기', race);
  await waitFor(`!!document.querySelector('${race}[data-phase="running"]')`, '경주 시작');
  assert.equal(await browser.eval('document.querySelectorAll(".weekend-race-runner[data-horse]").length'), 4);
  await waitFor('audioNotes.filter(n => n.kind === "effect" && n.rate === 660 && n.scene === "running").length === 1', '경주 장면에 출발음 한 번');
  await audio.hear({ ...effects.gallop, scene: 'running' }, 0, '경주 중 반복되는 발굽음', 2);
  const [runningMusic] = await audio.hear({ ...musicOscillators, scene: 'running' }, reentryMark, '달리는 동안 배경음 진행');
  assert.equal(runningMusic.bus, returnRace.bus, '출전표부터 경주 중까지 같은 곡이 이어짐');
  await audio.count(effects.raceCrowd, reentryMark, 1, '출전표·베팅·경주를 오가도 입장 관중음이 더 나지 않음');
  await browser.shot(resolve(shots, 'race-390.png'));
  audioEvidence.reentryAndRunning = await audio.notes({}, reentryMark);
  // 확정된 경주는 애니메이션 도중 재접속해도 새로 시작하지 않는다.
  await browser.goto(url, 200);
  await press('이어하기');
  await waitFor(`!!document.querySelector('${receipt}')`, '이어하기에서 주말 경마 요약');
  assert.equal(await raceCues(), 0, '이어하기에서 복원한 경주의 출발음 없음');
  assert.equal(await resultCues(), 0, '이어하기에서 복원한 경주의 결과음 없음');
  for (const cue of [effects.raceCrowd, effects.gallop, effects.raceFinish, raceMusic]) {
    await audio.count(cue, 0, 0, '완료 요약을 복원할 때 경마장 음악이나 장면음 없음');
  }
  const after = await storedProgress();
  assert.equal(after.play.clock.game.day, normal.day + 1);
  assert.equal(after.play.clock.game.minute, 420);
  const result = after.play.weekendVisit?.race;
  assert.ok(result);
  assert.deepEqual(result.choice, { horse: 3, stake: 5000 });
  assert.equal(result.payout, 20500);
  assert.equal(result.net, 15500);
  assert.equal(after.account.cash, normal.nextCash + result.net);
  assert.equal(after.account.ledger.filter(entry => entry.kind === 'race').length, 1);
  assert.match(await browser.eval(`document.querySelector('${receipt}').innerText`), /15,500원/);
  await checkConfirmation();
  await waitForMorningScene();
  await browser.shot(resolve(shots, 'settlement-390.png'));
  await press('확인', '.back');
  await waitFor(`!document.querySelector('${receipt}')`, '정산 닫기');
  assert.equal((await storedProgress()).account.cash, after.account.cash);

  const losing = await start(url, 'race-loss');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('바람결');
  await checkFinishHead('1번 바람결 응원 중');
  await checkOutcome('lose', '낙첨 결과 그림');
  await browser.shot(resolve(shots, 'outcome-lose-390.png'));
  await waitFor(`!!document.querySelector('${receipt}')`, '경주가 끝난 뒤 자동 복귀');
  const lostMarks = await raceMarks();
  assert.ok(lostMarks.pending - lostMarks.running > 4700 && lostMarks.pending - lostMarks.running < 5700, `결승 뒤 결과 그림 ${JSON.stringify(lostMarks)}`);
  assertHold(lostMarks, '낙첨 그림을 정해진 시간 보인 뒤 요약');
  assert.match(await browser.eval(`document.querySelector('${receipt}').innerText`), /5,000원/);
  assert.equal(await resultCues(), 1, '경주가 끝난 뒤 결과음 한 번');
  const [finish] = await audio.hear({ ...effects.raceFinish, scene: 'running' }, 0, '첫 말이 들어올 때 결승 효과음');
  await audio.count(effects.raceFinish, 0, 1, '말 네 마리가 들어와도 결승 효과음 한 번');
  const [stamp] = await audio.hear({ kind: 'effect', rate: 330, wave: 'square' }, 0, '다음 거래일 경주 정산 도장음');
  assert.ok(stamp.when > finish.when, '경주 결승과 다음 거래일 정산이 각각 재생');
  audioEvidence.finished = await audio.notes({});
  const lost = await storedProgress();
  assert.equal(lost.play.weekendVisit?.race?.net, -5000);
  assert.equal(lost.account.cash, losing.nextCash - 5000);

  // 적중 그림 도중 새로고침해도 경주를 다시 정산하지 않는다.
  const winning = await start(url, 'race-win-outcome');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await bet('푸른별');
  await checkOutcome('win', '적중 결과 그림');
  await audio.count(effects.raceFinish, 0, 1, '적중 그림까지 결승 효과음 한 번');
  await browser.shot(resolve(shots, 'outcome-win-390.png'));
  await browser.goto(url, 200);
  await press('이어하기');
  await waitFor(`!!document.querySelector('${receipt}')`, '결과 그림 도중 새로고침한 뒤 경주 요약');
  assert.equal(await browser.eval(`!!document.querySelector('${race}')`), false, '새로고침 뒤 결과 그림을 다시 보이지 않음');
  await checkSettledOnce(winning, 15500, '결과 그림 도중 새로고침');
  await press('확인', '.back');

  // 겨울이 아닌 경주(3월)는 지금까지의 경마장과 결과 그림을 쓴다
  await start(url, 'race-spring', null, '2026-03-02');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await bet('푸른별');
  await waitFor(`!!document.querySelector('${race}')?.dataset.outcome`, '3월 경주 결과 그림');
  const spring = await browser.eval(`(() => {
    const root = document.querySelector('${race}');
    const image = root.querySelector('.weekend-race-outcome');
    return { outcome: root.dataset.outcome, season: root.dataset.season ?? null,
      art: ${JSON.stringify(RACE_ART)}.find(name => new URL(image.currentSrc).pathname.split('/').pop().startsWith(name + '-')) ?? image.currentSrc,
      course: getComputedStyle(root.querySelector('.weekend-race-scene')).backgroundImage.includes('racecourse-winter') };
  })()`);
  assert.deepEqual(spring, { outcome: spring.outcome, season: null, art: 'race-' + spring.outcome, course: false }, '3월 경주는 겨울 그림이 아님');
  await browser.shot(resolve(shots, `outcome-spring-${spring.outcome}-390.png`));
  await waitFor(`!!document.querySelector('${receipt}')`, '3월 경주 요약');
  await press('확인', '.back');

  // 돈을 건 경주의 「결과 바로 보기」도 같은 그림을 같은 시간 멈춘 채 보인다.
  const skippedBet = await start(url, 'race-skip-bet');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('푸른별');
  await waitFor(`!!document.querySelector('${race}[data-phase="running"]')`, '베팅한 경주 시작');
  await press('결과 바로 보기', race);
  await checkOutcome('win', '바로 보기의 적중 그림');
  await waitFor(`!!document.querySelector('${receipt}')`, '바로 보기 그림 뒤 경마 정산');
  const skippedMarks = await raceMarks();
  assert.ok(skippedMarks.pending - skippedMarks.running < 3000, `바로 보기는 결승 전에 그림으로 감 ${JSON.stringify(skippedMarks)}`);
  assertHold(skippedMarks, '바로 보기 그림을 정해진 시간 보인 뒤 요약');
  await sleep(Math.max(0, 4500 - (skippedMarks.receipt - skippedMarks.running)));
  await audio.count(effects.raceFinish, 0, 0, '바로 보기로 그림을 보면 뒤늦게 결승음이 나지 않음');
  await checkSettledOnce(skippedBet, 15500, '바로 보기');
  await press('확인', '.back');

  // 그림을 눌러 바로 요약으로 넘긴다.
  await start(url, 'race-tap-outcome');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('바람결');
  await checkOutcome('lose', '눌러 넘길 낙첨 그림');
  await sleep(450);
  await tapCenter();
  await waitFor(`!!document.querySelector('${receipt}')`, '그림을 눌러 넘긴 뒤 요약');
  const tappedMarks = await raceMarks();
  assert.ok(tappedMarks.receipt - tappedMarks.outcome < 1300, `그림을 누르면 바로 넘어감 ${JSON.stringify(tappedMarks)}`);
  await press('확인', '.back');

  // 결과 그림을 보는 동안 탭을 숨겼다가 유지 시간(1.8초)이 지난 뒤 돌아와도 정산은 한 번이고 소리가 겹치지 않는다.
  const hidden = await start(url, 'race-hidden-outcome');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('푸른별');
  await checkOutcome('win', '탭을 숨기기 전 적중 그림');
  const outcomeMark = await audio.mark();
  await setHidden(true);
  await sleep(outcomeHold + 500);
  const shownAt = await browser.eval('performance.now()');
  await setHidden(false);
  await waitFor(`!!document.querySelector('${receipt}')`, '탭에 돌아온 뒤 경마 정산');
  await sleep(1200);
  const hiddenMarks = await raceMarks();
  assertHold(hiddenMarks, '탭을 숨겼다 돌아와도 정해진 시간에 요약');
  assert.ok(hiddenMarks.receipt < shownAt, `숨긴 동안 정해진 시간에 요약으로 넘어감 ${JSON.stringify({ ...hiddenMarks, shownAt })}`);
  await checkSettledOnce(hidden, 15500, '결과 그림 도중 탭 숨김');
  assert.equal(await browser.eval(`document.querySelectorAll('${receipt}').length`), 1, '탭 숨김: 정산 화면 하나');
  // 숨긴 탭에서는 소리를 내지 않고(sound.ts), 돌아온 뒤 결과음을 뒤늦게 다시 내지 않는다
  assert.equal(await resultCues(), 0, '탭 숨김: 숨긴 동안 정산한 결과음을 돌아와서 내지 않음');
  await audio.count(effects.raceFinish, 0, 1, '탭 숨김: 결승 효과음 한 번');
  await audio.count(effects.raceFinish, outcomeMark, 0, '탭 숨김: 돌아온 뒤 결승음 다시 없음');
  await audio.count(effects.gallop, outcomeMark, 0, '탭 숨김: 돌아온 뒤 말발굽 소리 없음');
  assert.equal(await browser.eval(`audioNotes.slice(${outcomeMark}).filter(n => n.kind === 'effect' && n.rate === 660).length`), 0,
    '탭 숨김: 돌아온 뒤 출발음 없음');
  await press('확인', '.back');

  // 그림이 늦게 오면 달리던 장면을 그대로 두고, 풀리면 바꾸고, 정해진 시간에는 넘어간다.
  const lateArt = await holdImages('race-lose');
  const late = await start(url, 'race-late-art');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('바람결');
  await waitFor('!!window.raceMarks?.pending', '결승 뒤 그림을 기다리는 장면');
  await sleep(700);
  const waiting = await browser.eval(`(() => {
    const root = document.querySelector('${race}');
    return { phase: root.dataset.phase, outcome: root.dataset.outcome ?? null, runners: root.querySelectorAll('.weekend-race-runner').length,
      buttons: root.querySelectorAll('button').length, scene: getComputedStyle(root.querySelector('.weekend-race-scene')).backgroundImage };
  })()`);
  assert.deepEqual({ ...waiting, scene: waiting.scene.startsWith('url(') }, { phase: 'running', outcome: null, runners: 4, buttons: 0, scene: true },
    '그림이 오기 전에는 결승을 지난 말들이 남음');
  await lateArt.release();
  await checkOutcome('lose', '늦게 온 낙첨 그림');
  await waitFor(`!!document.querySelector('${receipt}')`, '늦은 그림 뒤 정해진 시간에 요약');
  const lateMarks = await raceMarks();
  assertHold(lateMarks, '늦은 그림도 결승 기준 시간에 요약');
  assert.ok(lateMarks.receipt - lateMarks.outcome < outcomeHold - 500, `늦게 온 그림은 남은 시간만 보임 ${JSON.stringify(lateMarks)}`);
  await checkSettledOnce(late, -5000, '늦은 그림');
  await lateArt.stop();
  await press('확인', '.back');

  await start(url, 'race-skip-animation');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await press('관전만 하기', race);
  await waitFor(`!!document.querySelector('${race}[data-phase="running"]')`, '결과 바로 보기 전 경주 시작');
  await checkActionHeights(browser, '390 경주 중', `${race} .weekend-race-controls .btn`);
  await press('결과 바로 보기', race);
  await waitFor(`!!document.querySelector('${receipt}')`, '결과 바로 보기 뒤 경마 정산');
  assert.equal(await resultCues(), 1, '경주를 건너뛰면 기존 정산 효과음 한 번');
  await sleep(4500);
  await audio.count(effects.raceFinish, 0, 0, '결승 전에 건너뛰면 뒤늦게 결승음이 나지 않음');
  audioEvidence.skipped = await audio.notes({});

  await browser.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const lowCash = await start(url, 'race-watch', 3_000);
  await press('잠자기');
  await waitFor(`!!document.querySelector('.weekend-place-actions .btn')`, '320px 주말 카드');
  await checkActionHeights(browser, '320 주말 카드', '.weekend-place-modal .weekend-place-actions .btn');
  await checkPlaceScroll('320 주말 카드');
  await browser.shot(resolve(shots, 'weekend-card-320.png'));
  await press('경마장 가기', '.weekend-places', true);
  await waitFor(`!!document.querySelector('${race}[data-phase="entries"]')`, '320px 관전 진입');
  await waitForRaceArt();
  await checkActionHeights(browser, '320 출전표', `${race} .weekend-race-controls .btn`);
  await checkBackButton();
  assert.equal(await browser.eval(`document.querySelector('${race} .weekend-race-notice')?.textContent`), '베팅할 현금이 부족해요.');
  assert.equal(await browser.eval('document.documentElement.scrollWidth'), 320);
  await press('바람결', race, true);
  assert.equal(await browser.eval(`Array.from(document.querySelectorAll('${race} button')).find(button => button.innerText.trim() === '금액 정하기')?.disabled`), true);
  await browser.shot(resolve(shots, 'entries-320.png'));
  await press('관전만 하기', race);
  await waitFor(`!!document.querySelector('${receipt}')`, '움직임 줄이기의 관전 정산');
  assert.equal(await raceCues(), 0, '경주 장면 없이 결과를 바로 보면 출발음 없음');
  assert.equal(await resultCues(), 1, '관전의 바로 보기에도 같은 결과음');
  for (const cue of [effects.gallop, effects.raceFinish]) {
    await audio.count(cue, 0, 0, '동작 줄이기의 바로 보기에서는 경주 중 효과음 없음');
  }
  audioEvidence.reducedMotion = await audio.notes({});
  const watched = await storedProgress();
  assert.deepEqual(watched.play.weekendVisit?.race?.choice, { horse: null, stake: 0 });
  assert.equal(watched.account.cash, lowCash.nextCash);
  await checkConfirmation();
  await waitForMorningScene();
  await browser.shot(resolve(shots, 'settlement-320.png'));
  await browser.eval(`sessionStorage.setItem(${JSON.stringify(elapsedKey)}, '1350000')`);
  await browser.goto(url, 200);
  await press('이어하기');
  await waitFor(`!!document.querySelector('${receipt}')`, '다음 거래일이 지난 뒤 미확인 경주 요약');
  assert.match(await browser.text(), /경주 뒤 첫 거래일/);
  assert.match(await browser.text(), /게임을 다시 연 시각/);
  assert.equal((await storedProgress()).account.ledger.filter(entry => entry.kind === 'race').length, 1);
  await press('확인', '.back');
  await waitFor(`!document.querySelector('${receipt}')`, '지난 경주의 정산 닫기');
  await waitFor('document.querySelector(".hud .clock")?.innerText.includes("1월 20일")', '늦게 열린 판의 현재 날짜 복귀');

  await browser.eval(`sessionStorage.removeItem(${JSON.stringify(elapsedKey)})`);
  await start(url, 'race-before-chapter-close');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await press('관전만 하기', race);
  await waitFor(`!!document.querySelector('${receipt}')`, '장 마감 복귀 검수의 경주 확정');
  await browser.eval(`sessionStorage.setItem(${JSON.stringify(elapsedKey)}, '400000000')`);
  await browser.goto(url, 200);
  await press('이어하기');
  await waitFor(`!!document.querySelector('${receipt}')`, '장 마감 때 미확인 경주 요약 우선');
  await press('확인', '.back');
  await waitFor('!!document.querySelector(".chapter-interlude")', '경주 요약을 읽은 뒤 나이 전환');

  // 움직임 줄이기: 돈을 건 경주는 달리는 장면 없이 결과 그림을 멈춘 채 같은 시간 보인다.
  await browser.eval(`sessionStorage.removeItem(${JSON.stringify(elapsedKey)})`);
  const stillWin = await start(url, 'race-reduced-win');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('푸른별');
  await checkOutcome('win', '움직임 줄이기의 적중 그림');
  assert.equal((await raceMarks(false)).running, undefined, '움직임 줄이기에서는 달리는 장면 없음');
  assert.equal(await raceCues(), 0, '움직임 줄이기의 베팅에는 출발음 없음');
  for (const cue of [effects.gallop, effects.raceFinish]) await audio.count(cue, 0, 0, '움직임 줄이기의 결과 그림에 경주 중 효과음 없음');
  await browser.shot(resolve(shots, 'outcome-win-320.png'));
  await sleep(450);
  await pressEnter();
  await waitFor(`!!document.querySelector('${receipt}')`, 'Enter로 넘긴 결과 그림');
  const enterMarks = await raceMarks();
  assert.ok(enterMarks.receipt - enterMarks.outcome < 1300, `Enter로 바로 넘어감 ${JSON.stringify(enterMarks)}`);
  await checkSettledOnce(stillWin, 15500, '움직임 줄이기 적중');
  await press('확인', '.back');

  await start(url, 'race-reduced-lose');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('바람결');
  await checkOutcome('lose', '움직임 줄이기의 낙첨 그림');
  await browser.shot(resolve(shots, 'outcome-lose-320.png'));
  await waitFor(`!!document.querySelector('${receipt}')`, '움직임 줄이기 낙첨 그림 뒤 요약');
  assertHold(await raceMarks(), '움직임 줄이기 그림을 정해진 시간 보인 뒤 요약');
  await press('확인', '.back');

  // 그림이 끝내 오지 않아도 경마장 배경을 둔 채 정해진 시간에 넘어간다.
  const missingArt = await holdImages('race-win');
  await start(url, 'race-reduced-missing-art');
  await press('잠자기');
  await press('경마장 가기', '.weekend-places', true);
  await markRace();
  await bet('푸른별');
  await waitFor('!!window.raceMarks?.pending', '움직임 줄이기에서 그림을 기다리는 장면');
  const background = await browser.eval(`(() => {
    const root = document.querySelector('${race}');
    return { phase: root.dataset.phase, outcome: root.dataset.outcome ?? null, form: !!root.querySelector('.weekend-race-form'),
      scene: getComputedStyle(root.querySelector('.weekend-race-scene')).backgroundImage.startsWith('url('),
      art: getComputedStyle(root.querySelector('.weekend-race-outcome')).opacity,
      head: [...root.querySelectorAll('.weekend-race-head > *')].map(node => node.textContent) };
  })()`);
  assert.deepEqual(background, { phase: 'outcome', outcome: null, form: false, scene: true, art: '0', head: ['3번 푸른별, 1등!', '+15,500원'] },
    '그림이 오기 전에는 경마장 배경, 머리글은 결과');
  await waitFor(`!!document.querySelector('${receipt}')`, '그림이 오지 않아도 정해진 시간에 요약');
  const missingMarks = await raceMarks();
  assert.equal(missingMarks.outcome, undefined, '오지 않은 그림은 보이지 않음');
  assertHold(missingMarks, '그림이 오지 않아도 정해진 시간에 요약');
  await missingArt.stop();
  await mkdir(shots, { recursive: true });
  await writeFile(resolve(shots, 'race-audio.json'), JSON.stringify(audioEvidence, null, 2));
  await writeFile(resolve(shots, 'race-outcome-times.json'), JSON.stringify(outcomeTimes, null, 2));
  await writeFile(resolve(shots, 'weekend-place-scroll.json'), JSON.stringify(placeScroll, null, 2));
  console.log('경마장 BGM 유지 및 관중·발굽·결승 효과음, 결과 건너뛰기와 재진입 통과');
  console.log('경마 결과 그림 통과 (적중·낙첨, 관전 제외, 바로 보기, 누르기·Enter, 그림 도중 새로고침, 늦은 그림, 움직임 줄이기)');
  console.log('주말 경마장 390×844 및 320×568 통과 (뒤로, 손익, 시간, 새로고침, 장시간 복귀, 관전, 확인 버튼)');
} finally {
  browser?.close();
  await app?.close();
  await fixtures?.close();
}

async function bet(horse) {
  await press(horse, race, true);
  await press('금액 정하기', race);
  await press('5,000원', race);
  await press('5,000원 베팅하기', race);
}

// 경주 화면이 바뀐 때를 페이지 안에서 잰다. pending은 결승 뒤 그림 단계가 시작된 때다.
async function markRace() {
  await browser.eval(`(() => {
    const marks = window.raceMarks = {};
    const tick = () => {
      const now = performance.now();
      const view = document.querySelector('${race}');
      if (view?.dataset.phase === 'running') marks.running ??= now;
      if (view && ((marks.running && !view.querySelector('.weekend-race-controls')) || view.dataset.phase === 'outcome')) marks.pending ??= now;
      if (view?.dataset.outcome) marks.outcome ??= now;
      if (document.querySelector('${receipt}')) {
        marks.receipt = now;
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })()`);
}

async function raceMarks(done = true) {
  if (done) await waitFor('!!window.raceMarks?.receipt', '경주 요약이 뜬 시각');
  return browser.eval('window.raceMarks');
}

function assertHold(marks, label) {
  const hold = marks.receipt - marks.pending;
  outcomeTimes[label] = { afterRace: marks.running ? Math.round(marks.pending - marks.running) : null, hold: Math.round(hold),
    art: marks.outcome ? Math.round(marks.receipt - marks.outcome) : null };
  assert.ok(hold > outcomeHold - 150 && hold < outcomeHold + 500, `${label}: ${Math.round(hold)}ms ${JSON.stringify(marks)}`);
}

async function checkOutcome(kind, label) {
  await waitFor(`document.querySelector('${race}')?.dataset.outcome === '${kind}'`, label);
  const view = await browser.eval(`(() => {
    const root = document.querySelector('${race}');
    const image = root.querySelector('.weekend-race-outcome');
    const box = image.getBoundingClientRect();
    const style = getComputedStyle(image);
    return {
      phase: root.dataset.phase, lanes: root.querySelectorAll('.weekend-race-track, .weekend-race-runner').length,
      buttons: root.querySelectorAll('button').length, focused: document.activeElement === root,
      art: ${JSON.stringify(RACE_ART)}.find(name => new URL(image.currentSrc).pathname.split('/').pop().startsWith(name + '-')) ?? image.currentSrc, decoded: image.complete && image.naturalWidth === 1219,
      season: root.dataset.season ?? null, course: getComputedStyle(root.querySelector('.weekend-race-scene')).backgroundImage.includes('racecourse-winter'),
      opacity: style.opacity, fit: style.objectFit, covers: box.width === innerWidth && box.height === innerHeight,
      overlay: getComputedStyle(root.querySelector('.weekend-race-scene'), '::after').clipPath,
      head: [...root.querySelectorAll('.weekend-race-head > *')].map(node => node.textContent), headTop: Math.round(root.querySelector('.weekend-race-head')?.getBoundingClientRect().top ?? -1),
      headHidden: root.querySelector('.weekend-race-head')?.getAttribute('aria-hidden'), money: root.querySelector('.weekend-race-head p > span')?.className,
      title: document.getElementById('weekend-race-title')?.textContent, scroll: document.documentElement.scrollWidth === innerWidth,
    };
  })()`);
  assert.deepEqual(view, { phase: 'outcome', lanes: 0, buttons: 0, focused: true, art: kind === 'win' ? 'race-win-winter' : 'race-lose-winter', decoded: true,
    season: 'winter', course: true,
    opacity: '1', fit: 'cover', covers: true, overlay: 'inset(0px 0px 57%)', scroll: true,
    // 경주 때 머리글 자리에 결과를 쓴다. 금액은 주말 요약의 경주 순손익과 같은 값·색이다
    head: kind === 'win' ? ['3번 푸른별, 1등!', '+15,500원'] : ['3번 푸른별이 1등', '1번 바람결은 2위 · -5,000원'], headTop: 0,
    headHidden: 'true', money: kind === 'win' ? 'up' : 'down', title: kind === 'win' ? '적중' : '낙첨' }, label);
  const notice = kind === 'win' ? '적중했어요' : '낙첨했어요';
  await waitFor(`document.querySelector('${race} .weekend-race-announce[role="status"]')?.textContent.startsWith('${notice}')`, `${label} 알림`);
}

// 장소가 창보다 길면 목록만 스크롤된다. 끝까지 내리면 마지막 줄 전체가 「월요일로 넘기기」 위에 보이고 눌리며,
// 키보드로 옮겨 다닐 때 초점 받은 줄이 목록 밖이나 버튼 뒤로 숨지 않는다.
async function checkPlaceScroll(label) {
  await waitFor(`document.querySelector('.weekend-place-layer').getAnimations({ subtree: true }).every(motion => motion.playState !== 'running')`, `${label}: 창이 다 열림`);
  const view = await browser.eval(`(() => {
    const list = document.querySelector('.weekend-place-modal > .weekend-places');
    const rows = [...list.querySelectorAll('.weekend-place')];
    list.scrollTop = list.scrollHeight;
    const box = list.getBoundingClientRect();
    const actions = document.querySelector('.weekend-place-modal .weekend-place-actions').getBoundingClientRect();
    const last = rows.at(-1).getBoundingClientRect();
    const hit = document.elementFromPoint(last.left + last.width / 2, last.bottom - 4)?.closest('.weekend-place');
    return { rows: rows.length, scrolls: list.scrollHeight > list.clientHeight, end: Math.ceil(list.scrollTop + list.clientHeight) >= list.scrollHeight,
      inside: last.top >= box.top && last.bottom <= box.bottom, aboveActions: last.bottom <= actions.top, hit: hit === rows.at(-1) };
  })()`);
  assert.ok(view.rows >= 3, `${label}: 장소 줄 셋 이상 ${JSON.stringify(view)}`);
  assert.deepEqual({ ...view, rows: true }, { rows: true, scrolls: view.scrolls, end: true, inside: true, aboveActions: true, hit: true },
    `${label}: 목록 끝까지 내리면 마지막 줄 전체가 보이고 눌림`);
  placeScroll[label] = view;
  await browser.shot(resolve(shots, `weekend-place-end-${label.split(' ')[0]}.png`));
  await browser.eval(`(() => {
    const list = document.querySelector('.weekend-place-modal > .weekend-places');
    list.scrollTop = 0;
    list.querySelector('.weekend-place:not(:disabled)')?.focus();
  })()`);
  const tab = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 };
  const seen = [];
  for (let step = 0; step < 8; step++) {
    const focus = await browser.eval(`(() => {
      const node = document.activeElement;
      const list = document.querySelector('.weekend-place-modal > .weekend-places');
      const actions = document.querySelector('.weekend-place-modal .weekend-place-actions');
      const box = node.getBoundingClientRect();
      const frame = (actions.contains(node) ? actions : list.contains(node) ? list : node.closest('.weekend-place-modal')).getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return { name: node.innerText.split(String.fromCharCode(10))[0], visible: box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1, top: node === top || node.contains(top),
        box: [Math.round(box.top), Math.round(box.bottom)], frame: [Math.round(frame.top), Math.round(frame.bottom)], scroll: list.scrollTop };
    })()`);
    seen.push(focus);
    assert.ok(focus.visible && focus.top, `${label}: 초점 받은 「${focus.name}」이 가려짐 ${JSON.stringify(seen)}`);
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', ...tab });
    await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', ...tab });
    await sleep(80);
  }
  assert.ok(seen.some(focus => /넘기기/.test(focus.name)), `${label}: 키보드로 넘기기 버튼까지 감 ${JSON.stringify(seen)}`);
  placeScroll[label].focus = seen.map(focus => focus.name);
  await browser.eval(`document.querySelector('.weekend-place-modal > .weekend-places').scrollTop = 0`);
}

// 첫 말이 결승선에 들어오면(약 3.95초) 머리글만 바꾸고 결과는 결과 그림 때까지 알리지 않는다
async function checkFinishHead(cheer) {
  const head = () => browser.eval(`(() => {
    const root = document.querySelector('${race}');
    return { phase: root?.dataset.phase, title: document.getElementById('weekend-race-title')?.textContent,
      cheer: root?.querySelector('.weekend-race-head p')?.textContent, outcome: root?.dataset.outcome ?? null,
      notice: root?.querySelector('.weekend-race-announce[role="status"]')?.textContent ?? '',
      status: root?.querySelector('.weekend-race-status')?.textContent ?? '',
      live: [...(root?.querySelectorAll('[aria-live], [role="status"], [role="alert"]') ?? [])].filter(node => node.textContent).length,
      elapsed: window.raceMarks?.running ? performance.now() - window.raceMarks.running : null };
  })()`);
  await waitFor(`document.querySelector('${race}')?.dataset.phase === 'running'`, '경주 시작');
  assert.deepEqual({ ...(await head()), elapsed: null },
    { phase: 'running', title: '경주가 시작됐어요', cheer, outcome: null, notice: '', status: '', live: 0, elapsed: null }, '출발 머리글');
  const crossed = await waitFor(`(() => {
    const title = document.getElementById('weekend-race-title')?.textContent;
    return title !== '경주가 시작됐어요' && { title, at: performance.now() - window.raceMarks.running };
  })()`, '결승선 머리글');
  const now = await head();
  await browser.shot(resolve(shots, 'finish-head-390.png'));
  assert.equal(crossed.title, '결승선을 지났어요', '결승 뒤 머리글');
  assert.ok(crossed.at > 3700 && crossed.at < 4700, `첫 말이 들어올 때 머리글을 바꿈 ${Math.round(crossed.at)}ms`);
  assert.deepEqual({ ...now, elapsed: null },
    { phase: 'running', title: '결승선을 지났어요', cheer, outcome: null, notice: '', status: '', live: 0, elapsed: null },
    '결승 머리글은 결과를 미리 알리지 않고 읽기 알림도 없음');
  outcomeTimes['결승선 머리글'] = { at: Math.round(crossed.at) };
}

async function setHidden(hidden) {
  await browser.eval(hidden
    ? `Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange'))`
    : `delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))`);
}

async function checkSettledOnce(state, net, label) {
  const saved = await storedProgress();
  assert.equal(saved.play.weekendVisit?.race?.net, net, label);
  assert.equal(saved.account.ledger.filter(entry => entry.kind === 'race').length, 1, `${label}: 경주 장부 한 줄`);
  assert.equal(saved.account.cash, state.nextCash + net, `${label}: 현금은 한 번만 바뀜`);
  assert.match(await browser.eval(`document.querySelector('${receipt}').innerText`), net > 0 ? /적중/ : /낙첨/);
}

async function tapCenter() {
  const point = await browser.eval('({ x: innerWidth / 2, y: innerHeight / 2 })');
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function pressEnter() {
  const key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
  await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key, text: '\r', unmodifiedText: '\r' });
  await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

// 결과 그림 내려받기를 붙잡아 둔다. release는 붙잡은 요청을 이어 보내고, stop은 가로채기를 끝낸다.
async function holdImages(name) {
  const held = [];
  let releasing = false;
  const paused = ({ requestId }) => {
    if (releasing) void browser.send('Fetch.continueRequest', { requestId });
    else held.push(requestId);
  };
  const off = browser.on('Fetch.requestPaused', paused);
  await browser.send('Network.enable');
  await browser.send('Network.setCacheDisabled', { cacheDisabled: true });
  await browser.send('Fetch.enable', { patterns: [{ urlPattern: `*${name}*`, requestStage: 'Request' }] });
  const release = async () => {
    releasing = true;
    for (const requestId of held.splice(0)) await browser.send('Fetch.continueRequest', { requestId }).catch(() => undefined);
  };
  return {
    async release() {
      assert.ok(held.length > 0, `${name} 그림 요청을 붙잡음`);
      await release();
    },
    async stop() {
      await release();
      off();
      await browser.send('Fetch.disable');
      await browser.send('Network.setCacheDisabled', { cacheDisabled: false });
    },
  };
}

function resultCues() {
  return browser.eval(`audioNotes.filter(n => n.kind === 'effect' && n.rate === 330 && n.wave === 'square').length`);
}

function raceCues() {
  return browser.eval(`audioNotes.filter(n => n.kind === 'effect' && n.rate === 660).length`);
}

async function freePort() {
  const probe = createPortProbe();
  return new Promise((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
}

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(100);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1400)}`);
}

async function press(label, scope = '#stage, #root', partial = false) {
  const point = await waitFor(`(${buttonPoint})(${JSON.stringify({ label, scope, partial })})`, label);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

function buttonPoint({ label, scope, partial }) {
  const controls = [...document.querySelectorAll(scope)].flatMap(root => [...root.querySelectorAll('button')]);
  const button = controls.find(el => {
    const text = el.getAttribute('aria-label') || el.innerText.trim();
    return !el.disabled && el.getClientRects().length && (partial ? text.includes(label) : text === label);
  });
  if (!button) return null;
  button.scrollIntoView({ block: 'nearest' });
  const box = button.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

async function checkBackButton() {
  const details = await browser.eval(`(() => {
    const button = document.querySelector('.weekend-race-back');
    const style = getComputedStyle(button);
    const label = button.querySelector('span');
    return {
      label: label?.textContent,
      accessibleLabel: button.getAttribute('aria-label'),
      hasIcon: !!button.querySelector('svg path'),
      active: document.activeElement === button,
      height: button.getBoundingClientRect().height,
      foreground: getComputedStyle(label).color.match(/[\\d.]+/g).map(Number),
      background: style.backgroundColor.match(/[\\d.]+/g).map(Number),
    };
  })()`);
  const luminance = ([red, green, blue]) => [red, green, blue]
    .map(value => value / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
  const contrast = (luminance(details.foreground) + 0.05) / (luminance(details.background) + 0.05);
  assert.equal(details.label, '뒤로');
  assert.equal(details.accessibleLabel, '뒤로');
  assert.ok(details.active && details.hasIcon && details.height >= 44);
  assert.ok(details.background.length === 3 && contrast >= 4.5, `경마장 뒤로 글자 대비 ${contrast.toFixed(2)}:1`);
}

async function checkConfirmation() {
  const size = await browser.eval(`(() => {
    const row = document.querySelector('.back-summary-actions');
    const button = [...row.querySelectorAll('button')].find(button => button.innerText.trim() === '확인');
    const box = button.getBoundingClientRect();
    const { paddingLeft, paddingRight } = getComputedStyle(row);
    const scale = row.getBoundingClientRect().width / row.offsetWidth;
    const contentWidth = (row.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) * scale;
    return { width: box.width, height: box.height, designHeight: button.offsetHeight, contentWidth };
  })()`);
  // 창의 주 버튼은 배율을 뺀 디자인 높이 52다.
  assert.ok(size.designHeight >= 52 && Math.abs(size.contentWidth - size.width) <= 1, JSON.stringify(size));
}

async function waitForMorningScene() {
  await waitFor(`(() => {
    const scene = document.querySelector('#scene');
    const cover = document.querySelector('.cover');
    if (!scene || !cover || Number(getComputedStyle(cover).opacity) > 0.01) return false;
    const colors = scene.getContext('2d').getImageData(25, 70, 24, 24).data;
    return colors.some((channel, index) => index % 4 !== 3 && channel > 45);
  })()`, '본편 아침 장면 로드');
}

async function waitForRaceArt() {
  await browser.eval(`(async () => {
    const scene = document.querySelector('.weekend-race-scene');
    const styled = getComputedStyle(scene).backgroundImage;
    if (!styled.startsWith('url("') || !styled.endsWith('")')) throw new Error('경마장 배경을 찾지 못했어요.');
    const image = new Image();
    image.src = styled.slice(5, -2);
    await image.decode();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  })()`);
}

async function start(url, runId, cash = null, from = null) {
  await browser.goto(fixtureUrl + 'fixture', 150);
  const state = await browser.eval(`(${seed})(${JSON.stringify(database)}, ${JSON.stringify(runId)}, ${JSON.stringify(cash)}, (${slot}), ${JSON.stringify(from)})`);
  if (url !== fixtureUrl) {
    const isolatedSave = await storedProgress();
    await browser.goto(url, 300);
    await browser.eval(`(${slot})(${JSON.stringify(database)}, ${JSON.stringify(isolatedSave)})`);
  }
  await browser.goto(url, 200);
  await press('이어하기');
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

async function seed(database, runId, cash, writeSlot, from) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress },
    { newGame, playState }, { sync }, { weekday }, { chapterDeadline }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/calendar.ts'), import('/src/engine/chapterLife.ts'),
  ]);
  const market = lifeMarkets[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('경마장 검수', market.entryDate, world);
  const cutoff = chapterDeadline(world.calendar, game.account.startDay);
  game.account.lifeEventAge = 29;
  game.account.lifeEventDays = cutoff.day - game.account.startDay + 1;
  let day = game.account.startDay;
  // from이 있으면 그날 뒤의 첫 금요일이다
  while (from && world.calendar.dateOf(day) < from) day++;
  while (weekday(world.calendar.epochDayOf(day)) !== 5) day++;
  const at = { day, minute: 21 * 60 };
  sync(game.account, world, at);
  if (cash !== null) {
    game.account.base += cash - game.account.cash;
    game.account.cash = cash;
  }
  const start = createChapterProgress(runId, { market, age: 29, target: 0 }, game.account);
  game.clock = { game: at, real: Date.now(), speed: 1 };
  game.lastSeen = { at, total: game.account.cash };
  game.seen.push(...game.account.days.map(day => `settle:${day.day}`));
  const forecast = structuredClone(game.account);
  sync(forecast, world, { day: day + 1, minute: 420 });
  await writeSlot(database, { ...start, account: game.account, facts: [], play: playState(game) });
  return { day, cash: game.account.cash, nextCash: forecast.cash };
}
