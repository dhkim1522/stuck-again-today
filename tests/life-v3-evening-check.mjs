// npm run build:chapters && node tests/life-v3-evening-check.mjs
// 새 판(life-v3)의 저녁 두 장면(#50).
// - walk: 회사에 다니는 55세 「같이 동네 한 바퀴」가 같은 날 저녁 19시에 새 글과 밤 그림으로 열리고, 같이 걸어도 20시 결산 전에 끝난다.
//   그 저녁의 앞뒤 60분에는 생활 카드가 뜨지 않는다.
// - walk-left: 산책 전날 회사를 그만둔 판은 예전처럼 그날 9시에 원래 글과 낮 그림으로 열린다.
// - work-day: 재직 35세의 별일 없는 날 결산에 「출근한 하루」 묶음 문장이 뜬다.
// 엔진으로 그 날까지 진행한 저장을 넣고 이어하기로 연다. 시계는 Date.now를 고정해 두고 필요한 만큼만 앞으로 민다.
// EVENING_WIDTH=320 또는 390, EVENING_BUILD와 EVENING_SHOTS로 빌드와 캡처 경로를, EVENING_CASES=walk,walk-left,work-day로 일부만 고를 수 있다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { tsImport } from 'tsx/esm/api';
import { launch, sleep } from './lib/chrome.mjs';
import { expectCardArt } from './lib/story-art.mjs';

const width = Number(process.env.EVENING_WIDTH ?? 320);
assert.ok(width === 320 || width === 390);
const height = width === 320 ? 568 : 844;
const shots = resolve(process.env.EVENING_SHOTS ?? `out/life-v3-evening/${width}`);
const runSeed = '0123456789abcdef0123456789abcdef';
const story = '.scene-event-card[role="dialog"]';
const settle = '.settle-modal';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const walkFact = `${readProgress()}.then(p => p?.facts?.find(f => f.id === 'blind-date-retirement-walk-walk')?.text)`;
const realStart = Date.now();
const { TIME } = await tsImport('../src/data/time.ts', import.meta.url);
const minute = TIME.chapterMsPerGameMinuteAt1x;
const CASES = ['walk', 'walk-left', 'work-day'].filter(name => !process.env.EVENING_CASES || process.env.EVENING_CASES.split(',').includes(name));

