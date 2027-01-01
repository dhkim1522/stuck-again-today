import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer as openPort } from 'node:net';
import { join } from 'node:path';
import { createServer } from 'vite';
import { sharedComponents } from '../../scripts/policy/ui-registry.mjs';
import { CHROME, launch, sleep } from '../lib/chrome.mjs';

const host = '127.0.0.1';
const output = 'out/design-review/catalog';
const catalogPath = 'tests/design/catalog.html';
const viewports = [[320, 568], [390, 844]];
const check = name => `[data-check="${name}"]`;
const specimen = name => `[data-specimen="${name}"]`;
const element = selector => `document.querySelector(${JSON.stringify(selector)})`;
const dialog = '[role="dialog"][data-specimen="ConfirmationDialog"]';
const cancel = `${dialog} button:first-child`;
const confirm = `${dialog} button:last-child`;
const result = '#catalog-result';

function freePort() {
  const server = openPort();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, host, () => {
      const { port } = server.address();
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function waitFor(page, expression) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (await page.eval(expression)) return;
    await sleep(50);
  }
  throw new Error(`카탈로그 상태 확인 시간 초과: ${expression}\n${page.logs.join('\n')}`);
}

async function click(page, selector) {
  const hit = await page.eval(`(() => {
    const control = ${element(selector)};
    if (!control) return;
    control.scrollIntoView({ block: 'nearest' });
    const { x, y, width, height } = control.getBoundingClientRect();
    const position = { x: x + width / 2, y: y + height / 2 };
    const target = document.elementFromPoint(position.x, position.y);
    return { position, hitsControl: control.contains(target), hit: target?.outerHTML.slice(0, 180) };
  })()`);
  assert.ok(hit?.hitsControl, `${selector} 터치 위치가 다른 요소와 겹침: ${hit?.hit}`);
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...hit.position });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...hit.position });
}

async function keyboard(page, key, shift = false) {
  const virtualKeys = { Enter: 13, Tab: 9, Escape: 27, ArrowRight: 39, Home: 36, End: 35, ' ': 32 };
  const printable = key === 'Enter' ? '\r' : key === ' ' ? key : undefined;
  const options = { key, modifiers: shift ? 8 : 0, windowsVirtualKeyCode: virtualKeys[key] };
  await page.send('Input.dispatchKeyEvent', {
    ...options, type: 'keyDown', text: printable, unmodifiedText: printable,
  });
  await page.send('Input.dispatchKeyEvent', { ...options, type: 'keyUp' });
}

async function expectFocus(page, selector, visible = false) {
  await waitFor(page, `document.activeElement === ${element(selector)}`);
  if (visible) {
    assert.ok(await page.eval(`document.activeElement.matches(':focus-visible') &&
      getComputedStyle(document.activeElement).outlineStyle !== 'none'`), `${selector} 초점 표시`);
  }
}

async function checkResult(page, value) {
  await waitFor(page, `${element(result)}.textContent === ${JSON.stringify(value)}`);
}

async function getAttribute(page, selector, name) {
  return page.eval(`${element(selector)}.getAttribute(${JSON.stringify(name)})`);
}

async function capture(page, name) {
  await page.eval(`Promise.all([document.fonts.ready, ...document.getAnimations()
    .filter(animation => animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))])
    .then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))`);
  await page.shot(join(output, `${name}.png`));
}

