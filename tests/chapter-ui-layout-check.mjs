// npm run build:chapters && node tests/chapter-ui-layout-check.mjs
// BASE로 정적 빌드 주소를 지정한다. LAYOUT_SHOTS에 캡처와 확인창 렌더링 값을 저장한다.
// LAYOUT_REFERENCE는 같은 크기·브라우저에서 만든 기준 확인창 렌더링 값의 폴더다.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkNameForm } from './lib/name-form-layout.mjs';
import { checkActionHeights, checkIcon, checkLayout } from './lib/ui-layout.mjs';
import { checkInitialWardrobeGrid, wardrobeLayout } from './lib/wardrobe-layout.mjs';

const { BASE, CHROME_PORT, LAYOUT_SHOTS, LAYOUT_REFERENCE } = process.env;
const menu = '.chapter-more[aria-label="메뉴"]';
const tabs = '.chapter-more-tabs button';
const menuClose = '[aria-label="메뉴 닫기"]';
const wardrobe = '.chapter-more[aria-label="내 모습"]';
const wardrobeOpen = '.character-info-wardrobe';
const wardrobeClose = '.character-wardrobe-action';
const wardrobePreview = '.character-wardrobe-preview';
const wardrobeItems = '.character-wardrobe-items';
const setup = '.character-setup';
const setupAction = `${setup} ${wardrobeClose}`;
const setupPreview = `${setup} ${wardrobePreview} .character-portrait`;
const wardrobeMount = screen => `${screen} .character-wardrobe`;
const wardrobeSlot = slot => `${wardrobe} [data-wardrobe-slot="${slot}"]`;
const wardrobeItem = item => `${wardrobe} [data-wardrobe-item="${item}"]`;
const portrait = '.character-info-portrait .character-portrait';
const defaultLook = '[data-age="29"][data-hair="black"][data-outfit="puffer"][data-bottom="jeans"][data-accessory="headset"]';
const firstOutfit = { hair: 'brown', outfit: 'suit', bottom: 'light-jeans', accessory: 'none' };
const setupLook = '[data-age="29"]' + Object.entries(firstOutfit).map(([slot, id]) => `[data-${slot}="${id}"]`).join('');
const savedLook = '[data-age="29"][data-hair="black"][data-outfit="hoodie"][data-bottom="light-jeans"][data-accessory="beanie"]';
const savedOutfit = { hair: 'black', outfit: 'hoodie', bottom: 'light-jeans', accessory: 'beanie' };
const pane = '.chapter-more-content:not([hidden])';
const sheet = '.sheet.open';
const brokerTabs = '.tabs button';
const stockClose = '[aria-label="주식 닫기"]';
const order = '.trade-order';
const watch = '.stock-detail [aria-label="관심 종목"]';
const settings = '.chapter-more-settings';
const settingsTab = `${tabs}[id$="-settings-tab"]`;
const speedToggle = `${settings} .speed-toggle`;
const exitButton = `${settings} .set-lobby`;
const exitConfirm = '.exit-confirm[role="dialog"][aria-labelledby]';
const restartButton = '.lobby-restart';
const restartConfirm = '.set-confirm[aria-labelledby="lobby-restart-title"]';
const discover = '.discover-list:not([hidden])';
const search = `${discover} input[type="search"]`;
const rankingButton = '.lobby-ranking-button';
const failures = [];

async function waitFor(page, expression, label) {
  const deadline = Date.now() + 10_000;
  do {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(60);
  } while (Date.now() < deadline);
  throw new Error(`${label}: ${(await page.text()).slice(0, 300)}`);
}

async function hasWardrobeLayers(selector, names) {
  const root = document.querySelector(selector);
  const layers = [...(root?.querySelectorAll('[data-layer]') ?? [])];
  if (!names.every(name => layers.some(layer => layer.dataset.layer === name))) return false;
  try {
    await Promise.all(layers.map(layer => {
      const url = layer.getAttribute('href') ?? layer.getAttribute('src') ??
        /^url\("(.+)"\)$/.exec(getComputedStyle(layer).backgroundImage)?.[1];
      if (!url || !layer.getClientRects().length) throw Error('그림 없음');
      const image = new Image();
      image.src = url;
      return image.decode();
    }));
    return true;
  } catch {
    return false;
  }
}

function wardrobeLayers(selector, ...names) {
  return `(${hasWardrobeLayers})(${JSON.stringify(selector)}, ${JSON.stringify(names)})`;
}

function readWardrobe() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress');
      const request = tx.objectStore('progress').get('current');
      tx.oncomplete = () => {
        const { phase, revision, wardrobe, account } = request.result;
        db.close();
        resolve({ phase, revision, wardrobe, cash: account.cash });
      };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

function clickWardrobeItems({ items, close }) {
  const dialog = document.querySelector('.chapter-more[aria-label="내 모습"]');
  for (const item of items) {
    const button = dialog.querySelector(`[data-wardrobe-item="${item}"]`);
    if (!button || button.disabled) throw new Error(item);
    button.click();
  }
  if (close === 'back') history.back();
  else if (close) dialog.querySelector(close).click();
}

function tapPoint({ selector, label }) {
  const element = [...document.querySelectorAll(selector)].find(el =>
    el.getClientRects().length && !el.disabled && (label === null || el.textContent.trim() === label));
  if (!element) return null;
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const rect = element.getBoundingClientRect();
  const point = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  return element.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
}

async function tap(page, selector, label = null) {
  const point = await waitFor(page, `(${tapPoint})(${JSON.stringify({ selector, label })})`, label ?? selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function pressKey(page, key, windowsVirtualKeyCode) {
  const event = { key, code: key, windowsVirtualKeyCode };
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : undefined });
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
}

async function checkConfirmationCopy(page, selector, title, description) {
  const copy = await page.eval(`(() => {
    const dialog = document.querySelector(${JSON.stringify(selector)});
    const text = attribute => document.getElementById(dialog.getAttribute(attribute))?.textContent.trim();
    return [text('aria-labelledby'), text('aria-describedby')];
  })()`);
  assert.deepEqual(copy, [title, description]);
}

