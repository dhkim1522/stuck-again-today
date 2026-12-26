// 상한가 날 퇴근길·집의 실제 원화 검사 (2.1 화면 2).
//   npm run build:chapters && node tests/chapter-upper-limit-day-check.mjs [판 이름,...]
// 실제 2.0 빌드에서 상한가 날의 저장을 이어하기로 열고, 장면 캔버스가 어느 원화에서 나왔는지 픽셀로 견준다.
// 판: 노을·여름 낮·흐림·밤(봄·가을)·겨울·비 둘·자차 노을·겨울 자차 × 390·320 × 퇴근길(일부는 집도). 마지막 판은 겨울에 첫 원화를 늦게 내려 줄 때의 화면이다.
// 판을 준비하는 방법은 docs/screens/game-2.0/upper-limit-day/capture.mjs와 같다. 캡처는 UPPER_DAY_SHOTS(기본 out/upper-limit-day)에 둔다.
import assert from 'node:assert/strict';
import { access, mkdir, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = resolve(root, process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(root, process.env.UPPER_DAY_SHOTS ?? 'out/upper-limit-day');
const database = 'stuck-again-today-chapters';
const endpoint = { host: '127.0.0.1', port: 0 };
const only = process.argv[2]?.split(',');

const DUSK = 18 * 60 + 12;
const NIGHT = 18 * 60 + 52;
const HOME = 21 * 60;
const SIZES = [[390, 844], [320, 568]];
// 판마다 찾을 날, 퇴근길 시각과 그때 깔려야 하는 원화. 큰 달은 하늘이 밤일 때만 뜬다 (src/data/scenes.ts specialLimitUp·DUSK).
// 18:12는 봄·가을 맑은 날 노을(노을 속 큰 달 A1-5, 차로 가면 노을 차 안 V2), 여름은 낮, 흐린 날은 노을 끝 전이라 낮 골목,
// 겨울은 노을 뒤라 밤이다(잎 진 가지의 겨울밤 판 A1-6). 18:52는 봄·가을 노을 뒤(편의점 18:35~18:50 다음)라 큰 달 밤이다.
// 비 오는 날은 맑은 달 대신 그날 날씨의 평소 골목. home이 있는 판만 집(21:00 치킨)도 본다
const CASES = [
  { id: 'dusk', moment: true, seasons: ['spring', 'autumn'], weathers: ['clear'], minute: DUSK, commute: 'specialLimitUpDusk', home: true },
  { id: 'summer', seasons: ['summer'], weathers: ['clear'], minute: DUSK, commute: 'dayAlley' },
  { id: 'cloudy', seasons: ['spring', 'autumn'], weathers: ['cloudy'], minute: DUSK, commute: 'dayAlleyCloudy' },
  { id: 'night', moment: true, seasons: ['spring', 'autumn'], weathers: ['clear'], minute: NIGHT, commute: 'specialLimitUp', home: true },
  { id: 'winter', moment: true, seasons: ['winter'], weathers: ['clear', 'cloudy'], minute: DUSK, commute: 'specialLimitUpWinter', home: true },
  { id: 'rain', seasons: ['spring', 'summer', 'autumn'], weathers: ['rain'], minute: DUSK, commute: 'dayAlleyRain' },
  { id: 'rainWinter', seasons: ['winter'], weathers: ['rain'], minute: DUSK, commute: 'nightRainWinter', home: true },
  { id: 'car', moment: true, seasons: ['spring', 'autumn'], weathers: ['clear'], car: true, minute: DUSK, commute: 'carDusk', home: true },
  // 상한가 밤 차 안은 그 하늘의 평소 밤 차(겨울 V5, 봄·가을 V1)다
  { id: 'carNight', moment: true, seasons: ['winter'], weathers: ['clear'], car: true, minute: DUSK, commute: 'carNightWinter' },
  { id: 'carNightWarm', moment: true, seasons: ['spring', 'autumn'], weathers: ['clear'], car: true, minute: NIGHT, commute: 'carNight' },
].filter((item) => !only || only.includes(item.id));
// 집의 밤은 큰 수익 장면이다. 겨울은 잎 진 창밖의 겨울 판 J1이다
const homeAsset = (item) => item.seasons.every((season) => season === 'winter') ? 'specialJackpotWinter' : 'specialJackpot';
const HOLD_MS = 4000;

// 격리된 fixture 문서에서 돈다. 조건에 맞는 상한가 날을 찾아 전날 그 종목을 사 둔 계좌를 저장한다
async function seedUpperDay(database, minute, want, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress },
    { newGame, playState }, player, { chapterDeadline, LIFE_AGES }, { specialMoment }, { pickScene }, { SHOWN_SCENES, pixelDesignAsset }, { PXScenes, hasVariantArt }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/ui/moments.ts'), import('/src/engine/scenes.ts'), import('/src/ui/sceneRedesign.ts'),
    import('/src/ui/pixel.ts'),
  ]);
  const { sync, conditionsFor, buy, maxBuy, portfolio, chooseFork, sceneVariants, CHAPTER_TRADE_RULES } = player;
  // 첫 판부터 차례로 보며 조건(계절·날씨, 다른 특별한 날 아님)에 맞는 상한가 날을 찾는다
  let market;
  let world;
  let game;
  let cutoff;
  let found;
  for (const candidate of lifeMarkets) {
    if (found) break;
    market = candidate;
    ({ world } = openChapterMarket(market, HOLIDAYS));
    game = newGame('김대리', market.entryDate, world);
    cutoff = chapterDeadline(world.calendar, game.account.startDay);
    game.account.lifeEventAge = LIFE_AGES[0];
    game.account.lifeEventDays = cutoff.day - game.account.startDay + 1;
    if (want.car) {
      game.account.cash += 60_000_000;
      game.account.forks = [{ id: 'buy-car', day: game.account.startDay, pending: true }];
      if (!chooseFork(game.account, world, 'buy-car', 'yes', { day: game.account.startDay, minute: 485 })) throw new Error('자가용 갈림길 선택 실패');
    }
    for (let day = game.account.startDay + 8; day < cutoff.day && !found; day++) {
      const cond = conditionsFor(game.account, world, { day, minute: 18 * 60 + 20 });
      if (cond.place !== 'commuteHome' || !want.seasons.includes(cond.season) || !want.weathers.includes(cond.weather)) continue;
      if (cond.special.some((id) => id !== 'friday')) continue;
      const stocks = world.day(day)?.stocks ?? {};
      const stock = Object.keys(stocks).find((id) => stocks[id].regularClose >= stocks[id].upper);
      if (stock) found = { day, stock, market: market.seed };
    }
  }
  if (!found) throw new Error(`${want.id}: 조건에 맞는 상한가 날이 없다`);
  let bought;
  for (let day = found.day - 1; day > found.day - 6 && !bought; day--) {
    const at = { day, minute: 11 * 60 };
    const qty = Math.floor(maxBuy(game.account, world, at, found.stock, 'cash', CHAPTER_TRADE_RULES) / 2);
    if (qty > 0 && buy(game.account, world, at, found.stock, qty, 'cash', CHAPTER_TRADE_RULES).ok) bought = { day, qty };
  }
  if (!bought) throw new Error(`${want.id}: 전날 살 수 없다`);
  const at = { day: found.day, minute };
  sync(game.account, world, at);
  const start = createChapterProgress('upper-limit-day-check', { market, age: LIFE_AGES[0], target: 0 }, game.account);
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 };
  game.lastSeen = { at, total: game.account.cash };
  game.seen.push(...game.account.days.map((rec) => 'settle:' + rec.day));
  await writeSlot(database, { ...start, chapter: 1, history: [], revision: 0, account: game.account, facts: [], play: playState(game) });
  const cond = conditionsFor(game.account, world, at);
  const moment = specialMoment(game, at);
  // 게임처럼 원화가 온 줄만 본다 (A1-5·A1-6을 받기 전에는 그 줄이 빠지고 평소 장면)
  const rule = pickScene(cond, SHOWN_SCENES, sceneVariants(game.account), moment);
  // App.tsx variantScene처럼 차로 퇴근하면 그 판이 그려져 있거나 원화가 있을 때만 이름 뒤에 Car를 붙인다
  const tail = sceneVariants(game.account).commute === 'car' && cond.place === 'commuteHome' ? 'Car' : '';
  const scene = rule && tail && (PXScenes[rule.scene + tail] || hasVariantArt(rule.scene, tail, cond.place)) ? rule.scene + tail : rule?.scene;
  const p = portfolio(game.account, world, at);
  return { ...found, date: cond.date, place: cond.place, season: cond.season, weather: cond.weather, sky: cond.sky,
    moment, rule: scene, special: Boolean(rule?.moment), asset: scene && pixelDesignAsset(scene), commute: sceneVariants(game.account).commute ?? 'walk', share: Math.round(p.stocks / p.total * 100) };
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