async function inspectCatalog(page, url, size, actions) {
  const [width, height] = size;
  const sizeName = size.join('x');
  const logStart = page.logs.length;
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await page.send('Page.navigate', { url });
  await waitFor(page, 'Boolean(document.querySelector("#registry article"))');
  await page.eval('document.fonts.ready.then(() => true)');

  assert.equal(await page.eval('innerWidth'), width);
  assert.equal(await page.eval('innerHeight'), height);
  assert.ok(await page.eval(`(() => {
    const scroller = document.querySelector('#catalog');
    return scroller.scrollWidth === scroller.clientWidth && scroller.scrollHeight > scroller.clientHeight;
  })()`), `${sizeName} 카탈로그 가로 잘림`);
  assert.deepEqual(await page.eval(`[...document.querySelectorAll('[data-action]')].map(node => node.dataset.action)`),
    actions.map(action => action.id));

  const shown = new Set(await page.eval(`[...document.querySelectorAll('[data-specimen]')].map(node => node.dataset.specimen)`));
  const openOnDemand = new Set(['ConfirmationPanel', 'ConfirmationDialog', 'LifeChoiceDialog', 'PlaceResult', 'FullVersionDialog']);
  assert.deepEqual(shown, new Set([...sharedComponents].filter(name => !openOnDemand.has(name))));
  await capture(page, sizeName);

  // 창의 주 버튼과 장면 위 버튼은 각자의 높이 토큰을 그대로 쓴다.
  const heights = await page.eval(`(() => {
    const token = name => {
      const probe = document.createElement('div');
      probe.style.height = 'var(' + name + ')';
      document.querySelector('#catalog').append(probe);
      const value = probe.getBoundingClientRect().height;
      probe.remove();
      return value;
    };
    const height = selector => document.querySelector(selector).getBoundingClientRect().height;
    return {
      action: token('--ui-action-size'), scene: token('--ui-scene-action-size'),
      primary: height('[data-check="primary"]'), secondary: height('[data-check="secondary"]'),
      buy: height('[data-check="buy"]'), sceneButton: height('[data-check="scene"]'),
    };
  })()`);
  for (const name of ['primary', 'secondary', 'buy']) assert.equal(heights[name], heights.action, `${sizeName} ${name} 높이`);
  assert.equal(heights.sceneButton, heights.scene, `${sizeName} 장면 버튼 높이`);

  await click(page, '[data-section="selection"]');
  await waitFor(page, 'location.hash === "#selection" && document.querySelector("#selection").getBoundingClientRect().top < 30');
  const tab = index => `#sample-tab-${index}`;
  await click(page, tab(0));
  await keyboard(page, 'ArrowRight');
  await expectFocus(page, tab(1), true);
  assert.equal(await getAttribute(page, tab(1), 'aria-selected'), 'true');
  assert.equal(await getAttribute(page, tab(0), 'tabindex'), '-1');
  assert.equal(await page.eval(`${element('#sample-panel-1')}.hidden`), false);
  await keyboard(page, 'Home');
  await expectFocus(page, tab(0), true);
  await keyboard(page, 'End');
  await expectFocus(page, tab(1), true); // 비활성 탭을 건너뛴다.
  assert.ok(await page.eval(`${element(tab(2))}.disabled`));
  await capture(page, `${sizeName}-selection`);

  const filterGroup = specimen('CompactFilterButton');
  const owned = `${filterGroup} button:first-child`;
  const favorites = `${filterGroup} button:nth-child(2)`;
  const fill = selector => page.eval(`getComputedStyle(${element(selector)}, '::before').backgroundColor`);
  const selectedFill = await fill(owned);
  assert.notEqual(selectedFill, await fill(favorites));
  await click(page, favorites);
  assert.equal(await getAttribute(page, favorites, 'aria-pressed'), 'true');
  assert.equal(await getAttribute(page, owned, 'aria-pressed'), 'false');
  assert.equal(await fill(favorites), selectedFill);

  await click(page, check('disclosure'));
  assert.equal(await getAttribute(page, check('disclosure'), 'aria-expanded'), 'true');
  assert.equal(await page.eval(`${element('#catalog-disclosure')}.hidden`), false);
  await keyboard(page, 'Enter');
  await waitFor(page, `${element('#catalog-disclosure')}.hidden`);

  // 합산 요약은 접힌 채 시작하고, 누르면 같은 자리에서 내용을 연다.
  for (const name of ['summary-details', 'summary-details-line']) {
    const button = `${check(name)} .ui-disclosure-button`;
    const content = `${check(name)} .summary-content`;
    assert.equal(await getAttribute(page, button, 'aria-expanded'), 'false', `${name} 처음 상태`);
    assert.equal(await page.eval(`${element(content)}.hidden`), true, `${name} 처음 내용`);
    const top = await page.eval(`${element(button)}.getBoundingClientRect().top`);
    await click(page, button);
    assert.equal(await getAttribute(page, button, 'aria-expanded'), 'true', `${name} 펼침`);
    assert.equal(await page.eval(`${element(content)}.hidden`), false, `${name} 펼친 내용`);
    assert.equal(await page.eval(`${element(button)}.getBoundingClientRect().top`), top, `${name} 버튼 위치`);
    await keyboard(page, 'Enter');
    await waitFor(page, `${element(content)}.hidden`);
  }

  await click(page, check('secondary'));
  await checkResult(page, '닫기');
  await keyboard(page, 'Tab');
  await expectFocus(page, check('primary'), true);
  await keyboard(page, 'Enter');
  await checkResult(page, '확인');
  await click(page, check('disabled'));
  await checkResult(page, '확인');
  await keyboard(page, 'Tab');
  await expectFocus(page, check('buy'), true);

  for (const [name, label] of [['text', '이용 안내'], ['back', '목록으로'], ['scene', '잠자기']]) {
    await click(page, check(name));
    await checkResult(page, label);
  }
  await click(page, check('icon'));
  assert.equal(await getAttribute(page, check('icon'), 'aria-pressed'), 'true');
  await click(page, `${specimen('PanelHeader')} [aria-label="닫기"]`);
  await checkResult(page, '뉴스 닫기');
  await click(page, `${specimen('EmptyState')} button`);
  await checkResult(page, '종목 보기');

  await click(page, `${specimen('ActionLink')} [href="#catalog-top"]`);
  await waitFor(page, 'location.hash === "#catalog-top" && document.querySelector("#catalog-top").getBoundingClientRect().top < 30');
  await click(page, check('open-dialog'));
  await expectFocus(page, cancel);
  assert.equal(await page.eval(`(() => {
    const text = document.createRange();
    text.selectNodeContents(${element(confirm)});
    return text.getClientRects().length;
  })()`), 1, `${sizeName} 확인 단추 줄바꿈`);
  assert.equal(await getAttribute(page, dialog, 'aria-busy'), 'false');
  assert.equal(await getAttribute(page, '#catalog', 'inert'), '');
  await keyboard(page, 'Tab', true);
  await expectFocus(page, confirm, true);
  await keyboard(page, 'Tab');
  await expectFocus(page, cancel, true);
  await capture(page, `${sizeName}-confirmation`);
  await keyboard(page, 'Escape');
  await expectFocus(page, check('open-dialog'));

  await click(page, check('open-error'));
  await expectFocus(page, confirm);
  assert.match(await page.eval(`${element(`${dialog} [role="alert"]`)}.textContent`), /다시 시도/);
  await capture(page, `${sizeName}-error`);
  await keyboard(page, 'Enter');
  await waitFor(page, `${element(dialog)}?.getAttribute('aria-busy') === 'true'`);
  assert.equal(await page.eval(`[...${element(dialog)}.querySelectorAll('button:disabled')].length`), 2);
  await expectFocus(page, dialog);
  await keyboard(page, 'Tab');
  await expectFocus(page, dialog);
  await keyboard(page, 'Escape');
  assert.equal(await getAttribute(page, dialog, 'aria-busy'), 'true');
  await capture(page, `${sizeName}-busy`);
  await checkResult(page, '저장 완료');
  await expectFocus(page, check('open-error'));

  await click(page, check('open-legacy'));
  await expectFocus(page, cancel);
  assert.equal(await getAttribute(page, dialog, 'aria-labelledby'), 'catalog-logout');
  assert.equal(await getAttribute(page, dialog, 'aria-describedby'), null);
  assert.ok(await page.eval(`Boolean(${element(`${dialog} > span.title + span.txt`)})`));
  await keyboard(page, 'Tab', true);
  await expectFocus(page, confirm, true);
  await keyboard(page, 'Tab');
  await expectFocus(page, cancel, true);
  await keyboard(page, 'Tab');
  await expectFocus(page, confirm, true);
  await keyboard(page, 'Tab', true);
  await expectFocus(page, cancel, true);
  await keyboard(page, 'Escape');
  await expectFocus(page, check('open-legacy'));

  await click(page, check('open-legacy'));
  await expectFocus(page, cancel);
  const corner = { x: 4, y: 4 };
  assert.ok(await page.eval("document.elementFromPoint(4, 4).matches('.event-layer.set-layer > .scrim')"));
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...corner });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...corner });
  await expectFocus(page, check('open-legacy'));

  await click(page, check('read-result'));
  await expectFocus(page, '.place-result');
  assert.equal(await page.eval(`${element('.place-result .choice-amount')}.textContent`), '−28,000원');
  await capture(page, `${sizeName}-place-result`);
  const captionOutline = `getComputedStyle(${element('.place-result .cap')}).outlineStyle`;
  assert.equal(await page.eval(captionOutline), 'none', '마우스로 연 결과에는 초점 테두리가 없음');
  await keyboard(page, 'Enter');
  await waitFor(page, `!${element('.place-result')}`);
  await page.eval(`${element(check('read-result'))}.focus()`);
  await keyboard(page, 'Enter');
  await expectFocus(page, '.place-result');
  assert.equal(await page.eval(captionOutline), 'solid', '키보드로 연 결과의 자막 상자 초점 테두리');
  assert.equal(await page.eval(`getComputedStyle(${element('.place-result')}).outlineStyle`), 'none', '화면 가장자리에는 초점 테두리가 없음');
  await capture(page, `${sizeName}-place-result-focus`);
  await keyboard(page, 'Enter');
  await waitFor(page, `!${element('.place-result')}`);
  const life = '.life-choice-dialog';
  const lifeClose = `${life} [aria-label="생활 카드 닫기"]`;
  const lifeBody = `${life} .scene-event-content`;
  const lifeFirst = `${life} .life-choice-actions button:first-child`;
  const lifeLast = `${life} .life-choice-actions button:last-child`;
  await click(page, check('open-life'));
  await expectFocus(page, life);
  assert.equal(await getAttribute(page, life, 'aria-label'), '생활: 약속');
  assert.ok(await page.eval(`${element(lifeLast)}.disabled`));
  await keyboard(page, 'Tab');
  await expectFocus(page, lifeClose, true);
  await keyboard(page, 'Tab');
  await expectFocus(page, lifeBody);
  await keyboard(page, 'Tab');
  await expectFocus(page, lifeFirst, true);
  await keyboard(page, 'Tab');
  await expectFocus(page, lifeClose, true);
  await keyboard(page, 'Tab', true);
  await expectFocus(page, lifeFirst, true);
  await keyboard(page, 'Enter');
  await expectFocus(page, life);
  assert.equal(await getAttribute(page, life, 'aria-label'), '생활: 같이 걸을까');
  await keyboard(page, 'Escape');
  await expectFocus(page, life);
  assert.equal(await getAttribute(page, life, 'aria-label'), '생활: 약속');
  await keyboard(page, 'Escape');
  await waitFor(page, `!${element(life)} && !${element('#catalog')}.inert && !history.state?.inGame`);
  await expectFocus(page, check('open-life'));

  await click(page, check('open-life'));
  await expectFocus(page, life);
  await page.eval('history.back()');
  await waitFor(page, `!${element(life)} && !${element('#catalog')}.inert && !history.state?.inGame`);
  await expectFocus(page, check('open-life'));
  assert.deepEqual(page.logs.slice(logStart).filter(line => /^(EXCEPTION|error):/.test(line)), []);
  console.log(`${sizeName} · 공통 부품 ${shown.size + openOnDemand.size}개 · 등록 행동 ${actions.length}개 · 클릭, 키보드, 초점, 비활성 및 저장 상태 통과`);
}

assert.ok(CHROME, 'Chrome 실행 파일 경로를 CHROME에 지정하세요.');
const actions = JSON.parse(await readFile('docs/design-system/actions.json', 'utf8'));
const server = await createServer({
  cacheDir: 'node_modules/.vite-design-catalog',
  logLevel: 'error',
  server: { host, port: 0, strictPort: true, watch: null },
});
let page;
try {
  await server.listen();
  const url = new URL(catalogPath, server.resolvedUrls.local[0]).href;
  page = await launch({ port: Number(process.env.CHROME_PORT ?? await freePort()) });
  for (const size of viewports) await inspectCatalog(page, url, size, actions);
} finally {
  page?.close();
  await server.close();
}
