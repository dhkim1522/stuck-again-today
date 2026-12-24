// 상한가 날 비교 시안 캡처. 제품 코드는 바꾸지 않고, 실제 2.0 빌드의 화면에서 장면 원화 요청만 바꿔 끼운다.
//   npm run build:chapters && node docs/screens/game-2.0/upper-limit-day/capture.mjs
// 저장은 한 벌(같은 날·같은 날씨·같은 계좌)을 다섯 장에 그대로 쓴다. 시각만 퇴근길 18:24, 집 21:14.
// 그날 뜨는 생활 카드는 같은 답(확인 / 이번에는 쉰다)으로 닫고, 화면 시계가 정한 시각이 되는 순간에 찍는다.
import { access, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, preview } from 'vite';
import { launch, sleep } from '../../../../tests/lib/chrome.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const build = resolve(root, process.env.TEST_BUILD ?? 'out/chapters');
const mock = (name) => resolve(here, 'mock', name);
const product = (name) => resolve(root, 'src/assets/redesign/scenes', name);
const database = 'stuck-again-today-chapters';
const endpoint = { host: '127.0.0.1', port: 0 };
const only = process.argv[2]?.split(',');

// replace: 빌드가 요청하는 원화 이름 → 대신 내줄 그림
const SHOTS = [
  { file: 'commute-current.png', minute: 18 * 60 + 10, at: '18:24' },
  { file: 'commute-option-1.png', minute: 18 * 60 + 10, at: '18:24', replace: { nightClear: mock('option-1.png') } },
  { file: 'commute-option-2.png', minute: 18 * 60 + 10, at: '18:24', replace: { nightClear: mock('option-2.png') } },
  { file: 'home-current.png', minute: 21 * 60, at: '21:14' },
  { file: 'home-proposed.png', minute: 21 * 60, at: '21:14', replace: { homeNight: product('specialJackpot.png') } },
].filter((shot) => !only || only.some((name) => shot.file.includes(name)));

// 격리된 fixture 문서에서 돈다. 여름의 맑은 평일 가운데 종목 하나가 상한가로 마감한 날을 찾아, 전날 그 종목을 사 둔 계좌를 저장한다.
async function seedUpperDay(database, minute, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress },
    { newGame, playState }, player, { chapterDeadline, LIFE_AGES }, { specialMoment }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/ui/moments.ts'),
  ]);
  const { sync, conditionsFor, buy, maxBuy, portfolio, CHAPTER_TRADE_RULES } = player;
  const market = lifeMarkets[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('김대리', market.entryDate, world);
  const cutoff = chapterDeadline(world.calendar, game.account.startDay);
  game.account.lifeEventAge = LIFE_AGES[0];
  game.account.lifeEventDays = cutoff.day - game.account.startDay + 1;
  const evening = (day) => conditionsFor(game.account, world, { day, minute: 18 * 60 + 20 });
  let found;
  for (let day = game.account.startDay + 2; day < cutoff.day && !found; day++) {
    const cond = evening(day);
    if (cond.place !== 'commuteHome' || cond.season !== 'summer' || cond.weather !== 'clear' || cond.special.some((id) => id !== 'friday')) continue;
    const stocks = world.day(day)?.stocks ?? {};
    const stock = Object.keys(stocks).find((id) => stocks[id].regularClose >= stocks[id].upper);
    if (stock) found = { day, stock };
  }
  if (!found) throw new Error('여름의 맑은 상한가 날이 없다');
  // 전날 장중에 현금의 절반쯤 산다
  let bought;
  for (let day = found.day - 1; day > found.day - 6 && !bought; day--) {
    const at = { day, minute: 11 * 60 };
    const qty = Math.floor(maxBuy(game.account, world, at, found.stock, 'cash', CHAPTER_TRADE_RULES) / 2);
    if (qty > 0 && buy(game.account, world, at, found.stock, qty, 'cash', CHAPTER_TRADE_RULES).ok) bought = { day, qty };
  }
  if (!bought) throw new Error('전날 살 수 없다');
  const at = { day: found.day, minute };
  sync(game.account, world, at);
  const start = createChapterProgress('upper-limit-day', { market, age: LIFE_AGES[0], target: 0 }, game.account);
  // 다섯 장의 시각이 어긋나지 않게 게임 시계를 사실상 세운다
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 };
  game.lastSeen = { at, total: game.account.cash };
  game.seen.push(...game.account.days.map((rec) => 'settle:' + rec.day));
  await writeSlot(database, { ...start, chapter: 1, history: [], revision: 0, account: game.account, facts: [], play: playState(game) });
  const cond = conditionsFor(game.account, world, at);
  const p = portfolio(game.account, world, at);
  return { ...found, bought, date: cond.date, place: cond.place, season: cond.season, weather: cond.weather, timeOfDay: cond.timeOfDay,
    moment: specialMoment(game, at), total: p.total, stocks: p.stocks };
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

