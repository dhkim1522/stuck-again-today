// npm run build:chapters && node tests/chapter-settle-over-card-check.mjs
// 저녁 생활 카드를 연 채 20시가 되면 시계는 그대로 가고, 결산이 카드 위에 뜬다(UI 2, 2026-12-25 결정).
// 뒤의 카드는 누를 수 없고 화면 낭독에서도 빠진다. 결산을 닫기 단추·뒤로 가기·Escape로 닫으면 같은 카드가
// 같은 내용과 초점으로 남아 있다. 결산 중 새로고침한 뒤 이어하기, 20시 직전에 고른 카드의 결과,
// 장 마지막 날의 20시도 본다. 390×844와 320×568에서 게임 1분을 실제 1초(1배속)로 돌린다.
// SETTLE_CARD_BUILD로 검수할 빌드 폴더를, SETTLE_CARD_SHOTS로 캡처 폴더를, SETTLE_CARD_ONLY(button,back,escape,reload,chosen,last)로
// 다시 볼 경우를 정할 수 있다. SETTLE_CARD_TRACE=1이면 화면 상태의 변화를 출력한다.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const shots = resolve(process.env.SETTLE_CARD_SHOTS ?? 'out/settle-over-card');
const card = '.event-layer.life [role="dialog"]';
const choiceButtons = `${card} .ui-action`;
const settlement = '.settle-modal';
const footerClose = `${settlement} .settle-btns button`;
const sleepButton = '.sleep:not(.work)';
const clock = '.clock .crow .t14';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const sizes = [[390, 844], [320, 568]];
// 장 마지막 날 20:00에 카드가 닫힌 뒤 마무리가 뜰 때까지 기다리는 한도(마감 확인 350ms + 마지막 결산 저장)
const LAST_DAY_HANDOFF_MS = 3_000;

