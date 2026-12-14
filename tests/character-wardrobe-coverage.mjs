// npm run build:chapters && node tests/character-wardrobe-coverage.mjs
// WARDROBE_SHOTS로 화면 저장 경로, WARDROBE_BUILD나 BASE로 빌드 위치를 지정한다.
// WARDROBE_SHOP_ONLY=1은 의상 목록의 터치·마우스 조작과 상점 경로만 재검사한다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { join } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { checkInitialWardrobeGrid, wardrobeLayout } from './lib/wardrobe-layout.mjs';

const { BASE, WARDROBE_SHOTS, WARDROBE_BUILD = 'out/chapters' } = process.env;
const shopOnly = process.env.WARDROBE_SHOP_ONLY === '1';
const SOURCE_PAGE = '/__wardrobe_check.html';
const LOBBY = '.lobby-wardrobe';
const INFO = '.character-info-portrait .character-portrait';
const CLOSET = '.chapter-more[aria-label="내 모습"]';
const SHOP = '.chapter-more[aria-label="상점"]';
const PREVIEW = `${CLOSET} .character-wardrobe-preview .character-portrait`;
const CLOSET_ENTRY = '.character-info-content .character-info-wardrobe';
const CLOSET_CLOSE = `${CLOSET} .character-wardrobe-action`;
const CLOSET_GRID = `${CLOSET} .character-wardrobe`;
const SHOP_ENTRY = '.character-info-content .wardrobe-shop-entry';
const SHOP_CLOSE = `${SHOP} [aria-label="상점 닫기"]`;
const CATALOG = `${SHOP} .wardrobe-shop-catalog`;
const SHOP_ACTION = `${SHOP} .wardrobe-shop-actions button`;
const SHOP_TITLE = `${SHOP} .wardrobe-shop-confirm h2`;
const BUY = `${SHOP} .wardrobe-shop-actions .main`;
const closetSlot = slot => `${CLOSET} [data-wardrobe-slot="${slot}"]`;
const closetItem = id => `${CLOSET} [data-wardrobe-item="${id}"]`;
const shopItem = id => `${CATALOG} .wardrobe-shop-item[data-item="${id}"]`;
const VIEWPORTS = [[320, 568], [360, 780], [390, 844]];
const MOODS = ['very-happy', 'happy', 'calm', 'sad', 'very-sad'];
const NOW = Date.now();

function sourceHarness() {
  const moduleId = 'virtual:wardrobe-coverage';
  return {
    name: 'wardrobe-coverage',
    resolveId(id) { if (id === moduleId) return '\0' + id; },
    load(id) {
      if (id === '\0' + moduleId) {
        return `
          import { createElement } from 'react';
          import { createRoot } from 'react-dom/client';
          import { flushSync } from 'react-dom';
          import { CharacterPortrait } from '/src/ui/CharacterPortrait.tsx';
          import { LobbyWardrobe } from '/src/ui/LobbyWardrobe.tsx';
          import { HAIR_COLORS, OUTFITS, BOTTOMS, ACCESSORIES } from '/src/data/characterAppearance.ts';
          import { WARDROBE_SHOP_ITEMS } from '/src/data/wardrobeShop.ts';
          import { LIFE_AGES } from '/src/engine/chapterLife.ts';
          const mount = createRoot(document.querySelector('main'));
          window.wardrobeCheck = {
            ages: LIFE_AGES,
            options: { hair: HAIR_COLORS, outfit: OUTFITS, bottom: BOTTOMS, accessory: ACCESSORIES },
            items: WARDROBE_SHOP_ITEMS,
            render(age, mood, looks) {
              const Component = mood ? CharacterPortrait : LobbyWardrobe;
              flushSync(() => mount.render(looks.map((wardrobe, key) =>
                createElement(Component, { key, age, mood, wardrobe }))));
            }
          };
        `;
      }
    },
    configureServer(server) {
      server.middlewares.use(SOURCE_PAGE, async (_req, res, next) => {
        try {
          const html = await server.transformIndexHtml(SOURCE_PAGE,
            `<!doctype html><title>옷장 그림 검수</title><main></main>
             <script type="module">import '${moduleId}';</script>`);
          res.setHeader('Content-Type', 'text/html');
          res.end(html);
        } catch (error) { next(error); }
      });
    },
  };
}