let fixtures;
let app;
let browser;
try {
  await access(resolve(build, 'index.html'));
  fixtures = await createServer({
    root, mode: 'chapters', logLevel: 'error', cacheDir: resolve(root, 'out/vite-upper-limit-day'),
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
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  const url = app.resolvedUrls.local[0];
  for (const shot of SHOTS) {
    // 그림 캐시와 서비스 워커가 섞이지 않게 장마다 새 크롬을 띄운다
    browser = await launch({ width: 390, height: 844, port: 9400 + Math.floor(Math.random() * 400) });
    await browser.send('Network.enable');
    await browser.send('Network.setBypassServiceWorker', { bypass: true });
    const swapped = [];
    if (shot.replace) {
      const bodies = Object.fromEntries(await Promise.all(Object.entries(shot.replace)
        .map(async ([name, file]) => [name, (await readFile(file)).toString('base64')])));
      browser.on('Fetch.requestPaused', ({ requestId, request }) => {
        const name = Object.keys(bodies).find((key) => new RegExp(`/assets/${key}-[\\w-]+\\.png$`).test(new URL(request.url).pathname));
        if (!name) return browser.send('Fetch.continueRequest', { requestId });
        swapped.push(name);
        return browser.send('Fetch.fulfillRequest', {
          requestId, responseCode: 200, body: bodies[name],
          responseHeaders: [{ name: 'Content-Type', value: 'image/png' }, { name: 'Cache-Control', value: 'no-store' }],
        });
      });
      await browser.send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/*.png' }] });
    }
    await browser.goto(url + 'fixture', 150);
    const state = await browser.eval(`(${seedUpperDay})(${JSON.stringify(database)}, ${shot.minute}, (${slot}))`);
    await browser.goto(url, 400);
    for (let i = 0; i < 40 && !(await browser.clickExact('이어하기')); i++) await sleep(150);
    // 그날의 생활 카드와 뒤따르는 알림 줄을 닫는다. 고르는 카드는 돈이 들지 않는 쪽으로
    for (let quiet = 0; quiet < 3;) {
      const closed = await browser.eval(`(() => {
        const button = [...document.querySelectorAll('button')].find((b) => b.offsetParent !== null
          && (['확인', '이번에는 쉰다'].includes(b.textContent.trim()) || /^(생활 이야기|새 세상 알림) 닫기$/.test(b.getAttribute('aria-label') ?? '')));
        button?.click();
        return Boolean(button);
      })()`);
      quiet = closed ? 0 : quiet + 1;
      await sleep(500);
    }
    for (let i = 0; i < 200 && !(await browser.eval(`document.body.innerText.trim().startsWith(${JSON.stringify(shot.at)})`)); i++) await sleep(100);
    const scene = await browser.eval(`(async () => {
      await Promise.all([...document.images].map((image) => image.decode?.().catch(() => {})));
      return { text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 160), canvases: document.querySelectorAll('canvas').length };
    })()`);
    await browser.shot(resolve(here, shot.file));
    console.log(shot.file, JSON.stringify({ ...state, swapped, scene }));
    if (shot.replace && !swapped.length) throw new Error(shot.file + ': 바꿔 끼울 원화 요청이 없었다');
    browser.close();
    browser = undefined;
  }
} finally {
  browser?.close();
  await new Promise((done) => (app ? app.httpServer.close(done) : done()));
  await fixtures?.close();
}
