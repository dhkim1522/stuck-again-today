// 집 장면의 날씨·시각별 원화 검사 (2.1 그림 D3·D4 비 오는 아침 방, D5~D8 집에 있는 낮, D9·D10 겨울 낮, D11·D12 노을).
//   npm run build:chapters && node tests/chapter-home-scenes-check.mjs [판 이름,...]
// 실제 2.0 빌드에서 원하는 날씨의 날로 맞춘 저장을 이어하기로 열고, 장면 캔버스가 어느 원화에서 나왔는지 픽셀로 견준다.
// HOME_SCENES_RECORD=1이면 견주기만 적고 멈추지 않는다(바꾸기 전 빌드의 캡처용). 캡처는 HOME_SCENES_SHOTS(기본 out/home-scenes)에 둔다.
import assert from 'node:assert/strict';
import { access, mkdir, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = resolve(root, process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(root, process.env.HOME_SCENES_SHOTS ?? 'out/home-scenes');
const record = process.env.HOME_SCENES_RECORD === '1';
const database = 'stuck-again-today-chapters';
const endpoint = { host: '127.0.0.1', port: 0 };
const only = process.argv[2]?.split(',');

// 원하는 날씨·계절·요일의 날을 골라 그 시각의 판을 저장한다. 격리된 fixture 문서에서 돈다
async function seedHome(database, want) {
  const [{ recoveryLifeMarkets }, { TIME }, { openChapterMarket }, { chapterDeadline, LIFE_AGES },
    { createChapterProgress, isChapterProgress }, { newGame, playState }, player, { weekday }, { pickScene }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/time.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'),
    import('/src/engine/player.ts'), import('/src/engine/calendar.ts'), import('/src/engine/scenes.ts'),
  ]);
  const { sync, conditionsFor, sceneVariants } = player;
  const chapter = want.chapter;
  const market = recoveryLifeMarkets[chapter - 1];
  const { world } = openChapterMarket(market);
  const game = newGame('집 장면', market.entryDate, world);
  const account = game.account;
  const age = LIFE_AGES[chapter - 1];
  const cash = 5_000_000;
  account.cash = account.base = cash;
  account.lifeEventAge = age;
  account.lifeEventDays = chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
  account.retired = age === 67;
  if (want.two) account.forks = [{ id: 'move-tworoom', day: account.startDay, pending: false, choice: 'yes' }];
  const history = recoveryLifeMarkets.slice(0, chapter - 1).map((m, index) => {
    const opened = openChapterMarket(m);
    const at = chapterDeadline(opened.world.calendar, opened.entryDay);
    return {
      chapter: index + 1, age: LIFE_AGES[index], market: m, startCash: cash, target: 0,
      date: opened.world.calendar.dateOf(at.day), reason: 'deadline', annual: true,
      quote: { at, target: 0, cashBefore: cash, cashAfter: cash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
      choice: { id: 'keep', cost: 0 },
    };
  });
  const progress = createChapterProgress('home-scenes-' + want.id, { market, age, target: 0 }, account);
  // 첫날 따라 하기와 첫 주 카드가 끝난 뒤, 원하는 날씨(잠들기 컷은 다음 날 날씨)의 평일
  const last = chapterDeadline(world.calendar, account.startDay).day - 1;
  let day;
  for (let d = account.startDay + 8; d < last && day === undefined; d++) {
    const look = want.sleepCut ? d + 1 : d;
    const c = conditionsFor(account, world, { day: look, minute: want.minute });
    if (c.weather !== want.weather) continue;
    if (want.season && c.season !== want.season) continue;
    if (weekday(world.calendar.epochDayOf(d)) === 0 || weekday(world.calendar.epochDayOf(d)) === 6) continue;
    day = d;
  }
  if (day === undefined) throw new Error('맞는 날이 없다: ' + JSON.stringify(want));
  const at = { day, minute: want.minute };
  sync(account, world, at);
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: account.cash };
  game.seen = [
    ...account.days.filter((d) => d.day <= at.day).map((d) => 'settle:' + d.day),
    ...account.cards.flatMap((card) => ['card:' + card.key, 'alert:' + card.key]),
    ...world.day(at.day).news.map((item) => item.id),
  ];
  const value = structuredClone({ ...progress, chapter, revision: history.length * 3, history, account, facts: [], play: playState(game) });
  if (!isChapterProgress(value)) throw new Error('2.0 저장 검증 실패');
  await writeSlot(database, value);
  const look = want.sleepCut ? { day: day + 1, minute: TIME.wakeMinute } : at;
  const cond = conditionsFor(account, world, look);
  const rule = pickScene({ ...cond, place: 'home', placeName: '집' }, undefined, sceneVariants(account));
  return { date: cond.date, season: cond.season, weather: cond.weather, rule: rule?.scene };

  async function writeSlot(name, data) {
    const db = await new Promise((done, fail) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('progress');
      request.onsuccess = () => done(request.result);
      request.onerror = () => fail(request.error);
    });
    try {
      await new Promise((done, fail) => {
        const transaction = db.transaction('progress', 'readwrite');
        transaction.objectStore('progress').put(data, 'current');
        transaction.oncomplete = done;
        transaction.onabort = () => fail(transaction.error);
      });
    } finally { db.close(); }
  }
}

