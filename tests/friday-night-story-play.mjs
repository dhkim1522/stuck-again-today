// node tests/friday-night-story-play.mjs (먼저 `npm run build:chapters`)
// 금요일 밤에 이야기 카드가 남은 판(life-v3 35세, 사흘의 「면접 날의 문자」 21:00)을 out/chapters 빌드에서 눌러 본다.
// 20:05에 잠자기를 누르면 주말 창 대신 21:00 카드가 열린다(App.tsx openNightStory). 카드를 고른 뒤 잠자기를 다시 누르면
// 주말 창이 열리고, 경마장 출전표를 열었다가 돌아와 주말 창의 「월요일로 넘기기」(잠자기)를 고르면 다음 거래일로 넘어간다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844다. 캡처는 out/friday-night-story/<폭>/에 둔다.
// 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { closePlaceResult } from './lib/place-result.mjs';

const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/friday-night-story', String(width));
const SEED = '0123456789abcdef0123456789abcdef';
const TITLE = '면접 날의 문자';
const options = '.blind-date-options';

await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-friday-night-cache'),
    server: { ...address, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'blank-story-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>Fixture</title>');
      });
    } }],
  });
  built = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: address,
    plugins: [{ name: 'story-fixture-on-preview-origin', configurePreviewServer(vite) {
      // 게임 페이지와 번들은 preview가, 검수용 빈 페이지와 저장을 심는 모듈만 Vite가 응답한다.
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  const url = built.resolvedUrls.local[0];
  chrome = await launch({ width, height, port: await openPort(0) });
  await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  await chrome.goto(url + 'fixture', 100);
  const friday = await chrome.eval(`(${seed.toString()})(${JSON.stringify(SEED)})`);
  console.log('금요일', friday.date, '파산', friday.bankrupt);
  await chrome.goto(url, 500);
  await tap('이어하기', '.lobby');
  await poll(async () => (await progress()).phase === 'playing' && chrome.eval('!!document.querySelector(".hud .clock")'), '이어하기');

  // 1. 20:05의 잠자기: 주말 창이 아니라 21:00의 카드가 열린다
  await tap('잠자기', '.play-surface', dismissIntervening);
  await poll(() => chrome.eval(`document.querySelector(".scene-event-card[role=dialog] h1")?.innerText === ${JSON.stringify(TITLE)}`), TITLE);
  assert.equal(await chrome.eval('!!document.querySelector(".weekend-place-modal")'), false, '카드보다 주말 창이 먼저 열렸다.');
  const atCard = await progress();
  assert.deepEqual(atCard.clock, { day: friday.day, minute: 21 * 60 }, '잠자기가 카드 시각에서 멈춘다.');
  await sleep(600);
  await chrome.shot(resolve(shots, 'night-card.png'));
  await tap('잘됐다고 답한다', options);
  await poll(async () => (await progress()).ids.includes('three-days-day3:seen'), '카드 선택 기록');
  await closePlaceResult(chrome, poll, press, TITLE);
  console.log('  카드', TITLE, '21:00');

  // 2. 카드 뒤 잠자기: 주말 창 → 경마장 출전표 → 뒤로 → 주말 창의 「월요일로 넘기기」
  await tap('잠자기', '.play-surface', dismissIntervening);
  await poll(() => chrome.eval('!!document.querySelector(".weekend-place-modal")'), '주말 창');
  await sleep(400);
  await chrome.shot(resolve(shots, 'weekend-after-card.png'));
  await tap('경마장 가기', '.weekend-places');
  await poll(() => chrome.eval('!!document.querySelector(".weekend-race[data-phase=\\"entries\\"]")'), '경마장 출전표');
  await sleep(400);
  await chrome.shot(resolve(shots, 'race-entries.png'));
  await tap('뒤로', '.weekend-race');
  await poll(() => chrome.eval('!!document.querySelector(".weekend-place-modal") && !document.querySelector(".weekend-race")'), '주말 창으로 돌아오기');
  await tap('월요일로 넘기기', '.weekend-place-modal .weekend-place-actions');
  const next = await poll(async () => {
    const state = await progress();
    return state.clock.day > friday.day && state;
  }, '다음 거래일');
  assert.ok(!next.ids.some(id => id.startsWith('weekend-race')), '경마장 출전표만 본 판에 경마 기록이 남지 않는다.');
  console.log('  주말 뒤', next.clock);
  console.log('PASS', width);
} catch (error) {
  errorStatus = 1;
  console.error(error);
  if (chrome?.logs.length) console.error(chrome.logs);
  await chrome?.shot(resolve(shots, 'failure.png')).catch(() => {});
} finally {
  chrome?.close();
  await Promise.race([Promise.all([built?.close(), source?.close()]), sleep(2500)]);
}
process.exit(errorStatus);

function openPort(port) {
  return new Promise((done, fail) => {
    const probe = createPortProbe();
    probe.once('error', fail);
    probe.listen(port, '127.0.0.1', () => {
      const { port: available } = probe.address();
      probe.close(error => error ? fail(error) : done(available));
    });
  });
}

async function progress() {
  return chrome.eval(`(async () => {
    const { progress } = await (await import('/src/ui/chapterStore.ts')).loadChapter();
    return { phase: progress.phase, clock: progress.play.clock.game, ids: progress.facts.map(f => f.id) };
  })()`);
}

/**
 * life-v3 35세 저장을 심는다. 사흘의 셋째 날 문자(21:00)가 금요일에 오도록 첫 파산 날을 고르고(src/ui/nightStory.test.ts와 같은 기록),
 * 그 금요일 결산 뒤 20:05에서 연다. 지난 나이는 아무 일 없이 지나간 것으로 둔다.
 */
async function seed(runSeed) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { LIFE_AGES, chapterDeadline }, { TIME }, { weekday }, { bundleWindows }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'), import('/src/engine/calendar.ts'),
    import('/src/engine/lifeStoryBundle.ts'),
  ]);
  const age = 35;
  const markets = seededLifeMarketsV3(runSeed);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const { calendar } = world;
  const game = newGame('금요일밤검수', market.entryDate, world);
  game.account.lifeEventAge = age;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const start = createChapterProgress('friday-night-' + age, { market, age, target: 0 }, game.account);
  const deadline = chapterDeadline(calendar, game.account.startDay);
  // 실제 게임은 장을 열 때 사건 날 수를 정한다(chapterPlay.ts). 사흘은 이 값으로 남은 날을 센다
  game.account.lifeEventDays = deadline.day - game.account.startDay + 1;
  // 옷을 팔기로 하고(start:clothes), 사겠다는 사람과 약속하고(day1:seen), 역 앞에서 판(day2:honest) 기록
  const chain = ['three-days-start:clothes', 'three-days-day1:seen', 'three-days-day2:honest'];
  // 저장 검증(validRecoveryState)을 지나는 가장 짧은 기록: 유예 → 첫 파산(남은 빚 0) → 회복
  const recovery = bankrupt => ({ phase: 'recovered', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [
    { kind: 'grace', age, date: calendar.dateOf(bankrupt - 5), minute: 1200, amount: 1 },
    { kind: 'bankrupt', age, date: calendar.dateOf(bankrupt), minute: 1200, amount: 0, before: 0, adjusted: 0, liquidated: 0 },
    { kind: 'recovered', age, date: calendar.dateOf(bankrupt), minute: 1200, amount: 0 },
  ] });
  let found;
  for (let bankrupt = game.account.startDay + 6; bankrupt < deadline.day - 5 && !found; bankrupt++) {
    const window = bundleWindows(age, { ...game.account, recovery: recovery(bankrupt) }, deadline, chain, calendar, undefined,
      { day: game.account.startDay, minute: 0 }).find(item => item.step === 'three-days-clothes3-35');
    if (window && weekday(calendar.epochDayOf(window.from.day)) === 5) found = { bankrupt, day: window.from.day };
  }
  if (!found) throw Error('금요일에 셋째 날 문자가 오는 기록이 없다');
  const { bankrupt, day } = found;
  const at = { day, minute: TIME.afterClose + 5 };
  game.account.recovery = recovery(bankrupt);
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = calendar.epochDayOf(day) - 1;
  sync(game.account, world, at);
  game.seen.push(...game.account.days.map(record => `settle:${record.day}`));
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, chapter: index + 1, revision: 3 * index, history, account: game.account, play: playState(game),
    facts: chain.map((id, i) => ({ id, storyId: 'three-days', kind: 'choice', age, chapter: index + 1,
      date: calendar.dateOf(day - 2 + i), text: id })) };
  if (!isChapterProgress(slot)) throw Error('Invalid friday night fixture');
  const db = await new Promise((done, fail) => {
    const req = indexedDB.open('stuck-again-today-chapters', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('progress');
    req.onsuccess = () => done(req.result);
    req.onerror = () => fail(req.error);
  });
  try {
    await new Promise((done, fail) => {
      const tx = db.transaction('progress', 'readwrite');
      tx.objectStore('progress').put(slot, 'current');
      tx.oncomplete = done;
      tx.onerror = () => fail(tx.error);
    });
  } finally { db.close(); }
  return { day, bankrupt, date: calendar.dateOf(day) };
}