function inspectRendered(selector, frame, pixelCheck) {
  const cache = window.wardrobeAssetChecks ??= new Map();
  const widthPerFrame = 328;
  const heightPerFrame = 512;

  function pixelBounds(image, frameIndex, alpha) {
    const width = frameIndex === null ? image.naturalWidth : widthPerFrame;
    const height = frameIndex === null ? image.naturalHeight : heightPerFrame;
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, -(frameIndex ?? 0) * height, image.naturalWidth, image.naturalHeight);
    const { data } = ctx.getImageData(0, 0, width, height);
    const bounds = [width, height, -1, -1];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[4 * (y * width + x) + 3] < alpha) continue;
        bounds[0] = Math.min(bounds[0], x);
        bounds[1] = Math.min(bounds[1], y);
        bounds[2] = Math.max(bounds[2], x);
        bounds[3] = Math.max(bounds[3], y);
      }
    }
    return bounds;
  }

  function checkAsset(url, layer, frameIndex) {
    const key = JSON.stringify([url, frameIndex, pixelCheck]);
    if (!cache.has(key)) cache.set(key, (async () => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const size = [image.naturalWidth, image.naturalHeight];
      const bounds = pixelCheck && layer !== 'base' ?
        pixelBounds(image, frameIndex, layer.startsWith('reflection-') ? 16 : 128) : null;
      const response = await fetch(url);
      if (!response.ok) throw Error(`그림 다운로드 실패 ${response.status} ${url}`);
      const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
      return { path: new URL(url).pathname, size, bounds, hash: [...new Uint8Array(hash)]
        .map(byte => byte.toString(16).padStart(2, '0')).join('') };
    })());
    return cache.get(key);
  }

  return Promise.all([...document.querySelectorAll(selector)].map(async root => {
    const { age, hair, outfit, bottom, accessory, mood } = root.dataset;
    const layers = await Promise.all([...root.querySelectorAll('[data-layer]')].map(async element => {
      const name = element.dataset.layer;
      const style = getComputedStyle(element);
      const href = element.getAttribute('href') ?? element.getAttribute('src') ??
        /^url\(["']?(.+?)["']?\)$/.exec(style.backgroundImage)?.[1];
      if (!href) throw Error(`${age} ${mood ?? 'lobby'} ${name} 그림 주소 없음`);
      const url = new URL(href, location.href).href;
      return {
        name, ...await checkAsset(url, name, mood && name !== 'tear' ? frame : null),
        position: mood && name !== 'tear' ? style.backgroundPositionY : null,
        area: name === 'tear' ? ['left', 'top', 'width'].map(key => parseFloat(element.style[key])) :
          mood ? null : ['x', 'y', 'width', 'height'].map(key => Number(element.getAttribute(key))),
      };
    }));
    return { age: Number(age), look: { hair, outfit, bottom, accessory }, mood, layers };
  }));
}

function expectedLayers(age, { hair, outfit, bottom, accessory }, mood) {
  const equipped = accessory === 'none' ? [] : [['accessory', `accessory-${accessory}.webp`]];
  const scarfBehindHand = mood === 'very-sad' && ['scarf', 'yellow-check-scarf'].includes(accessory);
  if (mood) return [
    ['bottom', `bottom-${bottom}.webp`], ['outfit', `outfit-${outfit}.webp`],
    ...(scarfBehindHand ? equipped : []),
    ['body', age === 29 ? 'body.webp' : `${age}-${hair}.webp`],
    ...(age === 29 ? [['hair', `hair-${hair}.webp`]] : []),
    ...(scarfBehindHand ? [] : equipped), ...(mood === 'very-sad' ? [['tear', 'tear.png']] : []),
  ];
  return [
    ['base', 'rain.webp'],
    ...(bottom === 'jeans' ? [] : [['bottom', `bottom-${bottom}.webp`]]),
    ...(outfit === 'puffer' ? [] : [['outfit', `top-${outfit}.webp`]]),
    ['hair', age === 29 ? `hair-${hair}.webp` : `${age}-${hair}.webp`],
    ...(outfit === 'hoodie' ? [['hoodie-collar', 'hoodie-collar.webp']] : []),
    ...equipped,
    ...(outfit === 'puffer' ? [] : [['reflection-outfit', `reflection-top-${outfit}.webp`]]),
    ...(bottom === 'jeans' ? [] : [['reflection-bottom', `reflection-bottom-${bottom}.webp`]]),
  ];
}

function lookKey(age, look, mood) {
  return [age, mood ?? 'lobby', look.hair, look.outfit, look.bottom, look.accessory].join('/');
}

function verifySource(result, age, look, mood) {
  const key = lookKey(age, look, mood);
  assert.equal(result.age, age, key);
  assert.deepEqual(result.look, look, key);
  assert.equal(result.mood, mood, key);
  assert.deepEqual(result.layers.map(({ name, path }) => [name, path.split('/').at(-1)]),
    expectedLayers(age, look, mood), key);
  for (const { name, bounds, size, area, position } of result.layers) {
    const label = `${key} ${name}`;
    if (mood && name !== 'tear') {
      assert.deepEqual(size, [328, 2560], label);
      assert.equal(position, `${MOODS.indexOf(mood) * 25}%`, label);
      assert.ok(bounds[0] > 0 && bounds[1] > 0 && bounds[2] < 327 && bounds[3] < 511, label);
    } else if (name === 'tear') {
      assert.deepEqual(size, [15, 17], label);
      const [x, y, width] = area;
      assert.ok(Math.abs(x * 328 / 100 - 172) < 0.01 &&
        Math.abs(y * 512 / 100 - 121) < 0.01 && Math.abs(width * 328 / 100 - 15) < 0.01, label);
    } else {
      const expectedArea = name === 'base' ? [0, 0, 852, 1557] :
        name.startsWith('reflection-') ? [567, 1373, 90, 184] : [490, 894, 221, 440];
      assert.deepEqual(area, expectedArea, label);
      assert.deepEqual(size, expectedArea.slice(2), label);
    }
    if (bounds) {
      assert.ok(bounds[0] <= bounds[2] && bounds[1] <= bounds[3], `${label} 빈 그림 ${bounds}`);
    }
  }
  if (mood) {
    const layers = result.layers.filter(layer => layer.name !== 'tear');
    const feetY = Math.max(...layers.map(layer => layer.bounds[3]));
    const feet = layers.filter(layer => layer.bounds[3] === feetY).map(layer => layer.name);
    assert.ok(feet.includes('bottom'), `${key} 발보다 아래인 레이어: ${feet}`);
    return feetY;
  }
}

function shopLooks(items, age) {
  return items.filter(item => item.age <= age).map(({ id, slot }, index) => ({
    hair: index % 2 === 0 ? 'black' : 'brown',
    outfit: id === 'yellow-check-scarf' ? 'olive-windbreaker' : 'cardigan',
    bottom: id === 'yellow-check-scarf' ? 'blue-gray-joggers' : 'jeans',
    accessory: 'none',
    [slot]: id,
  }));
}

async function runMatrix(page, ages, options, items) {
  const combinations = [];
  for (const hair of options.hair) for (const outfit of options.outfit) {
    for (const bottom of options.bottom) for (const accessory of options.accessory) {
      combinations.push({ hair, outfit, bottom, accessory });
    }
  }
  const expected = new Map();
  const feet = new Map();
  let shopCount = 0;
  for (const age of ages) for (const mood of [undefined, ...MOODS]) {
    const additions = shopLooks(items, age);
    if (!mood) shopCount += additions.length;
    const looks = [...combinations, ...additions];
    await page.eval(`wardrobeCheck.render(${age}, ${JSON.stringify(mood)}, ${JSON.stringify(looks)})`);
    const selector = mood ? `.character-portrait[data-age="${age}"][data-mood="${mood}"]` : LOBBY;
    await waitFor(page, `document.querySelectorAll(${JSON.stringify(selector)}).length === ${looks.length}`,
      `${age}세 ${mood ?? '로비'} 합성 준비`);
    const records = await page.eval(`(${inspectRendered})(${JSON.stringify(selector)}, ${MOODS.indexOf(mood)}, true)`);
    assert.equal(records.length, looks.length);
    for (const [index, result] of records.entries()) {
      const look = looks[index];
      const feetY = verifySource(result, age, look, mood);
      const footKey = [mood, look.bottom].join('/');
      if (feet.has(footKey)) assert.equal(feetY, feet.get(footKey), lookKey(age, look, mood));
      else if (mood) feet.set(footKey, feetY);
      const { layers, ...metadata } = result;
      expected.set(lookKey(age, look, mood), { ...metadata, layers });
    }
  }
  const count = ages.length * combinations.length + shopCount;
  console.log(`PASS 소스 합성 초상 ${count * MOODS.length}건, 로비 ${count}건 (상점 개별 착용 ${shopCount}차림)`);
  return expected;
}

function builtLayer({ name, hash, size, area, position }) {
  return { name, hash, size, area, position };
}

async function waitFor(page, expression, description) {
  const deadline = Date.now() + 12_000;
  do {
    const value = await page.eval(expression);
    if (value) return value;
    await sleep(60);
  } while (Date.now() < deadline);
  throw Error(`${description}\n${(await page.text()).slice(0, 450)}`);
}

function touchPoint(selector, nth, text) {
  const element = [...document.querySelectorAll(selector)]
    .filter(el => !el.disabled && !el.closest('[inert], [hidden]') && el.getClientRects().length &&
      (!text || el.textContent.trim() === text))[nth];
  if (!element) return null;
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const rect = element.getBoundingClientRect();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

async function tap(page, selector, nth = 0, text) {
  const point = await waitFor(page, `(${touchPoint})(...${JSON.stringify([selector, nth, text])})`, text ?? selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

function writeProgress(value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readwrite');
      const slot = tx.objectStore('progress');
      if (value) slot.put(value, 'current');
      else slot.delete('current');
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

async function buildFixtures(real) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline, LIFE_AGES }, { DEFAULT_WARDROBE }, { characterDay }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/characterAppearance.ts'), import('/src/ui/characterDay.ts'),
  ]);
  return lifeMarkets.map((market, index) => {
    const age = LIFE_AGES[index];
    const { world } = openChapterMarket(market, HOLIDAYS);
    const game = newGame('옷장 검수', market.entryDate, world);
    const at = { day: game.account.startDay, minute: 7 * 60 + 20 };
    const startCash = game.account.cash;
    const history = lifeMarkets.slice(0, index).map((previous, previousIndex) => {
      const { world: previousWorld, entryDay } = openChapterMarket(previous, HOLIDAYS);
      const cutoff = chapterDeadline(previousWorld.calendar, entryDay);
      return {
        chapter: previousIndex + 1, age: LIFE_AGES[previousIndex], market: previous, startCash, target: 0,
        date: previousWorld.calendar.dateOf(cutoff.day), reason: 'deadline', annual: true,
        quote: { at: cutoff, target: 0, cashBefore: startCash, cashAfter: startCash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
        choice: { id: 'keep', cost: 0 },
      };
    });
    game.account.retired = index === LIFE_AGES.length - 1;
    game.account.lifeEventAge = age;
    game.account.lifeEventDays = chapterDeadline(world.calendar, game.account.startDay).day - game.account.startDay + 1;
    const start = createChapterProgress(`wardrobe-coverage-${age}`, { market, age, target: 0 }, game.account);
    sync(game.account, world, at);
    game.account.base += 60_000;
    game.clock = { game: at, real, speed: 1, msPerMinute: 1000 };
    game.lastSeen = { at, total: game.account.cash };
    const fixture = {
      ...start, chapter: index + 1, history, revision: 3 * index, account: game.account,
      facts: [], wardrobe: DEFAULT_WARDROBE, play: playState(game),
    };
    if (!isChapterProgress(fixture) || characterDay(game.account, world, at).mood !== 'very-sad') {
      throw Error(`${age}세 옷장 검수 저장 오류`);
    }
    return fixture;
  });
}

async function checkBuiltLook(page, selector, age, look, mood, expected) {
  const key = lookKey(age, look, mood);
  const metadataSelector = Object.entries({ age, ...look, ...(mood ? { mood } : {}) })
    .map(([name, value]) => `[data-${name}="${value}"]`).join('');
  await waitFor(page, `document.querySelector(${JSON.stringify(selector + metadataSelector)})?.getClientRects().length`, key);
  const [found] = await page.eval(`(${inspectRendered})(${JSON.stringify(selector)}, null, false)`);
  const { layers, ...metadata } = found;
  const { layers: sourceLayers, ...sourceMetadata } = expected.get(key);
  const label = `${selector} ${key}`;
  assert.deepEqual(metadata, sourceMetadata, label);
  if (selector === INFO) {
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('.character-age, .character-info-mood')]
      .map(element => element.textContent).sort()`), [`${age}세`, '매우 슬픔']);
  }
  assert.equal(layers.length, sourceLayers.length, label);
  for (const [index, layer] of layers.entries()) {
    const source = sourceLayers[index];
    assert.deepEqual(builtLayer(layer), builtLayer(source), `${label} ${layer.name} ${layer.path} ← ${source.path}`);
  }
  const geometry = await page.eval(`(${figureGeometry})(${JSON.stringify(selector)})`);
  const { left, top, right, bottom } = geometry.bounds;
  assert.ok(left >= -1 && top >= -1 && right <= geometry.width + 1 &&
    bottom <= geometry.floor + 1 && right > left && bottom > top, `${key} ${JSON.stringify(geometry)}`);
}

function figureGeometry(selector) {
  const root = document.querySelector(selector);
  const width = window.visualViewport.width;
  const height = window.visualViewport.height;
  const cell = root.querySelector('.character-portrait-cell');
  if (cell) {
    const { left, top, right, bottom } = cell.getBoundingClientRect();
    return { width, floor: height, bounds: { left, top, right, bottom } };
  }
  const figure = root.querySelector('[data-layer="hair"]');
  const matrix = root.getScreenCTM();
  const { x, y, width: w, height: h } = figure.getBBox();
  const upper = new DOMPoint(x, y).matrixTransform(matrix);
  const lower = new DOMPoint(x + w, y + h).matrixTransform(matrix);
  const actions = document.querySelector('.lobby-actions');
  return {
    width, floor: Math.min(height, actions.getBoundingClientRect().top),
    bounds: { left: upper.x, top: upper.y, right: lower.x, bottom: lower.y },
  };
}

function readProgress() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction('progress');
      const read = transaction.objectStore('progress').get('current');
      transaction.oncomplete = () => { db.close(); resolve(read.result); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  });
}

async function checkSlowPortrait(page, base, width, fixture, expected) {
  const { age, wardrobe } = fixture;
  const mood = 'very-sad';
  const outfits = ['puffer', 'suit', 'cardigan', 'hoodie'];
  const pending = new Map(outfits.map(outfit => [outfit, []]));
  const allowed = new Set();
  const removeListener = page.on('Fetch.requestPaused', ({ requestId, request }) => {
    const outfit = outfits.find(value => new URL(request.url).pathname.includes(`/outfit-${value}-`));
    if (!outfit || allowed.has(outfit)) {
      void page.send('Fetch.continueRequest', { requestId }).catch(() => {});
    } else {
      pending.get(outfit).push({ requestId, url: request.url });
    }
  });
  const waitForAsset = async outfit => {
    const deadline = Date.now() + 10_000;
    while (pending.get(outfit).length === 0 && Date.now() < deadline) await sleep(30);
    assert.ok(pending.get(outfit).length, `지연할 초상 그림 요청: ${outfit}`);
  };
  const release = async outfit => {
    allowed.add(outfit);
    const requests = pending.get(outfit).splice(0);
    await Promise.all(requests.map(({ requestId }) => page.send('Fetch.continueRequest', { requestId })));
    return requests[0].url;
  };
  const check = (selector, outfit) => checkBuiltLook(page, selector, age, { ...wardrobe, outfit },
    selector === LOBBY ? undefined : mood, expected);
  const shot = name => WARDROBE_SHOTS && page.shot(join(WARDROBE_SHOTS, `${width}-slow-${name}.png`));
  const pick = async outfit => {
    await tap(page, closetItem(outfit));
    await waitFor(page, `document.querySelector(${JSON.stringify(closetItem(outfit))})?.ariaPressed === 'true'`,
      `그림을 받기 전에 ${outfit} 선택 표시`);
    await waitFor(page, `(${readProgress})().then(progress => progress?.wardrobe?.outfit === ${JSON.stringify(outfit)})`,
      `그림을 받기 전에 ${outfit} 저장`);
    await waitForAsset(outfit);
  };

  try {
    await page.send('Network.setBypassServiceWorker', { bypass: true });
    await page.goto(base, 300);
    await page.eval(`(${writeProgress})(${JSON.stringify(fixture)})`);
    await page.send('Network.clearBrowserCache');
    await page.send('Fetch.enable', { patterns: outfits.map(outfit => ({
      urlPattern: `*/outfit-${outfit}-*.webp`, resourceType: 'Image',
    })) });
    await page.send('Page.reload', { ignoreCache: true });
    await tap(page, '.lobby-continue');
    await tap(page, '.chapter-more-button');
    await waitForAsset('puffer');
    await tap(page, CLOSET_ENTRY);
    const empty = await page.eval(`(() => {
      const portrait = document.querySelector(${JSON.stringify(PREVIEW)});
      return portrait?.getBoundingClientRect().height > 0 && !portrait.dataset.outfit &&
        portrait.querySelectorAll('[data-layer]').length === 0;
    })()`);
    assert.ok(empty, '첫 그림 지연 중 옷장 영역이 완성되지 않은 레이어를 그리지 않음');
    await shot('first-pending');
    await release('puffer');
    await check(PREVIEW, 'puffer');

    await pick('hoodie');
    await check(PREVIEW, 'puffer');
    await shot('keeping-previous');
    await pick('cardigan');
    await check(PREVIEW, 'puffer');
    await release('cardigan');
    await check(PREVIEW, 'cardigan');
    await shot('latest-decoded');
    const late = await release('hoodie');
    await page.eval(`(async () => { const image = new Image(); image.src = ${JSON.stringify(late)}; await image.decode(); })()`);
    const currentOutfit = selector => page.eval(`document.querySelector(${JSON.stringify(selector)})?.dataset.outfit`);
    assert.equal(await currentOutfit(PREVIEW), 'cardigan', '마지막 선택 뒤에 도착한 후드 집업이 초상을 바꾸지 않음');

    await pick('suit');
    await tap(page, CLOSET_CLOSE);
    await check(INFO, 'cardigan');
    await shot('info-pending');
    const [{ requestId }] = pending.get('suit').splice(0, 1);
    await page.send('Fetch.failRequest', { requestId, errorReason: 'ConnectionReset' });
    await waitForAsset('suit');
    assert.equal(await currentOutfit(INFO), 'cardigan', '그림 실패 뒤 재시도까지 내 정보에서 직전 차림 유지');
    await release('suit');
    await check(INFO, 'suit');
    await shot('info-retried');
    await tap(page, '.chapter-more-tabs button[id$="-settings-tab"]');
    await tap(page, '.chapter-more-settings .set-lobby');
    await tap(page, '.exit-confirm button', 0, '로비로 나가기');
    await check(LOBBY, 'suit');
    await tap(page, '.lobby-continue');
    await tap(page, '.chapter-more-button');
    await check(INFO, 'suit');
    console.log(`PASS ${width}px ${age}세 초상 요청 지연·실패·재시도와 최신 선택, 즉시 저장·닫기·이어하기`);
  } finally {
    await page.send('Fetch.disable');
    await page.send('Network.setBypassServiceWorker', { bypass: false });
    removeListener();
  }
}

async function playBuild(page, base, width, fixtures, options, items, expected) {
  const covered = new Map(Object.keys(options).map(slot => [slot, new Set()]));
  const risks = options.hair.flatMap(hair => [
    { hair, outfit: 'hoodie', bottom: 'slacks', accessory: 'scarf' },
    { hair, outfit: 'hoodie', bottom: 'light-jeans', accessory: 'beanie' },
    { hair, outfit: 'puffer', bottom: 'jeans', accessory: 'headset' },
  ]);
  const others = [
    { hair: 'black', outfit: 'suit', bottom: 'light-jeans', accessory: 'none' },
    { hair: 'brown', outfit: 'cardigan', bottom: 'chinos', accessory: 'none' },
  ];
  const shot = async (age, look, screen) => {
    if (!WARDROBE_SHOTS || (!risks.includes(look) && age !== fixtures[0].age && look.accessory !== 'yellow-check-scarf')) return;
    const key = lookKey(age, look, screen === 'lobby' ? undefined : 'very-sad').replaceAll('/', '-');
    await sleep(180);
    await page.shot(join(WARDROBE_SHOTS, `${width}-${screen}-${key}.png`));
  };
  const openInfo = () => tap(page, '.chapter-more-button[aria-label="메뉴"]');
  await page.goto(base, 300);
  await page.eval(`(${writeProgress})(null)`);
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(page, "!!document.querySelector('.lobby-start')", `${width}px 새 게임 로비`);
  await checkBuiltLook(page, LOBBY, fixtures[0].age, fixtures[0].wardrobe, undefined, expected);
  if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-lobby-new.png`));
  for (const fixture of fixtures) {
    const { age, wardrobe } = fixture;
    const purchases = age === 67 ? items : [];
    const looks = [...others, ...risks, ...shopLooks(purchases, age)];
    await page.eval(`(${writeProgress})(${JSON.stringify({ ...fixture, ownedWardrobe: purchases.map(item => item.id) })})`);
    await page.send('Page.reload', { ignoreCache: true });
    await checkBuiltLook(page, LOBBY, age, wardrobe, undefined, expected);
    await tap(page, '.lobby-continue');
    await openInfo();
    await checkBuiltLook(page, INFO, age, wardrobe, 'very-sad', expected);
    for (const look of looks) {
      await tap(page, CLOSET_ENTRY);
      for (const [slot, value] of Object.entries(look)) {
        await tap(page, closetSlot(slot));
        await tap(page, closetItem(value));
        await waitFor(page, `(() => {
          const selected = [...document.querySelectorAll('${CLOSET} [data-wardrobe-item][aria-pressed="true"]')];
          return selected.length === 1 && selected[0].dataset.wardrobeItem === '${value}';
        })()`, `옷장 ${slot} ${value}`);
        covered.get(slot).add(value);
      }
      await checkBuiltLook(page, PREVIEW, age, look, 'very-sad', expected);
      await shot(age, look, 'wardrobe');
      await tap(page, `${CLOSET} .character-wardrobe-footer > button`, 0, '닫기');
      await checkBuiltLook(page, INFO, age, look, 'very-sad', expected);
      await shot(age, look, 'info');
      await tap(page, '.chapter-more-tabs button[id$="-settings-tab"]');
      await tap(page, '.chapter-more-settings .set-lobby');
      await tap(page, '.exit-confirm button', 0, '로비로 나가기');
      await checkBuiltLook(page, LOBBY, age, look, undefined, expected);
      await shot(age, look, 'lobby');
      if (look !== looks.at(-1)) {
        await tap(page, '.lobby-continue');
        await openInfo();
      } else {
        await page.send('Page.reload', { ignoreCache: true });
        await checkBuiltLook(page, LOBBY, age, look, undefined, expected);
      }
    }
    console.log(`PASS ${width}px ${age}세 옷장 선택·착용·저장 로비 ${looks.length}차림`);
  }
  for (const [slot, values] of Object.entries(options)) {
    assert.deepEqual([...covered.get(slot)].sort(),
      [...values, ...items.filter(item => item.slot === slot).map(item => item.id)].sort(), `${width}px ${slot} 전체 항목 실제 선택`);
  }
}

