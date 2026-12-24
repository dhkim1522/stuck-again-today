// npm run build:chapters && node tests/life-cards-v3-check.mjs
// 새 판(life-v3) 29세의 실제 생활 카드: 수채화 카드, 도트 카드, 앞 카드를 고른 뒤 뜨는 뒤 카드, 확인 카드.
// 엔진으로 그 카드가 뜨는 날까지 진행한 저장을 넣고 이어하기로 열어, 실제 카드 창과 고른 기록을 본다.
// LIFE_WIDTH=320 또는 390, LIFE_BUILD와 LIFE_SHOTS로 빌드와 캡처 경로를 지정할 수 있다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { tsImport } from 'tsx/esm/api';
import { launch, sleep } from './lib/chrome.mjs';

const width = Number(process.env.LIFE_WIDTH ?? 320);
assert.ok(width === 320 || width === 390);
const height = width === 320 ? 568 : 844;
const shots = resolve(process.env.LIFE_SHOTS ?? `out/life-cards-v3/${width}`);
const address = { host: '127.0.0.1', port: 0 };
const modal = '.event-layer.life [role="dialog"]';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const runSeed = '0123456789abcdef0123456789abcdef';
const { LIFE_CARDS_V3 } = await tsImport('../src/data/lifeCardsV3.ts', import.meta.url);
const byId = new Map(LIFE_CARDS_V3.map(card => [card.id, card]));

// 그림 종류마다 한 장. front가 있으면 그 카드를 고른 뒤 뜨는 뒤 카드를 연다.
const CASES = [
  { name: 'watercolor-choice', pick: ['wrong-chat', 'christmas-cake', 'landlord-boiler'] },
  { name: 'dot-choice', pick: ['cafe-regular', 'two-servings', 'mom-sidedish', 'blood-donation'] },
  { name: 'follow-up', front: { card: 'mom-sidedish', choice: 0 }, pick: ['empty-kimchi-box'] },
  { name: 'watercolor-confirm', pick: ['overtime-pay', 'parking-ticket'] },
];

