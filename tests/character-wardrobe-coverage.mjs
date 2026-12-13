// npm run build:chapters && node tests/character-wardrobe-coverage.mjs
// WARDROBE_SHOTS로 화면 저장 경로, WARDROBE_BUILD나 BASE로 빌드 위치를 지정한다.
// WARDROBE_SHOP_ONLY=1은 두 화면 크기에서 상점과 구매 복구만 재검사한다.
import assert from 'node:assert/strict';
import { createServer as createPortProbe } from 'node:net';
import { join } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const { BASE, WARDROBE_SHOTS, WARDROBE_BUILD = 'out/chapters' } = process.env;
const shopOnly = process.env.WARDROBE_SHOP_ONLY === '1';
const SOURCE_PAGE = '/__wardrobe_check.html';
const LOBBY = '.lobby-wardrobe';
const INFO = '.character-info-portrait .character-portrait';
const CLOSET = '.chapter-more[aria-label="옷장"]';
const SHOP = '.chapter-more[aria-label="옷장 상점"]';
const PREVIEW = `${CLOSET} .character-portrait`;
const VIEWPORTS = [[320, 568], [390, 844]];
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

function savedOutfit() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction('progress');
      const read = transaction.objectStore('progress').get('current');
      transaction.oncomplete = () => { db.close(); resolve(read.result?.wardrobe.outfit); };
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
    const index = outfits.indexOf(outfit);
    const buttons = `${CLOSET} [data-slot="outfit"] button`;
    await tap(page, buttons, index);
    await waitFor(page, `document.querySelectorAll(${JSON.stringify(buttons)})[${index}]?.ariaPressed === 'true'`,
      `그림을 받기 전에 ${outfit} 선택 표시`);
    await waitFor(page, `(${savedOutfit})().then(outfit => outfit === ${JSON.stringify(outfit)})`,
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
    await tap(page, '.character-info-wardrobe');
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
    await tap(page, `${CLOSET} [aria-label="옷장 닫기"]`);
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
    const wardrobeOptions = slot => [...options[slot], ...purchases.filter(item => item.slot === slot).map(item => item.id)];
    const looks = [...others, ...risks, ...shopLooks(purchases, age)];
    await page.eval(`(${writeProgress})(${JSON.stringify({ ...fixture, ownedWardrobe: purchases.map(item => item.id) })})`);
    await page.send('Page.reload', { ignoreCache: true });
    await checkBuiltLook(page, LOBBY, age, wardrobe, undefined, expected);
    await tap(page, '.lobby-continue');
    await openInfo();
    await checkBuiltLook(page, INFO, age, wardrobe, 'very-sad', expected);
    for (const look of looks) {
      await tap(page, '.character-info-wardrobe');
      for (const [slot, value] of Object.entries(look)) {
        const buttons = `${CLOSET} [data-slot="${slot}"] button`;
        const nth = wardrobeOptions(slot).indexOf(value);
        assert.ok(nth >= 0);
        await tap(page, buttons, nth);
        await waitFor(page, `(() => {
          const items = [...document.querySelectorAll(${JSON.stringify(buttons)})];
          const selected = items.filter(button => button.ariaPressed === 'true');
          return selected.length === 1 && selected[0] === items[${nth}];
        })()`, `옷장 ${slot} ${value}`);
        covered.get(slot).add(value);
      }
      await checkBuiltLook(page, PREVIEW, age, look, 'very-sad', expected);
      await shot(age, look, 'wardrobe');
      await tap(page, `${CLOSET} .character-wardrobe > button`, 0, '닫기');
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

async function openShopFixture(page, fixture) {
  await page.eval(`(${writeProgress})(${JSON.stringify(fixture)})`);
  await page.send('Page.reload', { ignoreCache: true });
  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
  await tap(page, '.character-info-wardrobe');
}

async function checkShopRowGeometry(page) {
  const geometry = await page.eval(`(() => {
    const list = document.querySelector('.wardrobe-shop-catalog');
    const rows = [...list.querySelectorAll('.wardrobe-shop-item')].map(item => {
      const { left, right, height } = item.getBoundingClientRect();
      return [left, right, height];
    });
    return { rows, horizontalOverflow: list.scrollWidth > list.clientWidth };
  })()`);
  const [reference, ...others] = geometry.rows;
  assert.ok(!geometry.horizontalOverflow && others.every(row =>
    row.every((value, index) => Math.abs(value - reference[index]) < 0.5)),
  `보유 여부에 관계없이 상품 줄의 너비와 높이가 같음 ${JSON.stringify(geometry)}`);
}

async function checkPurchaseFailures(page, base, width, fixture) {
  const item = `${SHOP} button[data-item="sage-sweatshirt"]`;
  const buy = '.wardrobe-shop-actions .main';
  const checkTouchSize = async selector => {
    const [width, height] = await page.eval(`(() => {
      const bounds = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return [bounds.width, bounds.height];
    })()`);
    assert.ok(width >= 43.99 && height >= 43.99, `${selector} 실제 터치 영역 ${width}×${height}px`);
  };
  const openShop = async (save) => {
    await openShopFixture(page, save);
    await checkTouchSize('.wardrobe-shop-entry');
    await tap(page, '.wardrobe-shop-entry');
    await checkTouchSize(item);
    await tap(page, item);
    await checkTouchSize(buy);
  };
  await page.goto(base, 250);
  await openShop({ ...fixture, account: { ...fixture.account, cash: 24_999 } });
  await waitFor(page, `document.querySelector('${buy}')?.disabled && document.querySelector('.wardrobe-shop-confirm')?.innerText.includes('보유 현금이 부족해요')`,
    '현금 부족일 때 확인을 막고 이유 표시');
  await tap(page, '.wardrobe-shop-actions button', 0, '취소');
  await waitFor(page, `document.activeElement.matches('${item}')`, '잔액이 부족해 취소하면 원래 상품에 초점');
  await openShop(fixture);
  for (const selector of [
    `${SHOP} [aria-label="구매 확인 닫기"]`, '.wardrobe-shop-actions button:first-child', buy, `${SHOP} [aria-label="구매 확인 닫기"]`,
  ]) {
    for (const type of ['keyDown', 'keyUp']) {
      await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    }
    assert.ok(await page.eval(`document.activeElement.matches(${JSON.stringify(selector)})`), `구매 확인 키보드 이동 ${selector}`);
  }
  await page.eval(`(${abortNextPurchase})()`);
  await tap(page, buy);
  await waitFor(page, "document.querySelector('.chapter-save-status [role=alert]')?.textContent.includes('기록을 저장하거나 읽을 수 없어요')",
    '구매 저장 실패가 실제 기록 복구 화면에 표시됨');
  await tap(page, '.chapter-save-status button', 0, '기록 다시 불러오기');
  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
  await tap(page, '.character-info-wardrobe');
  assert.equal(await page.eval("document.querySelector('[data-slot=outfit]').innerText.includes('세이지 맨투맨')"), false);
  await tap(page, '.wardrobe-shop-entry');
  await tap(page, item);
  await waitFor(page, `document.querySelector('.wardrobe-shop-confirm dd:last-child')?.textContent`, '재구매 확인');
  assert.equal(await page.eval("document.querySelector('.wardrobe-shop-confirm dd:last-child').textContent"), '25,000원');
  assert.equal(await page.eval("document.querySelector('.wardrobe-shop-confirm dl > div:last-child dd').textContent"),
    (fixture.account.cash - 25_000).toLocaleString('ko-KR') + '원', '실패 전에 계산한 현금 유지');
  await tap(page, buy);
  await waitFor(page, `document.querySelector('${SHOP} div[data-item="sage-sweatshirt"]')?.textContent.includes('보유')`,
    '기록을 불러온 뒤 같은 상품 구매 성공');
  await checkShopRowGeometry(page);
  if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-shop-recovered.png`));
  console.log(`PASS ${width}px 현금 부족·취소와 구매 저장 실패·롤백·기록을 다시 불러온 뒤 성공`);
}

async function checkLongShop(page, base, width, fixture) {
  const lastRow = '[data-item="yellow-check-scarf"]';
  await page.goto(base, 250);
  await openShopFixture(page, { ...fixture, ownedWardrobe: ['sage-sweatshirt', 'brick-bucket-hat', 'blue-gray-joggers'] });
  await tap(page, '.wardrobe-shop-entry');
  assert.equal(await page.eval("document.querySelectorAll('.wardrobe-shop-item').length"), 12);
  await checkShopRowGeometry(page);
  await page.eval(`document.querySelector('${lastRow}').scrollIntoView({ block: 'nearest' })`);
  assert.ok(await page.eval("document.querySelector('.wardrobe-shop-catalog').scrollTop > 0"));
  await tap(page, `button${lastRow}`);
  await waitFor(page, "document.querySelector('.wardrobe-shop-confirm h2')?.textContent === '노란 체크 머플러'", '마지막 상품 확인');
  if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-shop-last-confirm.png`));
  await tap(page, '.wardrobe-shop-actions button', 0, '취소');
  await waitFor(page, `document.activeElement.matches('button${lastRow}')`, '긴 목록으로 초점 복귀');
  await tap(page, `button${lastRow}`);
  await tap(page, '.wardrobe-shop-actions .main');
  await waitFor(page, `document.activeElement.matches('div${lastRow}')`, '새로 구매한 상품에 초점');
  await checkShopRowGeometry(page);
  if (WARDROBE_SHOTS) await page.shot(join(WARDROBE_SHOTS, `${width}-shop-last-owned.png`));
  console.log(`PASS ${width}px 67세 상품 12개 스크롤, 마지막 상품 확인·취소·구매 뒤 보유 표시와 줄 정렬`);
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
    await checkPurchaseFailures(browser, base, width, fixtures[1]);
    await checkLongShop(browser, base, width, fixtures.at(-1));
    if (expected) {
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