function abortNextPurchase() {
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value, key) {
    const request = original.apply(this, arguments);
    if (key === 'current' && value.ownedWardrobe?.includes('sage-sweatshirt')) {
      IDBObjectStore.prototype.put = original;
      request.addEventListener('success', () => this.transaction.abort());
    }
    return request;
  };
}

async function openInfoFixture(page, fixture) {
  await page.eval(`(${writeProgress})(${JSON.stringify(fixture)})`);
  await page.send('Page.reload', { ignoreCache: true });
  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
}

function focusOn(page, selector, label) {
  return waitFor(page, `document.activeElement.matches(${JSON.stringify(selector)})`, label);
}

function shopHeading(page, label) {
  return waitFor(page, `document.querySelector('${SHOP_TITLE}')?.textContent === ${JSON.stringify(label)}`, label);
}

async function checkShopResultActions(page, dismissLabel) {
  assert.deepEqual(await page.eval(`[...document.querySelectorAll('${SHOP_ACTION}')].map(button =>
    [button.textContent.trim(), button.classList.contains('main')])`), [[dismissLabel, false], ['내 모습', true]]);
  assert.equal(await page.eval(`!!document.querySelector('${SHOP} .wardrobe-shop-confirm > p')`), false,
    '구매 완료와 보유한 의상에 옷장 안내가 중복되지 않음');
}