let source, app, page;
try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null },
    plugins: [{ name: 'settle-card-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>저장 준비</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: process.env.SETTLE_CARD_BUILD ?? 'out/chapters' },
    preview: { host: '127.0.0.1', port: 0 },
    plugins: [{ name: 'settle-card-fixture-origin', configurePreviewServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  for (const [width, height] of sizes) {
    page = await launch({ width, height, port: Number(process.env.CHROME_PORT ?? 19671) });
    const size = `${width}x${height}`;
    try {
      // SETTLE_CARD_ONLY=last처럼 일부 경우만 다시 볼 수 있다
      const only = process.env.SETTLE_CARD_ONLY?.split(',');
      const run = name => !only || only.includes(name);
      for (const close of ['button', 'back', 'escape']) if (run(close)) await settleOverOpenCard(size, close);
      if (run('reload')) await reloadDuringSettlement(size);
      if (run('chosen')) await cardChosenJustBefore(size);
      if (run('last')) await lastMarketDay(size);
      assert.deepEqual(page.logs.filter(line => line.startsWith('EXCEPTION:')), [], `${size} 예외`);
    } catch (error) {
      await page.shot(resolve(shots, `${size}-failure.png`)).catch(() => {});
      throw error;
    } finally {
      page.close();
      page = undefined;
    }
  }
} finally {
  page?.close();
  await Promise.all([source?.close(), app?.httpServer.close()]);
}

/** 19:58 카드를 연 채 두 번째 선택지에 초점을 두고 20시를 맞는다. 결산을 닫으면 같은 카드·초점으로 돌아온다 */
async function settleOverOpenCard(size, close) {
  await openSeed({ minute: 19 * 60 + 58 });
  await waitFor(exists(card), `${size} 19:58 저녁 생활 카드`);
  const before = await cardState();
  assert.ok(before.choices.length >= 2, `${size} 고를 선택지 ${JSON.stringify(before.choices)}`);
  await page.eval(`document.querySelectorAll(${JSON.stringify(choiceButtons)})[1].focus()`);
  assert.equal((await cardState()).focus, 1, `${size} 두 번째 선택지에 초점`);
  await waitFor(exists(settlement), `${size} 카드를 연 채 20시 결산`, 8_000);
  const opened = await clockText();
  assert.ok(opened >= '20:00' && opened <= '20:01', `${size} 결산이 제시간에 뜸 ${opened}`);
  await sleep(500);
  await coveredCard(size, before);
  if (close === 'button') await page.shot(resolve(shots, `${size}-settle-over-card.png`));
  // 뒤의 카드 선택지 자리를 눌러도 카드는 그대로다
  // 카드 창 곳곳(선택지 포함)이 결산에 가려 눌리지 않는다. 좁은 화면에서는 선택지 자리에 결산의 닫기 단추가
  // 겹치므로, 결산의 단추가 아닌 자리를 골라 누른다.
  const behind = await page.eval(`(() => {
    const points = [];
    for (const button of [...document.querySelectorAll(${JSON.stringify(choiceButtons)}), ${query(card)}]) {
      const rect = button.getBoundingClientRect();
      for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.2, 0.5, 0.8]) {
        const x = rect.x + rect.width * fx;
        const y = rect.y + rect.height * fy;
        const hit = document.elementFromPoint(x, y);
        points.push({ x, y, card: Boolean(hit?.closest(${JSON.stringify(card)})), control: Boolean(hit?.closest('button, a, [role="button"]')) });
      }
    }
    return points;
  })()`);
  assert.ok(behind.every(point => !point.card), `${size} 결산 뒤 카드 선택지가 눌리는 자리에 없음`);
  const free = behind.find(point => !point.control);
  assert.ok(free, `${size} 결산 단추와 겹치지 않는 카드 자리`);
  await press(free);
  await sleep(400);
  assert.equal(await page.eval(exists(settlement)), true, `${size} 카드 자리를 눌러도 결산이 남음`);
  assert.deepEqual((await cardState()).choices, before.choices, `${size} 카드 자리를 눌러도 고르지 않음`);

  if (close === 'button') await tap(footerClose, '닫기');
  else if (close === 'back') await page.eval('history.back()');
  else await key('Escape');
  await waitFor(`!${query(settlement)}`, `${size} ${close}로 결산 닫기`);
  await waitFor(`document.activeElement?.closest(${JSON.stringify(card)}) != null`, `${size} ${close} 뒤 카드로 초점`);
  await sleep(300);
  const after = await cardState();
  assert.equal(after.inert, false, `${size} ${close} 뒤 카드를 다시 쓸 수 있음`);
  assert.equal(after.text, before.text, `${size} ${close} 뒤 같은 카드 내용`);
  assert.deepEqual(after.choices, before.choices, `${size} ${close} 뒤 같은 선택지`);
  assert.equal(after.focus, 1, `${size} ${close} 뒤 같은 선택지에 초점`);
  assert.equal(await page.eval('location.pathname'), '/', `${size} ${close} 뒤 게임 주소`);
  if (close === 'button') await page.shot(resolve(shots, `${size}-card-after-settle.png`));

  // 카드는 결산 뒤에도 평소처럼 고를 수 있고, 결산은 다시 뜨지 않는다
  await tap(choiceButtons, before.choices[0]);
  await waitFor(`!${query(card)} && ${exists(sleepButton)}`, `${size} ${close} 뒤 카드를 고르고 집 화면`);
  await sleep(800);
  assert.equal(await page.eval(exists(settlement)), false, `${size} ${close} 뒤 결산이 다시 뜨지 않음`);
  console.log(`PASS ${size} 카드를 연 채 20시 결산이 카드 위에 뜨고, ${closeLabel(close)}로 닫으면 같은 카드·초점으로 돌아와 고를 수 있음`);
}

/** 카드 위 결산에서 새로고침 → 이어하기: 결산이 다시 뜨고, 닫은 뒤 카드는 고르지 않은 채 남아 있다 */
async function reloadDuringSettlement(size) {
  await openSeed({ minute: 19 * 60 + 58 });
  await waitFor(exists(card), `${size} 새로고침 전 카드`);
  const before = await cardState();
  await waitFor(exists(settlement), `${size} 새로고침 전 결산`, 8_000);
  await page.send('Page.reload', { ignoreCache: true });
  await sleep(1500);
  await tap('.lobby-continue', '이어하기');
  await waitFor(exists(settlement), `${size} 새로고침 뒤 결산`, 8_000);
  await page.shot(resolve(shots, `${size}-after-reload.png`));
  await tap(footerClose, '닫기');
  await waitFor(`!${query(settlement)}`, `${size} 새로고침 뒤 결산 닫기`);
  await sleep(800);
  const left = await page.eval(`(() => ({
    card: ${exists(card)},
    sleep: ${exists(sleepButton)},
    settle: ${exists(settlement)},
  }))()`);
  assert.equal(left.settle, false, `${size} 새로고침 뒤 결산은 한 번만`);
  assert.ok(left.card || left.sleep, `${size} 새로고침 뒤 게임 화면 ${JSON.stringify(left)}`);
  if (!left.card) {
    // 카드 창이 닫혔으면 고르지 않은 카드가 그대로 남아 있어 다시 열 수 있어야 한다
    const pending = await page.eval(`(async () => {
      const { loadChapter } = await import('/src/ui/chapterStore.ts');
      const saved = await loadChapter();
      return saved.progress.account.cards.find(c => c.key === ${JSON.stringify(before.key)}) ?? null;
    })()`);
    assert.ok(pending && pending.choice == null, `${size} 새로고침 뒤 카드 선택이 바뀌지 않음 ${JSON.stringify(pending)}`);
  } else {
    assert.equal((await cardState()).text, before.text, `${size} 새로고침 뒤 같은 카드`);
  }
  console.log(`PASS ${size} 카드 위 결산에서 새로고침해 이어하면 결산이 한 번 다시 뜨고, 카드는 고르지 않은 채 ${left.card ? '열려' : '남아'} 있음`);
}

/** 20:00 직전에 고른 카드: 고른 결과가 다 보인 뒤에 결산이 뜨고, 고른 값은 저장된다 */
async function cardChosenJustBefore(size) {
  await openSeed({ minute: 19 * 60 + 57 });
  await waitFor(exists(card), `${size} 19:57 카드`);
  const before = await cardState();
  await tap(choiceButtons, before.choices[0]);
  const seen = [];
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const state = await page.eval(`(() => ({
      settle: ${exists(settlement)},
      card: ${exists(card)},
      receipt: Boolean(document.querySelector('.play-surface[inert]')) && !${exists(settlement)},
      clock: ${query(clock)}?.textContent,
    }))()`);
    if (!seen.length || JSON.stringify(seen.at(-1)) !== JSON.stringify(state)) seen.push(state);
    if (state.settle) break;
    await sleep(60);
  }
  assert.ok(seen.at(-1)?.settle, `${size} 고른 뒤 결산 ${JSON.stringify(seen)}`);
  assert.ok(seen.some(state => state.receipt && state.clock >= '20:00'),
    `${size} 20시를 넘겨서도 고른 결과가 보임 ${JSON.stringify(seen.slice(0, 4))}`);
  assert.ok(seen.slice(0, -1).every(state => !state.settle), `${size} 결과를 보는 동안 결산이 끼어들지 않음`);
  if (process.env.SETTLE_CARD_TRACE) console.log(JSON.stringify(seen));
  await sleep(500);
  assert.equal(await page.eval(`document.querySelector(${JSON.stringify(settlement)}).closest('[inert]')`), null,
    `${size} 결산이 가려지지 않음`);
  const saved = await page.eval(`(async () => {
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const saved = await loadChapter();
    return saved.progress.account.cards.find(c => c.key === ${JSON.stringify(before.key)}) ?? null;
  })()`);
  assert.equal(saved?.choice, 0, `${size} 고른 값 저장 ${JSON.stringify(saved)}`);
  await page.shot(resolve(shots, `${size}-chosen-then-settle.png`));
  await tap(footerClose, '닫기');
  await waitFor(`!${query(settlement)} && !${query(card)} && ${exists(sleepButton)}`, `${size} 고른 카드 뒤 결산 닫고 집 화면`);
  console.log(`PASS ${size} 20시 직전에 고른 카드는 결과를 다 본 뒤 결산이 뜨고 고른 값이 남음 (${seen.length}단계)`);
}

/** 장 마지막 날: 카드를 연 채 20시가 되면 카드는 그 시각에 닫히고, 그해의 마무리로 넘어간다(바꾸기 전과 같음) */
async function lastMarketDay(size) {
  // 마지막 날까지 계산하는 데 몇 초 걸리므로 20시보다 넉넉히 앞에서 연다
  const opened = await openSeed({ minute: 19 * 60 + 35, lastDay: true, marketIndex: 1 });
  assert.ok(opened.card, `${size} 장 마지막 날 고르지 않은 생활 카드 (${opened.cards})`);
  await waitFor(exists(card), `${size} 마지막 날 카드`, 30_000);
  const seen = [];
  const deadline = Date.now() + 60_000;
  // 20:00에 카드가 닫히고 마무리가 뜨기 전, 시계가 20:00에 멈춘 집 화면이 잠깐 보인다. 장 판이 350ms마다
  // 마감을 확인하고 마지막 결산을 저장한 뒤 마무리로 넘어가기 때문이다(ChapterApp.tsx readyToFinish).
  // 이 넘어가는 사이는 짧게만 기다리고, 그 안에 마무리가 뜨지 않으면 실패한다.
  const handoff = state => !state.card && !state.settle && !state.interlude && state.clock === '20:00';
  let handoffFrom;
  while (Date.now() < deadline) {
    const state = await page.eval(`(() => ({
      card: ${exists(card)},
      settle: ${exists(settlement)},
      interlude: ${exists('.chapter-interlude')},
      clock: ${query(clock)}?.textContent ?? null,
    }))()`);
    if (!seen.length || JSON.stringify(seen.at(-1)) !== JSON.stringify(state)) seen.push(state);
    if (state.settle || state.interlude) break;
    if (handoff(state)) handoffFrom ??= Date.now();
    if (handoffFrom && Date.now() - handoffFrom > LAST_DAY_HANDOFF_MS) break;
    await sleep(80);
  }
  if (process.env.SETTLE_CARD_TRACE) console.log(JSON.stringify(seen));
  const last = seen.at(-1);
  assert.ok(last?.interlude && !last.card, `${size} 마지막 날 20시에 그해의 마무리 ${JSON.stringify(seen.slice(-3))}`);
  const before = seen.slice(0, -1);
  const closedAt = before.findIndex(handoff);
  const open = closedAt < 0 ? before : before.slice(0, closedAt);
  assert.ok(open.length > 0 && open.every(state => state.card && !state.settle && state.clock < '20:00'),
    `${size} 마지막 날 20시 전까지 카드가 열려 있고 결산이 끼어들지 않음 ${JSON.stringify(seen.slice(-3))}`);
  assert.ok(before.slice(open.length).every(handoff),
    `${size} 20:00에 카드가 닫힌 뒤 마무리 전까지 다른 창이 끼어들지 않음 ${JSON.stringify(seen.slice(-3))}`);
  await sleep(800);
  await page.shot(resolve(shots, `${size}-last-day.png`));
  console.log(`PASS ${size} 장 마지막 날에는 카드를 연 채 20시가 되면 예전처럼 카드가 닫히고 그해의 마무리로 넘어감`);
}

async function cardState() {
  return page.eval(`(() => {
    const dialog = ${query(card)};
    if (!dialog) return null;
    const buttons = [...dialog.querySelectorAll('.ui-action')];
    return {
      key: window.__settleCardKey,
      text: dialog.querySelector('.scene-event-content')?.textContent ?? '',
      choices: buttons.map(button => button.firstChild?.textContent.trim()),
      focus: buttons.indexOf(document.activeElement),
      inert: Boolean(dialog.closest('[inert]')),
    };
  })()`);
}

async function coveredCard(size, before) {
  const covered = await cardState();
  assert.ok(covered, `${size} 결산 뒤에 카드가 남음`);
  assert.equal(covered.inert, true, `${size} 결산 뒤 카드는 누를 수 없음`);
  assert.equal(covered.text, before.text, `${size} 결산 뒤 카드 내용 그대로`);
  assert.equal(await page.eval(`document.activeElement?.closest(${JSON.stringify(settlement)}) != null ||
    document.activeElement?.closest('.event-layer.settle') != null`), true, `${size} 초점은 결산 안`);
  // 화면 낭독 트리에서 카드가 빠지고 결산만 남는다
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  const names = nodes.filter(node => !node.ignored).map(node => node.name?.value ?? '');
  assert.ok(!names.some(name => name.startsWith('생활:')), `${size} 화면 낭독에 카드 창이 없음`);
  assert.ok(!before.choices.some(label => names.some(name => name.includes(label) && !name.includes('결산'))),
    `${size} 화면 낭독에 카드 선택지가 없음`);
}

async function clockText() {
  return page.eval(`${query(clock)}?.textContent`);
}

function closeLabel(close) {
  return { button: '닫기 단추', back: '뒤로 가기', escape: 'Escape' }[close];
}

async function openSeed(options) {
  const origin = app.resolvedUrls.local[0];
  await page.goto(origin + 'fixture', 50);
  const opened = await page.eval(`(${seed})(${progressSlot}, ${JSON.stringify(options)})`);
  await page.eval(`window.__settleCardKey = ${JSON.stringify(opened.key ?? null)}`);
  await page.goto(origin, 100);
  await tap('.lobby-continue', '이어하기');
  await page.eval(`window.__settleCardKey = ${JSON.stringify(opened.key ?? null)}`);
  return opened;
}

async function waitFor(expression, label = expression, timeout = 12_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await page.eval(expression).catch(() => undefined);
    if (result) return result;
    await sleep(40);
  }
  throw new Error(`${label}\n${await page.eval('location.href').catch(() => '')}\n${(await page.text().catch(() => '')).slice(0, 360)}`);
}

async function press(point) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function key(name) {
  for (const type of ['keyDown', 'keyUp']) {
    await page.send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  }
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
  await press(hit);
}

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readwrite');
      const operation = value ? tx.objectStore('progress').put(value, 'current') : tx.objectStore('progress').get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(operation.result); };
    };
  });
}

