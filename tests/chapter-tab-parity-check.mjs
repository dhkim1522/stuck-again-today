// npm run build:chapters && node tests/chapter-tab-parity-check.mjs
// TAB_BEFORE_BUILD compares an unchanged build. TAB_BUILD and TAB_SHOTS select the tested build and outputs.
import assert from 'node:assert/strict';
import { createServer as probePort } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { seedDesignatedDriver } from './lib/side-job-fixtures.mjs';

const output = resolve(process.env.TAB_SHOTS ?? 'out/approved/tabs');
const database = 'stuck-again-today-chapters';
const host = '127.0.0.1';
const previewPort = Number(process.env.TAB_PORT ?? 17621);
const fixedTime = 1_800_000_000_000;
const groups = {
  menu: '.chapter-more-tabs',
  assets: '.nb-budget-totals',
  setup: '.character-setup .character-wardrobe-tabs',
  wardrobe: '.chapter-more .character-wardrobe-tabs',
  evening: '.evening-life-tabs',
};
const shopFilters = '.wardrobe-shop-filters .ui-filter-button';
const locate = selector => `document.querySelector(${JSON.stringify(selector)})`;
const keys = { Tab: 9, Enter: 13, Home: 36, End: 35, ArrowLeft: 37, ArrowRight: 39 };
let browser;
let fixtures;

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

function holdProgressWrite(dbName) {
  return new Promise((done, fail) => {
    const request = indexedDB.open(dbName, 1);
    request.onerror = () => fail(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('progress', 'readwrite');
      const store = transaction.objectStore('progress');
      let held = true;
      window.releaseProgressWrite = () => { held = false; };
      transaction.oncomplete = () => db.close();
      function keepOpen() {
        if (held) store.get('current').onsuccess = keepOpen;
      }
      keepOpen();
      done(true);
    };
  });
}