// 장면 캔버스와 가장 가까운 원화 (제품의 drawPicture처럼 가운데를 채워 195×422에 찍어 견준다)
async function closestArt(candidates) {
  const scene = document.querySelector('#scene');
  if (!scene) return null;
  const now = scene.getContext('2d').getImageData(0, 0, scene.width, scene.height).data;
  let lit = 0;
  for (let i = 0; i < now.length; i += 4) if (now[i + 3] > 0 && now[i] + now[i + 1] + now[i + 2] > 45) lit++;
  const scores = [];
  for (const [name, url] of Object.entries(candidates)) {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = scene.width;
    canvas.height = scene.height;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const w = canvas.width / scale;
    const h = canvas.height / scale;
    g.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
    const art = g.getImageData(0, 0, canvas.width, canvas.height).data;
    let diff = 0;
    for (let i = 0; i < art.length; i += 4) diff += Math.abs(art[i] - now[i]) + Math.abs(art[i + 1] - now[i + 1]) + Math.abs(art[i + 2] - now[i + 2]);
    scores.push([name, Math.round(diff / (art.length / 4) * 10) / 10]);
  }
  scores.sort((a, b) => a[1] - b[1]);
  return { lit, total: now.length / 4, best: scores[0]?.[0], scores };
}

async function closeCards(browser) {
  for (let quiet = 0; quiet < 3;) {
    const closed = await browser.eval(`(() => {
      const button = [...document.querySelectorAll('button')].find((b) => b.offsetParent !== null
        && (['확인', '이번에는 쉰다'].includes(b.textContent.trim()) || /^(생활 이야기|생활 카드|새 세상 알림) 닫기$/.test(b.getAttribute('aria-label') ?? '')));
      button?.click();
      return Boolean(button);
    })()`);
    quiet = closed ? 0 : quiet + 1;
    await sleep(500);
  }
}