let source, app, page;
try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null },
    plugins: [{ name: 'life-v3-evening-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>새 판 저녁 검수</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: process.env.EVENING_BUILD ?? 'out/chapters' }, preview: { host: '127.0.0.1', port: 0 },
    plugins: [{ name: 'life-v3-evening-fixture-origin', configurePreviewServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  page = await launch({ width, height, port: Number(process.env.CHROME_PORT ?? 19657) });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => Number(sessionStorage.eveningTime || ${realStart})` });
  await mkdir(shots, { recursive: true });

  for (const name of CASES) {
    const fixture = await enter(name);
    if (name === 'walk') {
      await waitFor(`${query(story + ' h1')}?.innerText === '같이 동네 한 바퀴'`, '19시 산책 카드');
      const text = await page.eval(`${query(story)}.innerText`);
      assert.ok(text.includes('같이 걷기로 한 날이다. 저녁을 먹고 익숙한 길을 함께 걸어 본다.'), `산책 카드 글: ${text}`);
      assert.ok(!text.includes('오전'), '산책 카드에 오전이 없다');
      assert.equal(await page.eval(`${query('.hud .clock .crow .t14')}?.textContent`), '19:00', '산책 카드가 19시에 열린다');
      // 카드 그림이 밤 판으로 다 그려지고 뒤 장면이 칠해질 때까지 기다린다(tests/lib/story-art.mjs)
      await expectCardArt(page, '19시 산책 카드', 'blindDateWalkEvening');
      await shot('walk');
      await tap(`${story} button`, '같이 걷는다');
      assert.equal(await waitFor(walkFact, '같이 걸은 기록'), '은퇴를 앞두고 저녁에 함께 동네를 걸었다.');
      // 결과를 읽는 동안 시계가 멈추므로 확인하고 닫는다
      await waitFor(`[...document.querySelectorAll(${JSON.stringify(story + ' button')})].some(b => b.textContent.trim() === '확인')`, '산책 결과');
      await tap(`${story} button`, '확인');
      // 걸은 60분 뒤가 20시 결산이다. 시계를 1시간 남짓 민다(1배속 1분 = 1초)
      await page.eval(`sessionStorage.eveningTime = ${realStart + 61 * minute}`);
      await waitFor(`Boolean(${query(settle)})`, '산책 뒤 20시 결산');
      const settled = await page.eval(`${readProgress()}.then(p => p.account.days.at(-1)?.day)`);
      assert.equal(settled, fixture.day, '산책한 날의 결산');
      await shot('walk-settlement');
    } else if (name === 'walk-left') {
      await waitFor(`${query(story + ' h1')}?.innerText === '같이 동네 한 바퀴'`, '9시 산책 카드');
      const text = await page.eval(`${query(story)}.innerText`);
      assert.ok(text.includes('같이 걷기로 한 날이다. 익숙한 길을 평일 오전에 함께 걸어 본다.'), `산책 카드 글: ${text}`);
      assert.equal(await page.eval(`${query('.hud .clock .crow .t14')}?.textContent`), '09:00', '회사를 떠난 판은 9시에 열린다');
      await expectCardArt(page, '9시 산책 카드', 'blindDateWalkDay');
      await shot('walk-left');
      await tap(`${story} button`, '같이 걷는다');
      // 회사를 떠난 판은 예전 개인판 기록 글이다(src/data/blindDateCards.ts BLIND_DATE_PERSONAL_COPY.walk)
      assert.equal(await waitFor(walkFact, '같이 걸은 기록'), '약속한 날에 함께 동네를 걸었다.');
    } else {
      await page.eval(`sessionStorage.eveningTime = ${realStart + 2 * minute}`);
      await waitFor(`Boolean(${query(settle)})`, '20시 결산');
      const record = await page.eval(`${readProgress()}.then(p => p.account.days.at(-1))`);
      assert.equal(record.day, fixture.day);
      assert.equal(record.lineRule, 'work-day', `결산 문장 묶음: ${record.lineRule} ${record.line}`);
      assert.equal(record.line, fixture.line, '엔진으로 미리 본 문장과 같다');
      await waitFor(`${query(settle)}.innerText.includes(${JSON.stringify(fixture.line)})`, `결산 창의 문장 ${fixture.line}`);
      // 문장이 한 줄 안에 들어가는지(폭 21 이하) 실제 줄 높이로 본다
      const lines = await page.eval(`(() => {
        const hit = [...document.querySelectorAll(${JSON.stringify(settle + ' *')})].find(el => el.children.length === 0 && el.textContent.trim() === ${JSON.stringify(fixture.line)});
        if (!hit) return -1;
        const style = getComputedStyle(hit);
        return Math.round(hit.getBoundingClientRect().height / parseFloat(style.lineHeight || style.fontSize));
      })()`);
      assert.ok(lines === 1 || lines === -1, `결산 문장 줄 수 ${lines}`);
      await shot('work-day');
    }
    console.log(`${name}: ${fixture.age}세 ${fixture.date}${fixture.line ? ` 「${fixture.line}」` : ''}`);
  }
  console.log('PASS life-v3 evening', { width, shots });
} catch (error) {
  if (page) await page.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  page?.close();
  await app?.close();
  await source?.close();
}

async function enter(name) {
  const origin = app.resolvedUrls.local[0];
  await page.goto(origin + 'fixture', 50);
  await page.eval(`sessionStorage.removeItem('eveningTime')`);
  const fixture = await page.eval(`(${seed})(${JSON.stringify({ name, runSeed, real: realStart })}, ${progressSlot})`);
  await page.goto(origin, 100);
  await tap('.lobby-continue', '이어하기');
  return fixture;
}

async function shot(name) {
  await page.eval('document.fonts.ready.then(() => true)');
  await sleep(200);
  await page.shot(resolve(shots, name + '.png'));
}

async function waitFor(expression, label = expression, timeout = 20_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(60);
  }
  throw new Error(`${label}\n${(await page.text()).slice(0, 460)}\n${page.logs.slice(-4).join('\n')}`);
}

async function tap(selector, label) {
  const hit = await waitFor(`(() => {
    for (const element of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (element.disabled || !element.getClientRects().length ||
        (${JSON.stringify(label ?? null)} && !element.textContent.trim().startsWith(${JSON.stringify(label ?? null)}))) continue;
      const rect = element.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      if (element.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...hit, button: 'left', clickCount: 1 });
  }
}

function readProgress() { return `(${progressSlot})()`; }

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const slot = tx.objectStore('progress');
      const operation = value ? slot.put(value, 'current') : slot.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(operation.result); };
    };
  });
}