// 장면 캔버스와 가장 가까운 원화 (제품의 drawPicture처럼 가운데를 채워 견준다)
async function closestArt(candidates) {
  const scene = document.querySelector('#scene');
  if (!scene) return null;
  const now = scene.getContext('2d').getImageData(0, 0, scene.width, scene.height).data;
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
  return { best: scores[0]?.[0], scores };
}

// 결산·생활 카드처럼 장면을 가리는 창을 닫는다
async function closeCards(browser) {
  for (let quiet = 0; quiet < 3;) {
    const closed = await browser.eval(`(() => {
      const button = [...document.querySelectorAll('button')].find((b) => b.offsetParent !== null
        && (['확인', '닫기', '이번에는 쉰다'].includes(b.textContent.trim()) || /^(생활 이야기|생활 카드|새 세상 알림) 닫기$/.test(b.getAttribute('aria-label') ?? '')));
      button?.click();
      return Boolean(button);
    })()`);
    quiet = closed ? 0 : quiet + 1;
    await sleep(500);
  }
}

const WAKE = 7 * 60 + 4;
// chapter 2 = 35세(출근하는 해), 5 = 67세(은퇴)
const CASES = [
  { id: 'rain-morning', chapter: 2, minute: WAKE, weather: 'rain', expect: 'wakeMorningRain' },
  { id: 'rain-morning-two', chapter: 2, minute: WAKE, weather: 'rain', two: true, expect: 'wakeMorningTwoRain' },
  // 겨울 비 아침은 잎 진 창밖의 비 오는 방 K1·K2다
  { id: 'rain-morning-winter', chapter: 5, minute: WAKE, weather: 'rain', season: 'winter', expect: 'wakeMorningRainWinter' },
  { id: 'rain-morning-winter-two', chapter: 5, minute: WAKE, weather: 'rain', season: 'winter', two: true, expect: 'wakeMorningRainWinterTwo' },
  { id: 'rain-morning-autumn', chapter: 2, minute: WAKE, weather: 'rain', season: 'autumn', expect: 'wakeMorningRain' },
  // 겨울(12~2월) 해 뜨기 전(07:30)의 아침 방은 새벽 방 H5·H6이다. chapter 2의 기본 날짜는 1월이다
  { id: 'clear-morning', chapter: 2, minute: WAKE, weather: 'clear', expect: 'wakeMorningWinter' },
  { id: 'clear-morning-spring', chapter: 2, minute: WAKE, weather: 'clear', season: 'spring', expect: 'wakeMorning' },
  { id: 'clear-morning-winter-two', chapter: 2, minute: WAKE, weather: 'clear', two: true, expect: 'wakeMorningWinterTwo' },
  { id: 'snow-morning', chapter: 5, minute: WAKE, weather: 'snow', expect: 'wakeMorningWinter' },
  // 은퇴한 겨울 아침: 07:26에 새벽 방으로 이어하고, 07:30에 해가 뜨면 겨울 낮 방으로 넘어간다
  { id: 'dawn-to-day-winter', chapter: 5, minute: 7 * 60 + 26, weather: 'clear', season: 'winter', expect: 'homeDayWinter' },
  { id: 'rain-sleep-cut', chapter: 2, minute: 21 * 60, weather: 'rain', sleepCut: 60, expect: 'wakeMorningRain' },
  // 집에 있는 낮 (D5~D8): 은퇴한 67세의 평일
  { id: 'day-10', chapter: 5, minute: 10 * 60, weather: 'clear', season: 'spring', expect: 'homeDay' },
  { id: 'day-14', chapter: 5, minute: 14 * 60, weather: 'clear', season: 'spring', expect: 'homeDay' },
  { id: 'day-1720', chapter: 5, minute: 17 * 60 + 20, weather: 'clear', season: 'spring', expect: 'homeDay' },
  { id: 'day-19', chapter: 5, minute: 19 * 60, weather: 'clear', season: 'spring', expect: 'homeNight' },
  { id: 'day-14-rain', chapter: 5, minute: 14 * 60, weather: 'rain', expect: 'homeDayCloudy' },
  // 겨울(12~2월)의 흐림·비·눈 낮은 D13·D14다. 눈은 계절과 상관없이 겨울 판이다
  { id: 'day-14-snow', chapter: 5, minute: 14 * 60, weather: 'snow', expect: 'homeDayCloudyWinter' },
  { id: 'day-14-rain-winter', chapter: 5, minute: 14 * 60, weather: 'rain', season: 'winter', expect: 'homeDayCloudyWinter' },
  { id: 'day-14-cloudy-winter-two', chapter: 5, minute: 14 * 60, weather: 'cloudy', season: 'winter', two: true, expect: 'homeDayCloudyWinterTwo' },
  { id: 'day-14-two', chapter: 5, minute: 14 * 60, weather: 'clear', season: 'spring', two: true, expect: 'homeDayTwo' },
  // 겨울 맑은 낮은 D9·D10, 맑은 날 노을(봄·가을 17:50~18:40, 여름 18:40~19:40, 겨울 16:50~17:40)은 D11·D12다
  // 이어하기부터 캡처까지 게임 시계가 6분쯤 흐른다. 경계 바로 앞을 볼 때는 15분 앞에서 시작한다(찍힌 시각은 clock에 남는다).
  { id: 'day-14-winter', chapter: 5, minute: 14 * 60, weather: 'clear', season: 'winter', expect: 'homeDayWinter' },
  { id: 'day-14-winter-two', chapter: 5, minute: 14 * 60, weather: 'clear', season: 'winter', two: true, expect: 'homeDayWinterTwo' },
  { id: 'day-1635-winter', chapter: 5, minute: 16 * 60 + 35, weather: 'clear', season: 'winter', expect: 'homeDayWinter' },
  // 겨울 노을·밤은 H1~H4다
  { id: 'dusk-1650-winter', chapter: 5, minute: 16 * 60 + 50, weather: 'clear', season: 'winter', expect: 'homeDuskWinter' },
  { id: 'dusk-1650-winter-two', chapter: 5, minute: 16 * 60 + 50, weather: 'clear', season: 'winter', two: true, expect: 'homeDuskWinterTwo' },
  { id: 'day-1740-winter', chapter: 5, minute: 17 * 60 + 40, weather: 'clear', season: 'winter', expect: 'homeNightWinter' },
  { id: 'night-21-rain-winter', chapter: 5, minute: 21 * 60, weather: 'rain', season: 'winter', expect: 'homeNightWinter' },
  { id: 'night-21-winter-two', chapter: 5, minute: 21 * 60, weather: 'clear', season: 'winter', two: true, expect: 'homeNightWinterTwo' },
  { id: 'dusk-1750', chapter: 5, minute: 17 * 60 + 50, weather: 'clear', season: 'spring', expect: 'homeDusk' },
  { id: 'dusk-1825-two', chapter: 5, minute: 18 * 60 + 25, weather: 'clear', season: 'spring', two: true, expect: 'homeDuskTwo' },
  { id: 'day-1840', chapter: 5, minute: 18 * 60 + 40, weather: 'clear', season: 'spring', expect: 'homeNight' },
  { id: 'day-1825-rain', chapter: 5, minute: 18 * 60 + 25, weather: 'rain', expect: 'homeDayCloudy' },
  { id: 'day-1825-summer', chapter: 5, minute: 18 * 60 + 25, weather: 'clear', season: 'summer', expect: 'homeDay' },
  { id: 'dusk-1900-summer', chapter: 5, minute: 19 * 60, weather: 'clear', season: 'summer', expect: 'homeDusk' },
].filter((item) => !only || only.includes(item.id));
const SIZES = process.env.HOME_SCENES_SIZES === '390' ? [[390, 844]] : [[390, 844], [320, 568]];