const assets = await readdir(resolve(build, 'assets'));
const built = (name) => {
  const file = assets.find((f) => new RegExp(`^${name}-[\\w-]+\\.(?:png|webp)$`).test(f));
  assert.ok(file, `${name}: 빌드에 원화가 없다`);
  return '/assets/' + file;
};
const candidates = {
  specialLimitUp: built('specialLimitUp'), specialLimitUpDusk: built('specialLimitUpDusk'), specialLimitUpWinter: built('specialLimitUpWinter'), nightClear: built('nightClear'), duskAlley: built('duskAlley'), dayAlley: built('dayAlley'),
  dayAlleyCloudy: built('dayAlleyCloudy'), carDusk: built('carDusk'), nightRain: built('nightRain'),
  dayAlleyRain: built('dayAlleyRain'), nightRainWinter: built('nightRainWinter'), carNight: built('carNight'), carNightWinter: built('carNightWinter'), specialJackpot: built('specialJackpot'), specialJackpotWinter: built('specialJackpotWinter'), homeNight: built('homeNight'),
  nightClearCar: '/assets/designated-driver-night-clear.webp',
};

const runs = [];
for (const item of CASES) {
  for (const [width, height] of SIZES) {
    runs.push({ item, width, height, place: 'commute', minute: item.minute, expect: item.commute });
    if (item.home) runs.push({ item, width, height, place: 'home', minute: HOME, expect: homeAsset(item) });
  }
}
if (!only || only.includes('delay')) {
  // 퇴근 직전 사무실에서 이어하고, 큰 달 원화를 붙잡은 채 18시를 넘긴다. 18시에 이미 밤인 겨울 판이다
  runs.push({ item: { id: 'winter', seasons: ['winter'], weathers: ['clear', 'cloudy'] },
    width: 390, height: 844, place: 'commute', minute: 17 * 60 + 57, expect: 'specialLimitUpWinter', hold: 'specialLimitUpWinter' });
}

