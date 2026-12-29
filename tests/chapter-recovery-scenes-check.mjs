// 파산한 밤·처음 다시 산 뒤 아침의 실제 원화 검사 (2.1 화면 5, 그림 D1·D2).
//   npm run build:chapters && node tests/chapter-recovery-scenes-check.mjs [판 이름,...]
// 실제 2.0 빌드에서 67세 재기 판의 저장을 이어하기로 열고, 장면 캔버스가 어느 원화에서 나왔는지 픽셀로 견준다.
// 판: 파산 밤, 같은 밤 새로고침, 다음 날 밤, 투룸 파산 밤, 다시 산 다음 아침, 그 아침 새로고침, 그다음 아침.
// 재기 기록은 게임 엔진(src/engine/recovery.ts)으로 만든다. 캡처는 RECOVERY_SCENE_SHOTS(기본 out/recovery-scenes)에 둔다.
import assert from 'node:assert/strict';
import { access, mkdir, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = resolve(root, process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(root, process.env.RECOVERY_SCENE_SHOTS ?? 'out/recovery-scenes');
const database = 'stuck-again-today-chapters';
const endpoint = { host: '127.0.0.1', port: 0 };
const only = process.argv[2]?.split(',');
const SIZES = [[390, 844], [320, 568]];

// 엔진으로 파산 또는 첫 재매수까지 진행한 67세 판을 저장한다. 격리된 fixture 문서에서 돈다
async function seedRecovery(database, want) {
  const [{ recoveryLifeMarkets }, { RECOVERY }, { TIME }, { openChapterMarket }, { chapterDeadline, LIFE_AGES },
    { createChapterProgress, isChapterProgress }, { newGame, playState }, player, { confirmRecoveryClose }, { weekday },
    { specialMoment }, { pickScene }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/recovery.ts'), import('/src/data/time.ts'),
    import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterLife.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/engine/recovery.ts'), import('/src/engine/calendar.ts'),
    import('/src/ui/moments.ts'), import('/src/engine/scenes.ts'),
  ]);
  const { buy, sync, conditionsFor, sceneVariants, CHAPTER_TRADE_RULES, priceOf } = player;
  const chapter = 5;
  const market = recoveryLifeMarkets[chapter - 1];
  const { world } = openChapterMarket(market);
  const game = newGame('재기 장면', market.entryDate, world);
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
  const progress = createChapterProgress('recovery-scenes-' + want.id, { market, age, target: 0 }, account);
  const stock = world.stocks[0].id;
  if (!buy(account, world, { day: account.startDay, minute: TIME.regularOpen }, stock, 2, 'cash', CHAPTER_TRADE_RULES).ok) throw new Error('보유 주식 마련 실패');
  let first = account.startDay + 1 + (want.shift ?? 0);
  while (weekday(world.calendar.epochDayOf(first + RECOVERY.graceCloses)) !== 2) first++;
  const close = (day) => ({ day, minute: TIME.afterClose });
  account.cash -= want.rebuy ? 5_000_000 + 30_000 * RECOVERY.adjustmentDivisor : 9_000_000;
  for (let offset = 0; offset <= RECOVERY.graceCloses; offset++) {
    const at = close(first + offset);
    sync(account, world, at);
    if (!confirmRecoveryClose(account, world, at)) throw new Error('결산 확인 실패: ' + offset);
  }
  const bankruptDay = first + RECOVERY.graceCloses;
  if (account.recovery.phase !== 'repaying') throw new Error('파산이 정해지지 않았다');
  let at = { day: bankruptDay + (want.nextDay ?? 0), minute: want.minute };
  let boughtDay;
  if (want.rebuy) {
    // 빚을 갚고(검수용 입금) 다음 결산에서 회복한 뒤, 다음 날 아침이 맑거나 흐린 날에 처음 다시 산다
    account.cash += 200_000 - account.cash;
    sync(account, world, close(bankruptDay + 1));
    if (account.recovery.phase !== 'recovered') throw new Error('회복하지 못했다: ' + account.recovery.phase);
    for (let day = bankruptDay + 2; day < bankruptDay + 30 && boughtDay === undefined; day++) {
      const morning = conditionsFor(account, world, { day: day + 1, minute: want.minute });
      if (!['clear', 'cloudy'].includes(morning.weather)) continue;
      const buyAt = { day, minute: TIME.regularOpen + 30 };
      sync(account, world, buyAt);
      const cheapest = world.stocks.map(({ id }) => ({ id, price: priceOf(world, id, buyAt) })).filter((s) => s.price > 0 && s.price < account.cash).sort((x, y) => x.price - y.price)[0];
      if (!cheapest || !buy(account, world, buyAt, cheapest.id, 1, 'cash', CHAPTER_TRADE_RULES).ok) throw new Error('다시 사기 실패');
      boughtDay = day;
    }
    if (boughtDay === undefined) throw new Error('맑은 다음 아침이 없다');
    at = { day: boughtDay + 1 + (want.nextDay ?? 0), minute: want.minute };
  }
  sync(account, world, at);
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: account.cash };
  game.seen = [
    ...account.days.filter((day) => day.day <= at.day).map((day) => 'settle:' + day.day),
    ...account.cards.flatMap((card) => ['card:' + card.key, 'alert:' + card.key]),
    ...world.day(at.day).news.map((item) => item.id),
  ];
  if (want.seenRebuy) game.moments = { rebuy: boughtDay + 1 };
  const value = structuredClone({ ...progress, chapter, revision: history.length * 3, history, account, facts: [], play: playState(game) });
  if (!isChapterProgress(value)) throw new Error('2.0 저장 검증 실패');
  await writeSlot(database, value);
  const cond = conditionsFor(account, world, at);
  const moment = specialMoment(game, at);
  const rule = pickScene({ ...cond, place: 'home', placeName: '집' }, undefined, sceneVariants(account), moment);
  const events = account.recovery.events.map((e) => `${e.kind}@${e.date} ${e.minute}`);
  return { date: cond.date, season: cond.season, weather: cond.weather, moment, rule: rule?.scene, events };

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

const NIGHT = 20 * 60 + 40;
const MORNING = 7 * 60 + 4;
const CASES = [
  { id: 'bankrupt', minute: NIGHT, expect: 'specialBankrupt', moment: 'bankrupt' },
  { id: 'bankrupt-reload', minute: NIGHT, expect: 'specialBankrupt', moment: 'bankrupt', reload: true },
  { id: 'bankrupt-next', minute: NIGHT, nextDay: 1, expect: 'homeNight' },
  { id: 'bankrupt-two', minute: NIGHT, two: true, expect: 'homeNightTwo', moment: 'bankrupt' },
  { id: 'rebuy', minute: MORNING, rebuy: true, expect: 'specialRebuy', moment: 'rebuy' },
  { id: 'rebuy-reload', minute: MORNING, rebuy: true, expect: 'specialRebuy', moment: 'rebuy', reload: true },
  { id: 'rebuy-after', minute: MORNING, rebuy: true, nextDay: 1, seenRebuy: true, expect: 'wakeMorning' },
].filter((item) => !only || only.includes(item.id));

const assets = await readdir(resolve(build, 'assets'));
const built = (name) => {
  const file = assets.find((f) => new RegExp(`^${name}-[\\w-]+\\.png$`).test(f));
  assert.ok(file, `${name}: 빌드에 원화가 없다`);
  return '/assets/' + file;
};
const candidates = Object.fromEntries(['specialBankrupt', 'specialBankruptWinter', 'specialRebuy', 'specialRebuyWinter', 'homeNight', 'homeNightTwo', 'wakeMorning', 'wakeMorningTwo', 'specialBigLoss', 'specialMarginCall']
  .map((name) => [name, built(name)]));

await access(resolve(build, 'index.html'));
await mkdir(shots, { recursive: true });
let fixtures;
let app;
let browser;
const results = [];
try {
  fixtures = await createServer({
    root, mode: 'chapters', logLevel: 'error', cacheDir: resolve(root, 'out/vite-recovery-scenes-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'recovery-scene-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Recovery scene fixture</title>');
      });
    } }],
  });
  app = await preview({
    root, mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-recovery-scene-fixtures-on-game-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  const url = app.resolvedUrls.local[0];
  for (const item of CASES) {
    for (const [width, height] of SIZES) {
      if (width === 320 && item.reload) continue;
      const name = `${item.id}-${width}`;
      browser = await launch({ width, height, port: 9400 + Math.floor(Math.random() * 400) });
      await browser.send('Network.enable');
      await browser.send('Network.setBypassServiceWorker', { bypass: true });
      await browser.goto(url + 'fixture', 150);
      const state = await browser.eval(`(${seedRecovery})(${JSON.stringify(database)}, ${JSON.stringify(item)})`);
      assert.equal(state.moment, item.moment, `${name}: 특별한 때 ${JSON.stringify(state)}`);
      await browser.goto(url, 400);
      for (let i = 0; i < 40 && !(await browser.clickExact('이어하기')); i++) await sleep(150);
      await sleep(1200);
      await closeCards(browser);
      if (item.reload) {
        // 같은 밤(아침)에 다시 열어도 저장된 기록만으로 같은 장면이다
        await browser.send('Page.reload', { ignoreCache: true });
        await sleep(800);
        for (let i = 0; i < 40 && !(await browser.clickExact('이어하기')); i++) await sleep(150);
        await sleep(1200);
        await closeCards(browser);
      }
      await sleep(800);
      const art = await browser.eval(`(${closestArt})(${JSON.stringify(candidates)})`);
      const clock = await browser.eval('document.querySelector(".clock")?.innerText.replace(/\\s+/g, " ").trim()');
      const file = resolve(shots, `${name}.png`);
      await browser.shot(file);
      const errors = browser.logs.filter((line) => /^(error|EXCEPTION)/.test(line));
      results.push({ name, file, clock, state, art, errors });
      console.log(name, JSON.stringify({ clock, date: state.date, weather: state.weather, rule: state.rule, best: art?.best, scores: art?.scores.slice(0, 2) }));
      // 겨울의 파산한 밤·다시 산 아침은 잎 진 창밖의 겨울 판(B1·R1)이다
      const expect = state.season === 'winter' && /^special/.test(item.expect) ? item.expect + 'Winter' : item.expect;
      assert.equal(art?.best, expect, `${name}: 원화 ${JSON.stringify(art?.scores)}`);
      assert.deepEqual(errors, [], `${name}: 콘솔 오류`);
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
console.log(`통과 · ${results.length}장 · ${shots}`);
