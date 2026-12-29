// Verify the updated defense-export watercolor in the actual 2.0 build.
//   npm run build:chapters
//   node tests/asset-quality-play.mjs
// 판은 게임과 같은 v3 생성기(seeded-v3)를 씨앗 0으로 고정해 만든다(FIXED_SEED). 기사·날씨 날짜는 그 판에서 찾는다.
// ASSET_SITE can point at a deployed 2.0 URL; ASSET_SHOTS selects the screenshot folder.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const build = resolve(process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(process.env.ASSET_SHOTS ?? 'tests/out/asset-quality');
const endpoint = { host: '127.0.0.1', port: 0 };
// 방산 수출 사건(tankDock 그림)의 계약 기사. 씨앗 0 판에서는 2026-02-09(day 26) 18:17에 나온다
const title = '철벽방산, 전차 400대 9조 원 수출 계약';
/** beginChapter가 쓰는 브라우저 난수(chapterPlay.ts localLifeSeed)를 판을 만드는 동안만 0으로 채워 씨앗을 고정한다 */
const FIXED_SEED = `const realRandom = crypto.getRandomValues.bind(crypto);
    const fixed = async (start) => {
      crypto.getRandomValues = array => array.fill(0);
      try { return await start(); } finally { crypto.getRandomValues = realRandom; }
    };`;
const database = 'stuck-again-today-chapters';
let source, app, browser, fixtureUrl, gameUrl;

