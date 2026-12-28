// npm run build:chapters && node tests/chapter-recovery-play.mjs
// RECOVERY_SITE uses a deployed build with isolated storage and blocked API requests.
// RECOVERY_BUILD and RECOVERY_SHOTS override the static build and evidence directories.
// RECOVERY_REBUY_ONLY=1 runs just the low-debt recovery and first cash purchase.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer as portProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { observeAudio } from './lib/audio.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { effects, musicOscillators, placeAudio } from './lib/place-audio.mjs';
import { recoveryFixtures, recoverySlot } from './lib/recovery-fixtures.mjs';
import { checkSideJobIcon, checkSideJobReceipt, sideJobReceipt } from './lib/side-job-receipt.mjs';
import {
  holdShiftClock, observeShift, resetShiftClock, runShiftClock, setShiftElapsed, shiftClockOut,
  verifyShiftCompletion, verifyShiftProgress, waitForShiftFrame,
} from './lib/shift-play.mjs';

const shots = resolve(process.env.RECOVERY_SHOTS ?? 'out/life-recovery/integrated/recovery');
const build = resolve(process.env.RECOVERY_BUILD ?? 'out/chapters');
const host = '127.0.0.1';
const real = 1_800_000_000_000;
const rebuyOnly = process.env.RECOVERY_REBUY_ONLY === '1';
const viewports = rebuyOnly ? [[390, 844]] : [[320, 568], [390, 844]];
const panel = '.recovery-settlement';
const menu = '.chapter-more-button';
const assets = '.chapter-more [id$="-assets"]:not([hidden])';
const lifeButton = 'button[aria-label="생활하기"]';
const sleepButton = 'button.sleep';
const assetStrip = '.sheet .peek-row';
const evening = '.evening-life-panel[role="dialog"]';
const detail = evening + ' .evening-life-detail';
const startButton = detail + ' .evening-life-start';
const closeButton = evening + ' button[aria-label="닫기"]';
const backButton = evening + ' button[aria-label="목록으로"]';
const tabs = evening + ' [role="tab"]';
const cards = evening + ' button[data-evening-action]';
const action = kind => `${cards}[data-evening-action="${kind}"]`;
const budgetResult = evening + ' .recovery-evening-result[data-recovery-action="budgetWeek"]';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const focused = selector => `document.activeElement === ${query(selector)}`;
const cueCount = rate => `audioNotes.filter(note => note.kind === 'effect' && note.rate === ${rate}).length`;
const settlementCues = cueCount(330);
const shiftCues = cueCount(1047);
const stored = `(${recoverySlot})()`;
const won = amount => amount.toLocaleString('ko-KR') + '원';
// 한 표의 금액은 모두 만 원으로 나누어질 때만 줄인다 (src/ui/format.ts choiceWon).
const compact = (amount, together = [amount]) => amount && together.every(value => value % 10_000 === 0)
  ? `${(amount / 10_000).toLocaleString('ko-KR')}만 원` : won(amount);
const signed = amount => amount > 0 ? '+' + won(amount) : won(amount);
const clockText = at => [Math.floor(at / 60) % 24, at % 60].map(n => String(n).padStart(2, '0')).join(':');
let browser, source, app, site, phase = '초기화', size;
const report = [];
const eveningAudio = {};
const shiftActivity = {};
let audio;
const layoutIssues = [];
const network = { blocked: [], errors: [] };

function freePort() {
  const probe = portProbe();
  return new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function waitFor(expr, label, timeout = 12_000) {
  const until = performance.now() + timeout;
  do {
    const value = await browser.eval(expr).catch(() => undefined);
    if (value) return value;
    await sleep(70);
  } while (performance.now() < until);
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1350)}\n${browser.logs.slice(-4).join('\n')}`);
}

async function tap(selector, label) {
  const point = await waitFor(`(() => {
    const label = ${JSON.stringify(label ?? null)};
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(node =>
      !node.disabled && node.getAttribute('aria-disabled') !== 'true' && !node.closest('[inert]') &&
      node.getClientRects().length && (!label || node.innerText.trim() === label || node.getAttribute('aria-label') === label));
    if (!el) return null;
    el.scrollIntoView({ block: 'nearest' });
    const { x, y, width, height } = el.getBoundingClientRect();
    const point = { x: x + width / 2, y: y + height / 2 };
    return el.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
  })()`, label ?? selector);
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function key(name, windowsVirtualKeyCode, modifiers = 0) {
  const params = { key: name, code: name, windowsVirtualKeyCode, modifiers };
  await browser.send('Input.dispatchKeyEvent', { ...params, type: 'rawKeyDown' });
  await browser.send('Input.dispatchKeyEvent', { ...params, type: 'keyUp' });
}

async function back() {
  await waitFor('history.state?.inGame', '생활 창의 브라우저 뒤로 가기 단계');
  await browser.eval('history.back()');
}

async function navigate(url) {
  await browser.send('Page.navigate', { url });
  await waitFor(`location.href === ${JSON.stringify(url)} && document.readyState !== 'loading'`, url);
}

async function isolateNetwork() {
  const origin = new URL(site).origin;
  await browser.send('Network.enable');
  await browser.send('Network.setBypassServiceWorker', { bypass: true });
  browser.on('Fetch.requestPaused', async ({ requestId, request }) => {
    const url = new URL(request.url);
    try {
      if (url.origin === origin && url.pathname === '/__recovery_fixture__') {
        await browser.send('Fetch.fulfillRequest', {
          requestId, responseCode: 200,
          responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
          body: Buffer.from('<!doctype html><title>재기 검수 저장</title>').toString('base64'),
        });
      } else if (url.origin !== origin || !['GET', 'HEAD'].includes(request.method) ||
        /(?:^|\/)(api|account|rankings?|life-runs)(?:\/|$)/i.test(url.pathname)) {
        network.blocked.push(`${request.method} ${url.origin}${url.pathname}`);
        await browser.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
      } else {
        await browser.send('Fetch.continueRequest', { requestId });
      }
    } catch (error) {
      // Chrome dismisses paused subresources when a navigation replaces their document.
      if (error.message !== 'Invalid InterceptionId.') network.errors.push(error.message);
    }
  });
  await browser.send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
  // Prevent the worker from initiating its own requests outside the inspected page target.
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (navigator.serviceWorker) ServiceWorkerContainer.prototype.register = async () => { throw new DOMException('Browser check', 'NotAllowedError'); };`,
  });
}

async function resume(fixture) {
  await navigate(new URL('/__recovery_fixture__', site).href);
  await browser.eval(`sessionStorage.removeItem('recoveryFixtureElapsed'); localStorage.removeItem('stuck-again-today-chapters:open');
    (${recoverySlot})(${JSON.stringify(fixture)})`);
  await navigate(site);
  await continueGame();
}