function purchaseRecord(progress) {
  return {
    cash: progress.account.cash,
    owned: progress.ownedWardrobe ?? [],
    wardrobe: progress.wardrobe,
    ledger: progress.account.ledger.filter(entry => entry.kind === 'wardrobePurchase')
      .map(entry => [entry.wardrobeItem, entry.amount]),
  };
}

async function checkTouchSizes(page, selector, expectedCount) {
  const bounds = await page.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})]
    .map(element => { const rect = element.getBoundingClientRect(); return [rect.width, rect.height]; })`);
  if (expectedCount !== undefined) assert.equal(bounds.length, expectedCount, selector);
  assert.ok(bounds.length && bounds.every(([width, height]) => width >= 43.99 && height >= 43.99),
    `${selector} 실제 터치 영역 ${JSON.stringify(bounds)}`);
}

async function checkShopCardGeometry(page) {
  const geometry = await page.eval(`(() => {
    const list = document.querySelector('${CATALOG}');
    const cards = [...list.querySelectorAll('.wardrobe-shop-item')].map(item => {
      const { left, width, height } = item.getBoundingClientRect();
      return { left, width, height };
    });
    return { cards, width: list.clientWidth, content: list.scrollWidth };
  })()`);
  const [reference] = geometry.cards;
  const columns = new Set(geometry.cards.map(card => card.left));
  assert.ok(geometry.content <= geometry.width && columns.size === 2 && geometry.cards.every(card =>
    Math.abs(card.width - reference.width) < 0.5 && Math.abs(card.height - reference.height) < 0.5),
  `보유 여부가 섞인 상품의 2열 정렬과 가로 넘침 ${JSON.stringify(geometry)}`);
}

async function decodeCards(cards, idKey) {
  return Promise.all([...document.querySelectorAll(cards)].map(async card => {
    const img = card.querySelector('img.wardrobe-item-image');
    if (img) await img.decode();
    return {
      id: card.dataset[idKey],
      art: img && {
        file: new URL(img.currentSrc).pathname.split('/').at(-1),
        width: img.naturalWidth,
        height: img.naturalHeight,
      },
    };
  }));
}

function checkArt({ id, art }) {
  assert.ok(art && art.width > 0 && art.height > 0, `${id} 원화 디코딩`);
  assert.match(art.file, new RegExp(`^${id}(?:-[\\w-]+)?\\.webp$`), `${id} 원화 연결`);
}

async function checkClosetCatalog(page, options, items, equipped) {
  let artCount = 0;
  for (const [slot, basic] of Object.entries(options)) {
    await tap(page, closetSlot(slot));
    assert.equal(await page.eval(`document.querySelector('${closetSlot(slot)}').ariaSelected`), 'true');
    const cards = await page.eval(`(${decodeCards})('${CLOSET} [data-wardrobe-item]', 'wardrobeItem')`);
    const expected = [...basic, ...items.filter(item => item.slot === slot).map(item => item.id)];
    assert.deepEqual(cards.map(card => card.id).sort(), expected.sort(), `${slot} 보유품 목록`);
    await checkTouchSizes(page, `${CLOSET} [data-wardrobe-item]`, expected.length);
    for (const card of cards) {
      if (['black', 'brown', 'none'].includes(card.id)) {
        assert.equal(card.art, null, `${card.id} 그림 자리`);
      } else {
        checkArt(card);
        artCount++;
      }
    }
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('${CLOSET} [data-wardrobe-item][aria-pressed="true"]')]
      .map(button => button.dataset.wardrobeItem)`), [equipped[slot]]);
  }
  assert.equal(artCount, 23);
}