async function captureConfirmation(page, name, selector) {
  if (!LAYOUT_SHOTS && !LAYOUT_REFERENCE) return;
  await page.eval('document.fonts.ready.then(() => true)');
  await sleep(350);
  const appearance = await page.eval(`(() => {
    const dialog = document.querySelector(${JSON.stringify(selector)});
    const properties = [
      'color', 'background-color', 'font-family', 'font-size', 'font-weight', 'line-height',
      'text-align', 'border', 'border-radius', 'box-shadow', 'outline',
    ];
    return [dialog, ...dialog.querySelectorAll('h2, p, .btns, button')].map(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        tag: element.localName,
        className: element.className,
        text: element.textContent.trim(),
        bounds: [x, y, width, height].map(value => Number(value.toFixed(2))),
        style: Object.fromEntries(properties.map(property => [property, style.getPropertyValue(property)])),
      };
    });
  })()`);
  if (LAYOUT_SHOTS) {
    await page.shot(join(LAYOUT_SHOTS, `${name}.png`));
    await writeFile(join(LAYOUT_SHOTS, `${name}.json`), JSON.stringify(appearance, null, 2) + '\n');
  }
  if (LAYOUT_REFERENCE) {
    const reference = JSON.parse(await readFile(join(LAYOUT_REFERENCE, `${name}.json`), 'utf8'));
    assert.deepEqual(appearance, reference, `${name}: 확인창 배치와 표시가 기준과 같음`);
    console.log(`${name}: 확인창 기준 비교 통과`);
  }
}

async function checkRankingButton(page) {
  const ranking = await page.eval(`(() => {
    const stage = document.querySelector('#stage');
    const header = document.querySelector('.lobby-title');
    const title = header.querySelector('.logo-title').getBoundingClientRect();
    const scale = stage.getBoundingClientRect().width / stage.offsetWidth;
    const button = document.querySelector('${rankingButton}');
    const { left, top, right, bottom, width, height } = button.getBoundingClientRect();
    const subtitle = header.querySelector('.lobby-subtitle').getBoundingClientRect();
    const actions = document.querySelector('.lobby-actions');
    const actionBounds = actions.getBoundingClientRect();
    const art = button.querySelector('img');
    return {
      label: button.ariaLabel,
      visibleText: button.textContent.trim(),
      art: [art.getAttribute('alt'), art.naturalWidth, art.naturalHeight],
      loweredTitle: Math.abs(title.top - header.getBoundingClientRect().top - 17 * scale) < 1,
      subtitleUnderTitle: Math.abs(subtitle.top - title.bottom - 6 * scale) < 1,
      besideSubtitle: top >= title.bottom && left >= subtitle.right && bottom < actionBounds.top &&
        Math.abs(right - actionBounds.right) <= 1,
      touchSize: width >= 43.99 && height >= 43.99,
      oldButton: actions.textContent.includes('랭킹'),
    };
  })()`);
  assert.deepEqual(ranking, {
    label: '자산 랭킹', visibleText: '', art: ['', 32, 32],
    loweredTitle: true, subtitleUnderTitle: true, besideSubtitle: true, touchSize: true, oldButton: false,
  });
}

async function checkWatchIcon(page, width) {
  const icon = `${watch} .icon`;
  await checkIcon(page, icon, 'star', { size: 20, on: false });
  await tap(page, watch);
  await waitFor(page, `document.querySelector('${watch}').getAttribute('aria-pressed') === 'true'`, '관심 종목 선택');
  await checkIcon(page, icon, 'star-on', { size: 20, on: true, color: 'rgb(243, 210, 149)' });
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-watch-on.png`));
  await page.eval(`document.querySelector('${watch}').focus()`);
  await pressKey(page, 'Enter', 13);
  await waitFor(page, `document.querySelector('${watch}').getAttribute('aria-pressed') === 'false'`, '키보드로 관심 종목 선택 해제');
  await checkIcon(page, icon, 'star', { size: 20, on: false });
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-watch-off.png`));
}

async function checkOrderButton(page, selector, label) {
  const state = await page.eval(`(() => {
    const button = document.querySelector(${JSON.stringify(selector)});
    return [button.textContent.trim(), !!button.querySelector('svg')];
  })()`);
  assert.deepEqual(state, [label, false]);
}

const settle = page => page.eval('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');

function stageGeometry() {
  const { offsetTop } = window.visualViewport;
  return ['#stage', '#scene', '.hud .clock'].map(selector => {
    const e = document.querySelector(selector);
    if (!e) return null;
    const { left, top, width, height } = e.getBoundingClientRect();
    return [left, top - offsetTop, width, height].map(value => Math.round(value));
  });
}

async function keyboard(page, width, height, panel, kind, run) {
  const size = async h => {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 1, mobile: true });
    await settle(page);
  };
  const available = width === 320 ? 244 : 352;
  const before = await page.eval(`(${stageGeometry})()`);
  try {
    if (kind === 'layout') await size(available);
    else {
      await page.eval(`Object.defineProperties(window.visualViewport, {
        height: { value: ${available}, configurable: true },
        offsetTop: { value: 40, configurable: true }
      }); window.visualViewport.dispatchEvent(new Event('resize'));`);
      await settle(page);
    }
    assert.equal(await page.eval('document.querySelector("#stage").dataset.keyboardPanel'), panel);
    assert.deepEqual(await page.eval(`(${stageGeometry})()`), before, `${panel}: 게임과 배경의 크기와 위치 유지`);
    await run();
  } finally {
    if (kind === 'layout') await size(height);
    else {
      await page.eval(`delete window.visualViewport.height; delete window.visualViewport.offsetTop;
        window.visualViewport.dispatchEvent(new Event('resize'));`);
      await settle(page);
    }
  }
  assert.ok(!await page.eval('document.querySelector("#stage").hasAttribute("data-keyboard-panel")'), `${panel}: 키보드 닫기 복귀`);
  assert.deepEqual(await page.eval(`(${stageGeometry})()`), before, `${panel}: 키보드를 닫아도 게임 배치 유지`);
}