// 브라우저에서 돈다. 그 나이 첫날의 새 계좌를 엔진으로 진행해 찾은 날의 저녁 직전까지 저장한다.
async function seed({ name, runSeed, real }, writeProgress) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline, LIFE_AGES }, { TIME }, { blindDateWindows }, { WORK_DAY_LINES },
    { applyEmploymentAction, isEmployed }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'), import('/src/engine/blindDateWindows.ts'),
    import('/src/data/dailyLinesV3.ts'), import('/src/engine/employment.ts'),
  ]);
  const walking = name === 'walk' || name === 'walk-left';
  const age = walking ? 55 : 35;
  const index = LIFE_AGES.indexOf(age);
  const markets = seededLifeMarketsV3(runSeed);
  const market = markets[index];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const first = newGame('새 판 저녁 검수', market.entryDate, world);
  first.account.firstDayDinner = true;
  first.account.firstWeekStories = true;
  first.account.lifeEventAge = age;
  const deadline = chapterDeadline(world.calendar, first.account.startDay);
  first.account.lifeEventDays = deadline.day - first.account.startDay + 1;
  const cash = first.account.cash;
  // 앞 나이는 「계속」으로 지나온 기록만 둔다(returned-story-play.mjs와 같은 방식)
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const start = createChapterProgress('life-v3-evening-' + name, { market, age, target: 0 }, first.account);
  // 55세: 29세에 만나 사귀고, 은퇴 소식 카드에서 산책을 제안한 판
  const facts = walking
    ? [['blind-date-weekend-yes', 29], ['blind-date-relationship-dating', 29], ['blind-date-retirement-walk', 55]]
      .map(([id, factAge]) => ({ id, storyId: 'blind-date', personId: 'blind-date-match', kind: 'choice', age: factAge,
        chapter: LIFE_AGES.indexOf(factAge) + 1, date: market.entryDate, text: id }))
    : [];
  const fresh = () => {
    const game = newGame('새 판 저녁 검수', market.entryDate, world);
    game.account = structuredClone(first.account);
    return game;
  };
  let day, line, minute = TIME.afterClose - 1;
  if (name === 'walk-left') {
    // 산책 이틀 전(마지막 월급날)에 그만두면 다음 날 아침부터 무직이다. 그 뒤로는 산책 창이 9시에 열린다
    const planned = blindDateWindows(age, first.account.startDay, deadline, facts.map(f => f.id), world.calendar)
      .find(w => w.step === 'retirement-walk');
    const resignAt = { day: planned.from.day - 2, minute: 12 * 60 };
    sync(first.account, world, resignAt);
    if (!applyEmploymentAction(first.account, world, resignAt, deadline, { kind: 'resign' })) throw new Error('그만두기 실패');
    sync(first.account, world, { day: planned.from.day, minute: TIME.wakeMinute });
    if (isEmployed(first.account)) throw new Error('산책 날 아침에도 재직 중');
    const walk = blindDateWindows(age, first.account.startDay, deadline, facts.map(f => f.id), world.calendar, first.account)
      .find(w => w.step === 'retirement-walk');
    if (!walk || walk.from.minute !== TIME.regularOpen || walk.evening) throw new Error('회사를 떠난 판 산책 창: ' + JSON.stringify(walk));
    ({ day, minute } = walk.from);
  } else if (name === 'walk') {
    const walk = blindDateWindows(age, first.account.startDay, deadline, facts.map(f => f.id), world.calendar, first.account)
      .find(w => w.step === 'retirement-walk');
    if (!walk || walk.from.minute !== 19 * 60) throw new Error('새 판 산책 창: ' + JSON.stringify(walk));
    day = walk.from.day;
    const probe = fresh();
    sync(probe.account, world, { day, minute: 23 * 60 });
    const near = probe.account.cards.filter(c => c.day === day && c.minute >= 18 * 60 && c.minute <= 20 * 60);
    if (near.length) throw new Error('산책 앞뒤 60분의 생활 카드: ' + near.map(c => c.card).join(', '));
    minute = 19 * 60;
  } else {
    const probe = fresh();
    for (let d = first.account.startDay + 5; d <= deadline.day && !line; d++) {
      sync(probe.account, world, { day: d, minute: TIME.afterClose });
      const record = probe.account.days.at(-1);
      if (record?.day === d && record.lineRule === 'work-day' && !probe.account.cards.some(c => c.day === d)) ({ day, line } = record);
    }
    if (!line || !WORK_DAY_LINES.lines.includes(line)) throw new Error('「출근한 하루」 문장이 뜨는 날이 없다');
  }
  const at = { day, minute };
  const game = fresh();
  sync(game.account, world, at);
  game.seen = game.account.cards.map(c => `card:${c.key}`);
  game.clock = { game: at, real, speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const fixture = { ...start, chapter: index + 1, revision: 3 * index, history, facts, account: game.account, play: playState(game) };
  if (!isChapterProgress(fixture)) throw new Error('새 판 저녁 저장 검수값 오류');
  await writeProgress(fixture);
  return { age, day, line, date: world.calendar.dateOf(day) };
}