/** 정해 둔 회복판 시장에서 그날 저녁 카드 직전의 저장을 쓴다. 기본은 첫 거래일, lastDay면 장 마지막 날 */
async function seed(writeProgress, { minute, lastDay = false, marketIndex = 0 }) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'),
  ]);
  // 두 번째 회복판 시장은 마지막 날 오전에 고르지 않은 생활 카드(구독료)가 있다
  const market = lifeMarkets[marketIndex];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('카드 위 결산 검수', market.entryDate, world);
  const { startDay } = game.account;
  const deadline = chapterDeadline(world.calendar, startDay);
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.lifeEventAge = 29;
  game.account.lifeEventDays = deadline.day - startDay + 1;
  const original = createChapterProgress('settle-over-card', { market, age: 29, target: 0 }, game.account);
  const at = { day: lastDay ? deadline.day : startDay, minute };
  sync(game.account, world, at);
  // 게임 1분이 실제 1초(1배속): 카드가 뜨고 곧 20시
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1_000 };
  game.lastSeen = { at, total: game.account.cash };
  const fixture = { ...original, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(fixture)) throw new Error('카드 위 결산 저장 검수값 오류');
  await writeProgress(fixture);
  const evening = game.account.cards.filter(c => c.day === at.day && c.minute <= at.minute && c.choice == null);
  return { key: evening.at(-1)?.key, card: evening.length > 0, cards: game.account.cards.filter(c => c.day === at.day).map(c => `${c.card}@${c.minute}`).join(',') };
}