function controlAboveKeyboard(selector) {
  const field = document.querySelector(selector);
  if (!field) return null;
  const { top, bottom, left, width } = field.getBoundingClientRect();
  const { height, offsetTop } = window.visualViewport;
  const center = document.elementFromPoint(left + width / 2, (top + bottom) / 2);
  if (top < offsetTop - 1 || bottom > offsetTop + height + 1 || !field.contains(center)) return null;
  return field instanceof HTMLInputElement
    ? parseFloat(getComputedStyle(field).fontSize) * document.querySelector('#stage').getBoundingClientRect().width / 390
    : true;
}

async function visibleAboveKeyboard(page, selector) {
  const result = await page.eval(`(${controlAboveKeyboard})(${JSON.stringify(selector)})`);
  assert.ok(result === true || result >= 15.99, `${selector}: 키보드 위에서 읽고 누를 수 있는 조작부`);
}

async function accountKeyboard(page, width, height, kind) {
  const labels = await page.eval('Array.from(document.querySelectorAll(".ac-form input"), input => input.ariaLabel)');
  const field = label => `.ac-form input[aria-label="${label}"]`;
  const focus = selector => page.eval(`document.querySelector(${JSON.stringify(selector)}).focus({ preventScroll: true })`);
  await focus(field(labels[0]));
  await keyboard(page, width, height, 'account', kind, async () => {
    for (const label of labels) {
      // 이미 키보드가 열린 채로 다음 입력칸으로 옮겨도 그 칸이 가려지지 않아야 한다.
      await focus(field(label));
      await visibleAboveKeyboard(page, field(label));
    }
    await page.eval('document.querySelector(".ac-modal").scrollTop = document.querySelector(".ac-modal").scrollHeight');
    await visibleAboveKeyboard(page, '.ac-form .ac-go');
  });
}

async function backToDiscover(page) {
  await tap(page, '.stock-detail [aria-label="종목 목록으로"]');
  await waitFor(page, `!!document.querySelector(${JSON.stringify(discover)}) && !document.querySelector('.stock-detail')`, '종목 목록 복귀');
}

function stubLifeApi() {
  const realFetch = window.fetch.bind(window);
  window.uiLayoutRankingReady = false;
  window.fetch = (input, options) => {
    // 새 게임은 서버 기록을 만들지 않고, 랭킹은 브라우저에서 고정 응답을 받는다.
    const url = String(input);
    if (url.endsWith('/api/life-runs')) return Promise.resolve(new Response('{}', { status: 503 }));
    if (!url.endsWith('/api/life-rankings')) return realFetch(input, options);
    if (!window.uiLayoutRankingReady) return Promise.resolve(new Response('{}', { status: 503 }));
    const data = {
      total: 2,
      me: null,
      entries: [
        { rank: 1, nickname: '모바일화면검수열두글자', finalNetWorth: 9876543210 },
        { rank: 2, nickname: 'LayoutTester', finalNetWorth: -123456789 },
      ],
    };
    return Promise.resolve(Response.json(data));
  };
}

async function checkSetupDraft(page, expected) {
  const slots = {
    hair: ['black', 'brown'], outfit: ['puffer', 'suit', 'cardigan', 'hoodie'],
    bottom: ['jeans', 'slacks', 'chinos', 'light-jeans'], accessory: ['headset', 'none', 'scarf', 'beanie'],
  };
  for (const [slot, choices] of Object.entries(slots)) {
    const tab = `${setup} [data-wardrobe-slot="${slot}"]`;
    await tap(page, tab);
    await waitFor(page, `document.querySelector('${tab}')?.ariaSelected === 'true'`, `${slot} 탭 선택`);
    const { cards } = await wardrobeLayout(page, wardrobeMount(setup));
    assert.deepEqual(cards.map(card => card.id), choices, `${slot} 기본 선택지`);
    const item = `${setup} [data-wardrobe-item="${expected[slot]}"]`;
    await tap(page, item);
    await waitFor(page, `document.querySelector('${item}')?.ariaPressed === 'true'`, `${slot} 카드 선택`);
    await page.eval(`Promise.all([...document.querySelectorAll('${setup} ${wardrobeItems} img')].map(img => img.decode()))`);
  }
}