async function checkPurchaseFailures(page, base, width, fixture) {
  const item = shopItem('sage-sweatshirt');
  const read = () => page.eval(`(${readProgress})()`);
  const openShop = async save => {
    await openInfoFixture(page, save);
    await checkTouchSizes(page, SHOP_ENTRY, 1);
    await tap(page, SHOP_ENTRY);
    await tap(page, '.wardrobe-shop-filters button', 0, '하의');
    assert.equal(await page.eval(`document.querySelector('${CATALOG} .wardrobe-shop-empty')?.textContent`), '판매 중인 하의 없음');
    if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-shop-empty-bottom.png`));
    await tap(page, '.wardrobe-shop-filters button', 0, '전체');
    await checkTouchSizes(page, item, 1);
    await tap(page, item);
    await shopHeading(page, '구매할까요?');
    await checkTouchSizes(page, BUY, 1);
  };
  await page.goto(base, 250);
  await openShop({ ...fixture, account: { ...fixture.account, cash: 24_999 } });
  const insufficient = purchaseRecord(await read());
  await waitFor(page, `document.querySelector('${BUY}')?.disabled &&
    document.querySelector('.wardrobe-shop-confirm')?.innerText.includes('보유 현금이 부족해요')`,
  '현금 부족일 때 확인을 막고 이유 표시');
  await tap(page, SHOP_ACTION, 0, '취소');
  await focusOn(page, item, '잔액이 부족해 취소하면 원래 상품에 초점');
  assert.deepEqual(purchaseRecord(await read()), insufficient, '취소 뒤 잔액·보유·착용·장부 그대로');

  await openShop(fixture);
  const previous = purchaseRecord(await read());
  for (const selector of [
    `${SHOP} [aria-label="구매 확인 닫기"]`, `${SHOP_ACTION}:first-child`, BUY, `${SHOP} [aria-label="구매 확인 닫기"]`,
  ]) {
    for (const type of ['keyDown', 'keyUp']) {
      await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    }
    assert.ok(await page.eval(`document.activeElement.matches(${JSON.stringify(selector)})`), `구매 확인 키보드 이동 ${selector}`);
  }
  await page.eval(`(${abortNextPurchase})()`);
  await tap(page, BUY);
  await waitFor(page, "document.querySelector('.chapter-save-status [role=alert]')?.textContent.includes('기록을 저장하거나 읽을 수 없어요')",
    '구매 저장 실패가 실제 기록 복구 화면에 표시됨');
  assert.deepEqual(purchaseRecord(await read()), previous, '실패한 구매가 잔액·보유·착용·장부를 바꾸지 않음');
  await tap(page, '.chapter-save-status button', 0, '기록 다시 불러오기');
  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
  await tap(page, CLOSET_ENTRY);
  assert.equal(await page.eval(`!!document.querySelector('${closetItem('sage-sweatshirt')}')`), false);
  await tap(page, CLOSET_CLOSE);
  await tap(page, SHOP_ENTRY);
  await tap(page, item);
  await shopHeading(page, '구매할까요?');
  assert.deepEqual(await page.eval("[...document.querySelectorAll('.wardrobe-shop-confirm dd')].map(value => value.textContent)"),
    ['25,000원', (previous.cash - 25_000).toLocaleString('ko-KR') + '원'], '실패 전에 계산한 현금 유지');
  await tap(page, BUY);
  await shopHeading(page, '구매 완료');
  await tap(page, SHOP_ACTION, 0, '계속 둘러보기');
  await focusOn(page, item, '다시 구매한 상품으로 복귀');
  assert.equal(await page.eval(`document.querySelector('${item}').dataset.owned`), 'true');
  assert.deepEqual(purchaseRecord(await read()), {
    ...previous, cash: previous.cash - 25_000, owned: ['sage-sweatshirt'], ledger: [['sage-sweatshirt', -25_000]],
  });
  await checkShopCardGeometry(page);
  if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-shop-recovered.png`));
  console.log(`PASS ${width}px 현금 부족·취소와 구매 저장 실패·롤백·기록을 다시 불러온 뒤 성공`);
}