const assets = await readdir(resolve(build, 'assets'));
const built = (name) => assets.find((f) => new RegExp(`^${name}-[\\w-]+\\.png$`).test(f));
const candidates = Object.fromEntries(['wakeMorning', 'wakeMorningTwo', 'wakeMorningRain', 'wakeMorningTwoRain', 'wakeMorningRainWinter', 'wakeMorningRainWinterTwo', 'homeNight', 'homeNightTwo',
  'homeDay', 'homeDayTwo', 'homeDayCloudy', 'homeDayCloudyTwo', 'homeDayCloudyWinter', 'homeDayCloudyWinterTwo', 'homeDayWinter', 'homeDayWinterTwo', 'homeDusk', 'homeDuskTwo',
  'wakeMorningWinter', 'wakeMorningWinterTwo', 'homeNightWinter', 'homeNightWinterTwo', 'homeDuskWinter', 'homeDuskWinterTwo']
  .map((name) => [name, built(name)]).filter(([, file]) => file).map(([name, file]) => [name, '/assets/' + file]));

await access(resolve(build, 'index.html'));
await mkdir(shots, { recursive: true });
let fixtures;
let app;
let browser;
const results = [];
try {
  fixtures = await createServer({
    root, mode: 'chapters', logLevel: 'error', cacheDir: resolve(root, 'out/vite-home-scenes-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'home-scene-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Home scene fixture</title>');
      });
    } }],
  });
  app = await preview({
    root, mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-home-scene-fixtures-on-game-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  const url = app.resolvedUrls.local[0];
  for (const item of CASES) {
    for (const [width, height] of SIZES) {
      const name = `${item.id}-${width}`;
      browser = await launch({ width, height, port: Number(process.env.CHROME_PORT ?? 9400 + Math.floor(Math.random() * 400)) });
      await browser.send('Network.enable');
      await browser.send('Network.setBypassServiceWorker', { bypass: true });
      await browser.goto(url + 'fixture', 150);
      const state = await browser.eval(`(${seedHome})(${JSON.stringify(database)}, ${JSON.stringify(item)})`);
      await browser.goto(url + (item.sleepCut ? `#sleep-${item.sleepCut}` : ''), 400);
      for (let i = 0; i < 40 && !(await browser.clickExact('이어하기')); i++) await sleep(150);
      await sleep(1200);
      if (!item.sleepCut) await closeCards(browser);
      await sleep(800);
      const art = await browser.eval(`(${closestArt})(${JSON.stringify(candidates)})`);
      const clock = await browser.eval('document.querySelector(".clock")?.innerText.replace(/\\s+/g, " ").trim()');
      const file = resolve(shots, `${name}.png`);
      await browser.shot(file);
      const errors = browser.logs.filter((line) => /^(error|EXCEPTION)/.test(line));
      results.push({ name, file, clock, state, art, errors });
      console.log(name, JSON.stringify({ clock, date: state.date, season: state.season, weather: state.weather, rule: state.rule, best: art?.best, scores: art?.scores.slice(0, 2) }));
      if (!record) {
        assert.equal(art?.best, item.expect, `${name}: 원화 ${JSON.stringify(art?.scores)}`);
        assert.deepEqual(errors, [], `${name}: 콘솔 오류`);
      }
      browser.close();
      browser = undefined;
    }
  }
} finally {
  browser?.close();
  await new Promise((done) => (app ? app.httpServer.close(done) : done()));
  await fixtures?.close();
}

for (const [w, h] of SIZES) {
  const row = results.filter((r) => r.name.endsWith('-' + w));
  if (!row.length) continue;
  const gap = 12;
  const sheet = resolve(shots, `sheet-${w}.jpg`);
  await sharp({ create: { width: row.length * (w + gap) - gap, height: h, channels: 3, background: '#000' } })
    .composite(row.map((r, i) => ({ input: r.file, left: i * (w + gap), top: 0 }))).jpeg({ quality: 82 }).toFile(sheet);
  console.log('묶음', sheet, row.map((r) => r.name).join(' · '));
}
console.log(`${record ? '기록' : '통과'} · ${results.length}장 · ${shots}`);