async function slot(dbName, value) {
  const db = await new Promise((resolveDb, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onsuccess = () => resolveDb(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolveValue, reject) => {
      const transaction = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const request = value ? transaction.objectStore('progress').put(value, 'current')
        : transaction.objectStore('progress').get('current');
      transaction.oncomplete = () => resolveValue(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 120; attempt++) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(80);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1200)}`);
}

async function press(selector, match) {
  const point = await waitFor(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find(candidate => candidate.getClientRects().length && ${JSON.stringify(match)}.every(text => candidate.innerText.includes(text)));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, `누를 화면 요소: ${match.join(' ')}`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function installAndContinue(progress, label) {
  await browser.goto(gameUrl, 180);
  await browser.eval(`(${slot.toString()})(${JSON.stringify(database)}, ${JSON.stringify(progress)})`);
  await browser.goto(gameUrl, 180);
  await waitFor('!!document.querySelector(".lobby-continue")', `${label}: 이어하기 로비`);
  await press('.lobby-continue', ['이어하기']);
  await waitFor('!!document.querySelector("#scene")', `${label}: 실제 장면 캔버스`);
  if (await browser.eval('!!document.querySelector(".sheet.open")')) {
    await press('.sheet.open button[aria-label="주식 닫기"]', []);
  }
  // 이어한 시각에 열려 있는 생활 카드는 닫고 장면을 본다(소개팅은 사양, 그 밖의 카드는 닫기 단추). 닫으면 다음 카드가 올라올 수 있어 다 닫힐 때까지 되풀이한다
  for (let open = 0; open < 6; open++) {
    if (await browser.eval('[...document.querySelectorAll(".blind-date-options button")].some(button => button.innerText.includes("사양한다"))')) {
      await press('.blind-date-options button', ['사양한다']);
    } else if (await browser.eval('!!document.querySelector(\'button[aria-label="생활 카드 닫기"]\')')) {
      await press('button[aria-label="생활 카드 닫기"]', []);
    } else break;
    await sleep(400);
  }
  assert.equal(await browser.eval('!!document.querySelector(\'button[aria-label="생활 카드 닫기"]\')'), false, `${label}: 생활 카드가 모두 닫힘`);
}

/** 그 장면에 덧그림이 없는지: 그림이 다 그려진 뒤 2초 동안 캔버스가 한 칸도 바뀌지 않는다 (비가 그려진 원화에 비를 또 그리지 않는다) */
async function canvasStill(label, assetName) {
  await waitFor('document.querySelector("#scene")?.width === 195 && document.querySelector("#scene")?.height === 422',
    `${label}: 픽셀 장면 로드`);
  await waitFor(`performance.getEntriesByType('resource').some(entry => entry.name.includes(${JSON.stringify(assetName)}))`,
    `${label}: ${assetName} 그림 응답`);
  await sleep(600);
  await browser.eval('window.__weatherFrameBefore = new Uint8ClampedArray(document.querySelector("#scene").getContext("2d").getImageData(0, 0, 195, 422).data)');
  let changed = 0;
  for (let attempt = 0; attempt < 8; attempt++) {
    await sleep(250);
    changed = Math.max(changed, await browser.eval(`(() => {
      const now = document.querySelector('#scene').getContext('2d').getImageData(0, 0, 195, 422).data;
      let changed = 0;
      for (let i = 0; i < now.length; i += 4) if (now[i] !== window.__weatherFrameBefore[i] || now[i + 1] !== window.__weatherFrameBefore[i + 1] || now[i + 2] !== window.__weatherFrameBefore[i + 2]) changed++;
      return changed;
    })()`));
  }
  assert.equal(changed, 0, `${label}: 비가 그려진 원화 위에 덧그린 비가 없음`);
  return { changed };
}

async function canvasWeatherDiff(polygons, label, assetName) {
  assert.equal(await browser.eval('matchMedia("(prefers-reduced-motion: reduce)").matches'), false,
    `${label}: 움직임 줄이기 꺼짐`);
  await waitFor('document.querySelector("#scene")?.width === 195 && document.querySelector("#scene")?.height === 422',
    `${label}: 픽셀 장면 로드`);
  await waitFor(`performance.getEntriesByType('resource').some(entry => entry.name.includes(${JSON.stringify(assetName)}))`,
    `${label}: ${assetName} 그림 응답`);
  const sceneReady = await waitFor(`(() => {
    const data = document.querySelector('#scene').getContext('2d').getImageData(0, 0, 195, 422).data;
    const colors = new Set();
    let visible = 0;
    for (let y = 2; y < 422; y += 5) for (let x = 2; x < 195; x += 5) {
      const i = (y * 195 + x) * 4;
      colors.add(data[i] + ',' + data[i + 1] + ',' + data[i + 2]);
      if (data[i] + data[i + 1] + data[i + 2] > 45) visible++;
    }
    return colors.size > 300 && visible > 300 ? { colors: colors.size, visible } : null;
  })()`, `${label}: 배경 그림이 그려진 장면`);
  assert.ok(sceneReady.colors > 300, `${label}: 장면 캔버스 색상 다양성`);
  await browser.eval('window.__weatherFrameBefore = new Uint8ClampedArray(document.querySelector("#scene").getContext("2d").getImageData(0, 0, 195, 422).data)');
  const compare = `(() => {
    const now = document.querySelector('#scene').getContext('2d').getImageData(0, 0, 195, 422).data;
    const previous = window.__weatherFrameBefore;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = 195; maskCanvas.height = 422;
    const maskContext = maskCanvas.getContext('2d');
    for (const polygon of ${JSON.stringify(polygons)}) {
      maskContext.beginPath();
      maskContext.moveTo(...polygon[0]);
      for (const point of polygon.slice(1)) maskContext.lineTo(...point);
      maskContext.closePath();
      maskContext.fill();
    }
    const mask = maskContext.getImageData(0, 0, 195, 422).data;
    let changed = 0, changedInside = 0, changedOutside = 0;
    const outsidePoints = [];
    for (let pixel = 0; pixel < 195 * 422; pixel++) {
      const i = pixel * 4;
      if (now[i] === previous[i] && now[i + 1] === previous[i + 1] && now[i + 2] === previous[i + 2]) continue;
      changed++;
      const x = pixel % 195 + .5, y = Math.floor(pixel / 195) + .5;
      if (mask[i + 3] > 0) changedInside++;
      else { changedOutside++; if (outsidePoints.length < 12) outsidePoints.push({ at: [x, y], before: [...previous.slice(i, i + 3)], after: [...now.slice(i, i + 3)] }); }
    }
    return { changed, changedInside, changedOutside, outsidePoints };
  })()`;
  let diff;
  for (let attempt = 0; attempt < 32; attempt++) {
    await sleep(250);
    diff = await browser.eval(compare);
    if (diff.changedOutside === 0 && diff.changedInside > 0) break;
    await browser.eval('window.__weatherFrameBefore = new Uint8ClampedArray(document.querySelector("#scene").getContext("2d").getImageData(0, 0, 195, 422).data)');
  }
  assert.ok(diff.changed > 0 && diff.changedInside > 0, `${label}: 두 프레임 사이 창 안 강수 변화 ${JSON.stringify(diff)}`);
  assert.equal(diff.changedOutside, 0, `${label}: 강수 픽셀은 창 마스크 안에만 있음 ${JSON.stringify(diff)}`);
  return diff;
}

try {
  await mkdir(shots, { recursive: true });
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-asset-quality'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'asset-quality-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Asset quality fixture</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-asset-fixture', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) source.middlewares(request, response, next);
        else next();
      });
    } }],
  });

  fixtureUrl = app.resolvedUrls.local[0];
  gameUrl = process.env.ASSET_SITE ? new URL(process.env.ASSET_SITE).href : fixtureUrl;
  const portProbe = createPortProbe();
  const chromePort = await new Promise((resolvePort, reject) => {
    portProbe.once('error', reject);
    portProbe.listen(0, endpoint.host, () => {
      const port = portProbe.address().port;
      portProbe.close(error => error ? reject(error) : resolvePort(port));
    });
  });
  browser = await launch({ width: 390, height: 844, port: chromePort });
  await browser.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const frozenNow = Date.now();
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${frozenNow}` });

  await browser.goto(fixtureUrl + 'fixture', 100);
  const prepared = await browser.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { sync } = await import('/src/engine/player.ts');
    const { save } = await import('/src/ui/game.ts');
    const { chapterDeadline } = await import('/src/engine/chapterLife.ts');
    ${FIXED_SEED}
    const result = await fixed(() => beginChapter('방산 수출 그림 검수', null, reason => { throw new Error(reason); }, 'seeded-v3'));
    if (!result.ok) throw new Error(result.reason);
    const { game } = result.session;
    // 이 판의 첫 장에서 계약 기사가 나온 날을 찾고, 다음 날 장중에 이어한다(뉴스 탭에 지난 소식으로 남아 있다)
    const end = chapterDeadline(game.world.calendar, game.account.startDay).day;
    let item, day = game.account.startDay;
    for (; day <= end && !item; day++) item = game.world.day(day).news.find(entry => entry.title.includes('전차 400대 9조 원 수출 계약'));
    if (!item) throw new Error('v3 판 첫 장에서 방산 수출 기사를 찾지 못함');
    const at = { day, minute: 13 * 60 + 29 };
    sync(game.account, game.world, at);
    for (const card of game.account.cards) card.pending = false;
    game.clock.game = at;
    game.clock.real = Date.now();
    game.lastSeen = { at, total: game.account.cash };
    if (!await save(game)) throw new Error('검수 저장을 만들지 못함');
    const stored = await (await import('/src/ui/chapterStore.ts')).loadChapter();
    if (!stored.ok || stored.progress.phase !== 'playing') throw new Error('이어하기 저장이 올바르지 않음');
    return { date: game.world.calendar.dateOf(at.day), news: item.date, minute: item.minute, title: item.title, progress: stored.progress };
  })()`);
  assert.equal(prepared.title, title);
  assert.deepEqual([prepared.news, prepared.minute, prepared.date], ['2026-02-09', 18 * 60 + 17, '2026-02-10']);

  if (gameUrl !== fixtureUrl) {
    await browser.goto(gameUrl, 250);
    await browser.eval(`(${slot.toString()})(${JSON.stringify(database)}, ${JSON.stringify(prepared.progress)})`);
    await browser.goto(gameUrl, 250);
    await waitFor('!!document.querySelector(".lobby-continue")', '공개 2.0 이어하기 로비');
  }
  await browser.goto(gameUrl, 200);
  await waitFor('!!document.querySelector(".lobby-continue")', '이어하기 로비');
  await press('.lobby-continue', ['이어하기']);
  if (await browser.eval('!!document.querySelector(".card-modal")')) {
    await press('.card-modal button', ['흘려듣는다']);
  }
  await waitFor('!!document.querySelector(".sheet:not(.open) .peek-row")', '이어한 장중 게임');
  await press('.sheet:not(.open) .peek-row', []);
  await waitFor('!!document.querySelector(".sheet.open")', '주식 화면');
  await press('.sheet.open .tabs button', ['뉴스']);
  await waitFor(`!![...document.querySelectorAll('.news-feed button.article-row')].find(button => button.innerText.includes(${JSON.stringify(title)}))`, '방산 수출 기사');
  await press('.news-feed button.article-row', [title]);
  await waitFor('!!document.querySelector(".modal.nw")', '방산 수출 기사 상세');
  await waitFor(`(() => {
    const image = document.querySelector('.modal.nw img');
    const labeled = document.querySelector('.modal.nw [role="img"]');
    return image?.naturalWidth > 0 && image.src.includes('tankDock') &&
      (image.alt || labeled?.getAttribute('aria-label'))?.includes('군수 장비를 화물선 갑판 위로');
  })()`, '그림과 대체텍스트');
  const evidence = await browser.eval(`(() => {
    const image = document.querySelector('.modal.nw img');
    const labeled = document.querySelector('.modal.nw [role="img"]');
    return { title: document.querySelector('.modal.nw .hd')?.innerText, src: image?.src,
      alt: image?.alt || labeled?.getAttribute('aria-label'), imageWidth: image?.naturalWidth,
      imageHeight: image?.naturalHeight };
  })()`);
  assert.match(evidence.src, /tankDock/);
  assert.deepEqual([evidence.imageWidth, evidence.imageHeight], [716, 320]);
  assert.match(evidence.alt, /군수 장비.*화물선 갑판.*정장.*군인/);
  await browser.shot(resolve(shots, 'defense-export-news-390.png'));

  // Rebuild ordinary saved game states from the same Chapter 2.0 source fixture,
  // then load each through the real lobby Continue button in this static build.
  await browser.goto(fixtureUrl + 'fixture', 120);
  await browser.eval(`new Promise(resolve => { const request = indexedDB.deleteDatabase(${JSON.stringify(database)}); request.onsuccess = request.onerror = request.onblocked = () => resolve(true); })`);
  await browser.goto(fixtureUrl + 'fixture', 120);
  const weatherFixtures = await browser.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { chooseFork, conditionsFor, sync } = await import('/src/engine/player.ts');
    const { pickScene } = await import('/src/engine/scenes.ts');
    const { playState } = await import('/src/ui/game.ts');
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const { chapterDeadline } = await import('/src/engine/chapterLife.ts');
    ${FIXED_SEED}
    const started = await fixed(() => beginChapter('창밖 날씨 장면 검수', null, reason => { throw new Error(reason); }, 'seeded-v3'));
    if (!started.ok) throw new Error(started.reason);
    const base = started.session.game;
    base.account.cash += 60_000_000;
    base.account.forks = [{ id: 'buy-car', day: base.account.startDay, pending: true }];
    if (!chooseFork(base.account, base.world, 'buy-car', 'yes', { day: base.account.startDay, minute: 485 })) {
      throw new Error('자가용 갈림길 선택 실패');
    }
    const variants = { commute: 'car' };
    // 그 시각의 장면과 날씨가 맞는 첫날을 이 판에서 찾는다(씨앗 0 판: 비 오는 봄 아침 day 49, 비 오는 겨울밤 day 28, 맑은 겨울밤 day 8, 눈 오는 겨울밤 day 32)
    const samples = {
      rainHome: { minute: 7 * 60 + 10, expectedScene: 'wakeMorningRainSpring', weather: ['rain'] },
      rainCar: { minute: 18 * 60 + 30, expectedScene: 'nightRainWinter', weather: ['rain'] },
      clearCar: { minute: 18 * 60 + 30, expectedScene: 'nightWinter', weather: ['clear'], after: 2 },
      snowCar: { minute: 18 * 60 + 30, expectedScene: 'nightSnow', weather: ['snow'] },
    };
    const end = chapterDeadline(base.world.calendar, base.account.startDay).day;
    const initial = await loadChapter();
    if (!initial.ok || initial.progress.phase !== 'playing') throw new Error('날씨 fixture 기준 저장을 찾지 못함');
    const output = {};
    for (const [key, sample] of Object.entries(samples)) {
      let day = base.account.startDay + (sample.after ?? 0);
      const at = d => ({ day: d, minute: sample.minute });
      const fits = d => {
        const c = conditionsFor(base.account, base.world, at(d));
        return sample.weather.includes(c.weather) && pickScene(c, undefined, variants)?.scene === sample.expectedScene;
      };
      while (day <= end && !fits(day)) day++;
      if (day > end) throw new Error(key + ': ' + sample.expectedScene + ' 날을 찾지 못함');
      const account = structuredClone(base.account);
      sync(account, base.world, at(day));
      for (const card of account.cards) card.pending = false;
      const weather = conditionsFor(account, base.world, at(day)).weather;
      const rule = pickScene(conditionsFor(account, base.world, at(day)), undefined, variants);
      if (!rule || rule.scene !== sample.expectedScene) throw new Error(key + ' scene mismatch after sync: ' + rule?.scene);
      if (!sample.weather.includes(weather)) throw new Error(key + ' weather mismatch after sync: ' + weather);
      const atState = { ...base, account, clock: { ...base.clock, game: at(day), real: Date.now(), speed: 1 },
        lastSeen: { at: at(day), total: account.cash }, seen: [], weekendVisit: undefined, designatedDrive: undefined };
      const progress = structuredClone(initial.progress);
      progress.account = account;
      progress.play = playState(atState);
      output[key] = { day, date: base.world.calendar.dateOf(day), scene: rule.scene, weather, progress };
    }
    return output;
  })()`);
  assert.equal(weatherFixtures.rainHome.scene, 'wakeMorningRainSpring');
  assert.equal(weatherFixtures.rainHome.weather, 'rain');
  assert.equal(weatherFixtures.rainCar.scene, 'nightRainWinter');
  assert.equal(weatherFixtures.clearCar.scene, 'nightWinter');
  assert.equal(weatherFixtures.snowCar.scene, 'nightSnow');

  await installAndContinue(weatherFixtures.rainHome.progress, '비 오는 아침');
  await waitFor('document.querySelector(".clock")?.innerText.includes("07:10")', `day${weatherFixtures.rainHome.day} 07:10 원룸 장면`);
  // 비 오는 아침 방은 비 젖은 창 원화(2.1 그림 D3, wakeMorningRain.png)다. 물방울만 그려져 있어 창 안에 빗줄기를 덧그린다(sceneRedesign.ts WEATHER_WINDOWS)
  const wakeWindow = [[[83, 87], [126, 87], [126, 110.5], [83, 110.5]],
    [[134.5, 87], [170, 87], [170, 95], [134.5, 95]], [[134.5, 95], [151.5, 95], [151.5, 110.5], [134.5, 110.5]]];
  const homeDiff = await canvasWeatherDiff(wakeWindow, 'wakeMorningRainSpring', 'wakeMorningRain-');
  await browser.shot(resolve(shots, 'rain-window-home-390.png'));

  // 차 안 창(src/ui/sceneRedesign.ts CAR_GLASS를 195×422 캔버스로 반으로 줄인 것).
  // 비 오는 겨울밤 차 안은 빗줄기가 그려진 겨울 차 원화(2.1 그림 V11, carNightRainWinter.png)라 덧그리지 않는다(sceneRedesign.ts RAIN_DRAWN). 눈 오는 겨울밤 차 안은 창 안에만 눈을 덧그린다
  const carWindow = [[[27.5, 82.5], [37.5, 75], [170, 69], [170, 81], [150, 84], [147, 90], [147, 107.5], [152.5, 113],
    [194.5, 113], [194.5, 257.5], [33, 261.5], [29, 250], [26, 140]]];
  await installAndContinue(weatherFixtures.rainCar.progress, '비 오는 자가용 퇴근길');
  await waitFor('document.querySelector(".clock")?.innerText.includes("18:30")', `day${weatherFixtures.rainCar.day} 18:30 자가용 장면`);
  const carStill = await canvasStill('nightRainWinterCar', 'carNightRainWinter-');
  await browser.shot(resolve(shots, 'rain-car-commute-390.png'));

  await installAndContinue(weatherFixtures.snowCar.progress, '눈 오는 자가용 퇴근길');
  await waitFor('document.querySelector(".clock")?.innerText.includes("18:30")', `day${weatherFixtures.snowCar.day} 18:30 자가용 장면`);
  const carDiff = await canvasWeatherDiff(carWindow, 'nightSnowCar', 'carNightWinter-');
  await sleep(400);
  await browser.shot(resolve(shots, 'snow-car-commute-390.png'));

  await installAndContinue(weatherFixtures.clearCar.progress, '맑은 자가용 퇴근길');
  await waitFor('document.querySelector(".clock")?.innerText.includes("18:30")', `day${weatherFixtures.clearCar.day} 18:30 자가용 장면`);
  await browser.shot(resolve(shots, 'clear-car-commute-390.png'));
  const clearCarProof = await browser.eval(`(() => {
    const ctx = document.querySelector('#scene').getContext('2d');
    const data = ctx.getImageData(0, 0, 195, 422).data;
    return { title: document.querySelector('.clock')?.innerText,
      image: performance.getEntriesByType('resource').map(entry => entry.name)
        .find(name => name.includes('/carNightWinter-')),
      visiblePixels: Array.from({ length: data.length / 4 }, (_, pixel) => data[pixel * 4] + data[pixel * 4 + 1] + data[pixel * 4 + 2])
        .filter(value => value > 45).length };
  })()`);
  // 맑은 겨울밤 차 안은 겨울밤 차(V5-1) 원화다
  assert.match(clearCarProof.image, /carNightWinter-[\w-]+\.png/);
  assert.ok(clearCarProof.visiblePixels > 1_000, JSON.stringify(clearCarProof));
  console.log(`맑은 차 장면 에셋 ${clearCarProof.image}`);

  const manifestResponse = await fetch(new URL('manifest.webmanifest', gameUrl));
  assert.equal(manifestResponse.status, 200, '홈 화면 manifest 응답');
  const manifest = await manifestResponse.json();
  const icon = manifest.icons.find(item => item.purpose === 'maskable');
  assert.ok(icon && /maskable/.test(icon.purpose));
  const iconResponse = await fetch(new URL(icon.src, gameUrl));
  assert.equal(iconResponse.status, 200, 'maskable 아이콘 응답');
  const png = new Uint8Array(await iconResponse.arrayBuffer());
  assert.deepEqual([...png.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'maskable 아이콘 PNG');
  assert.equal(new DataView(png.buffer).getUint32(16), 512, '아이콘 너비');
  assert.equal(new DataView(png.buffer).getUint32(20), 512, '아이콘 높이');
  assert.equal(browser.logs.filter(line => /^(error|EXCEPTION)/.test(line)).length, 0, '브라우저 콘솔 오류 없음');
  console.log(`통과 · 실제 2.0 ${gameUrl} · ${prepared.date} 이어하기 → ${evidence.title} → tankDock ${evidence.imageWidth}×${evidence.imageHeight} · maskable 512×512 · 390×844`);
  console.log(`통과 · day${weatherFixtures.rainHome.day} ${weatherFixtures.rainHome.date} ${weatherFixtures.rainHome.scene} rain frames ${homeDiff.changed} changed / ${homeDiff.changedOutside} outside`);
  console.log(`통과 · day${weatherFixtures.rainCar.day} ${weatherFixtures.rainCar.date} ${weatherFixtures.rainCar.scene}Car 원화의 비 그대로 (덧그림 ${carStill.changed}칸) · day${weatherFixtures.snowCar.day} ${weatherFixtures.snowCar.date} ${weatherFixtures.snowCar.scene}Car snow frames ${carDiff.changed} changed / ${carDiff.changedOutside} outside · day${weatherFixtures.clearCar.day} 맑은 ${weatherFixtures.clearCar.scene}Car`);
} finally {
  browser?.close();
  await app?.close();
  await source?.close();
}