function tapPoint(selector, label) {
  const target = Array.from(document.querySelectorAll(selector)).find(el =>
    el.getClientRects().length && !el.disabled && (label === undefined || el.innerText.trim() === label));
  if (!target) return null;
  target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const rect = target.getBoundingClientRect();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  return target.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

function controlStyles(selector, pseudo = null) {
  const properties = ['background-color', 'color', 'box-shadow', 'border', 'border-radius', 'outline', 'outline-offset',
    'font-size', 'font-weight', 'font-family', 'line-height', 'white-space', 'content', 'transform'];
  const element = document.querySelector(selector);
  if (!element) return null;
  const style = getComputedStyle(element, pseudo);
  return Object.fromEntries(properties.map(property => [property, style.getPropertyValue(property)]));
}

async function waitFor(expression, label, timeout = 10_000) {
  const until = performance.now() + timeout;
  do {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(70);
  } while (performance.now() < until);
  throw Error(`${label}\n${(await browser.text()).slice(0, 550)}`);
}

function ready(selector) {
  return waitFor(`!!${locate(selector)}?.getClientRects().length`, selector);
}

async function tap(selector, label) {
  const point = await waitFor(`(${tapPoint})(${JSON.stringify(selector)}, ${JSON.stringify(label)})`, label ?? selector);
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function key(key) {
  const args = { key, code: key, windowsVirtualKeyCode: keys[key] };
  await browser.send('Input.dispatchKeyEvent', { ...args, type: 'keyDown', text: key === 'Enter' ? '\r' : undefined });
  await browser.send('Input.dispatchKeyEvent', { ...args, type: 'keyUp' });
}

async function shot(directory, width, name, images) {
  if (images) {
    await browser.eval(`Promise.all(Array.from(document.querySelectorAll(${JSON.stringify(images)})).map(layer => {
      const url = layer.getAttribute('href') ?? layer.getAttribute('src') ??
        /^url\\("(.*)"\\)$/.exec(getComputedStyle(layer).backgroundImage)?.[1];
      if (!url || !layer.getClientRects().length) throw Error('옷차림 이미지 누락');
      const image = new Image();
      image.src = url;
      return image.decode();
    })).then(layers => layers.length)`);
  }
  await browser.eval('document.fonts.ready.then(() => true)');
  await sleep(250);
  await browser.shot(resolve(directory, `${width}-${name}.png`));
}

async function fixture(base, options) {
  await browser.goto(base + 'fixture', 100);
  await browser.eval(`(${seedDesignatedDriver})(${JSON.stringify(database)}, ${JSON.stringify(options)}, (${progressSlot}))`);
  await browser.goto(base, 100);
  await tap('.lobby-continue');
  await waitFor(`(() => {
    const scene = document.querySelector('#scene');
    return scene?.getContext('2d').getImageData(25, 70, 24, 24).data
      .some((channel, index) => index % 4 !== 3 && channel > 45);
  })()`, '배경 장면 그리기');
}

async function tabs(selector, initial, { candidate, captureFocus }) {
  const all = `${selector} [role="tab"]`;
  const selected = `${all}[aria-selected="true"]`;
  await ready(selected);
  const read = attr => browser.eval(`Array.from(document.querySelectorAll(${JSON.stringify(all)}), x => ${attr})`);
  const labels = await read("x.innerText.trim().split('\\n')[0]");
  assert.equal(await browser.eval(`${locate(selected)}.innerText.trim().split('\\n')[0]`), initial);
  assert.equal(await browser.eval(`${locate(selected)}.tabIndex`), 0);
  assert.equal((await read('x.tabIndex')).filter(tabIndex => tabIndex === 0).length, 1);
  assert.ok((await read('x.getBoundingClientRect().toJSON()')).every(rect => rect.width >= 43.99 && rect.height >= 43.99));
  const normal = await browser.eval(`(${controlStyles})(${JSON.stringify(`${all}[aria-selected="false"]`)})`);
  const active = await browser.eval(`(${controlStyles})(${JSON.stringify(selected)})`);
  await browser.eval(`${locate(selected)}.focus()`);
  const expectTab = index => waitFor(`document.activeElement === ${locate(selected)} &&
    ${locate(selected)}.matches(':focus-visible') &&
    ${locate(selected)}.innerText.trim().split('\\n')[0] === ${JSON.stringify(labels[index])} &&
    ${locate(selected)}.tabIndex === 0`, labels[index]);
  await key('Home');
  await expectTab(0);
  await key('ArrowLeft');
  await expectTab(labels.length - 1);
  await key('ArrowRight');
  await expectTab(0);
  await key('End');
  await expectTab(labels.length - 1);
  const focused = await browser.eval(`(${controlStyles})(${JSON.stringify(selected)})`);
  if (captureFocus) await captureFocus();
  await key('Home');
  await expectTab(0);
  if (candidate) {
    assert.ok(active['box-shadow'].includes('inset'));
    assert.notEqual(active.color, normal.color);
    assert.equal(normal['box-shadow'], 'none');
    assert.notEqual(focused.outline, active.outline);
  }
  return { normal, active, focused };
}

async function filters(selector) {
  return browser.eval(`['false','true'].map(state => [
    (${controlStyles})(${JSON.stringify(selector)} + '[aria-pressed="' + state + '"]'),
    (${controlStyles})(${JSON.stringify(selector)} + '[aria-pressed="' + state + '"]', '::before'),
  ])`);
}

async function shop(base, directory, width, report, candidate) {
  await fixture(base, { runId: 'tab-parity-35', chapter: 2, minute: 15 * 60 });
  await tap('.chapter-more-button');
  await ready('.character-info-content');
  await shot(directory, width, 'menu', '.character-info-portrait [data-layer]');
  report.menu = await tabs(groups.menu, '내 정보', { candidate });
  await tap(`${groups.menu} [role="tab"]`, '자산');
  // 2.0 자산 탭은 수입·지출 탭 대신 접힌 「이번 달」 요약을 펼쳐 두 내역을 함께 보인다.
  const tabbed = await browser.eval(`!!document.querySelector('${groups.assets}')`);
  if (tabbed) {
    const amount = await browser.eval(`Array.from(document.querySelectorAll('${groups.assets} strong'), el => el.textContent)`);
    assert.equal(amount.length, 2);
    assert.ok(amount.every(text => /[0-9]원$/.test(text)));
    report.amount = amount;
    await shot(directory, width, 'assets');
    report.assets = await tabs(groups.assets, '이번 달 지출', { candidate });
    assert.equal(await browser.eval('document.querySelector(".nb-budget-details:not([hidden])").id.endsWith("-income")'), true);
  } else {
    const month = `Array.from(document.querySelectorAll('.summary-details > button')).find(el => el.querySelector('strong')?.textContent === '이번 달')`;
    await ready('.summary-details > button');
    assert.equal(await browser.eval(`${month}?.getAttribute('aria-expanded')`), 'false');
    await browser.eval(`${month}.click()`);
    await waitFor(`${month}.getAttribute('aria-expanded') === 'true' && !document.getElementById(${month}.getAttribute('aria-controls')).hidden`, '이번 달 펼침');
    const amount = await browser.eval(`Array.from(document.getElementById(${month}.getAttribute('aria-controls')).querySelectorAll('.nb-budget-details > .summary-values > span'), el => el.textContent)`);
    assert.equal(amount.length, 2);
    assert.ok(amount.every(text => /[0-9]원$/.test(text)));
    report.amount = amount;
    await shot(directory, width, 'assets');
    await browser.eval(`${month}.click()`);
    await waitFor(`${month}.getAttribute('aria-expanded') === 'false'`, '이번 달 접힘');
  }
  await tap(`${groups.menu} [role="tab"]`, '내 정보');

  await tap('.character-info-wardrobe');
  await ready(`${groups.wardrobe} [role="tab"]`);
  await shot(directory, width, 'wardrobe', '.chapter-more .character-wardrobe-preview [data-layer]');
  report.wardrobe = await tabs(groups.wardrobe, '상의', { candidate });
  await tap('.chapter-more .character-wardrobe-action');
  await waitFor('document.activeElement?.matches(".character-info-wardrobe")', '내 모습 닫기 뒤 진입 버튼 초점 복귀');

  await tap('.wardrobe-shop-entry');
  await tap(shopFilters, '하의');
  const empty = candidate ? '.ui-empty-state' : '.wardrobe-shop-empty';
  const stock = `.wardrobe-shop-catalog ${empty}`;
  await ready(stock);
  assert.match(await browser.eval(`${locate(stock)}.textContent`), /판매 중인 하의 없음/);
  assert.equal(await browser.eval(`${locate(stock)}.querySelectorAll('button').length`), 0);
  report.shop = await filters(shopFilters);
  if (candidate) report.shopEmptyTitle = await browser.eval(`(${controlStyles})(${JSON.stringify(`${stock} .t11`)})`);
  await shot(directory, width, 'shop-empty');
  await key('Tab');
  await waitFor('document.activeElement?.textContent.trim() === "액세서리" && document.activeElement.matches(":focus-visible")', '상점 필터의 키보드 초점');
  await key('Enter');
  await waitFor(`${locate(`${shopFilters}[aria-pressed="true"]`)}.textContent.trim() === "액세서리"`, '상점 필터 키보드 선택');
  await tap(shopFilters, '전체');
  await ready('.wardrobe-shop-item');
  await tap('.wardrobe-shop-view [aria-label="상점 닫기"]');
  await waitFor('document.activeElement?.matches(".wardrobe-shop-entry")', '상점 닫기 뒤 진입 버튼 초점 복귀');
  await tap('.chapter-more [aria-label="메뉴 닫기"]');

  await tap('button[aria-label="주식 열기"]');
  const pages = '.sheet.open nav[aria-label="주식 메뉴"]';
  const current = `${pages} [aria-current="page"]`;
  await ready(current);
  const stockTab = await browser.eval(`[...document.querySelectorAll('${pages} button')]
    .map(button => button.textContent.trim()).find(name => name === '종목' || name === '발견')`);
  assert.ok(stockTab, '기준·후보의 종목 목록 탭');
  const defaultTab = stockTab === '종목' ? '종목' : '내 주식';
  assert.equal(await browser.eval(`${locate(current)}.textContent.trim()`), defaultTab);
  await tap(`${pages} button`, '내 주식');
  const brokerFilters = '.sheet.open [aria-label="종목 범위"] .ui-filter-button';
  await ready(brokerFilters);
  report.stock = await filters(brokerFilters);
  if (candidate) assert.deepEqual(report.shop, report.stock, '상점·주식 필터의 기본/선택 스타일과 가상 요소');
  await browser.eval(`${locate(current)}.focus()`);
  await key('ArrowRight');
  assert.equal(await browser.eval(`${locate(current)}.textContent.trim()`), '내 주식');
  await tap(`${pages} button`, stockTab);
  const search = '.discover-list:not([hidden]) input[type="search"]';
  await tap(search);
  await browser.send('Input.insertText', { text: '존재하지않는종목' });
  const searchEmpty = '.discover-list:not([hidden]) .ui-empty-state';
  await ready(searchEmpty);
  const clearSearch = `${searchEmpty} button`;
  assert.match(await browser.eval(`${locate(searchEmpty)}.textContent`), /검색 결과 없음/);
  if (candidate) {
    assert.deepEqual(await browser.eval(`(${controlStyles})(${JSON.stringify(`${searchEmpty} .t11`)})`),
      report.shopEmptyTitle, '검색과 상점의 빈 상태 스타일');
  }
  await tap(clearSearch, '검색어 지우기');
  assert.equal(await browser.eval(`${locate(search)}.value`), '');
  await tap('.sheet.open [aria-label="주식 닫기"]');
  await waitFor('!document.querySelector(".sheet.open")', '주식 닫기');
}

async function evening(base, directory, width, report, candidate) {
  await fixture(base, { runId: 'tab-parity-night' });
  await tap('button[aria-label="생활하기"]');
  await ready(`${groups.evening} [role="tab"]`);
  await shot(directory, width, 'evening');
  report.evening = await tabs(groups.evening, '오늘', {
    candidate,
    captureFocus: () => shot(directory, width, 'evening-empty-focus'),
  });
  await tap(`${groups.evening} [role="tab"]`, '절약');
  const empty = candidate ? '.ui-empty-state' : '.evening-life-empty';
  const listEmpty = `.evening-life-rows ${empty}`;
  await ready(listEmpty);
  assert.match(await browser.eval(`${locate(listEmpty)}.textContent`), /오늘 가능한 절약 없음/);
  assert.equal(await browser.eval(`${locate(listEmpty)}.querySelectorAll('button').length`), 0);
  if (candidate) {
    const style = selector => browser.eval(`(${controlStyles})(${JSON.stringify(selector)})`);
    assert.deepEqual(await style(`${listEmpty} .t11`), report.shopEmptyTitle);
  }
  await tap(`${groups.evening} [role="tab"]`, '부업');
  const row = '.evening-life-rows [data-evening-action="designatedDrive"]';
  await tap(row);
  await tap('.evening-life-panel [aria-label="목록으로"]');
  await waitFor(`document.activeElement?.matches(${JSON.stringify(row)})`, '생활 상세에서 같은 목록 행으로 초점 복귀');
}

async function setup(base, directory, width, report, candidate) {
  await browser.goto(base, 100);
  await tap('.lobby-start');
  await tap('#player-name');
  await browser.send('Input.insertText', { text: '탭 검수' });
  await tap('.lobby-name [type=submit]');
  await tap('.opening .skip');
  await ready(`${groups.setup} [role="tab"]`);
  await ready('.character-setup .character-wardrobe-preview [data-layer]');
  await shot(directory, width, 'setup', '.character-setup .character-wardrobe-preview [data-layer]');
  report.setup = await tabs(groups.setup, '상의', { candidate });
  const saved = await browser.eval(`(${progressSlot})(${JSON.stringify(database)})`);
  assert.equal(saved.phase, 'appearance');
  assert.equal(saved.wardrobe, undefined);
  await browser.eval(`(${holdProgressWrite})(${JSON.stringify(database)})`);
  try {
    await tap('.character-setup button[type="submit"]');
    const disabled = `${groups.setup} [role="tab"]:disabled`;
    await ready(disabled);
    assert.equal(await browser.eval(`document.querySelectorAll(${JSON.stringify(disabled)}).length`), 4);
    report.setupDisabled = await browser.eval(`(${controlStyles})(${JSON.stringify(`${disabled}[aria-selected="true"]`)})`);
    if (candidate) assert.notEqual(report.setupDisabled.color, report.setup.active.color);
    await key('ArrowRight');
    assert.equal(await browser.eval(`${locate(`${disabled}[aria-selected="true"]`)}.innerText`), '머리');
    await shot(directory, width, 'setup-disabled', '.character-setup .character-wardrobe-preview [data-layer]');
  } finally {
    await browser.eval('window.releaseProgressWrite()');
  }
  await ready('.daily-work');
}

async function openBrowser(width, height) {
  const chromePort = await new Promise((done, fail) => {
    const probe = probePort();
    probe.once('error', fail);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
  browser = await launch({ port: chromePort, width, height });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixedTime};` });
  await browser.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
}

async function checkBuild(build, edition) {
  const directory = resolve(output, edition);
  await mkdir(directory, { recursive: true });
  const server = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build },
    preview: { host, port: previewPort, strictPort: true },
    plugins: [{ name: 'tab-parity-fixtures-on-build-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  const base = server.resolvedUrls.local[0];
  const candidate = edition === 'after';
  const reports = {};
  try {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      browser?.close();
      browser = undefined;
      await openBrowser(width, height);
      const report = {};
      await setup(base, directory, width, report, candidate);
      await shop(base, directory, width, report, candidate);
      await evening(base, directory, width, report, candidate);
      if (candidate) {
        for (const name of ['assets', 'setup', 'wardrobe', 'evening'].filter(name => report[name])) {
          assert.deepEqual(report[name], report.menu, `${name}의 기본·선택·초점 스타일`);
        }
      }
      assert.equal(await browser.eval('document.documentElement.scrollWidth'), width);
      reports[width] = report;
      console.log(`${edition} ${width}×${height} · 메뉴·수입/지출·새 게임/플레이 중 내 모습·생활 탭 · 상점 필터와 빈 상태`);
    }
    await writeFile(resolve(directory, 'styles.json'), JSON.stringify(reports, null, 2));
    return reports;
  } catch (error) {
    await browser.shot(resolve(directory, 'failure.png')).catch(() => {});
    throw error;
  } finally {
    browser?.close();
    browser = undefined;
    await server.close();
  }
}

try {
  fixtures = await createServer({
    mode: 'chapters', cacheDir: resolve(output, 'vite-fixture'), logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'tab-parity-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Tab parity fixture</title>');
      });
    } }],
  });
  const before = process.env.TAB_BEFORE_BUILD && await checkBuild(resolve(process.env.TAB_BEFORE_BUILD), 'before');
  const after = await checkBuild(resolve(process.env.TAB_BUILD ?? 'out/chapters'), 'after');
  if (before) {
    for (const width of [320, 390]) assert.deepEqual(after[width].amount, before[width].amount);
  }
} finally {
  browser?.close();
  await fixtures?.close();
}
