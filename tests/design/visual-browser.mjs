import { sleep } from '../lib/chrome.mjs';
import { recoverySlot } from '../lib/recovery-fixtures.mjs';

export const clock = 1_800_000_000_000;
export const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
export const exists = selector => `!!${query(selector)}`;
export const focused = selector => `document.activeElement?.matches(${JSON.stringify(selector)})`;
export const slot = value => `(${recoverySlot})(${value ? JSON.stringify(value) : ''})`;

export async function waitFor(page, expression, label = expression) {
  const deadline = Date.now() + 7_000;
  do {
    const value = await page.eval(expression);
    if (value) return value;
    await sleep(45);
  } while (Date.now() < deadline);
  throw new Error(`${label}: ${(await page.text()).slice(0, 260)} ${page.logs.slice(-2).join(' ')}`);
}

function targetPoint(selector, label) {
  for (const element of document.querySelectorAll(selector)) {
    if (element.disabled || element.closest('[inert]') || !element.getClientRects().length ||
      (label && element.textContent.trim() !== label)) continue;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const { x, y, width, height } = element.getBoundingClientRect();
    const point = { x: x + width / 2, y: y + height / 2 };
    if (element.contains(document.elementFromPoint(point.x, point.y))) return point;
  }
}

export async function tap(page, selector, label) {
  const point = await waitFor(page, `(${targetPoint})(...${JSON.stringify([selector, label])})`, label ?? selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export async function key(page, key, windowsVirtualKeyCode) {
  const event = { key, code: key, windowsVirtualKeyCode };
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : undefined });
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
}

function configureDocument(clock, scale) {
  const RealDate = Date;
  window.designClock = clock;
  window.Date = new Proxy(RealDate, {
    apply: () => new RealDate(window.designClock).toString(),
    construct: (target, args, newTarget) => Reflect.construct(target, args.length ? args : [window.designClock], newTarget),
    get: (target, name) => name === 'now' ? () => window.designClock : Reflect.get(target, name),
  });
  let seed = 37;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  crypto.getRandomValues = view => {
    for (let i = 0; i < view.byteLength; i++) new Uint8Array(view.buffer, view.byteOffset, view.byteLength)[i] = Math.floor(Math.random() * 256);
    return view;
  };
  crypto.randomUUID = () => '00000000-0000-4000-8000-000000000037';
  const fetchLocal = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if (url.pathname.startsWith('/api/') || url.origin !== location.origin) return Promise.resolve(new Response('{}', { status: 503 }));
    return fetchLocal(input, init);
  };
  // Canvas and scene overlays read RAF timestamps. Change the frame at each
  // checkpoint while real RAF scheduling still drives React/resize/keyboard effects.
  const realFrame = requestAnimationFrame.bind(window);
  window.designFrame = 1_000;
  window.requestAnimationFrame = callback => realFrame(() => callback(window.designFrame));
  if (scale !== 1) {
    new MutationObserver((_, observer) => {
      const stage = document.querySelector('#stage');
      if (!stage) return;
      const updateScale = () => {
        const natural = Math.max(1, stage.offsetWidth / stage.getBoundingClientRect().width);
        const requested = String(natural * scale);
        if (stage.style.getPropertyValue('--reading-scale') !== requested) stage.style.setProperty('--reading-scale', requested);
      };
      observer.disconnect();
      updateScale();
      new MutationObserver(updateScale).observe(stage, { attributeFilter: ['style'] });
    }).observe(document, { childList: true, subtree: true });
  }
}

