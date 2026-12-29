// npm run build:chapters && node tests/chapter-panel-position-check.mjs
// 2.0 창이 첫 프레임부터 마지막 자리에 있는지 본다 (#324). 그림 응답을 늦추고 캐시를 끈 채 속보·생활 카드·저녁 생활·
// 메뉴의 상점 보기·확인 창을 매 프레임 기록한다. 배치(offset)는 처음부터 그대로여야 하고, 화면 위치(rect)는 여는 연출의
// 한 방향으로만 움직여 마지막 자리에 머물러야 한다. 확인 창·속보·저녁 생활 창은 화면 양옆을 12px씩 띄운다.
// PANEL_BUILD=비교할 빌드, PANEL_SHOTS=캡처 폴더, PANEL_PORT=미리보기 포트, PANEL_DELAY=그림 응답 지연(ms),
// PANEL_SIZES=볼 크기만(예: 390,320)
import assert from 'node:assert/strict';
import { createServer as probePort } from 'node:net';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { seedDesignatedDriver } from './lib/side-job-fixtures.mjs';

const build = resolve(process.env.PANEL_BUILD ?? 'out/chapters');
const output = resolve(process.env.PANEL_SHOTS ?? 'out/panel-position');
const database = 'stuck-again-today-chapters';
const host = '127.0.0.1';
const previewPort = Number(process.env.PANEL_PORT ?? 17631);
const delay = Number(process.env.PANEL_DELAY ?? 700);
const fixedTime = 1_800_000_000_000;
const sizes = [
  { name: '390', width: 390, height: 844 },
  { name: '320', width: 320, height: 568 },
  { name: '320-large', width: 320, height: 568, reading: 1.25, reduce: true },
].filter(size => !process.env.PANEL_SIZES || process.env.PANEL_SIZES.split(',').includes(size.name));
let browser;
let fixtures;