async function swipeTops(page, width, expectedTops) {
  await tap(page, CLOSET_ENTRY, 0, '내 모습');
  await focusOn(page, CLOSET_CLOSE, '내 모습 열면 닫기에 초점');
  await tap(page, closetSlot('outfit'));
  const read = () => page.eval(`(${readProgress})()`);
  const before = await read();
  const layout = () => wardrobeLayout(page, CLOSET_GRID);
  const initial = await layout();
  checkInitialWardrobeGrid(initial, 11);
  assert.deepEqual(initial.cards.map(card => card.id), expectedTops, '기본과 보유 상품을 합친 상의 11벌');
  assert.equal(initial.cards.find(card => card.selected)?.id, before.wardrobe.outfit);
  assert.equal(initial.cards.filter(card => card.selected).length, 1);
  const last = initial.cards.at(-1).id;
  const shot = async suffix => {
    if (!WARDROBE_SHOTS) return;
    await sleep(250);
    await page.shot(join(WARDROBE_SHOTS, `${width}-tops-${suffix}.png`));
  };
  await page.eval(`(${decodeCards})('${CLOSET} [data-wardrobe-item]', 'wardrobeItem')`);
  await waitForLook(page, PREVIEW, before.wardrobe);
  await shot('start');
  let current = initial;
  const lastReachable = state => state.cards.at(-1).bottom <= state.viewport.bottom + 1;
  for (let gesture = 0; gesture < 10 && !lastReachable(current); gesture++) {
    const { viewport, cards } = current;
    const card = cards.findLast(({ id, top, bottom }) => id !== before.wardrobe.outfit &&
      Math.min(bottom, viewport.bottom) - Math.max(top, viewport.top) >= 20);
    assert.ok(card, '스와이프가 착용하지 않은 카드 안에서 시작');
    const x = Math.round(card.left + card.width / 2);
    const y = Math.round(Math.min(card.bottom, viewport.bottom) - 10);
    assert.ok(await page.eval(`document.elementFromPoint(${x}, ${y})?.closest('[data-wardrobe-item]')?.dataset.wardrobeItem === '${card.id}'`),
      '실제 접촉 위치가 카드 위에 있음');
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    const distance = Math.round(y - viewport.top - 12);
    for (let step = 1; step <= 12; step++) {
      await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - Math.round(step * distance / 12) }] });
      await sleep(16);
    }
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(350);
    const scrolled = await layout();
    assert.ok(scrolled.scroll.top > current.scroll.top, '카드에서 시작한 세로 스와이프로 스크롤');
    assert.equal(scrolled.scroll.left, 0, '목록이 가로로 밀리지 않음');
    assert.deepEqual(scrolled.fixed, initial.fixed, '스와이프 동안 전신·탭·닫기 좌표 유지');
    assert.deepEqual(scrolled.viewport, initial.viewport, '스크롤 영역이 화면 안에서 이동하지 않음');
    assert.deepEqual(scrolled.cards.filter(item => item.selected).map(item => item.id), [before.wardrobe.outfit],
      '카드에서 시작한 세로 스와이프로 착용 변경 없음');
    current = scrolled;
  }
  assert.ok(lastReachable(current), '목록 끝의 상의까지 스와이프로 도달');
  const afterSwipe = await read();
  assert.equal(afterSwipe.revision, before.revision, '스와이프 도중 착용 기록을 저장하지 않음');
  assert.deepEqual(purchaseRecord(afterSwipe), purchaseRecord(before));
  await shot('end');

  await tap(page, closetItem(last));
  const equipped = { ...before.wardrobe, outfit: last };
  await waitFor(page, `(${readProgress})().then(progress => progress?.wardrobe?.outfit === '${last}')`, '마지막 카드는 탭하면 착용 저장');
  await waitForLook(page, PREVIEW, equipped);
  await shot('selected');
  await tap(page, CLOSET_CLOSE, 0, '닫기');
  await focusOn(page, CLOSET_ENTRY, '닫은 뒤 내 정보의 내 모습 버튼 초점 복귀');
  await waitForLook(page, INFO, equipped);
  await page.send('Page.reload', { ignoreCache: true });
  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
  await waitForLook(page, INFO, equipped);
  console.log(`PASS ${width}px 상의 11벌 두 열 세로 스와이프·전신과 닫기 고정·착용 저장·새로고침`);
}