async function play(page, base, width, height) {
  const viewport = `${width}×${height}`;
  let step = 0;
  const check = async (label, root, options = {}, checkExtra) => {
    step += 1;
    const fullLabel = `${viewport} ${label}`;
    try {
      await waitFor(page, `!!document.querySelector(${JSON.stringify(root)})`, root);
      await page.eval('document.fonts.ready.then(() => true)');
      await checkLayout(page, fullLabel, { root, ...options });
      await checkExtra?.(fullLabel);
      console.log(`통과 · ${fullLabel}`);
    } catch (error) {
      failures.push(error);
      if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-${step}.png`));
    }
  };

  await page.send('Storage.clearDataForOrigin', { origin: new URL(base).origin, storageTypes: 'all' });
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await page.goto(base, 100);
  await waitFor(page, '!!document.querySelector(".lobby-start")', '로비');
  const defaultHeadsetLobby = wardrobeLayers(`.lobby-wardrobe${defaultLook}`, 'base', 'hair', 'accessory');
  await waitFor(page, defaultHeadsetLobby, '새 게임 로비에서 기본 머리와 헤드셋 레이어 표시');
  const lobbyLayout = { targets: ['.lobby-title'], touch: [rankingButton, '.lobby-actions button'] };
  const focusedRankingButton = `document.activeElement?.matches('${rankingButton}')`;
  await check('로비', '.lobby', lobbyLayout, () => checkRankingButton(page));
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-lobby.png`));
  await pressKey(page, 'Tab', 9);
  await waitFor(page, `${focusedRankingButton} && document.activeElement.matches(':focus-visible')`, '랭킹 버튼 키보드 포커스');
  await pressKey(page, 'Enter', 13);
  await waitFor(page, 'document.activeElement?.id === "life-rank-heading"', '저장 없는 로비에서 랭킹 열기');
  await pressKey(page, 'Escape', 27);
  await waitFor(page, focusedRankingButton, '랭킹 닫고 랭킹 버튼으로 복귀');

  await tap(page, '.lobby-start');
  await check('이름 입력과 넓은 입력칸', '.lobby-name', { touch: ['#player-name', '.lobby-form-buttons button'] }, async label => {
    assert.ok(await page.eval(`!document.querySelector('${rankingButton}')`), '이름 입력에서 랭킹 버튼 숨김');
    await checkNameForm(page, label);
    await checkNameForm(page, `${label} · 기본 너비 확대`, { enlarge: true });
  });
  await tap(page, '#player-name');
  await page.send('Input.insertText', { text: '테스트이름칸' });
  await tap(page, '.lobby-name [type=submit]');
  await check('오프닝', '.opening', { targets: ['.cap'], touch: ['.skip', '.cut-next'] });
  await tap(page, '.opening .skip');
  const appearanceShot = async name => {
    if (!LAYOUT_SHOTS) return;
    // Let the mobile tap highlight fade after the portrait layers are decoded.
    await sleep(250);
    await page.shot(join(LAYOUT_SHOTS, `${width}-${name}.png`));
  };
  const commonWardrobeLayout = {
    targets: [wardrobePreview, wardrobeItems],
    touch: ['[data-wardrobe-slot]', wardrobeClose], scroll: [wardrobeItems],
  };
  await check('첫 내 모습', setup, {
    ...commonWardrobeLayout, touch: [...commonWardrobeLayout.touch, '[data-wardrobe-item]'],
  });
  assert.equal(await page.eval('document.activeElement?.textContent.trim()'), '내 모습', '외형 단계 제목에 초기 초점');
  assert.equal(await page.eval(`document.querySelector('${setupAction}').textContent.trim()`), '시작하기');
  await pressKey(page, 'Tab', 9);
  const focusedTab = slot => `document.activeElement?.matches('${setup} [data-wardrobe-slot="${slot}"][aria-selected="true"]:focus-visible')`;
  await waitFor(page, focusedTab('outfit'), 'Tab 키로 선택된 상의 탭에 초점');
  await pressKey(page, 'ArrowLeft', 37);
  await waitFor(page, focusedTab('hair'), '방향키로 머리 탭 선택과 초점');
  await pressKey(page, 'ArrowRight', 39);
  await waitFor(page, focusedTab('outfit'), '방향키로 상의 탭 복귀');
  const setupState = `(${readWardrobe})()`;
  const beforeSetup = await page.eval(setupState);
  assert.equal(beforeSetup.phase, 'appearance');
  assert.equal(beforeSetup.wardrobe, undefined);
  await waitFor(page, wardrobeLayers(`${setupPreview}${defaultLook}`, 'hair', 'accessory'), '새 게임의 기본 헤드셋 미리보기');
  checkInitialWardrobeGrid(await wardrobeLayout(page, wardrobeMount(setup)), 4);
  await appearanceShot('headset-setup');
  await checkSetupDraft(page, firstOutfit);
  const draftedPortrait = wardrobeLayers(`${setupPreview}${setupLook}`, 'hair', 'outfit', 'bottom');
  await waitFor(page, draftedPortrait, '새 게임에서 네 부위를 독립으로 미리보기');
  assert.deepEqual(await page.eval(setupState), beforeSetup, '선택 중 저장 단계·차림·현금 그대로');
  await appearanceShot('setup-draft');
  if (LAYOUT_SHOTS) {
    await tap(page, `${setup} [data-wardrobe-slot="outfit"]`);
    await appearanceShot('setup-draft-outfit');
  }
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(page, wardrobeLayers(`${setupPreview}${defaultLook}`, 'hair', 'accessory'), '시작 전 새로고침하면 기본 차림으로 외형 단계 복귀');
  assert.deepEqual(await page.eval(setupState), beforeSetup, '새로고침 후에도 첫날 시작 기록이 없음');
  await checkSetupDraft(page, firstOutfit);
  await waitFor(page, draftedPortrait, '새로고침 후 고른 차림');
  const submitFirstMorning = async () => {
    await page.eval(`document.querySelector('${setupAction}').focus()`);
    await pressKey(page, 'Enter', 13);
  };
  if (width === 360) {
    await page.eval(`(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(value, key) {
        const request = put.call(this, value, key);
        if (this.name === 'progress' && key === 'current' && value.phase === 'playing') {
          IDBObjectStore.prototype.put = put;
          request.addEventListener('success', () => this.transaction.abort());
        }
        return request;
      };
    })()`);
    await submitFirstMorning();
    await waitFor(page, `!!document.querySelector('${setup} [role="alert"]')`, '첫 외형을 저장하지 못하면 오류 표시');
    await waitFor(page, draftedPortrait, '첫 외형 저장 실패 뒤 임시 차림 보존');
    assert.deepEqual(await page.eval(setupState), beforeSetup, '첫날 저장 실패 뒤 외형 선택 기록 보존');
    await appearanceShot('setup-error');
  }
  await submitFirstMorning();
  await waitFor(page, '!!document.querySelector(".daily-work")', '시작하기를 누르면 첫날 아침');
  await waitFor(page, `${setupState}.then(record => record.phase === 'playing' && record.wardrobe &&
    Object.entries(${JSON.stringify(firstOutfit)}).every(([slot, id]) => record.wardrobe[slot] === id))`, '시작할 때 마지막 외형 확정');
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(page, wardrobeLayers(`.lobby-wardrobe${setupLook}`, 'hair', 'outfit', 'bottom'), '첫날 시작 뒤 새로고침한 로비에 확정 외형 표시');
  await tap(page, '.lobby-continue');
  console.log(`통과 · ${viewport} 첫 외형 키보드 조작·임시 선택·시작 후 확정과 이어하기`);
  await check('아침 화면', '#stage', { targets: ['.clock'], touch: ['.chapter-more-button', '.daily-work'] }, async () => {
    assert.equal(await page.eval(`document.querySelector('.hud .speed, .hud .speed-toggle, .hud button[aria-label^="배속"]') === null`), true,
      'HUD에 진행 속도 조작 없음');
  });

  await tap(page, '.chapter-more-button');
  await waitFor(page, wardrobeLayers(`${portrait}${setupLook}[data-mood="calm"]`, 'hair', 'outfit', 'bottom'),
    '첫날의 네 부위 선택과 평온한 표정');
  assert.deepEqual(await page.eval(`[...document.querySelectorAll('.character-info-content .character-info-wardrobe, .character-info-content .wardrobe-shop-entry')]
    .map(button => button.textContent.trim())`), ['내 모습'], '29세 내 정보에는 옷장 진입만 있음');
  await tap(page, wardrobeOpen);
  await check('게임 중 내 모습', wardrobe, commonWardrobeLayout, async () => {
    await waitFor(page, `document.activeElement?.matches('${wardrobe} ${wardrobeClose}')`, '내 모습 진입하면 닫기에 초점');
    checkInitialWardrobeGrid(await wardrobeLayout(page, wardrobeMount(wardrobe)), 4);
    assert.ok(await page.eval(`[...document.querySelectorAll('${wardrobe} button')].every(button => {
      const { width, height } = button.getBoundingClientRect();
      return width >= 43.99 && height >= 43.99;
    })`), '옷장 버튼의 실제 터치 영역 44×44px 이상');
  });
  await waitFor(page, wardrobeLayers(`${wardrobe} .character-portrait${setupLook}`, 'hair', 'outfit', 'bottom'),
    '게임에서 내 모습을 열면 처음 고른 차림이 그대로 표시');
  await appearanceShot('wardrobe-outfit-entry');
  const choose = async (slot, item) => {
    await tap(page, wardrobeSlot(slot));
    await tap(page, wardrobeItem(item));
  };
  const batch = (items, close) => page.eval(`(${clickWardrobeItems})(${JSON.stringify({ items, close })})`);
  const readWardrobeExpression = `(${readWardrobe})()`;
  const restoreWardrobeFocus = `document.activeElement?.matches('${wardrobeOpen}')`;
  const checkStoredOutfit = (expected, label) => waitFor(page, `${readWardrobeExpression}.then(record =>
    Object.entries(${JSON.stringify(expected)}).every(([slot, value]) => record.wardrobe[slot] === value) && record)`, label);
  await choose('hair', 'black');
  await choose('outfit', 'hoodie');
  await choose('bottom', 'chinos');
  await checkStoredOutfit({ ...savedOutfit, bottom: 'chinos', accessory: 'none' }, '닫기 전에 착용 기록 저장');
  const beforeRapid = await page.eval(readWardrobeExpression);
  await batch(['jeans', 'light-jeans']);
  await tap(page, wardrobeSlot('accessory'));
  await batch(['beanie', 'beanie']);
  await waitFor(page, wardrobeLayers(`${wardrobe} .character-portrait${savedLook}`, 'hair', 'outfit', 'bottom', 'accessory'),
    '빠르게 연속으로 고른 머리·상의·하의·액세서리를 옷장에 표시');
  const savedRapid = await checkStoredOutfit(savedOutfit, '가장 최근에 고른 하의와 액세서리 저장');
  assert.equal(savedRapid.revision, beforeRapid.revision + 3, '선택된 항목 연속 누르기는 저장 생략');
  await appearanceShot('wardrobe');
  await tap(page, wardrobeSlot('bottom'));
  await batch(['chinos', 'light-jeans'], 'back');
  await waitFor(page, `!!document.querySelector('${portrait}${savedLook}') && ${restoreWardrobeFocus}`,
    '저장 중 뒤로 가기 뒤 최신 차림과 열기 버튼 초점 유지');

  await tap(page, wardrobeOpen);
  const lastSuccessfulLook = savedLook.replace('hoodie', 'suit');
  const lastSuccessfulOutfit = { ...savedOutfit, outfit: 'suit' };
  await page.eval(`(() => {
    const put = IDBObjectStore.prototype.put;
    let release = false;
    window.releaseWardrobeWrite = () => { release = true; };
    IDBObjectStore.prototype.put = function(value, key) {
      const request = put.call(this, value, key);
      if (this.name === 'progress' && key === 'current' && value.wardrobe?.accessory === 'scarf') {
        IDBObjectStore.prototype.put = put;
        const deadline = performance.now() + 5000;
        const abortAfterClose = () => {
          if (release || performance.now() >= deadline) this.transaction.abort();
          else this.get(key).onsuccess = abortAfterClose;
        };
        request.onsuccess = abortAfterClose;
      }
      return request;
    };
  })()`);
  try {
    await choose('outfit', 'suit');
    await tap(page, wardrobeSlot('accessory'));
    await batch(['scarf'], wardrobeClose);
    await waitFor(page, `document.querySelector('${wardrobe} [role="status"]')?.textContent === '저장 중…' &&
      !!document.querySelector('${wardrobe} .character-portrait${lastSuccessfulLook.replace('beanie', 'scarf')}')`,
      '저장 중 닫기는 새 차림과 대기 상태를 표시');
    if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-wardrobe-saving.png`));
  } finally {
    await page.eval('window.releaseWardrobeWrite()');
  }
  await waitFor(page, `!!document.querySelector('${wardrobe} [role="alert"]') &&
    !!document.querySelector('${wardrobe} .character-portrait${lastSuccessfulLook}')`, '저장 실패 시 마지막 성공 차림과 오류 표시');
  await checkStoredOutfit(lastSuccessfulOutfit, '실패한 착용이 IndexedDB에 남지 않음');
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-wardrobe-error.png`));
  await tap(page, wardrobeItem('scarf'));
  await checkStoredOutfit({ ...lastSuccessfulOutfit, accessory: 'scarf' }, '재선택한 목도리를 저장');
  await pressKey(page, 'Escape', 27);
  await waitFor(page, `!!document.querySelector('${portrait}${lastSuccessfulLook.replace('beanie', 'scarf')}') && ${restoreWardrobeFocus}`,
    'Escape로 닫아도 재선택을 저장하고 열기 버튼에 초점 복귀');

  await tap(page, wardrobeOpen);
  await choose('outfit', 'hoodie');
  await tap(page, wardrobeSlot('accessory'));
  await batch(['beanie'], wardrobeClose);
  await waitFor(page, wardrobeLayers(`${portrait}${savedLook}[data-mood="calm"]`, 'hair', 'outfit', 'bottom', 'accessory'),
    '하단 닫기 뒤 내 정보에 최신 차림 표시');
  await waitFor(page, restoreWardrobeFocus, '하단 닫기 뒤 내 모습 버튼에 초점 복귀');
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-character-info.png`));
  console.log(`통과 · ${viewport} 내 모습 저장 실패·재시도·닫기와 초점 복귀`);
  if (width === 360) return; // 나머지 화면과 확인창 비교에는 320px·390px 기준 캡처를 사용한다.
  for (const label of ['내 정보', '자산', '일정', '설정']) {
    await tap(page, `${menu} ${tabs}`, label);
    await check(`메뉴 · ${label}`, menu, { touch: [tabs, menuClose], scroll: [pane] });
  }
  await check('설정 조작', settings, { touch: ['.speed-toggle', '.seg button', '.set-lobby'] }, async () => {
    await checkIcon(page, `${speedToggle} .icon`, 'fast-forward', { size: 20 });
    assert.equal(await page.eval(`(() => {
      const row = document.querySelector('${settings} .srow');
      const label = row?.firstElementChild;
      const button = row?.querySelector('.speed-toggle');
      if (!label || !button) return false;
      const text = label.getBoundingClientRect(), control = button.getBoundingClientRect();
      return label.textContent === '진행 속도' && row.querySelectorAll('button').length === 1 &&
        text.right <= control.left && text.top >= control.top && text.bottom <= control.bottom;
    })()`), true, '설정 첫 줄에 진행 속도 이름과 조작 하나가 나란히 표시됨');
    for (const [index, speed] of [1, 2, 1].entries()) {
      if (index) await tap(page, speedToggle);
      const label = `배속 ${speed}배, 누르면 ${speed === 1 ? 2 : 1}배`;
      await waitFor(page, `document.querySelector('${speedToggle}').ariaLabel === ${JSON.stringify(label)}`, label);
      assert.equal(await page.eval(`document.querySelector('${speedToggle}').textContent.trim()`), `x${speed}`);
      if (LAYOUT_SHOTS && index < 2) {
        // 크롬의 일시적인 터치 강조가 지나간 뒤 읽을 화면을 남긴다.
        await sleep(350);
        await page.shot(join(LAYOUT_SHOTS, `${width}-settings-x${speed}.png`));
      }
    }
  });
  await tap(page, `${menu} ${menuClose}`);
  await tap(page, '.daily-work');
  // 장면과 HUD가 출근을 그린 뒤 키보드 검사에서 비교할 배치를 읽는다.
  await waitFor(page, 'document.querySelector(".hud .clock .crow .sub")?.textContent === "회사"', '출근 후 시계 장소 갱신');
  await tap(page, '.sheet:not(.open) .peek-row');

  assert.deepEqual(await page.eval(`[...document.querySelectorAll('${sheet} ${brokerTabs}')].map(tab => tab.textContent.trim())`),
    ['종목', '내 주식', '뉴스'], '주식의 하단 탭 순서');
  assert.equal(await page.eval(`document.querySelector('${sheet} ${brokerTabs}[aria-current="page"]')?.textContent.trim()`),
    '종목', '첫 개장 뒤 주식은 종목에서 열림');
  await check('증권 · 처음 열린 종목', sheet, { touch: [brokerTabs, stockClose, search], scroll: [discover] }, async () => {
    const searchIcon = `${discover} .findbox .icon`;
    await checkIcon(page, searchIcon, 'find', { size: 21 });
    await checkIcon(page, `${sheet} ${brokerTabs}[aria-current="page"] .icon`, 'building', { size: 24, on: true });
    const [tabPath, searchPath] = await page.eval(`[
      document.querySelector('${sheet} ${brokerTabs}[aria-current="page"] .icon path')?.getAttribute('d'),
      document.querySelector('${searchIcon} path')?.getAttribute('d'),
    ]`);
    assert.ok(tabPath && searchPath && tabPath !== searchPath, '종목 탭과 검색창에서 구분되는 아이콘');
  });
  await tap(page, `${sheet} ${brokerTabs}`, '내 주식');
  await check('증권 · 내 주식', sheet, { touch: [brokerTabs, stockClose], scroll: ['.mine-list'] });
  await tap(page, `${sheet} ${brokerTabs}`, '뉴스');
  await check('증권 · 뉴스', sheet, { touch: [brokerTabs, stockClose], scroll: ['.news-feed'] }, async () => {
    await checkIcon(page, '.tabs button[aria-current="page"] .icon', 'news', { size: 24, on: true });
    await checkIcon(page, `${stockClose} .icon`, 'x', { size: 20 });
  });
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-news-tab.png`));
  await tap(page, `${sheet} ${brokerTabs}`, '종목');
  await check('증권 · 종목과 검색', sheet, {
    touch: [brokerTabs, stockClose, search], targets: ['.discover-list .sectors'], scroll: ['.discover-list'],
  });
  const lastSector = '.discover-list .sectors button:last-child';
  await tap(page, lastSector);
  await check('종목 · 가로 스크롤 뒤 마지막 업종', sheet, { touch: [lastSector] });
  await tap(page, '.discover-list .sectors button:first-child');
  const lastRow = '.discover-list .list button.stock-row:last-child';
  await tap(page, lastRow);
  await check('종목 · 세로 스크롤 뒤 종목 진입', '.stock-detail', { touch: ['.trade-header button'] });
  await backToDiscover(page);
  await page.eval('document.querySelector(".discover-list").scrollTop = 0');
  await tap(page, search);
  await page.send('Input.insertText', { text: '미래' });
  const result = '.discover-list .list button.stock-row';
  await keyboard(page, width, height, 'search', 'visual', async () => {
    await visibleAboveKeyboard(page, search);
    await visibleAboveKeyboard(page, result);
  });
  await keyboard(page, width, height, 'search', 'layout', async () => {
    await visibleAboveKeyboard(page, search);
    await visibleAboveKeyboard(page, result);
    await tap(page, result);
  });
  await check('종목 상세', '.stock-detail', {
    touch: ['.trade-header button', '.acts button'], scroll: ['.stock-detail-scroll'],
  }, async () => {
    await checkIcon(page, '.stock-detail [aria-label="종목 목록으로"] .icon', 'back', { size: 20 });
    await checkOrderButton(page, '.stock-detail .act.sell', '매도');
    await checkOrderButton(page, '.stock-detail .act.buy', '매수');
    await checkWatchIcon(page, width);
  });
  await tap(page, '.stock-detail .act.buy');
  await check('매수 주문', order, {
    touch: ['.trade-header button', '.trade-quantity input', '.acts button'], scroll: ['.trade-order-scroll'],
  }, async () => {
    await checkOrderButton(page, `${order} .acts button`, '매수');
  });
  await tap(page, `${order} .trade-quantity input`);
  await page.send('Input.insertText', { text: '1' });
  await keyboard(page, width, height, 'order', 'visual', async () => {
    await visibleAboveKeyboard(page, `${order} input`);
    await visibleAboveKeyboard(page, `${order} .trade-estimate strong`);
    await visibleAboveKeyboard(page, `${order} .acts button`);
  });
  assert.ok(await page.eval('document.querySelector(".order-shortcuts").getClientRects().length'), '키보드를 닫으면 빠른 수량 복귀');
  await keyboard(page, width, height, 'order', 'layout', async () => {
    await visibleAboveKeyboard(page, `${order} input`);
    await visibleAboveKeyboard(page, `${order} .acts button`);
    await tap(page, `${order} .acts button`);
  });
  await check('매수 완료', '.trade-done', { touch: ['.acts button'] });
  await tap(page, '.trade-done .acts button');
  await tap(page, '.stock-detail .act.sell');
  await check('매도 주문', order, {
    touch: ['.trade-header button', '.trade-quantity input', '.acts button'], scroll: ['.trade-order-scroll'],
  }, async () => {
    await checkOrderButton(page, `${order} .acts button`, '매도');
  });
  await tap(page, `${order} .trade-quantity input`);
  await page.send('Input.insertText', { text: '1' });
  await keyboard(page, width, height, 'order', 'visual', async () => {
    const back = `${order} .trade-header [aria-label="종목 화면으로"]`;
    await visibleAboveKeyboard(page, back);
    await visibleAboveKeyboard(page, `${order} input`);
    await visibleAboveKeyboard(page, `${order} .acts button`);
    await tap(page, back);
  });
  await tap(page, '.stock-detail .act.sell');
  await tap(page, `${order} .trade-quantity input`);
  await page.send('Input.insertText', { text: '1' });
  await keyboard(page, width, height, 'order', 'layout', async () => {
    await visibleAboveKeyboard(page, `${order} .acts button`);
    await tap(page, `${order} .acts button`, '1주 매도');
  });
  await waitFor(page, 'document.querySelector(".trade-done")?.textContent.includes("1주를 매도했어요")', '키보드 위 매도 버튼으로 체결');
  await tap(page, '.trade-done .acts button');
  await backToDiscover(page);
  await tap(page, `${sheet} ${stockClose}`);
  await tap(page, '.chapter-more-button');
  await tap(page, settingsTab);
  const askToLeave = async () => {
    await tap(page, exitButton, '게임 나가기');
    await waitFor(page, `document.activeElement?.closest(${JSON.stringify(exitConfirm)}) &&
      document.activeElement.textContent.trim() === '계속하기'`, '나가기 확인창의 기본 초점은 계속하기');
    await checkConfirmationCopy(page, exitConfirm, '게임에서 나가시겠어요?', '진행을 저장하고 로비로 돌아가요.');
    assert.equal(await page.eval('!!document.querySelector(".lobby-continue")'), false, '확인 전에는 게임에 머무름');
  };
  const stillInSettings = () => waitFor(page, `!document.querySelector(${JSON.stringify(exitConfirm)}) &&
    document.querySelector('${settingsTab}')?.getAttribute('aria-selected') === 'true' &&
    document.activeElement === document.querySelector('${exitButton}')`, '나가기를 취소한 뒤 설정 탭과 게임 나가기 버튼 초점에 복귀');
  await askToLeave();
  await check('게임 나가기 확인', exitConfirm, { targets: ['h2'], touch: ['button'] }, async () => {
    assert.ok(await page.eval(`document.querySelector('${exitButton}').closest('[inert]') !== null`), '확인창 뒤 설정 조작 차단');
    await pressKey(page, 'Tab', 9);
    assert.equal(await page.eval('document.activeElement.textContent.trim()'), '로비로 나가기');
    await pressKey(page, 'Tab', 9);
    assert.equal(await page.eval('document.activeElement.textContent.trim()'), '계속하기');
  });
  await captureConfirmation(page, `${width}-exit-confirm`, exitConfirm);
  await checkActionHeights(page, `${width} 게임 나가기 확인`, `${exitConfirm} .btn`);
  await tap(page, `${exitConfirm} button`, '계속하기');
  await stillInSettings();
  await askToLeave();
  await pressKey(page, 'Escape', 27);
  await stillInSettings();
  await askToLeave();
  await page.eval('void history.back()');
  await stillInSettings();
  await askToLeave();
  await tap(page, `${exitConfirm} button`, '로비로 나가기');
  await waitFor(page, '!!document.querySelector(".lobby-continue")', '이어하기 로비');
  const lobbyWardrobe = `.lobby-wardrobe${savedLook}`;
  const wardrobeVisible = wardrobeLayers(lobbyWardrobe,
    'hair', 'outfit', 'bottom', 'hoodie-collar', 'accessory', 'reflection-outfit', 'reflection-bottom');
  await waitFor(page, wardrobeVisible, '로비의 네 부위 선택과 웅덩이 반사');
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(page, wardrobeVisible, '새로고침 후 로비 착용 유지');
  await check('이어하기 로비', '.lobby', lobbyLayout, () => checkRankingButton(page));
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-wardrobe-lobby.png`));
  const askToRestart = async () => {
    await tap(page, restartButton);
    await waitFor(page, `document.activeElement?.closest(${JSON.stringify(restartConfirm)}) &&
      document.activeElement.textContent.trim() === '취소'`, '새로 시작 확인창의 기본 초점은 취소');
  };
  const stillInLobby = () => waitFor(page, `!document.querySelector(${JSON.stringify(restartConfirm)}) &&
    document.activeElement === document.querySelector('${restartButton}')`, '새로 시작을 취소하면 로비 버튼에 초점 복귀');
  await askToRestart();
  await check('새로 시작 확인', restartConfirm, { targets: ['h2'], touch: ['button'] }, async () => {
    await checkConfirmationCopy(page, restartConfirm, '새로 시작할까요?', '새로 시작하면 진행 중인 게임 기록이 지워져요.');
    assert.ok(await page.eval(`!!document.querySelector('${rankingButton}')?.closest('[inert]')`), '확인 창에서 랭킹 버튼 조작 차단');
    await pressKey(page, 'Tab', 9);
    assert.equal(await page.eval('document.activeElement.textContent.trim()'), '새로 시작');
    await pressKey(page, 'Tab', 9);
    assert.equal(await page.eval('document.activeElement.textContent.trim()'), '취소');
  });
  await captureConfirmation(page, `${width}-restart-confirm`, restartConfirm);
  await tap(page, `${restartConfirm} button`, '취소');
  await stillInLobby();
  await askToRestart();
  await pressKey(page, 'Escape', 27);
  await stillInLobby();
  await askToRestart();
  await tap(page, `${restartConfirm} button`, '새로 시작');
  await check('저장이 있는 이름 입력', '.lobby-name', { touch: ['#player-name', '.lobby-form-buttons button'] }, async label => {
    await checkNameForm(page, label);
  });
  await tap(page, '.lobby-form-buttons button', '뒤로');
  await tap(page, rankingButton);
  await waitFor(page, '!!document.querySelector(".life-rank-error")', '랭킹 오류 상태');
  await check('자산 랭킹 · 다시 시도', '.life-ranking', {
    touch: ['.life-rank-header button', '.life-rank-error button'], scroll: ['.life-rank-body'],
  });
  await page.eval('window.uiLayoutRankingReady = true');
  await tap(page, '.life-rank-error button');
  await waitFor(page, '!!document.querySelector(".life-rank-list")', '랭킹 목록');
  await check('자산 랭킹 · 기록', '.life-ranking', {
    targets: ['.life-rank-row', '.life-rank-name', '.life-rank-amount'],
    touch: ['.life-rank-header button', '.life-rank-own button'], scroll: ['.life-rank-body'],
  });
  // 등록된 패스키가 있는 브라우저에서 보이는 로그인 조작을 검사한다.
  await page.eval('localStorage.setItem("stuck-again-today-chapters:account-passkey", "layout-tester")');
  await tap(page, '.life-rank-own button', '로그인');
  const account = '.ac-modal';
  await check('랭킹 계정 · 로그인', account, {
    targets: ['.ac-form button'], touch: ['.ac-head button', '.ac-field', '.ac-fpbtn'],
  }, async () => {
    await checkIcon(page, '.ac-fpbtn .icon', 'fingerprint', { size: 26 });
    assert.equal(await page.eval('document.querySelector(".ac-fpbtn").textContent.trim()'), '기기 인증으로 로그인');
  });
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-passkey.png`));
  await accountKeyboard(page, width, height, 'visual');
  await tap(page, `${account} button`, '비밀번호를 잊었어요');
  await check('랭킹 계정 · 비밀번호 재설정', account, {
    targets: ['.ac-form button', '.ac-field'], touch: ['.ac-head button'],
  });
  await accountKeyboard(page, width, height, 'layout');
  await tap(page, `${account} [aria-label="로그인으로"]`);
  await waitFor(page, `document.activeElement?.closest('${account}[aria-label="로그인"]') &&
    document.activeElement.textContent.trim() === '비밀번호를 잊었어요'`, '재설정에서 로그인과 원래 조작으로 초점 복귀');
  await tap(page, `${account} button`, '간단 가입');
  await check('랭킹 계정 · 가입', account, {
    targets: ['.ac-form button', '.ac-field'], touch: ['.ac-head button'],
  });
  await accountKeyboard(page, width, height, 'visual');
  await tap(page, `${account} [aria-label="닫기"]`);
  await tap(page, '.life-rank-header [aria-label="뒤로"]');
  await waitFor(page, `${focusedRankingButton} && !!document.querySelector('.lobby-continue')`, '이어하기 로비의 랭킹 버튼으로 복귀');

  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
  await tap(page, wardrobeOpen);
  await choose('outfit', 'puffer');
  await choose('bottom', 'jeans');
  await choose('accessory', 'headset');
  await waitFor(page, wardrobeLayers(`${wardrobe} .character-portrait${defaultLook}`, 'hair', 'accessory'), '옷장에서 헤드셋 미리보기');
  await appearanceShot('headset-wardrobe');
  await tap(page, `${wardrobe} ${wardrobeClose}`, '닫기');
  const headsetPortrait = wardrobeLayers(`${portrait}${defaultLook}`, 'hair', 'accessory');
  await waitFor(page, headsetPortrait, '하단 닫기 뒤 내 정보에 헤드셋 표시');
  assert.ok(await page.eval(restoreWardrobeFocus), '하단 닫기 뒤 열기 버튼에 초점 복귀');
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-headset-info.png`));
  await tap(page, `${menu} ${tabs}`, '설정');
  await askToLeave();
  await tap(page, `${exitConfirm} button`, '로비로 나가기');
  await waitFor(page, defaultHeadsetLobby, '저장한 헤드셋이 로비에 표시');
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(page, `!!document.querySelector('.lobby-continue') && ${defaultHeadsetLobby}`, '새로고침 후 로비에 헤드셋 표시');
  if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-headset-lobby.png`));
  await tap(page, '.lobby-continue');
  await tap(page, '.chapter-more-button');
  await tap(page, `${menu} ${tabs}`, '내 정보');
  await waitFor(page, headsetPortrait, '이어하기 뒤 내 정보에 헤드셋 유지');
}

let server, page;
try {
  if (!BASE) {
    server = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: 'out/chapters' },
      preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  }
  const base = BASE ?? server.resolvedUrls.local[0];
  page = await launch({ port: Number(CHROME_PORT ?? 9498) });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${Date.now()}; (${stubLifeApi})();` });
  for (const [width, height] of [[320, 568], [360, 780], [390, 844]]) {
    try {
      await play(page, base, width, height);
    } catch (error) {
      failures.push(new Error(`${width}×${height} 플레이 경로 중단: ${error.message}`));
      if (LAYOUT_SHOTS) await page.shot(join(LAYOUT_SHOTS, `${width}-route.png`));
    }
  }
} finally {
  page?.close();
  await server?.close();
}
if (failures.length) {
  for (const error of failures) console.error(error.message);
  process.exitCode = 1;
}