async function poll(check, reason) {
  const until = Date.now() + 30000;
  while (Date.now() < until) {
    const result = await check();
    if (result) return result;
    await sleep(125);
  }
  throw Error(reason + '\n' + (await chrome.text()).slice(0, 1600));
}

async function tap(text, scope, onBlocked) {
  const selector = scope + ' button';
  const label = JSON.stringify(text);
  const target = '(() => { const entry = [...document.querySelectorAll(' + JSON.stringify(selector) +
    ')].find(btn => !btn.disabled && (btn.textContent.trim().includes(' + label + ') || btn.getAttribute("aria-label") === ' + label + '));' +
    'if (!entry) return null; entry.scrollIntoView({ block: "nearest" }); const r = entry.getBoundingClientRect(); const x=r.x+r.width/2,y=r.y+r.height/2;' +
    'return entry.contains(document.elementFromPoint(x,y)) ? {x,y} : null; })()';
  const point = await poll(async () => {
    if (!await chrome.eval(target)) {
      await onBlocked?.();
      return null;
    }
    // 패널이 열리는 중에는 버튼의 좌표가 움직일 수 있다.
    await sleep(325);
    return chrome.eval(target);
  }, scope + ' > ' + text);
  await press(point);
}

async function press(point) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

/** 앞을 가린 결산·알림 창을 닫는다. 이야기 카드는 닫지 않는다 */
async function dismissIntervening() {
  const point = await chrome.eval(`(() => {
    const labels = ['결산 닫기', '복귀 요약 닫기', '지난 소식 닫기', '속보 닫기', '뉴스 닫기', '알림 닫기', '새 세상 알림 닫기'];
    for (const label of labels) for (const btn of document.querySelectorAll('button[aria-label="' + label + '"]')) {
      const r = btn.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (btn.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`);
  if (!point) return;
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
  await sleep(330);
}