async function mouseTops(page, width) {
  await tap(page, CLOSET_ENTRY, 0, '내 모습');
  await focusOn(page, CLOSET_CLOSE, '내 모습 열면 닫기에 초점');
  const layout = () => wardrobeLayout(page, CLOSET_GRID);
  const read = () => page.eval(`(${readProgress})()`);
  const mouse = (type, x, y, extra) => page.send('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const press = (x, y) => mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
  const release = (x, y) => mouse('mouseReleased', x, y, { button: 'left', buttons: 0, clickCount: 1 });
  const wheel = (x, y, deltaY) => mouse('mouseWheel', x, y, { deltaX: 0, deltaY });
  const hitCard = (x, y, id) => page.eval(`document.elementFromPoint(${x}, ${y})?.closest('[data-wardrobe-item]')?.dataset.wardrobeItem === '${id}'`);
  const list = `${CLOSET_GRID} .character-wardrobe-items`;
  const scrollTop = `document.querySelector('${list}').scrollTop`;
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  try {
    const opened = await layout();
    const wheelX = Math.round((opened.viewport.left + opened.viewport.right) / 2);
    const wheelY = Math.round((opened.viewport.top + opened.viewport.bottom) / 2);
    await wheel(wheelX, wheelY, -Math.ceil(opened.scroll.maximum));
    await waitFor(page, `${scrollTop} <= 1`, '마우스 휠로 상의 목록 처음에 도달');
    const initial = await layout();
    checkInitialWardrobeGrid(initial, 11);
    const before = await read();
    const start = initial.cards[3];
    assert.ok(!start.selected, '착용하지 않은 카드 위에서 마우스 드래그 시작');
    const x = Math.round((start.left + start.right) / 2);
    const y = Math.round(start.bottom - 15);
    const row = initial.cards[2].top - initial.cards[0].top;
    const distance = Math.ceil(row) + 12;
    assert.ok(await hitCard(x, y, start.id), '드래그 시작 위치가 실제 카드 위에 있음');
    await press(x, y);
    for (let step = 1; step <= 10; step++) {
      await mouse('mouseMoved', x, y - Math.round(distance * step / 10), { buttons: 1 });
    }
    const held = await layout();
    await release(x, y - distance);
    const dragged = await layout();
    for (const state of [held, dragged]) {
      const moved = initial.cards[0].top - state.cards[0].top;
      assert.ok(moved >= row - 1, `마우스 드래그가 한 행 이상 이동: ${moved}px / 한 행 ${row}px`);
      assert.deepEqual(state.fixed, initial.fixed, '마우스 드래그 중과 직후 전신·탭·닫기 좌표 유지');
      assert.deepEqual(state.viewport, initial.viewport, '마우스 드래그 중 목록 영역 고정');
      assert.equal(state.scroll.left, 0, '세로 마우스 드래그로 가로 이동 없음');
      assert.deepEqual(state.cards.filter(card => card.selected).map(card => card.id), [before.wardrobe.outfit],
        '마우스를 끌어 놓아도 착용 변경 없음');
    }
    const afterDrag = await read();
    assert.equal(afterDrag.revision, before.revision, '마우스를 끌어 놓아도 착용 기록을 저장하지 않음');
    assert.deepEqual(purchaseRecord(afterDrag), purchaseRecord(before));

    const card = dragged.cards.find(candidate => !candidate.selected && candidate.top >= dragged.viewport.top - 1 &&
      candidate.bottom <= dragged.viewport.bottom + 1);
    assert.ok(card, '드래그 직후 전체가 보이는 미착용 카드');
    const clickX = Math.round((card.left + card.right) / 2);
    const clickY = Math.round((card.top + card.bottom) / 2);
    assert.ok(await hitCard(clickX, clickY, card.id), '드래그 직후 정상 마우스 클릭 위치');
    await press(clickX, clickY);
    await release(clickX, clickY);
    await waitFor(page, `(${readProgress})().then(progress => progress?.wardrobe?.outfit === '${card.id}')`,
      '드래그 직후 정상 마우스 클릭으로 착용 저장');
    await waitForLook(page, PREVIEW, { ...before.wardrobe, outfit: card.id });
    const beforeWheel = await layout();
    await wheel(wheelX, wheelY, 130);
    await waitFor(page, `${scrollTop} > ${beforeWheel.scroll.top + 1}`, '마우스 휠로 목록 아래로 이동');
    const wheeled = await layout();
    assert.deepEqual(wheeled.fixed, initial.fixed, '휠 이동 중 전신·탭·닫기 좌표 유지');
    assert.deepEqual(wheeled.cards.filter(item => item.selected).map(item => item.id), [card.id], '휠로 착용 변경 없음');
    assert.deepEqual((await read()).wardrobe, { ...before.wardrobe, outfit: card.id });
    if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-tops-mouse-wheel.png`));
  } finally {
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  }
  await tap(page, CLOSET_CLOSE, 0, '닫기');
  await focusOn(page, CLOSET_ENTRY, '마우스 검사 뒤 닫으면 내 모습 버튼 초점 복귀');
  console.log(`PASS ${width}px 상의 11벌 마우스 드래그 한 행 이동·오선택 없음·직후 클릭 착용·휠 이동`);
}

async function waitForLook(page, selector, look) {
  const attributes = Object.entries(look).map(([slot, id]) => `[data-${slot}="${id}"]`).join('');
  await waitFor(page, `!!document.querySelector(${JSON.stringify(selector + attributes)})`, '저장한 외형 미리보기');
  await page.eval(`(${inspectRendered})(${JSON.stringify(selector)}, null, false)`);
}

async function checkLegacyLook(page, base, width, fixture) {
  const wardrobe = { outfit: 'suit', accessory: 'scarf' };
  const restored = { ...wardrobe, hair: 'black', bottom: 'slacks' };
  await page.goto(base, 250);
  await openInfoFixture(page, { ...fixture, wardrobe });
  await waitForLook(page, INFO, restored);
  await tap(page, CLOSET_ENTRY);
  await waitForLook(page, PREVIEW, restored);
  await tap(page, closetSlot('bottom'));
  assert.equal(await page.eval(`document.querySelector('${closetItem('slacks')}').ariaPressed`), 'true');
  await tap(page, closetItem('light-jeans'));
  await waitFor(page, `(${readProgress})().then(({ wardrobe }) => Object.entries(${JSON.stringify({ ...restored, bottom: 'light-jeans' })})
    .every(([slot, id]) => wardrobe[slot] === id))`, '옛 차림도 다른 부위 그대로 두고 바꾼 하의 저장');
  await tap(page, CLOSET_CLOSE);
  await focusOn(page, CLOSET_ENTRY, '구형 저장에서 내 모습 닫으면 초점 복귀');
  console.log(`PASS ${width}px 구형 두 부위 저장 복원, 하의만 교체·저장`);
}

async function checkLongShop(page, base, width, fixture, options, items) {
  const id = 'yellow-check-scarf';
  const last = shopItem(id);
  const filters = '.wardrobe-shop-filters button';
  const owned = items.map(item => item.id).filter(item => item !== id);
  const shot = name => WARDROBE_SHOTS && page.shot(join(WARDROBE_SHOTS, `${width}-${name}.png`));
  const currentProgress = () => page.eval(`(${readProgress})()`);
  const scrollTop = () => page.eval(`document.querySelector('${CATALOG}').scrollTop`);
  const selectedFilter = () => page.eval(`document.querySelector('${filters}[aria-pressed="true"]')?.textContent.trim()`);
  await page.goto(base, 250);
  await openInfoFixture(page, { ...fixture, ownedWardrobe: owned });
  assert.deepEqual(await page.eval(`(() => {
    const wardrobe = document.querySelector('${CLOSET_ENTRY}');
    const shop = document.querySelector('${SHOP_ENTRY}');
    return [wardrobe.parentElement === shop.parentElement, wardrobe.textContent.trim(), shop.textContent.trim()];
  })()`), [true, '내 모습', '상점']);
  await checkTouchSizes(page, `${CLOSET_ENTRY}, ${SHOP_ENTRY}`, 2);
  await checkLayout(page, '내 정보의 옷장과 상점', {
    root: '.chapter-more[aria-label="메뉴"]', touch: ['.character-info-wardrobe', '.wardrobe-shop-entry'],
  });
  await shot('shop-entry');
  await swipeTops(page, width, [...options.outfit, ...items.filter(item => item.slot === 'outfit').map(item => item.id)]);
  await mouseTops(page, width);

  await tap(page, SHOP_ENTRY);
  await focusOn(page, SHOP_CLOSE, '상점 열기 초점');
  await checkTouchSizes(page, filters, 4);
  await checkTouchSizes(page, `${CATALOG} .wardrobe-shop-item`, 12);
  await checkTouchSizes(page, SHOP_CLOSE, 1);
  await checkLayout(page, '상점', {
    root: SHOP, touch: [filters, '[aria-label="상점 닫기"]'], scroll: ['.wardrobe-shop-catalog'],
  });
  await checkShopCardGeometry(page);
  const shopCards = await page.eval(`(${decodeCards})('${CATALOG} .wardrobe-shop-item', 'item')`);
  assert.deepEqual(shopCards.map(card => card.id), items.map(item => item.id));
  shopCards.forEach(checkArt);
  await shot('shop-catalog');

  for (const [label, slot] of [['상의', 'outfit'], ['하의', 'bottom'], ['액세서리', 'accessory']]) {
    await tap(page, filters, 0, label);
    assert.equal(await selectedFilter(), label);
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('${CATALOG} .wardrobe-shop-item')].map(card => card.dataset.item)`),
      items.filter(item => item.slot === slot).map(item => item.id));
  }
  await tap(page, last);
  await shopHeading(page, '구매할까요?');
  await tap(page, `${SHOP} [aria-label="구매 확인 닫기"]`);
  await focusOn(page, last, '구매 확인의 X 뒤 필터된 상품에 복귀');
  assert.equal(await selectedFilter(), '액세서리');

  await tap(page, filters, 0, '전체');
  await page.eval(`document.querySelector('${last}').scrollIntoView({ block: 'nearest' })`);
  const scrolled = await scrollTop();
  assert.ok(scrolled > 0, '67세 전체 상품 목록을 스크롤');
  const before = purchaseRecord(await currentProgress());
  await tap(page, last);
  await shopHeading(page, '구매할까요?');
  const confirmation = await page.eval(`(async () => {
    const image = document.querySelector('.wardrobe-shop-confirm img.wardrobe-item-image');
    await image.decode();
    return [image.naturalWidth, document.querySelector('.wardrobe-shop-confirm').textContent];
  })()`);
  assert.ok(confirmation[0] > 0 && confirmation[1].includes('노란 체크 머플러'));
  await checkTouchSizes(page, `${SHOP_ACTION}, ${SHOP} [aria-label="구매 확인 닫기"]`, 3);
  await shot('shop-last-confirm');
  await tap(page, SHOP_ACTION, 0, '취소');
  await focusOn(page, last, '취소 뒤 긴 목록에서 원래 상품에 초점');
  assert.equal(await scrollTop(), scrolled);
  assert.deepEqual(purchaseRecord(await currentProgress()), before);

  await tap(page, last);
  await tap(page, BUY);
  await shopHeading(page, '구매 완료');
  await checkTouchSizes(page, `${SHOP_ACTION}, ${SHOP} [aria-label="구매 완료 닫기"]`, 3);
  await checkShopResultActions(page, '계속 둘러보기');
  await shot('shop-last-done');
  const after = { ...before, cash: before.cash - 24_000, owned: [...owned, id], ledger: [[id, -24_000]] };
  assert.deepEqual(purchaseRecord(await currentProgress()), after, '상품과 지출은 즉시 저장되고 착용은 유지');
  await tap(page, SHOP_ACTION, 0, '내 모습');
  const closetCard = closetItem(id);
  await focusOn(page, closetCard, '구매 직후 옷장의 해당 상품에 초점');
  assert.equal(await page.eval(`document.querySelector('${closetSlot('accessory')}').ariaSelected`), 'true');
  assert.equal(await page.eval(`document.querySelector('${closetCard}').ariaPressed`), 'false');
  await waitFor(page, `document.querySelector('${PREVIEW}')?.dataset.accessory === '${before.wardrobe.accessory}'`, '자동 착용 없이 옷장에 도착');
  assert.deepEqual(await page.eval(`[...document.querySelectorAll('${CLOSET} .character-wardrobe :is(h1, h2, p)')]
    .map(element => element.textContent.trim())`), ['내 모습'], '구매 상품으로 들어오면 중복 설명 없이 같은 화면 표시');
  await shot('shop-last-in-closet');

  await tap(page, closetCard);
  await waitFor(page, `(${readProgress})().then(progress => progress.wardrobe.accessory === '${id}')`, '선택한 머플러 착용 저장');
  await waitFor(page, `document.querySelector('${PREVIEW}')?.dataset.accessory === '${id}'`, '머플러 착용 미리보기');
  await page.eval('history.back()');
  await focusOn(page, SHOP_ENTRY, '옷장에서 뒤로 가면 내 정보의 상점으로 복귀');
  await waitFor(page, `document.querySelector('${INFO}')?.dataset.accessory === '${id}'`, '내 정보 착용 반영');

  await tap(page, SHOP_ENTRY);
  await page.eval(`document.querySelector('${last}').scrollIntoView({ block: 'nearest' })`);
  assert.equal(await page.eval(`document.querySelector('${last}').dataset.owned`), 'true');
  await checkShopCardGeometry(page);
  await shot('shop-last-owned');
  await tap(page, last);
  await shopHeading(page, '보유한 의상');
  await checkShopResultActions(page, '닫기');
  await shot('shop-last-owned-detail');
  await tap(page, SHOP_ACTION, 0, '내 모습');
  await focusOn(page, closetCard, '상점의 보유한 의상에서도 같은 카드로 이동');
  assert.equal(await page.eval(`document.querySelector('${closetCard}').ariaPressed`), 'true');
  await checkClosetCatalog(page, options, items, { ...before.wardrobe, accessory: id });
  await tap(page, CLOSET_CLOSE);
  await focusOn(page, SHOP_ENTRY, '보유 의상의 내 모습 닫기 뒤 내 정보에 복귀');
  assert.deepEqual(purchaseRecord(await currentProgress()), { ...after, wardrobe: { ...before.wardrobe, accessory: id } });
  await tap(page, SHOP_ENTRY);
  await tap(page, SHOP_CLOSE);
  await focusOn(page, SHOP_ENTRY, '상점 X 뒤 내 정보에서 상점에 초점');
  console.log(`PASS ${width}px C안 진입·상품 12개와 필터·취소·구매 완료·초점·명시적 착용·보유 그림 23장`);
}