// 매 프레임 대상 창의 화면 위치와 배치를 남긴다. 무대 안 위치는 무대 배율을 풀어 390 기준으로 바꾼다.
function recorder(targets, reading) {
  const log = (window.__panelLog = []);
  const first = {};
  if (reading) {
    const apply = () => {
      const stage = document.getElementById('stage');
      if (!stage) return;
      const natural = Math.max(1, stage.offsetWidth / stage.getBoundingClientRect().width);
      const value = String(natural * reading);
      if (stage.style.getPropertyValue('--reading-scale') !== value) stage.style.setProperty('--reading-scale', value);
    };
    new MutationObserver(apply).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  }
  const frame = () => {
    const now = performance.now();
    const stage = document.getElementById('stage');
    const box = stage?.getBoundingClientRect();
    const ratio = stage && box.width ? stage.offsetWidth / box.width : 1;
    for (const selector of targets) {
      const el = document.querySelector(selector);
      if (!el || !stage) {
        if (first[selector] != null) { log.push({ selector, t: now - first[selector], gone: true }); delete first[selector]; }
        continue;
      }
      first[selector] ??= now;
      const rect = el.getBoundingClientRect();
      log.push({
        selector, t: Math.round(now - first[selector]),
        rect: [rect.left, rect.top, rect.width, rect.height].map(value => Math.round(value * 10) / 10),
        stage: [(rect.left - box.left) * ratio, rect.width * ratio].map(value => Math.round(value * 10) / 10),
        off: [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight],
        out: !!el.closest('.event-layer')?.classList.contains('out'),
      });
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
const targets = ['.modal.nw', '.card-modal', '.evening-life-panel', '.chapter-more', '.modal.set-confirm'];

function progressSlot(dbName, progress) {
  return new Promise((done, fail) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => fail(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('progress', progress ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('progress');
      const result = progress ? store.put(progress, 'current') : store.get('current');
      transaction.oncomplete = () => { db.close(); done(result.result); };
      transaction.onabort = () => { db.close(); fail(transaction.error); };
    };
  });
}

// 회복기 시장 1월 29일 15시 31분: 이어하면 그날의 생활 카드를 열고, 뉴스에서 속보를 연다.
async function recoveryProgress() {
  const { recoveryLifeMarkets } = await import('/src/data/lifeMarkets.ts');
  const { openChapterMarket } = await import('/src/engine/chapterMarket.ts');
  const { createChapterProgress } = await import('/src/engine/chapterProgress.ts');
  const { FIRST_CHAPTER } = await import('/src/data/firstChapter.ts');
  const { TIME } = await import('/src/data/time.ts');
  const { newGame, playState } = await import('/src/ui/game.ts');
  const { loadChapter, saveChapter } = await import('/src/ui/chapterStore.ts');
  const market = recoveryLifeMarkets[0];
  const { world } = openChapterMarket(market);
  const game = newGame('검수', market.entryDate, world);
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.lifeEventAge = FIRST_CHAPTER.age;
  const chapter = createChapterProgress(crypto.randomUUID(), { market, target: 0, age: FIRST_CHAPTER.age }, game.account);
  await saveChapter(null, { ...chapter, facts: [], play: playState(game) });
  const progress = structuredClone((await loadChapter()).progress);
  const at = { day: world.calendar.indexOf('2026-01-29'), minute: 931 };
  progress.account.at = at;
  progress.play.clock.game = at;
  progress.play.clock.real = 1_800_000_000_000;
  if (progress.play.lastSeen) progress.play.lastSeen.at = at;
  // 그날 15시 30분에 받은 생활 카드 하나를 둔다. 이어하면 알림이나 카드로 바로 보인다.
  progress.account.cards.push({ key: `${at.day}:wedding`, card: 'wedding', day: at.day, minute: at.minute - 1, pending: true });
  return progress;
}

function tapPoint(selector, label) {
  const target = Array.from(document.querySelectorAll(selector)).find(el =>
    el.getClientRects().length && !el.disabled && (label === undefined || el.innerText.trim() === label || el.innerText.trim().split('\n')[0] === label));
  if (!target) return null;
  target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const rect = target.getBoundingClientRect();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  return target.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

async function waitFor(expression, label, timeout = 10_000) {
  const until = performance.now() + timeout;
  do {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(60);
  } while (performance.now() < until);
  throw Error(`${label}\n${(await browser.text()).slice(0, 550)}`);
}

async function tap(selector, label) {
  const point = await waitFor(`(${tapPoint})(${JSON.stringify(selector)}, ${JSON.stringify(label)})`, label ?? selector);
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function seed(base, progress) {
  await browser.goto(base + 'fixture', 100);
  // 앞 흐름에서 연 주식창 같은 화면 선호가 남지 않게 한다.
  await browser.eval('localStorage.clear()');
  if (progress) await browser.eval(`(async () => { await (${progressSlot})(${JSON.stringify(database)}, await (${recoveryProgress})()); })()`);
  else await browser.eval(`(${seedDesignatedDriver})(${JSON.stringify(database)}, ${JSON.stringify(seed.options)}, (${progressSlot}))`);
  await browser.goto(base, 100);
}

async function playFrom(base, options) {
  seed.options = options;
  await seed(base, options === 'recovery');
  await tap('.lobby-continue');
}

async function frames(selector, since = 0) {
  return (await browser.eval(`window.__panelLog.filter(entry => entry.selector === ${JSON.stringify(selector)})`))
    .slice(since);
}

const close = (a, b) => Math.abs(a - b) <= 0.5;

// 한 번 열린 동안의 기록: 배치는 고정, 화면 위치는 한 방향으로만 움직여 마지막 자리에 머문다.
function steady(entries, label, { margin = false, watch = delay + 300 } = {}) {
  const open = [];
  for (const entry of entries) { if (entry.gone) break; open.push(entry); }
  assert.ok(open.length > 3, `${label}: 열린 프레임이 부족함`);
  assert.ok(open.at(-1).t >= watch, `${label}: ${open.at(-1).t}ms만 기록함`);
  const [base] = open;
  for (const entry of open) {
    assert.ok(entry.off.every((value, index) => close(value, base.off[index])),
      `${label}: ${entry.t}ms 배치 ${JSON.stringify(entry.off)} (처음 ${JSON.stringify(base.off)})`);
  }
  const tops = open.map(entry => entry.rect[1]);
  const last = tops.at(-1);
  const direction = Math.sign(last - tops[0]);
  for (let index = 1; index < tops.length; index++) {
    const step = tops[index] - tops[index - 1];
    assert.ok(Math.abs(step) <= 0.5 || Math.sign(step) === direction,
      `${label}: ${open[index].t}ms 화면 위치가 되돌아감 ${tops[index - 1]} -> ${tops[index]}`);
  }
  assert.ok(open.filter(entry => entry.t >= watch - 200).every(entry => close(entry.rect[1], last)), `${label}: 마지막 자리에 머물지 않음`);
  if (margin) {
    const [left, width] = open.at(-1).stage;
    assert.ok(Math.abs(left - 12) <= 0.6 && Math.abs(width - 366) <= 0.6, `${label}: 양옆 여백 ${left}/${width}, 기대 12/366`);
  }
  return open.at(-1);
}

async function shot(size, name) {
  await browser.shot(resolve(output, `${size.name}-${name}.png`));
}

async function confirmFlows(base, size) {
  await seed(base, true);
  await tap('.lobby-restart');
  await waitFor(`!!document.querySelector('.modal.set-confirm')`, '새로 시작 확인');
  await sleep(delay + 400);
  steady(await frames('.modal.set-confirm'), `${size.name} 새로 시작 확인`, { margin: true });
  await shot(size, 'lobby-restart');
  await tap('.modal.set-confirm button', '취소');
  await waitFor(`!document.querySelector('.modal.set-confirm')`, '새로 시작 확인 닫기');

  await tap('.lobby-continue');
  await waitFor(`!!document.querySelector('.card-modal, .phone-area button.alert')`, '생활 카드나 생활 알림');
  if (!await browser.eval(`!!document.querySelector('.card-modal')`)) await tap('.phone-area button.alert');
  await waitFor(`!!document.querySelector('.card-modal')`, '생활 카드');
  await sleep(delay + 400);
  steady(await frames('.card-modal'), `${size.name} 생활 카드`);
  await shot(size, 'life-card');
  const choices = await browser.eval(`[...document.querySelectorAll('.card-modal button')].map(button => button.innerText.trim())`);
  await tap('.card-modal button', ['지금대로 둔다', '사양한다', '흘려듣는다'].find(text => choices.includes(text)) ?? choices[0]);
  await waitFor(`!!document.querySelector('.sheet.open, .sheet:not(.open) .peek-row')`, '주식창');
  if (await browser.eval(`!!document.querySelector('.sheet:not(.open) .peek-row')`)) await tap('.sheet:not(.open) .peek-row');
  await tap('.sheet.open .tabs button', '뉴스');
  await tap('.news-feed button.article-row', '우주전자, 발열 시험 탈락 발표 뒤 마감');
  await waitFor(`!!document.querySelector('.modal.nw')`, '속보');
  await sleep(delay + 400);
  steady(await frames('.modal.nw'), `${size.name} 속보`, { margin: true });
  await shot(size, 'breaking-news');
}

async function exitFlow(base, size) {
  await playFrom(base, { runId: 'panel-exit' });
  await tap('.chapter-more-button');
  await tap('.chapter-more-tabs [role="tab"]', '설정');
  const since = (await frames('.modal.set-confirm')).length;
  await tap('.set-lobby', '게임 나가기');
  await waitFor(`!!document.querySelector('.modal.set-confirm')`, '나가기 확인');
  await sleep(delay + 400);
  steady(await frames('.modal.set-confirm', since), `${size.name} 나가기 확인`, { margin: true });
  await shot(size, 'exit-confirm');
  const before = (await frames('.modal.set-confirm')).length;
  await tap('.modal.set-confirm button', '계속하기');
  await waitFor(`!document.querySelector('.modal.set-confirm')`, '나가기 확인 닫기');
  const closing = (await frames('.modal.set-confirm', before)).filter(entry => !entry.gone);
  if (size.reduce) assert.ok(closing.every(entry => !entry.out), `${size.name} 나가기 확인: 움직임 줄이기에서 닫기 연출이 남음`);
  else assert.ok(closing.some(entry => entry.out), `${size.name} 나가기 확인: 닫기 연출 없이 사라짐`);
  await waitFor(`document.activeElement?.matches('.set-lobby')`, '나가기 확인 뒤 초점 복귀');
}

async function eveningFlow(base, size) {
  await playFrom(base, { runId: 'panel-night' });
  await tap('button[aria-label="생활하기"]');
  await waitFor(`!!document.querySelector('.evening-life-panel')`, '저녁 생활');
  await sleep(delay + 400);
  steady(await frames('.evening-life-panel'), `${size.name} 저녁 생활`, { margin: true });
  await shot(size, 'evening-life');
  // 고른 뒤 내용 길이가 달라져도 제목 줄은 목록과 같은 자리에 남는다.
  const top = () => browser.eval(`Math.round(document.querySelector('.evening-life-panel').getBoundingClientRect().top * 10) / 10`);
  const listTop = await top();
  await tap('.evening-life-row');
  await waitFor(`!!document.querySelector('.evening-life-detail')`, '저녁 생활 상세');
  assert.equal(await top(), listTop, `${size.name} 저녁 생활: 고른 뒤 윗선이 움직임`);
  await shot(size, 'evening-life-detail');
}

async function shopFlow(base, size) {
  await playFrom(base, { runId: 'panel-shop', chapter: 2, minute: 15 * 60 });
  await tap('.chapter-more-button');
  await waitFor(`!!document.querySelector('.character-info-content')`, '내 정보');
  await sleep(delay + 400);
  const menu = steady(await frames('.chapter-more'), `${size.name} 메뉴`);
  const since = (await frames('.chapter-more')).length;
  await tap('.wardrobe-shop-entry');
  await waitFor(`!!document.querySelector('.wardrobe-shop-view')`, '상점 보기');
  await sleep(delay + 400);
  const shop = (await frames('.chapter-more', since));
  for (const entry of shop) {
    assert.ok([0, 1, 2].every(index => close(entry.off[index], menu.off[index])),
      `${size.name} 상점 보기: ${entry.t}ms 메뉴 틀 ${JSON.stringify(entry.off)} (메뉴 ${JSON.stringify(menu.off)})`);
  }
  await shot(size, 'wardrobe-shop');
}

async function openBrowser(size) {
  const chromePort = await new Promise((done, fail) => {
    const probe = probePort();
    probe.once('error', fail);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
  browser = await launch({ port: chromePort, width: size.width, height: size.height });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixedTime};` });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${recorder})(${JSON.stringify(targets)}, ${JSON.stringify(size.reading ?? 0)});`,
  });
  await browser.send('Network.enable');
  await browser.send('Network.setCacheDisabled', { cacheDisabled: true });
  await browser.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await browser.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: size.reduce ? 'reduce' : 'no-preference' }],
  });
  await browser.send('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: true });
}

async function checkBuild() {
  const server = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build },
    preview: { host, port: previewPort, strictPort: true },
    plugins: [{
      name: 'panel-position-fixtures',
      configurePreviewServer(vite) {
        vite.middlewares.use((request, response, next) => {
          if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
          else if (/^\/assets\/.*\.(?:webp|png|jpe?g)(?:\?|$)/.test(request.url)) setTimeout(next, delay);
          else next();
        });
      },
    }],
  });
  const base = server.resolvedUrls.local[0];
  const failures = [];
  try {
    for (const size of sizes) {
      await openBrowser(size);
      for (const flow of [confirmFlows, exitFlow, eveningFlow, shopFlow]) {
        try {
          await flow(base, size);
        } catch (error) {
          failures.push(error.message.split('\n')[0]);
          await browser.shot(resolve(output, `${size.name}-${flow.name}-failure.png`)).catch(() => {});
        }
      }
      await browser.close();
      browser = undefined;
      console.log(`${size.name}: 기록 완료`);
    }
  } finally {
    await browser?.close();
    await server.close();
  }
  assert.deepEqual(failures, [], `\n${failures.join('\n')}`);
}

await mkdir(output, { recursive: true });
const started = performance.now();
try {
  fixtures = await createServer({
    mode: 'chapters', cacheDir: resolve(output, 'vite-fixture'), logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{
      name: 'panel-position-page',
      configureServer(vite) {
        vite.middlewares.use('/fixture', (_request, response) => {
          response.setHeader('Content-Type', 'text/html');
          response.end('<!doctype html><title>창 자리 검사</title>');
        });
      },
    }],
  });
  await checkBuild();
  console.log(`창 자리 검사 통과 (${Math.round((performance.now() - started) / 1000)}초)`);
} finally {
  await browser?.close();
  await fixtures?.close();
}