export async function configurePage(page, scale) {
  await page.send('Network.setBypassServiceWorker', { bypass: true });
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' },
  ] });
  return (await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${configureDocument})(${clock}, ${scale})`,
  })).identifier;
}

export async function renderCheckpoint(page) {
  await sleep(310); // The transient Chrome tap highlight is not part of a settled screen.
  await waitFor(page, `[...document.querySelectorAll('.character-portrait, .lobby-wardrobe')].every(
    portrait => !portrait.getClientRects().length || (portrait.dataset.outfit && portrait.querySelector('[data-layer]')))`,
  '전신 이미지 레이어 렌더링');
  await page.eval(`(async () => {
    window.designFrame += 1_000;
    const loaded = await document.fonts.load('500 16px GameUI', '게임');
    if (!loaded.length) throw Error('게임 글꼴 디코딩 실패');
    await document.fonts.ready;
    const visible = element => element.getClientRects().length > 0;
    const decodeUrl = url => {
      const image = new Image();
      image.src = url;
      return image.decode();
    };
    const svgLayers = [...document.querySelectorAll('svg image[href]')].filter(visible);
    await Promise.all([
      ...[...document.images].filter(image => image.src && visible(image)).map(image => image.decode()),
      ...svgLayers.map(image => decodeUrl(image.getAttribute('href'))),
    ]);
    // CSS images and cross-faded scenes render after assets/layout settle.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  })()`);
}

export async function navigate(page, site, fixture) {
  if (fixture) {
    await page.eval(`${slot(fixture)}.then(() => {
      localStorage.removeItem('stuck-again-today-chapters:open');
      window.previousDesignDocument = true;
    })`);
    await page.send('Page.reload', { ignoreCache: true });
    await waitFor(page, '!window.previousDesignDocument', '검수 저장 문서 갱신');
    await tap(page, '.lobby-continue');
  } else {
    await page.send('Storage.clearDataForOrigin', { origin: new URL(site).origin, storageTypes: 'all' });
    await page.send('Page.navigate', { url: site });
    await waitFor(page, `${exists('.lobby-start')} && !${exists('.lobby-continue')}`, '새 게임 로비');
  }
}

export async function makeFixtures(seedDesignatedDriver) {
  const { beginChapter } = await import('/src/ui/chapterPlay.ts');
  const { loadChapter } = await import('/src/ui/chapterStore.ts');
  const { save, tick, touch } = await import('/src/ui/game.ts');
  const { publishedDayNews } = await import('/src/ui/marketNews.ts');
  const { TIME } = await import('/src/data/time.ts');
  const started = await beginChapter('화면검수', null, reason => { throw Error(reason); }, true);
  if (!started.ok) throw Error(started.reason);
  const { game } = started.session;
  const day = game.account.startDay;
  const news = publishedDayNews(game.world, day, TIME.regularClose).filter(item => item.date === game.world.calendar.dateOf(day));
  const article = news.find(item => item.stock && item.minute > TIME.regularOpen && item.minute < TIME.regularClose &&
    news.filter(other => other.minute === item.minute).length === 1);
  if (!article) throw Error('장중 단독 기사 검수 시점을 찾지 못함');
  game.account.watch = [article.stock];
  game.account.firstDayDinner = false;
  game.account.firstWeekStories = false;
  const original = structuredClone(game.account);
  async function snapshot(minute) {
    game.account = structuredClone(original);
    game.clock.game = { day, minute };
    game.clock.real = Date.now();
    game.clock.speed = 1;
    touch(game, tick(game));
    if (!await save(game)) throw Error(`${minute}분 검수 저장 실패`);
    return (await loadChapter()).progress;
  }
  let life;
  await seedDesignatedDriver(null, { runId: 'design-evening' }, (_, value) => { life = value; });
  return {
    article: article.title, market: await snapshot(article.minute - 1),
    evening: await snapshot(TIME.afterClose - 1), life,
  };
}

function describeElements(rootSelector, selectors, ancestor) {
  const root = document.querySelector(rootSelector);
  if (!root) throw Error(`컴포넌트 없음: ${rootSelector}`);
  const fields = [
    'display', 'position', 'box-sizing', 'align-items', 'justify-content', 'flex-direction',
    'grid-template-columns', 'gap', 'padding', 'margin', 'overflow-x', 'overflow-y',
    'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight',
    'line-height', 'letter-spacing', 'text-align', 'text-shadow', 'white-space', 'word-break',
    'border', 'border-radius', 'box-shadow', 'outline', 'outline-offset', 'clip-path',
    'opacity', 'visibility', 'transform', 'transition-property', 'transition-duration',
    'transition-timing-function', 'animation-name', 'animation-duration', 'content',
    'pointer-events', 'cursor',
  ];
  const paint = (element, pseudo) => {
    const style = getComputedStyle(element, pseudo);
    return Object.fromEntries(fields.map(field => [field, style.getPropertyValue(field)]));
  };
  const summary = element => {
    const { x, y, width, height } = element.getBoundingClientRect();
    let bounds = [width, height];
    if (ancestor) bounds = [x, y, ...bounds];
    return {
      tag: element.localName, role: element.getAttribute('role'), disabled: !!element.disabled,
      focused: element.matches(':focus'), focusVisible: element.matches(':focus-visible'),
      selected: element.ariaSelected ?? element.ariaPressed,
      bounds: bounds.map(value => Number(value.toFixed(2))), style: paint(element),
      before: paint(element, '::before'), after: paint(element, '::after'),
    };
  };
  return Object.fromEntries(selectors.map(selector => {
    const matches = selector === ':scope' ? [root] : [...root.querySelectorAll(selector)];
    return [selector, matches.map(summary)];
  }));
}

export const appearance = (page, root, selectors, includePosition = true) =>
  page.eval(`(${describeElements})(...${JSON.stringify([root, selectors, includePosition])})`);

function holdProgressWrite() {
  window.designReleaseWrite = false;
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', 'readwrite');
      const store = tx.objectStore('progress');
      const until = performance.now() + 6_000;
      function repeat() {
        store.get('current').onsuccess = () => {
          if (!window.designReleaseWrite && performance.now() < until) repeat();
          resolve(true);
        };
      }
      tx.oncomplete = () => db.close();
      repeat();
    };
  });
}

export const holdWrite = page => page.eval(`(${holdProgressWrite})()`);
export const releaseWrite = page => page.eval('window.designReleaseWrite = true');

// Pause the first outfit request until the test observes the still-displayed
// prior portrait. The comparison runs with Chrome's normal image decoding.
export async function delayLayer(page, pattern) {
  const paused = new Set();
  const off = page.on('Fetch.requestPaused', ({ requestId }) => { paused.add(requestId); });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: pattern, requestStage: 'Request' }] });
  return {
    async pending() {
      const deadline = Date.now() + 1_500;
      while (!paused.size && Date.now() < deadline) await sleep(35);
      return paused.size > 0;
    },
    async release() {
      off();
      await Promise.all([...paused].map(requestId => page.send('Fetch.continueRequest', { requestId })));
      await page.send('Fetch.disable');
    },
  };
}