async function freePort() {
  const probe = createPortProbe();
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));
  return port;
}

let source;
let built;
let browser;
try {
  if (WARDROBE_SHOTS) await mkdir(WARDROBE_SHOTS, { recursive: true });
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0, ws: false, watch: null },
    plugins: [sourceHarness()],
  });
  await source.listen();
  if (!BASE) {
    built = await preview({
      mode: 'chapters', logLevel: 'error', build: { outDir: WARDROBE_BUILD },
      preview: { host: '127.0.0.1', port: 0 },
    });
  }
  browser = await launch({ port: await freePort() });
  const sourceURL = new URL(SOURCE_PAGE, source.resolvedUrls.local[0]).href;
  await browser.goto(sourceURL, 300);
  await waitFor(browser, '!!window.wardrobeCheck', '옷장 검수 화면 초기화');
  const { ages, options, items } = await browser.eval('({ ages: wardrobeCheck.ages, options: wardrobeCheck.options, items: wardrobeCheck.items })');
  assert.deepEqual(ages, [29, 35, 45, 55, 67]);
  const fixtures = await browser.eval(`(${buildFixtures})(${NOW})`);
  const expected = shopOnly ? undefined : await runMatrix(browser, ages, options, items);
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${NOW}` });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  for (const [width, height] of VIEWPORTS) {
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    const base = BASE ?? built.resolvedUrls.local[0];
    if (width !== 360) await checkPurchaseFailures(browser, base, width, fixtures[1]);
    await checkLegacyLook(browser, base, width, fixtures[0]);
    await checkLongShop(browser, base, width, fixtures.at(-1), options, items);
    if (expected && width !== 360) {
      await checkSlowPortrait(browser, base, width, fixtures[2], expected);
      await playBuild(browser, base, width, fixtures, options, items, expected);
    }
  }
  assert.deepEqual(browser.logs.filter(line => line.startsWith('EXCEPTION:')), []);
} catch (error) {
  if (WARDROBE_SHOTS && browser) await browser.shot(join(WARDROBE_SHOTS, 'failure.png')).catch(() => {});
  throw error;
} finally {
  browser?.close();
  await built?.close();
  await source?.close();
}