async function continueGame() {
  await tap('.lobby-continue', '이어하기');
  await waitFor(exists('.hud .clock'), '이어하기 뒤 시계');
}

async function reload() {
  await browser.send('Page.reload', { ignoreCache: true });
  await continueGame();
}

async function saveWith(predicate, label) {
  return waitFor(`${stored}.then(progress => progress && (${predicate}) && progress)`, label);
}

async function shot(name) {
  await browser.eval("document.fonts.ready.then(() => true)");
  await waitFor(`(() => {
    const canvas = document.querySelector('#scene');
    if (!canvas) return false;
    const fades = canvas.parentElement.querySelectorAll(':scope > .cover, :scope > .night');
    if ([...fades].some(el => Number(getComputedStyle(el).opacity) > 0.05)) return false;
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    const colors = new Set();
    for (let offset = 0; offset < pixels.length; offset += 137 * 4) {
      colors.add(pixels[offset] * 65536 + pixels[offset + 1] * 256 + pixels[offset + 2]);
    }
    return colors.size >= 12;
  })()`, '실제 도트 장면 디코딩과 캔버스 렌더링');
  return browser.shot(resolve(shots, `${size}-${name}.png`));
}

async function rows(selector) {
  return browser.eval(`[...${query(selector)}.querySelectorAll('dt')].map(el => [el.innerText.trim(), el.nextElementSibling.innerText.trim()])`);
}

async function showPanel(state) {
  const selector = `${panel}[data-phase="${state}"]`;
  await waitFor(exists(selector), state + ' 결산');
  await fit(selector, 'h3, dl > div, p');
  return selector;
}

async function fit(root, selectors) {
  const issues = await browser.eval(`(() => {
    const root = ${query(root)};
    const nodes = [root, ...root.querySelectorAll(${JSON.stringify(selectors)})];
    return nodes.flatMap(el => {
      const r = el.getBoundingClientRect();
      const horizontallyVisible = r.left >= -1 && r.right <= innerWidth + 1;
      const fits = el.scrollWidth <= el.clientWidth + 1;
      return horizontallyVisible && fits ? [] : [el.innerText.slice(0, 50)];
    });
  })()`);
  assert.deepEqual(issues, [], '패널 또는 문구가 화면 너비를 넘음');
}

async function checkButtons(selectors, layout = 'dialog') {
  // Scaled 44px controls can return a subpixel measurement such as 43.99998px.
  const minimumTouchSize = 44 - 0.001;
  const bounds = await browser.eval(`[...${JSON.stringify(selectors)}].map(selector => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const style = getComputedStyle(el);
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height,
      background: style.backgroundColor, color: style.color, shadow: style.boxShadow,
      surface: (() => {
        for (let node = el; node; node = node.parentElement) {
          const color = getComputedStyle(node).backgroundColor;
          if (!color.endsWith(', 0)') && color !== 'transparent') return color;
        }
      })(),
      hit: el.contains(hit), width: innerWidth, screen: innerHeight };
  })`);
  for (const [index, r] of bounds.entries()) {
    if (!r || r.height < minimumTouchSize || r.right - r.left < minimumTouchSize || r.top < -1 || r.bottom > r.screen + 1 ||
        r.left < -1 || r.right > r.width + 1 || !r.hit) {
      layoutIssues.push({ size, phase, selector: selectors[index], reason: '가시 영역과 실제 44px 터치 크기', bounds });
    }
  }
  for (const [index, first] of bounds.entries()) {
    for (const second of bounds.slice(index + 1)) {
      if (first && second && Math.min(first.right, second.right) - Math.max(first.left, second.left) > 0.5 &&
          Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > 0.5) {
        layoutIssues.push({ size, phase, reason: '저녁 조작 영역 겹침', bounds });
      }
    }
  }
  if (layout === 'scene') {
    const peek = await waitFor(`${query(assetStrip)}?.closest('.sheet').getBoundingClientRect().top`, '장면 하단 자산 띠');
    if (bounds.some(r => r?.bottom > peek + 0.5)) {
      layoutIssues.push({ size, phase, reason: '저녁 버튼과 하단 자산 띠 겹침', bounds, assetStripTop: peek });
    }
    if (bounds.length > 1 && bounds.every(Boolean)) {
      const [life, sleep] = bounds;
      assert.ok(life.right <= sleep.left && Math.abs(life.top - sleep.top) <= 1, '생활하기와 잠자기가 왼쪽부터 한 줄에 표시됨');
    }
  }
  return bounds;
}