await access(resolve(build, 'index.html'));
await mkdir(shots, { recursive: true });
let fixtures;
let app;
let browser;
const results = [];
try {
  fixtures = await createServer({
    root, mode: 'chapters', logLevel: 'error', cacheDir: resolve(root, 'out/vite-upper-limit-day-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'upper-day-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Upper limit day fixture</title>');
      });
    } }],
  });
  app = await preview({
    root, mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-upper-day-fixtures-on-game-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|docs\/pixel\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  const url = app.resolvedUrls.local[0];
  for (const run of runs) {
    const name = `${run.hold ? 'delay' : run.item.id}-${run.place}-${run.width}`;
    // 그림 캐시와 서비스 워커가 섞이지 않게 장마다 새 크롬을 띄운다
    browser = await launch({ width: run.width, height: run.height, port: 9400 + Math.floor(Math.random() * 400) });
    await browser.send('Network.enable');
    await browser.send('Network.setBypassServiceWorker', { bypass: true });
    const requested = new Set();
    let release;
    const held = new Promise((done) => { release = done; });
    // 검사가 견주려고 직접 받는 원화는 빼고, 게임이 받은 원화만 센다
    let comparing = false;
    browser.on('Network.requestWillBeSent', ({ request }) => {
      const hit = Object.entries(candidates).find(([, path]) => new URL(request.url).pathname === path);
      if (hit && !comparing) requested.add(hit[0]);
    });
    if (run.hold) {
      const path = candidates[run.hold];
      browser.on('Fetch.requestPaused', async ({ requestId, request }) => {
        if (new URL(request.url).pathname === path) await held;
        await browser.send('Fetch.continueRequest', { requestId });
      });
      await browser.send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/*' }] });
    }
    await browser.goto(url + 'fixture', 150);
    const state = await browser.eval(`(${seedUpperDay})(${JSON.stringify(database)}, ${run.minute}, ${JSON.stringify(run.item)}, (${slot}))`);
    assert.equal(state.moment, 'upperDay', `${name}: 상한가 날이 아니다 ${JSON.stringify(state)}`);
    if (run.place === 'commute' && !run.hold) {
      // 하늘이 맞지 않으면 특별 장면 줄이 아니라 평소 줄이 골라져야 결산 사진도 평소 장면이 된다
      assert.equal(state.special, Boolean(run.item.moment), `${name}: 특별 장면 줄 ${JSON.stringify(state)}`);
      assert.equal(state.asset, run.expect, `${name}: 고른 원화 ${JSON.stringify(state)}`);
    }
    await browser.goto(url, 400);
    for (let i = 0; i < 40 && !(await browser.clickExact('이어하기')); i++) await sleep(150);
    let waiting;
    if (run.hold) {
      // 퇴근길로 넘어간 뒤 원화를 붙잡은 동안의 화면: 앞의 회사 장면이 남아 있어야 한다
      await closeCards(browser);
      for (let i = 0; i < 80 && !/^18:0/.test(await browser.eval('document.querySelector(".clock")?.innerText.trim() ?? ""')); i++) await sleep(100);
      await sleep(1200);
      const shown = new Set(requested);
      comparing = true;
      const others = Object.fromEntries(Object.entries(candidates).filter(([key]) => key !== run.hold));
      waiting = await browser.eval(`(${closestArt})(${JSON.stringify(others)})`);
      comparing = false;
      waiting.requested = [...shown];
      await browser.shot(resolve(shots, `${name}-waiting.png`));
      release();
      await sleep(1500);
    }
    await closeCards(browser);
    const want = run.place === 'home' ? /^21:/ : run.hold ? /^18:/ : run.minute === NIGHT ? /^18:5\d/ : /^18:(?:1[2-9]|2\d|3[0-4])/;
    for (let i = 0; i < 60 && !want.test(await browser.eval('document.querySelector(".clock")?.innerText.trim() ?? ""')); i++) await sleep(100);
    await sleep(800);
    const gameRequested = new Set(requested);
    comparing = true;
    const art = await browser.eval(`(${closestArt})(${JSON.stringify(candidates)})`);
    comparing = false;
    const clock = await browser.eval('document.querySelector(".clock")?.innerText.replace(/\\s+/g, " ").trim()');
    const file = resolve(shots, `${name}.png`);
    await browser.shot(file);
    const errors = browser.logs.filter((line) => /^(error|EXCEPTION)/.test(line));
    results.push({ name, file, clock, state, art, requested: [...gameRequested], waiting, errors });
    console.log(name, JSON.stringify({ clock, date: state.date, season: state.season, weather: state.weather, rule: state.rule,
      sky: state.sky, special: state.special, commute: state.commute, best: art?.best, scores: art?.scores.slice(0, 2), waiting: waiting && { lit: waiting.lit, best: waiting.best } }));
    assert.ok(want.test(clock ?? ''), `${name}: 시계 ${clock}`);
    assert.equal(art?.best, run.expect, `${name}: 원화 ${JSON.stringify(art?.scores)}`);
    assert.ok(gameRequested.has(run.expect), `${name}: ${run.expect} 원화를 받지 않았다`);
    if (!/^specialLimitUp/.test(run.expect) && run.place === 'commute') assert.ok(!gameRequested.has('specialLimitUp'), `${name}: 큰 달 원화를 받았다`);
    assert.deepEqual(errors, [], `${name}: 콘솔 오류`);
    // 첫 원화가 늦게 오는 동안에도 장면 칸이 비어 있지 않다
    if (waiting) {
      assert.ok(waiting.lit / waiting.total > 0.5, `${name}: 원화를 기다리는 동안 빈 화면 ${JSON.stringify(waiting)}`);
      assert.ok(!waiting.requested.includes('nightClear'), `${name}: 기다리는 동안 다른 골목 원화로 바뀌었다`);
    }
    browser.close();
    browser = undefined;
  }
} finally {
  browser?.close();
  await new Promise((done) => (app ? app.httpServer.close(done) : done()));
  await fixtures?.close();
}

// 한눈에 보는 묶음 (폭마다 한 장, 판마다 퇴근길 위·집 아래)
for (const [w, h] of SIZES) {
  const sheetRuns = results.filter((r) => r.name.endsWith('-' + w) && !r.name.startsWith('delay'));
  if (!sheetRuns.length) continue;
  const ids = [...new Set(sheetRuns.map((r) => r.name.split('-')[0]))];
  const gap = 12;
  const tiles = [];
  for (const [col, id] of ids.entries()) {
    for (const [row, place] of ['commute', 'home'].entries()) {
      const r = sheetRuns.find((x) => x.name === `${id}-${place}-${w}`);
      if (r) tiles.push({ input: r.file, left: col * (w + gap), top: row * (h + gap) });
    }
  }
  const sheet = resolve(shots, `sheet-${w}.jpg`);
  await sharp({ create: { width: ids.length * (w + gap) - gap, height: 2 * h + gap, channels: 3, background: '#000' } })
    .composite(tiles).jpeg({ quality: 82 }).toFile(sheet);
  console.log('묶음', sheet, ids.join(' · '));
}
console.log(`통과 · ${results.length}장 · ${shots}`);