let source, app, page;
try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null },
    plugins: [{ name: 'life-cards-v3-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>새 판 생활 카드 검수</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: process.env.LIFE_BUILD ?? 'out/chapters' }, preview: address,
    plugins: [{ name: 'life-cards-v3-fixture-origin', configurePreviewServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  page = await launch({ width, height, port: Number(process.env.CHROME_PORT ?? 19655) });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => Number(sessionStorage.lifeCardsTime || ${Date.now()})` });
  await mkdir(shots, { recursive: true });

  for (const test of CASES) {
    const fixture = await enter(test);
    const card = byId.get(fixture.card);
    const title = JSON.stringify(card.title.split('{stock}')[0].trim());
    // 같은 시각에 열린 이야기 카드가 먼저 나오면 닫고 그다음 카드를 본다
    for (let other = 0; ; other++) {
      await waitFor(exists(modal), `${test.name}: 카드 창`);
      if (await page.eval(`${query(modal)}.textContent.includes(${title})`)) break;
      assert.ok(other < 3, `${test.name}: ${card.id} 카드 창`);
      await tap(`${modal} [aria-label="생활 카드 닫기"]`);
      await sleep(400);
    }
    if (card.art) {
      assert.equal(await page.eval(`${query(modal + ' img.life-illustration')}?.alt`), card.art.alt, `${card.id} 수채화 대체 글`);
      assert.equal(await page.eval(exists(modal + ' canvas.pic')), false);
    } else {
      assert.equal(await page.eval(exists(modal + ' img.life-illustration')), false, `${card.id} 수채화 없음`);
      assert.equal(await page.eval(exists(modal + ' canvas.pic')), true, `${card.id} 도트 그림`);
    }
    await shot(test.name);
    if (card.choices) {
      await tap(`${modal} .ui-action`, card.choices[1].label);
      const saved = await waitFor(`${readProgress()}.then(p => p?.account?.lifeCardLog?.here?.find(e => e.card === ${JSON.stringify(card.id)} && e.day === ${fixture.day} && e.choice === 1) && p)`,
        `${card.id} 고른 기록`);
      assert.ok(saved.account.cards.find(c => c.key === fixture.key && c.choice === 1));
    } else {
      assert.ok(await page.eval(`${query(modal + ' .money')}?.textContent.includes(${JSON.stringify(card.label)})`), `${card.id} 돈 줄`);
      await tap(`${modal} .ui-action`, '확인');
      await waitFor(`!${query(modal)}`, `${card.id} 닫힘`);
    }
    console.log(`${test.name}: ${card.id} ${fixture.date} ${card.art ? '수채화' : '도트'}${fixture.front ? ` (앞 카드 ${fixture.front.date})` : ''}`);
  }
  console.log('PASS life-v3 cards', { width, shots });
} catch (error) {
  if (page) await page.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  page?.close();
  await app?.close();
  await source?.close();
}

async function enter(test) {
  const origin = app.resolvedUrls.local[0];
  await page.goto(origin + 'fixture', 50);
  const fixture = await page.eval(`(${seed})(${JSON.stringify({ ...test, runSeed })}, ${progressSlot})`);
  await page.goto(origin, 100);
  await tap('.lobby-continue', '이어하기');
  return fixture;
}

async function shot(name) {
  await page.eval(`Promise.all([document.fonts.ready, ...[...document.querySelectorAll(${JSON.stringify(modal + ' img')})].map(img => img.decode())]).then(() => true)`);
  await sleep(150);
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
        (${JSON.stringify(label ?? null)} && element.firstChild?.textContent.trim() !== ${JSON.stringify(label ?? null)})) continue;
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

// 브라우저에서 돈다. 같은 시드와 같은 진행은 같은 카드를 내니, 찾은 날까지 새 계좌로 다시 진행해 저장한다.
async function seed({ name, front, pick, runSeed }, writeProgress) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { chooseCard, sync }, { chapterDeadline }, { TIME }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'),
  ]);
  const market = seededLifeMarketsV3(runSeed)[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const fresh = () => {
    const game = newGame('새 판 카드 검수', market.entryDate, world);
    const deadline = chapterDeadline(world.calendar, game.account.startDay);
    game.account.firstDayDinner = true;
    game.account.firstWeekStories = true;
    game.account.lifeEventAge = 29;
    game.account.lifeEventDays = deadline.day - game.account.startDay + 1;
    return { game, deadline, original: createChapterProgress('life-cards-v3-' + name, { market, age: 29, target: 0 }, game.account) };
  };
  // 앞에서 정한 걸음(그 시각까지 진행, 고르기)을 따라간 뒤, wanted 가운데 처음 뜨는 카드를 찾는다
  const find = (steps, wanted) => {
    const { game, deadline } = fresh();
    for (const step of steps) {
      sync(game.account, world, step.at);
      if (step.choose && !chooseCard(game.account, step.choose, step.pick, step.at)) throw new Error('앞 카드 고르기');
    }
    const from = steps.at(-1)?.at.day ?? game.account.startDay;
    for (let day = from; day <= deadline.day; day++) {
      sync(game.account, world, { day, minute: 23 * 60 });
      const shown = game.account.cards.find(c => wanted.includes(c.card) && (!steps.length || c.day > from));
      if (shown) return shown;
    }
    throw new Error(`${name}: ${wanted.join(', ')} 카드가 이 나이에 뜨지 않았어요`);
  };
  const steps = [];
  let frontShown;
  if (front) {
    frontShown = find([], [front.card]);
    const at = { day: frontShown.day, minute: frontShown.minute };
    steps.push({ at, choose: frontShown.key, pick: front.choice });
  }
  const shown = find(steps, pick);
  const at = { day: shown.day, minute: shown.minute };
  const { game, original } = fresh();
  for (const step of steps) {
    sync(game.account, world, step.at);
    chooseCard(game.account, step.choose, step.pick, step.at);
  }
  sync(game.account, world, at);
  game.seen = game.account.cards.filter(c => c.key !== shown.key).map(c => `card:${c.key}`);
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const fixture = { ...original, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(fixture)) throw new Error('새 판 카드 저장 검수값 오류');
  await writeProgress(fixture);
  return { card: shown.card, key: shown.key, day: shown.day, date: world.calendar.dateOf(shown.day),
    front: frontShown && { date: world.calendar.dateOf(frontShown.day) } };
}