function luminance(color) {
  const [red, green, blue] = color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function checkButtonColors(button, light) {
  const [red, green, blue] = button.background.match(/[\d.]+/g).slice(0, 3).map(Number);
  const background = luminance(button.background);
  const text = luminance(button.color);
  assert.ok(light ? red > green && green > blue && red > 185 : blue > green && green > red && blue < 130,
    `단추 바탕색 ${button.background}`);
  assert.ok((Math.max(background, text) + 0.05) / (Math.min(background, text) + 0.05) >= 4.5,
    `단추 글자 대비 ${button.color} / ${button.background}`);
}

// 선택 탭은 금빛 글자와 밑줄로 표시한다(UI_RULES 「선택 탭」, d3828be 공통 탭 통일).
// 선택 탭은 어두운 남색 바탕을 쓰고, 고르지 않은 탭은 바탕 없이 창의 어두운 남색 위에 놓인다.
function checkTabColors(selected, other) {
  checkButtonColors(selected, false);
  checkButtonColors({ ...other, background: other.surface }, false);
  const [red, green, blue] = selected.color.match(/[\d.]+/g).slice(0, 3).map(Number);
  assert.ok(red > green && green > blue && red > 185, `선택 탭 글자색 ${selected.color}`);
  assert.ok(/inset/.test(selected.shadow) && selected.shadow.includes(selected.color), `선택 탭 금빛 밑줄 ${selected.shadow}`);
  assert.ok(!other.shadow.includes(selected.color) && other.color !== selected.color, `고르지 않은 탭과 구분 ${other.color} / ${other.shadow}`);
}

async function openMenuTab(tab = 'assets', label = '자산') {
  await tap(menu);
  await tap(`.chapter-more-tabs [id$="-${tab}-tab"]`, label);
}

async function dismissSettlement() {
  await tap('.settle-modal [aria-label="결산 닫기"]');
  await waitFor(`!${query('.settle-modal')}`, '직접 닫은 결산');
  await waitFor(exists(sleepButton), '결산 뒤 잠자기');
}

async function planAt55(fixtures) {
  await resume(fixtures.plan);
  await openMenuTab();
  const selector = '.nb-retirement-plan';
  await waitFor(exists(selector), '55세 은퇴 준비');
  await browser.eval(`${query(selector)}.scrollIntoView({block:'nearest'})`);
  await fit(selector, 'h2, dt, dd, p');
  const actual = await rows(selector);
  const { cash, stocks, debt } = fixtures.assets;
  const { expenses } = fixtures.retirement;
  assert.ok(stocks > 0 && expenses > 0);
  const available = cash + stocks - debt;
  const balance = available - expenses;
  const plan = [expenses, available, balance];
  assert.deepEqual(actual, [
    ['67세 한 해 기본 지출', compact(expenses, plan)], ['현재 정리 예상액', compact(available, plan)],
    [balance < 0 ? '예상 부족액' : '예상 여유액', compact(Math.abs(balance), plan)],
  ]);
  assert.match(await browser.eval(`${query(selector)}.innerText`), /현금.*주식 평가.*지금 기준 예상/s);
  await shot('55-plan');
  return actual;
}

async function openGrace(fixtures) {
  await resume(fixtures.grace);
  const selector = await showPanel('grace');
  const close = fixtures.grace.account.days.at(-1);
  const actual = await rows(selector);
  assert.deepEqual(actual, [['미납 생활비', won(-close.cash)], ['순자산', signed(close.total)], ['남은 유예', '거래일 5일']]);
  assert.match(await browser.eval(`${query('.settle-modal .top')}.innerText`), /20:00/);
  assert.equal((await browser.eval(stored)).account.recovery.phase, 'normal', '열린 결산에서는 아직 유예가 시작되지 않음');
  await shot('67-grace');
  await waitFor(`${settlementCues} === 1`, '위기 결산 효과음 한 번');
  await dismissSettlement();
  const graceDay = close.day;
  const saved = await saveWith(`progress.play.seen.includes("settle:${graceDay}") &&
    progress.account.recovery.lastConfirmed === ${graceDay}`, '첫 유예 직접 닫기 저장');
  assert.equal(saved.account.recovery.remaining, 5);
  assert.equal(saved.account.recovery.events.filter(event => event.kind === 'grace').length, 1);
  await reload();
  await waitFor(exists(sleepButton), '유예는 다시 닫지 않아도 저녁으로 복귀');
  assert.equal(await browser.eval(`Boolean(${query('.settle-modal')})`), false);
  assert.deepEqual((await browser.eval(stored)).account.recovery, saved.account.recovery);
  return actual;
}

async function checkSnapshotLabels(confirmed, capture) {
  const prefix = confirmed ? '정리 전 ' : '';
  const totalName = prefix + '총자산';
  const holdingsName = prefix + '보유 종목';
  const body = '.settle-modal .body';
  const holdings = `[...${query(body)}.querySelectorAll('.summary-pair > strong')]
    .find(label => label.innerText === ${JSON.stringify(holdingsName)})`;
  assert.equal(await browser.eval(`${query(body + ' .settle-total-label')}?.innerText`), totalName);
  assert.ok(await browser.eval(`Boolean(${holdings})`), holdingsName);
  if (!confirmed) return;
  const visible = await browser.eval(`(() => {
    const body = ${query(body)};
    const total = body.querySelector('.settle-total-label');
    const holding = ${holdings};
    const scroll = body.getBoundingClientRect();
    const heading = holding.getBoundingClientRect();
    const scale = scroll.height / body.offsetHeight;
    body.scrollTop += (heading.top - scroll.top) / scale - body.clientHeight / 2;
    const modal = body.closest('.settle-modal').getBoundingClientRect();
    const boxes = [total, holding].map(label => {
      const range = document.createRange();
      range.selectNodeContents(label);
      const r = range.getBoundingClientRect();
      return r.left >= scroll.left - 1 && r.right <= scroll.right + 1 &&
        r.top >= scroll.top - 1 && r.bottom <= scroll.bottom + 1;
    });
    const footer = document.querySelector('.settle-btns button').getBoundingClientRect();
    const footerHit = document.elementFromPoint(footer.x + footer.width / 2, footer.y + footer.height / 2);
    return { boxes, horizontal: body.scrollWidth <= body.clientWidth + 1,
      modal: modal.top >= 0 && modal.bottom <= innerHeight + 1,
      footer: footer.bottom <= innerHeight && Boolean(footerHit?.closest('.settle-btns')) };
  })()`);
  assert.deepEqual(visible, { boxes: [true, true], horizontal: true, modal: true, footer: true }, '정리 전 기록이 본문 안에 읽히고 닫기에 닿음');
  if (capture) await shot(capture + '-snapshot-labels');
  await browser.eval(`${query(body)}.scrollTo({ top: 0, behavior: 'instant' }); true`);
}

async function confirmBankruptcy(fixtures, capture = '67-bankruptcy') {
  await resume(fixtures.preview);
  const selector = await showPanel('preview');
  const { before, liquidated, adjusted, remaining } = fixtures.expected;
  assert.equal((await browser.eval(stored)).account.recovery.remaining, 1);
  const expectedRows = [
    ['정리 전 미납', won(before)], ['주식 정리', signed(liquidated)],
    ['채무 조정', signed(adjusted)], ['남은 채무', won(remaining)],
  ];
  assert.deepEqual(await rows(selector), expectedRows);
  await checkSnapshotLabels(false);
  await shot(capture + '-preview');
  await waitFor(`${settlementCues} === 1`, '마지막 유예 결산 효과음 한 번');
  await tap('.settle-btns button', '정리 내역 확인');
  const result = await showPanel('bankrupt');
  assert.deepEqual(await rows(result), expectedRows);
  const saved = await saveWith('progress.account.recovery.phase === "repaying"', '파산 확정 저장');
  const matches = entry => entry.kind === 'recoveryAdjustment' || entry.kind === 'sell';
  const entries = saved.account.ledger.filter(matches);
  assert.equal(saved.account.cash, -remaining);
  assert.deepEqual(saved.account.holdings, {});
  assert.deepEqual(entries.map(entry => [entry.kind, entry.amount]), [['sell', liquidated], ['recoveryAdjustment', adjusted]]);
  assert.equal(saved.account.recovery.events.filter(event => event.kind === 'bankrupt').length, 1);
  await shot(capture + '-result');
  await checkSnapshotLabels(true, capture);
  assert.equal(await browser.eval(settlementCues), 1, '정리 확정 때 같은 결산 효과음 반복 없음');
  await reload();
  await showPanel('bankrupt');
  assert.deepEqual(await rows(result), expectedRows, '정리 결과를 읽기 전에 재접속해도 같은 금액 표시');
  await checkSnapshotLabels(true);
  assert.equal(await browser.eval(settlementCues), 0, '같은 결산은 새로고침 뒤 효과음 반복 없음');
  assert.deepEqual((await browser.eval(stored)).account.ledger.filter(matches), entries, '재접속 중 파산과 조정 중복 방지');
  await dismissSettlement();
  const day = saved.play.clock.game.day;
  const dismissed = await saveWith(`progress.play.seen.includes("settle:${day}")`, '파산 보고 닫기 저장');
  assert.deepEqual(dismissed.account.ledger.filter(matches), entries);
  return dismissed;
}

async function expectTab(label, items) {
  await waitFor(`${query(tabs + '[aria-selected="true"]')}?.innerText.trim() === ${JSON.stringify(label)}`, label + ' 탭 선택');
  assert.deepEqual(await browser.eval(
    `[...document.querySelectorAll(${JSON.stringify(cards)})].map(card => card.dataset.eveningAction)`), items);
}

async function expectUnchanged(fixture) {
  const saved = await browser.eval(stored);
  assert.deepEqual(saved.play.clock.game, fixture.play.clock.game, '활동을 시작하기 전 게임 시계 건너뛰기 없음');
  assert.equal(await browser.eval(`${query('.hud .clock .crow .t14')}?.innerText`),
    clockText(fixture.play.clock.game.minute), '둘러보기 동안 화면 시계에 활동 시간이 더해지지 않음');
  assert.deepEqual(saved.account.ledger, fixture.account.ledger, '활동을 시작하기 전 장부 변화 없음');
  assert.deepEqual(saved.account.recovery, fixture.account.recovery);
  assert.equal(saved.account.cash, fixture.account.cash);
}

async function openEvening(dialog = evening) {
  await tap(lifeButton, '생활하기');
  await waitFor(`${query(dialog)}?.contains(document.activeElement)`, '생활 창 안쪽 첫 초점');
}

async function verifyEveningOptions(fixture) {
  const kinds = ['shopShift', 'budgetWeek'];
  await waitFor(focused(sleepButton), '결산 뒤 잠자기에 초점');
  const scene = await checkButtons([lifeButton, sleepButton], 'scene');
  for (const [index, button] of scene.entries()) checkButtonColors(button, index === 1);
  await shot('67-evening-actions');
  // The asset strip should still accept its own hit with two adjacent evening buttons.
  await tap(assetStrip);
  await waitFor(exists('.sheet.open'), '저녁 하단 자산 띠에서 주식 열기');
  await tap('.sheet.open [aria-label="주식 닫기"]');

  const overnight = await audio.mark();
  const [home] = await audio.hear(musicOscillators, overnight, '생활하기 전 밤의 집 다음 마디');
  const openMark = await audio.mark();
  await openEvening();
  await audio.hear(effects.notebookOpen, openMark, '생활 창을 열면 수첩 넘기는 효과음');
  await audio.count(effects.notebookOpen, openMark, 1, '생활 창을 처음 열 때 종이 효과음 한 번');
  await expectTab('오늘', kinds);
  let tabMark = await audio.mark();
  await tap(tabs, '오늘');
  await audio.count(effects.lifeTab, tabMark, 0, '이미 선택한 생활 탭을 누르면 전환음 없음');
  await key('ArrowRight', 39);
  await expectTab('부업', ['shopShift']);
  await audio.hear(effects.lifeTab, tabMark, '키보드로 다른 생활 탭을 열면 전환음');
  tabMark = await audio.mark();
  await key('ArrowLeft', 37);
  await expectTab('오늘', kinds);
  await audio.hear(effects.lifeTab, tabMark, '키보드로 돌아오는 생활 탭 전환음');
  await fit(evening, 'button, button strong, button span');
  assert.match(await browser.eval(`${query(action('shopShift'))}.innerText`), /자정까지 · 시급 2만 원/);
  assert.match(await browser.eval(`${query(action('budgetWeek'))}.innerText`), /30분.*하루 1만 원 절약/s);
  const tabButtons = [1, 2, 3].map(position => tabs + ':nth-of-type(' + position + ')');
  const list = await checkButtons([closeButton, ...tabButtons, ...kinds.map(action)]);
  checkTabColors(list[1], list[2]);
  await sleep(300);
  await shot('67-evening-today');

  const keyboardFocus = await browser.eval(`(() => {
    const panel = ${query(evening)};
    return [...panel.querySelectorAll('button')].filter(el => el.tabIndex >= 0 && !el.disabled).length;
  })()`);
  for (let index = 0; index <= keyboardFocus; index++) {
    await key('Tab', 9);
    assert.equal(await browser.eval(`${query(evening)}.contains(document.activeElement)`), true, 'Tab 순환이 생활 창 안에 머묾');
  }
  await key('Tab', 9, 8);
  assert.equal(await browser.eval(`${query(evening)}.contains(document.activeElement)`), true, 'Shift+Tab도 생활 창 안에 머묾');
  tabMark = await audio.mark();
  await tap(tabs, '부업');
  await expectTab('부업', ['shopShift']);
  await audio.hear(effects.lifeTab, tabMark, '눌러서 생활 탭을 바꾸는 전환음');
  await shot('67-evening-jobs');
  await tap(action('shopShift'));
  const shift = await verifyDetail('shopShift', '20:00', '자정');
  await tap(backButton, '목록으로');
  await expectTab('부업', ['shopShift']);
  await waitFor(focused(action('shopShift')), '가게 마감 상세 뒤로 뒤 부업 카드에 초점');

  await tap(tabs, '절약');
  await expectTab('절약', ['budgetWeek']);
  await shot('67-evening-savings');
  await tap(action('budgetWeek'));
  const budget = await verifyDetail('budgetWeek', '20:00', '20:30');
  await tap(backButton, '목록으로');
  await expectTab('절약', ['budgetWeek']);
  await waitFor(focused(action('budgetWeek')), '절약 취소 뒤 절약 카드에 초점');
  await expectUnchanged(fixture);

  await tap(action('budgetWeek'));
  await key('Escape', 27);
  await expectTab('절약', ['budgetWeek']);
  await waitFor(focused(action('budgetWeek')), 'Escape 뒤 절약 카드에 초점');
  await tap(action('budgetWeek'));
  await back();
  await expectTab('절약', ['budgetWeek']);
  await waitFor(focused(action('budgetWeek')), '브라우저 뒤로 뒤 절약 카드에 초점');
  await back();
  await waitFor(`!${query(evening)} && ${focused(lifeButton)}`, '목록에서 브라우저 뒤로 뒤 생활하기에 초점');
  await openEvening();
  await expectTab('오늘', kinds);
  await tap(action('shopShift'));
  await tap(closeButton, '닫기');
  await waitFor(`!${query(evening)} && ${focused(lifeButton)}`, '상세 닫기 뒤 생활하기에 초점');
  await expectUnchanged(fixture);
  const browsing = await audio.notes({}, openMark);
  assert.ok(browsing.filter(note => note.kind === 'music' && note.wave !== 'noise').every(note => note.bus === home.bus),
    '생활 창 목록·상세·재입장에서 밤의 집 배경음이 계속 이어짐');
  await audio.count(effects.shopClose, openMark, 0, '가게 마감 상세를 둘러보는 동안 확정음 없음');
  await audio.count(effects.savingPlan, openMark, 0, '절약 상세를 둘러보는 동안 확정음 없음');
  eveningAudio[size] = { browsing };
  return { scene, list, shift, budget };
}

async function verifyDetail(kind, from, to, capture) {
  const content = await waitFor(`${query(detail)}?.innerText`, kind + ' 상세');
  assert.match(content, new RegExp(`${from}\\s*→\\s*${to}`));
  if (kind === 'shopShift') {
    assert.match(content, /가게 마감 돕기[\s\S]*시급[\s\S]*2만 원/);
    await checkSideJobIcon(browser, detail + ' .evening-life-icon', kind);
  } else {
    assert.match(content, /일주일 절약[\s\S]*하루 절약액[\s\S]*1만 원/);
    assert.match(content, /7일간 절약액[\s\S]*7만 원/);
    assert.match(content, /주말 경마\s+관전만 가능/);
    assert.doesNotMatch(content, /절약 기간/);
  }
  await fit(evening, '.evening-life-detail, dt, dd, p, button');
  const bounds = await checkButtons([backButton, closeButton, startButton]);
  checkButtonColors(bounds[2], true);
  if (capture) await shot(capture);
  return bounds;
}

async function verifyAction(fixture, kind, minutes, amount, capture = '67-evening-', animate = false, clockOut = false) {
  const { minute } = fixture.play.clock.game;
  const shop = kind === 'shopShift';
  const completionCue = shop ? effects.shopClose : effects.savingPlan;
  const result = shop ? sideJobReceipt(kind) : budgetResult;
  const completionDialog = shop ? result : evening;
  const confirm = () => tap(completionDialog + ' button', '확인');
  const [home] = await audio.hear(musicOscillators, await audio.mark(), '저녁 행동을 선택하기 전 집 배경음');
  const actionMark = await audio.mark();
  await openEvening();
  await tap(tabs, kind === 'shopShift' ? '부업' : '절약');
  if (shop) await checkSideJobIcon(browser, action(kind) + ' .evening-life-icon', kind);
  await tap(action(kind));
  await verifyDetail(kind, clockText(minute), shop ? '자정' : clockText(minute + minutes), capture + kind + '-detail');
  await expectUnchanged(fixture);
  if (shop) {
    await holdShiftClock(browser);
    await observeShift(browser, kind, result);
  }
  await tap(startButton);
  const evidenceKey = animate ? kind + '-animated' : kind;
  if (shop) {
    shiftActivity[size] ??= {};
    const options = { browser, waitFor, kind, from: minute, art: /storeCounter[A-Za-z]*(?:-[^/]+)?\.png$/ };
    await waitForShiftFrame({ ...options, minutes: 0 });
    await saveWith('progress.play.activeSideJob?.kind === "shopShift"', '가게 시작 기록');
    await expectUnchanged(fixture);
    await runShiftClock(browser);
    const frames = await verifyShiftProgress(options, { reduced: !animate, checkBack: animate });
    await browser.shot(resolve(shots, `${size}-${capture}shop-shift-start.png`));
    await audio.count({ kind: 'effect', rate: 1047 }, actionMark, 0, '근무 중 입금음 없음');
    await audio.count(completionCue, actionMark, 0, '근무 중 마감 효과음 없음');
    if (clockOut) {
      await setShiftElapsed(browser, minutes * 125);
      frames.push(await waitForShiftFrame({ ...options, minutes }));
      await browser.shot(resolve(shots, `${size}-${capture}shop-shift-clock-out.png`));
      await tap(shiftClockOut(kind), '퇴근하기');
    } else {
      await setShiftElapsed(browser, (minutes - 1) * 125);
      frames.push(await waitForShiftFrame({ ...options, minutes: minutes - 1 }));
      await browser.shot(resolve(shots, `${size}-${capture}shop-shift-near-end.png`));
      await setShiftElapsed(browser, minutes * 125);
    }
    const timing = await verifyShiftCompletion({ ...options, audio, mark: actionMark, completionCue, income: amount > 0 });
    await resetShiftClock(browser);
    shiftActivity[size][capture + evidenceKey] = { ...timing, frames };
  } else if (animate) {
    await waitFor(exists('.choice-clock'), '정상 동작에서 절약 시간 연출');
    await audio.count(completionCue, actionMark, 0, '시간 연출이 끝나기 전 완료 효과음 없음');
  }
  await waitFor(exists(result), kind + ' 완료');
  const saved = await assertActionSaved(fixture, kind, minutes, amount);
  const shopEvents = saved.account.recovery.events.filter(event => event.kind === 'shopShift');
  if (shop) {
    assert.deepEqual(shopEvents.map(event => [event.amount, event.minute, event.startMinute, event.elapsedMs]),
      [[amount, minute + minutes, minute, minutes * 125]], '가게 완료 기록 한 건');
    assert.equal(saved.play.activeSideJob, undefined);
    assert.equal(saved.play.pendingShopDay, fixture.play.clock.game.day);
    await checkSideJobReceipt(browser, kind, shopEvents[0], minutes);
  } else {
    await verifyBudgetResult();
  }
  assert.equal(await browser.eval(exists(cards)), false, '완료 뒤 그날 다른 활동을 선택할 수 없음');
  await shot(capture + kind);
  if (shop) assert.equal(await browser.eval(shiftCues), Number(amount > 0), '가게 정산 금액에 맞는 입금음');
  await audio.hear(completionCue, actionMark, kind + ' 완료 효과음');
  await audio.hear(musicOscillators, await audio.mark(), '저녁 완료 화면에서도 집 배경음 계속 진행');
  assert.ok((await audio.notes(musicOscillators, actionMark)).every(note => note.bus === home.bus),
    '저녁 행동 시작부터 완료까지 집 배경음이 이어짐');
  eveningAudio[size] ??= {};
  eveningAudio[size][capture + evidenceKey] = await audio.notes({}, actionMark);
  if (shop && clockOut) {
    await reload();
    await waitFor(exists(result), '가게 일 미확인 정산부터 이어하기');
    await checkSideJobReceipt(browser, kind, shopEvents[0], minutes);
    await audio.count(completionCue, 0, 0, '미확인 정산 재개 시 마감음 중복 없음');
    assert.equal(await browser.eval(shiftCues), 0, '미확인 정산 재개 시 입금음 없음');
  }
  const samePageMark = shop && clockOut ? 0 : actionMark;
  const priorCompletionSounds = shop && clockOut ? 0 : 1;
  await confirm();
  await waitFor(`!${query(completionDialog)} && ${focused(sleepButton)}`, '완료를 확인하면 잠자기에 초점');
  await checkButtons([lifeButton, sleepButton], 'scene');
  if (shop) await passTime(saved.play.clock, minute + minutes + 4);
  await openEvening(completionDialog);
  await waitFor(exists(result), kind + ' 같은 저녁 완료 확인');
  assert.equal(await browser.eval(exists(cards)), false, '같은 저녁 완료 재열기에서 중복 선택 차단');
  if (shop) {
    await checkSideJobReceipt(browser, kind, shopEvents[0], minutes);
    await confirm();
    await waitFor(`!${query(result)} && ${focused(sleepButton)}`, '다시 연 가게 완료를 확인하면 잠자기에 초점');
  } else {
    await tap(closeButton, '닫기');
  }
  await audio.count(completionCue, samePageMark, priorCompletionSounds, '같은 저녁 완료 재열기에서 효과음 중복 없음');
  await reload();
  assert.equal(await browser.eval(exists(result)), false, '확인한 완료 창은 새로고침 때 자동 재표시되지 않음');
  await openEvening(completionDialog);
  await waitFor(exists(result), kind + ' 저장 뒤 재접속');
  if (shop) await checkSideJobReceipt(browser, kind, shopEvents[0], minutes);
  await audio.count(completionCue, 0, 0, '다시 열린 저녁 완료 화면에 확정음 없음');
  assert.equal(await browser.eval(exists(cards)), false, '저장 뒤 재접속에서도 중복 선택 차단');
  assert.equal(await browser.eval(shiftCues), 0, '가게 마감 영수증을 재확인할 때 같은 효과음 반복 없음');
  const reopened = (await browser.eval(stored)).account;
  assert.deepEqual(reopened.ledger, saved.account.ledger, '완료 창 재열기와 재접속에서 중복 입금 없음');
  assert.equal(reopened.cash, saved.account.cash);
  assert.deepEqual(reopened.recovery.events, saved.account.recovery.events, '완료 창 재열기와 재접속에서 사건 중복 없음');
  await confirm();
  return saved;
}

async function verifyBudgetResult() {
  await fit(budgetResult, 'strong, span');
  assert.match(await browser.eval(`${query(budgetResult)}.innerText`), /^일주일 절약 시작\s+\d+월 \d+일부터 \d+월 \d+일까지$/);
  const bounds = await browser.eval(`(() => {
    const result = ${query(budgetResult)};
    const card = result.getBoundingClientRect();
    const completion = result.parentElement;
    const parent = completion.getBoundingClientRect();
    const { paddingLeft, paddingRight } = getComputedStyle(completion);
    return { card: [card.left, card.right],
      content: [parent.left + parseFloat(paddingLeft), parent.right - parseFloat(paddingRight)] };
  })()`);
  assert.ok(bounds.card.every((edge, index) => Math.abs(edge - bounds.content[index]) <= 1),
    '절약 완료가 본문 폭을 채움 ' + JSON.stringify(bounds));
}

async function assertActionSaved(fixture, kind, minutes, amount) {
  const { day, minute } = fixture.play.clock.game;
  const saved = await saveWith(`progress.account.ledger.some(entry => entry.kind === "${kind}")`, kind + ' 장부 저장');
  assert.deepEqual(saved.play.clock.game, { day, minute: minute + minutes });
  const entries = saved.account.ledger.filter(entry => ['shopShift', 'budgetWeek', 'designatedDrive'].includes(entry.kind));
  assert.deepEqual(entries.map(entry => [entry.kind, entry.day, entry.minute, entry.amount]), [[kind, day, minute + minutes, amount]]);
  if (kind === 'shopShift') assert.deepEqual([entries[0].startMinute, entries[0].elapsedMs], [minute, minutes * 125]);
  assert.equal(saved.account.cash, fixture.account.cash + amount);
  assert.deepEqual(saved.account.days.at(-1), fixture.account.days.at(-1), '20시 결산을 저녁 행동으로 다시 계산하지 않음');
  return saved;
}

async function verifyEveningCutoff(fixture) {
  await resume(fixture);
  const clock = fixture.play.clock;
  await passTime(clock, 22 * 60 + 58);
  await openEvening();
  await tap(action('budgetWeek'));
  await verifyDetail('budgetWeek', '22:58', '23:28');
  await passTime(clock, 22 * 60 + 59);
  await verifyDetail('budgetWeek', '22:59', '23:29');
  await passTime(clock, 23 * 60);
  await waitFor(`!${query(evening)} && !${query(lifeButton)} && ${focused(sleepButton)}`, '23시에는 활동을 시작할 수 없고 잠자기로 복귀');
  const morning = await wakeAfterSleep(clock.game.day + 1);
  const kinds = ['shopShift', 'budgetWeek', 'designatedDrive'];
  assert.deepEqual(morning.account.ledger.filter(entry => kinds.includes(entry.kind)),
    fixture.account.ledger.filter(entry => kinds.includes(entry.kind)), '활동 마감까지 상세만 본 뒤 잠자면 새 활동 기록 없음');
}

async function verifyBudgetRace(fixture) {
  const race = '.weekend-race[data-phase="entries"]';
  const wager = race + ' .weekend-race-actions button:last-child';
  const openRace = async () => {
    await tap(sleepButton, '잠자기');
    await tap('.weekend-places .weekend-race-place');
    await tap(race + ' .weekend-race-entry[data-horse="1"]');
  };
  await resume(fixture);
  assert.ok(fixture.account.cash >= 20_000, '보유 현금으로 베팅할 수 있는 비교 저장');
  await openRace();
  assert.equal(await browser.eval(`${query(wager)}?.disabled`), false, '절약 계획 전에는 말 선택 뒤 베팅 가능');

  await resume(fixture);
  await openEvening();
  await tap(tabs, '절약');
  await tap(action('budgetWeek'));
  await verifyDetail('budgetWeek', '20:00', '20:30');
  await tap(startButton);
  await waitFor(exists(budgetResult), '금요일 절약 완료');
  await tap(evening + ' button', '확인');
  await openRace();
  assert.equal(await browser.eval(`${query(wager)}?.disabled`), true, '같은 저녁에 계획을 확정하면 그 주말 유료 경마 차단');
  assert.match(await browser.eval(`${query(race + ' .weekend-race-notice')}.innerText`), /절약 기간에는 관전만 할 수 있어요/);
  await sleep(300);
  await browser.shot(resolve(shots, `${size}-67-budget-race-restricted.png`));
  await tap(race + ' button', '관전만 하기');
  await waitFor(exists('.back-race-result'), '절약 기간 무료 관전 완료');
  const saved = await saveWith('progress.play.weekendVisit?.race', '절약 기간 무료 관전 저장');
  assert.deepEqual(saved.play.weekendVisit.race.choice, { horse: null, stake: 0 });
}

async function ledgerRow(label, amount, screenshot) {
  await openMenuTab();
  // 2.0 자산 탭은 수입·지출을 「이번 달」 요약 안에 함께 접어 둔다. 펼친 뒤 장부 줄을 확인한다.
  const month = `[...document.querySelectorAll(${JSON.stringify(`${assets} .summary-details > button`)})]
    .find(button => button.querySelector('.summary-pair > strong')?.innerText === '이번 달')`;
  await waitFor(`!!(${month})`, '이번 달 요약');
  await browser.eval(`(${month}).getAttribute('aria-expanded') === 'true' || (${month}).click(); true`);
  await waitFor(`(${month}).getAttribute('aria-expanded') === 'true'`, '이번 달 요약 펼침');
  const rows = `${assets} .summary-content:not([hidden]) .nb-budget-details .nb-led`;
  const findRow = `[...document.querySelectorAll(${JSON.stringify(rows)})]
    .find(row => row.innerText.startsWith(${JSON.stringify(label)}))`;
  const text = await waitFor(`(${findRow})?.innerText`, label + ' 장부 항목');
  assert.ok(text.includes(amount), text);
  await browser.eval(`(${findRow}).scrollIntoView({ block: 'nearest' }); true`);
  await shot(screenshot);
  await tap('.chapter-more [aria-label="메뉴 닫기"]');
}

async function wakeAfterSleep(day) {
  await tap(sleepButton, '잠자기');
  await waitFor(`${query('.hud .clock .crow .t14')}?.innerText === '07:00'`, '잠자기 뒤 07시 아침', 18_000);
  return saveWith(`progress.play.clock.game.day === ${day} && progress.play.clock.game.minute === 420`, '아침 저장');
}

async function passTime(clock, minute) {
  const elapsed = clock.real - real + (minute - clock.game.minute) * clock.msPerMinute / clock.speed;
  await browser.eval(`sessionStorage.recoveryFixtureElapsed = ${elapsed}`);
  const displayed = clockText(minute);
  await waitFor(`${query('.hud .clock .crow .t14')}?.innerText === "${displayed}"`, displayed + ' 시계');
}

async function openStock(stock) {
  if (!await browser.eval(exists('.sheet.open .tabs'))) await tap(assetStrip);
  await tap('.sheet.open .tabs button', '종목');
  const list = '.discover-list:not([hidden])';
  await tap(list + ' input[type="search"]');
  await browser.send('Input.insertText', { text: stock.name });
  await browser.eval('document.activeElement?.blur()');
  await waitFor(`${query(list + ' button.stock-row .nm .t11')}?.innerText === ${JSON.stringify(stock.name)}`, stock.name + ' 검색');
  await tap(list + ' button.stock-row');
  await waitFor(`${query('.stock-detail .bar .nm .t11b')}?.innerText === ${JSON.stringify(stock.name)}`, stock.name + ' 상세');
}

async function verifyFirstRebuy(fixture) {
  phase = '67세 소액 채무 파산 및 가게 마감';
  await browser.eval("localStorage.removeItem('stuck-again-today-chapters:sound')");
  const bankrupt = await confirmBankruptcy(fixture, '67-rebuy-bankruptcy');
  assert.equal(bankrupt.account.cash, -15_000);
  const paid = await verifyAction(bankrupt, 'shopShift', 240, 80_000, '67-rebuy-evening-');
  assert.equal(paid.account.cash, 65_000);
  assert.equal(paid.account.recovery.phase, 'repaying');

  phase = '67세 정규장 매수 제한';
  const day = paid.play.clock.game.day + 1;
  const nextMorning = await wakeAfterSleep(day);
  assert.ok(nextMorning.account.cash > 0);
  assert.equal(nextMorning.account.recovery.phase, 'repaying');
  await passTime(nextMorning.play.clock, 540);
  const stock = fixture.cheapest;
  await openStock(stock);
  const buyButton = '.stock-detail .acts button:last-child';
  assert.ok(await browser.eval(`${query(buyButton)}?.disabled`), '현금이 양수이고 정규장이어도 결산 전 매수 제한');
  assert.match(await browser.eval(`${query('.stock-detail [role="status"]')}.innerText`), /미납을 갚고 결산을 마치면 매수/);
  await shot('67-rebuy-blocked');
  await tap('.stock-detail [aria-label="종목 목록으로"]');
  await tap('.sheet.open [aria-label="주식 닫기"]');

  phase = '67세 상환 완료 결산';
  await passTime(nextMorning.play.clock, 1200);
  await showPanel('recovered');
  await shot('67-rebuy-cleared');
  await dismissSettlement();
  const recovered = await saveWith(`progress.play.seen.includes("settle:${day}") && progress.account.recovery.phase === "recovered"`,
    '상환 완료 결산 저장');
  assert.equal(recovered.account.recovery.firstRebuy, false);

  phase = '67세 첫 재매수 체결·저장';
  const buyMorning = await wakeAfterSleep(fixture.buyAt.day);
  await passTime(buyMorning.play.clock, fixture.buyAt.minute);
  await openStock(stock);
  assert.ok(buyMorning.account.cash >= stock.price, '실제 가게 수입으로 1주 살 수 있음');
  await tap(buyButton, '매수');
  await tap('.trade-order input');
  await browser.send('Input.insertText', { text: '1' });
  await tap('.trade-order .acts button', '1주 매수');
  await waitFor(`${query('.trade-done')}?.innerText.includes('1주를 매수했어요')`, '현금 매수 영수증');
  assert.match(await browser.eval(`${query('.trade-done')}.innerText`), new RegExp(won(stock.price)));
  await shot('67-rebuy-receipt');
  await tap('.trade-done .acts button', '확인');
  const bought = await saveWith('progress.account.recovery.firstRebuy', '첫 재매수 저장');
  const entries = bought.account.ledger.filter(entry => entry.kind === 'buy' && entry.day === fixture.buyAt.day);
  assert.deepEqual(entries.map(entry => [entry.stock, entry.qty, entry.price]), [[stock.id, 1, stock.price]]);
  assert.equal(bought.account.holdings[stock.id]?.qty, 1);
  assert.equal(bought.account.cash, buyMorning.account.cash - stock.price);
  const events = bought.account.recovery.events;
  assert.deepEqual(events.slice(-2).map(event => event.kind), ['recovered', 'rebuy']);
  assert.equal(events.filter(event => event.kind === 'rebuy').length, 1);
  await reload();
  assert.deepEqual((await browser.eval(stored)).account.recovery.events, events, '재접속 후 첫 재매수 한 번만 저장');
  console.log(`${size} · 15,000원 채무 → 가게 +80,000원 → 상환 결산 → ${stock.name} ${won(stock.price)} 1주 재매수 통과`);
  return { debt: 15_000, afterWork: paid.account.cash, stock, events: events.slice(-2) };
}

async function verifyMutedGrace(fixtures) {
  await resume(fixtures.plan);
  await openMenuTab('settings', '설정');
  await tap('.chapter-more [role="group"][aria-label="효과음"] button', '끔');
  await waitFor(`localStorage.getItem('stuck-again-today-chapters:sound') === 'off'`, '효과음 끔 저장');
  await resume({ ...fixtures.grace, runId: fixtures.grace.runId + '-muted' });
  await showPanel('grace');
  await shot('67-grace-muted');
  assert.equal(await browser.eval(settlementCues), 0, '효과음 끔에서 위기 결산 소리 없음');
}

async function sleepAndCheckBudget(saved) {
  const next = saved.play.clock.game.day + 1;
  await wakeAfterSleep(next);
  const actual = await saveWith(`progress.play.clock.game.day === ${next} && progress.account.recovery.saved === 10000`, '다음 날부터 생활비 1만 원 절약');
  assert.deepEqual(actual.account.ledger.filter(entry => entry.saved).map(entry => [entry.kind, entry.saved]), [['living', 10_000]]);
  await shot('67-budget-next-day');
  await ledgerRow('생활비', '10,000원 절약', '67-budget-ledger');
}

try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/life-recovery/integrated/vite-recovery-play'),
    server: { host, port: await freePort(), strictPort: true, hmr: false, ws: false, watch: null },
    plugins: [{ name: 'recovery-fixture-page', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>재기 검수</title>');
      });
    } }],
  });
  await source.listen();
  const debugPort = await freePort();
  browser = await launch({ port: debugPort });
  const browserVersion = (await browser.send('Browser.getVersion')).product;
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${observeAudio})(); Date.now = () => ${real} + Number(sessionStorage.recoveryFixtureElapsed ?? 0);`,
  });
  audio = placeAudio(browser, waitFor);
  await navigate(source.resolvedUrls.local[0] + 'fixture');
  const fixtures = await browser.eval(`(${recoveryFixtures})(${real})`);
  if (!process.env.RECOVERY_SITE) {
    app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build },
      preview: { host, port: await freePort(), strictPort: true } });
  }
  site = new URL(process.env.RECOVERY_SITE ?? app.resolvedUrls.local[0]).href;
  await isolateNetwork();
  await browser.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const motion = value => browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  await motion('reduce');
  for (const [width, height] of viewports) {
    size = `${width}x${height}`;
    await navigate(new URL('/__recovery_fixture__', site).href);
    await browser.eval(`localStorage.removeItem('stuck-again-today-chapters:first-cues');
      localStorage.removeItem('stuck-again-today-chapters:sound');`);
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    if (rebuyOnly) {
      report.push({ size, rebuy: await verifyFirstRebuy(fixtures.rebuy) });
      continue;
    }
    phase = '55세 자산';
    const plan = await planAt55(fixtures);
    phase = '67세 미납 결산';
    const grace = await openGrace(fixtures);
    phase = '67세 마지막 유예 → 파산';
    const bankrupt = await confirmBankruptcy(fixtures);
    phase = '67세 가게 마감';
    const bounds = await verifyEveningOptions(bankrupt);
    await motion('no-preference');
    const shift = await verifyAction(bankrupt, 'shopShift', 240, 80_000, '67-evening-', true);
    await motion('reduce');
    await ledgerRow('가게 마감', '+80,000원', '67-shop-ledger');
    phase = '67세 가게 마감 움직임 줄이기와 수동 퇴근';
    const reduced = { ...bankrupt, runId: bankrupt.runId + '-reduced' };
    await resume(reduced);
    await verifyAction(reduced, 'shopShift', width === 320 ? 59 : 120, width === 320 ? 0 : 40_000, '67-reduced-', false, true);
    phase = '67세 일주일 절약과 잠자기';
    await resume(bankrupt);
    const budget = await verifyAction(bankrupt, 'budgetWeek', 30, 0);
    await sleepAndCheckBudget(budget);
    if (width === 390) {
      phase = '67세 일주일 절약 기본 동작';
      await motion('no-preference');
      const normal = { ...bankrupt, runId: bankrupt.runId + '-animated' };
      await resume(normal);
      await verifyAction(normal, 'budgetWeek', 30, 0, '67-animated-', true);
      await motion('reduce');
      phase = '67세 저녁 활동 마감과 잠자기';
      await verifyEveningCutoff(bankrupt);
      phase = '67세 절약 기간 주말 경마';
      await verifyBudgetRace(fixtures.race);
    }
    phase = '효과음 끔';
    await verifyMutedGrace(fixtures);
    const rebuy = width === 390 ? await verifyFirstRebuy(fixtures.rebuy) : undefined;
    report.push({ size, plan, grace, rebuy, bankruptcy: fixtures.expected, eveningBounds: bounds,
      shift: shift.play.clock.game, budget: budget.play.clock.game, audio: 'Web Audio 재생·중복 방지·끔 검사 통과' });
    console.log(`${size} · 자산 예상액, 결산·파산 복귀, 저녁 행동·장부·잠자기·오디오 통과`);
  }
  assert.deepEqual(network.errors, []);
  const exceptions = browser.logs.filter(line => line.startsWith('EXCEPTION:'));
  assert.deepEqual(exceptions, [], '처리되지 않은 브라우저 예외');
  const entry = await browser.eval("document.querySelector('script[type=module][src]')?.src");
  await mkdir(shots, { recursive: true });
  await writeFile(resolve(shots, 'summary.json'), JSON.stringify({
    site, entry, browserVersion, debugPort, fixtureOrigin: source.resolvedUrls.local[0], report, layoutIssues,
    isolatedRequests: network.blocked,
  }, null, 2));
  await writeFile(resolve(shots, 'evening-audio.json'), JSON.stringify(eveningAudio, null, 2));
  await writeFile(resolve(shots, 'shift-activity.json'), JSON.stringify(shiftActivity, null, 2));
  phase = '전체 크기 배치';
  assert.equal(layoutIssues.length, 0, layoutIssues.map(issue => `${issue.size} ${issue.reason}`).join(', '));
  console.log(`캡처 ${shots}`);
} catch (error) {
  await browser?.shot(resolve(shots, `${size ?? 'init'}-failure.png`)).catch(() => {});
  throw new Error(`${size ?? ''} ${phase}: ${error.message}`, { cause: error });
} finally {
  browser?.close();
  await Promise.all([source?.close(), app && new Promise(resolve => {
    app.httpServer.close(resolve);
    app.httpServer.closeAllConnections();
  })]);
}
