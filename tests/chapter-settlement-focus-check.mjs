// npm run prepare:chapter-markets && node tests/chapter-settlement-focus-check.mjs
// SETTLEMENT_FIXTURE로 저장을 내보내고, 같은 저장으로 BASE의 정적 빌드를 검수할 수 있다.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { withChapterFixtureSeed } from './lib/chapter-fixture.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const { BASE, SETTLEMENT_FIXTURE, SETTLEMENT_SHOTS, CHROME_PORT } = process.env;
const dialog = '.settle-modal';
const title = `${dialog} [role="heading"]`;
const headerClose = `${dialog} [aria-label="결산 닫기"]`;
const footerClose = `${dialog} .settle-btns button`;
const details = `${dialog} .body`;
const sleepButton = '.sleep:not(.work)';
const stockControl = '.sheet.open .stock-detail [aria-label="관심 종목"]';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const focused = selector => `document.activeElement === ${select(selector)}`;

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = value ? store.put(value, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}

const slot = value => `(${progressSlot})(${value ? JSON.stringify(value) : ''})`;

async function waitFor(page, expression, label = expression) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(50);
  }
  throw new Error(`${label} — ${(await page.text()).slice(0, 350)}`);
}

async function tap(page, selector, label) {
  const { x, y } = await waitFor(page, `(() => {
    for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (!el.getClientRects().length || el.disabled || (${JSON.stringify(label ?? null)} && el.textContent.trim() !== ${JSON.stringify(label ?? null)})) continue;
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      if (el.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

async function key(page, name, vk, modifiers = 0) {
  const keyInfo = { key: name, code: name, windowsVirtualKeyCode: vk, modifiers };
  await page.send('Input.dispatchKeyEvent', {
    ...keyInfo, ...(name === 'Enter' ? { type: 'keyDown', text: '\r' } : { type: 'rawKeyDown' }),
  });
  await page.send('Input.dispatchKeyEvent', { ...keyInfo, type: 'keyUp' });
}

async function back(page) {
  await waitFor(page, 'history.state?.inGame', '게임의 뒤로 가기 단계');
  await page.eval('history.back()');
}

async function beginEvening(page, base, fixture) {
  await page.goto(base, 150);
  await waitFor(page, exists('.lobby-start, .lobby-continue'), '게임 로비');
  await page.eval(`${slot(fixture)}.then(() => {
    localStorage.removeItem('stuck-again-today-chapters:open');
    window.settlementReadyForReload = true;
  })`);
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(page, '!window.settlementReadyForReload', '검수 저장으로 새 문서 로드');
  await tap(page, '.lobby-continue', '이어하기');
  await waitFor(page, exists('.sheet .peek-row'), '19:59 집');
  const { msPerMinute, speed } = (await page.eval(slot())).play.clock;
  await page.eval(`window.settlementMsPerMinute = ${(msPerMinute ?? 60_000) / speed}; window.settlementSamePage = true`);
}

async function openSettlement(page) {
  await page.eval('window.settlementClock += window.settlementMsPerMinute');
  await waitFor(page, focused(title), '20시 결산 제목 초점');
  await waitFor(page, `${select('.clock .crow .t14')}?.textContent === '20:00'`, '장면 시계가 20시 표시');
  assert.equal(await page.eval(`${select(dialog)}.getAttribute('aria-modal')`), 'true');
  assert.equal(await page.eval(`${select(dialog)}.getAttribute('aria-labelledby')`), await page.eval(`${select(title)}.id`));
  assert.equal(await page.eval(`${select(`${dialog} .settle-pnl-label`)}.textContent`), '주식 손익');
  assert.equal(await page.eval(`${select(`${dialog} .pnl > :last-child`)}.textContent`), '0.0%', '첫날 주식 손익률에 어제 비교 문구가 없어야 함');
}

async function checkFocusCycle(page) {
  // 2.0 결산은 목록마다 접힌 요약 버튼이 있다. 본문 다음에 그 버튼들을 차례로 지나 닫기로 간다.
  const summaries = await page.eval(`${select(dialog)}.querySelectorAll('.summary-details > button').length`);
  assert.ok(summaries > 0, '결산에 접힌 요약 버튼이 있어야 함');
  const summary = (index) => ({ name: `요약 ${index + 1}`,
    expr: `document.activeElement === ${select(dialog)}.querySelectorAll('.summary-details > button')[${index}]` });
  const at = (selector) => ({ name: selector, expr: focused(selector) });
  const order = [[8, at(footerClose)], [0, at(headerClose)], [0, at(details)],
    ...Array.from({ length: summaries }, (_, index) => [0, summary(index)]),
    [0, at(footerClose)], [0, at(headerClose)], [8, at(footerClose)]];
  for (const [modifiers, target] of order) {
    await key(page, 'Tab', 9, modifiers);
    assert.equal(await page.eval(target.expr), true, `Tab 초점 — ${target.name}`);
  }
}

async function checkSettlementLayout(page, width) {
  await checkLayout(page, `${width}px 일일 결산`, {
    root: dialog,
    targets: ['.ui-header', '.settle-btns'],
    touch: ['.ui-header button', '.settle-btns button'],
    scroll: ['.console-dialog-content'],
  });
}

async function checkClosed(page, day, selector) {
  await waitFor(page, `!${select(dialog)} && ${focused(selector)}`, `결산을 닫고 ${selector}로 초점 복귀`);
  assert.equal(await page.eval('window.settlementSamePage'), true, '브라우저가 게임 문서를 유지');
  await waitFor(page, `${slot()}.then(saved => saved.play.seen.includes('settle:${day}'))`, '결산 읽음 저장');
  assert.equal((await page.eval(slot())).play.clock.game.day, day, '결산 닫기로 하루를 넘기지 않음');
}

async function capture(page, name) {
  if (SETTLEMENT_SHOTS) {
    await sleep(350);
    await page.shot(join(SETTLEMENT_SHOTS, name));
  }
}

let server, page;
try {
  if (!BASE) {
    server = await createServer({ mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
    await server.listen();
  } else assert.ok(SETTLEMENT_FIXTURE, 'BASE를 사용할 때 SETTLEMENT_FIXTURE를 지정');
  const base = BASE ?? server.resolvedUrls.local[0];
  const real = Date.now();
  page = await launch({ width: 390, height: 844, port: Number(CHROME_PORT ?? 9458) });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.settlementClock = ${real}; Date.now = () => window.settlementClock;`,
  });
  let fixture;
  if (BASE) fixture = JSON.parse(await readFile(SETTLEMENT_FIXTURE, 'utf8'));
  else {
    await page.goto(base, 150);
    await waitFor(page, exists('.lobby-start'));
    fixture = await page.eval(`(async () => {
      const { beginChapter } = await import('/src/ui/chapterPlay.ts');
      const { loadChapter } = await import('/src/ui/chapterStore.ts');
      const { tick, touch, save } = await import('/src/ui/game.ts');
      const started = await (${withChapterFixtureSeed})(() =>
        beginChapter('결산 검수', null, reason => { throw new Error(reason); }, true));
      if (!started.ok) throw new Error(started.reason);
      const { game } = started.session;
      game.account.firstDayDinner = false;
      game.account.firstWeekStories = false;
      game.clock.game = { day: game.account.startDay, minute: 1199 };
      game.clock.real = Date.now();
      game.clock.speed = 1;
      touch(game, tick(game));
      if (!(await save(game))) throw new Error('19:59 저장 준비 실패');
      return (await loadChapter()).progress;
    })()`);
    if (SETTLEMENT_FIXTURE) await writeFile(SETTLEMENT_FIXTURE, JSON.stringify(fixture));
  }
  fixture.play.clock.real = real;
  const day = fixture.account.startDay;

  await beginEvening(page, base, fixture);
  await openSettlement(page);
  await capture(page, 'settlement-390.png');
  await sleep(325);
  await checkSettlementLayout(page, 390);
  await checkFocusCycle(page);
  assert.equal(await page.eval(`!!${select('.hud-right button')}.closest('[inert]')`), true, '결산 뒤 메뉴가 비활성화됨');
  await key(page, 'Escape', 27);
  await checkClosed(page, day, sleepButton);
  await key(page, 'Enter', 13);
  await waitFor(page, `${slot()}.then(saved => saved.play.clock.game.day === ${day + 1})`, '잠자기로 다음 아침 저장');
  console.log('PASS 390×844 결산 제목과 Tab 순환, 첫날 표시, Escape로 잠자기 복귀 및 Enter로 다음 아침');

  await beginEvening(page, base, fixture);
  await tap(page, '.sheet .peek-row');
  await tap(page, '.sheet.open .tabs button', '종목');
  await tap(page, '.sheet.open button.stock-row');
  await waitFor(page, exists(stockControl));
  await page.eval(`(${select(stockControl)}).focus(); void (window.originalStockControl = document.activeElement)`);
  await openSettlement(page);
  await back(page);
  await checkClosed(page, day, stockControl);
  assert.equal(await page.eval('document.activeElement === window.originalStockControl'), true, '같은 종목 조작으로 복귀');
  assert.equal(await page.eval(`!!${select(sleepButton)}`), false, '주식이 열려 있을 때 잠자기는 없음');
  await back(page);
  await waitFor(page, `${exists('.sheet.open')} && !${select('.stock-detail')}`, '다음 뒤로 가기는 주식 목록');
  await back(page);
  await waitFor(page, exists('.sheet .peek-row'), '그 다음 뒤로 가기는 주식 닫기');
  assert.equal(await page.eval('window.settlementSamePage'), true);
  console.log('PASS 뒤로 가기 순서 결산 → 같은 종목 초점 → 주식 목록 → 주식 접힘');

  await beginEvening(page, base, fixture);
  await openSettlement(page);
  await page.eval(`(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.settlementClock += 61 * window.settlementMsPerMinute;
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  })()`);
  await waitFor(page, '!!document.activeElement.closest(".view.back")', '탭 복귀 시 위에 열린 요약 초점');
  await checkLayout(page, '복귀 요약', {
    root: '.view.back .sum',
    targets: ['.ui-header', '.back-summary-actions'],
    touch: ['.ui-header button', '.back-summary-actions button'],
    scroll: ['.back-body'],
  });
  // 다른 창처럼 390 기준 양옆 12. 좁은 화면에서는 무대와 같은 비율로 줄어든다.
  const margins = () => page.eval(`(() => {
    const stage = document.getElementById('stage').getBoundingClientRect();
    const box = ${select('.view.back .sum')}.getBoundingClientRect();
    return [box.left - stage.left, stage.right - box.right].map(value => Math.round(value * 390 / stage.width));
  })()`);
  await capture(page, 'back-summary-390.png');
  const wide = await margins();
  await page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  await sleep(200);
  await capture(page, 'back-summary-320.png');
  const narrow = await margins();
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  assert.deepEqual([wide, narrow], [[12, 12], [12, 12]], '복귀 요약은 다른 창과 같은 양옆 여백');
  await key(page, 'Escape', 27);
  assert.equal(await page.eval(`!!${select(dialog)}.closest('[inert]')`), true, '요약이 열리면 뒤의 결산은 조작할 수 없음');
  assert.equal(await page.eval(`!!${select(dialog)}.closest('.out')`), false, 'Escape가 뒤의 결산을 닫지 않음');
  await back(page);
  await waitFor(page, `!${select('.view.back')} && ${focused(title)}`, '요약부터 닫힌 뒤 결산 초점');
  await tap(page, headerClose);
  await checkClosed(page, day, sleepButton);
  console.log('PASS 결산 위에 다시 열린 돌아옴 요약이 먼저 초점과 브라우저 뒤로 가기를 받음');

  await page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await beginEvening(page, base, fixture);
  await openSettlement(page);
  await checkSettlementLayout(page, 320);
  await checkFocusCycle(page);
  await capture(page, 'settlement-320.png');
  await tap(page, footerClose, '닫기');
  await checkClosed(page, day, sleepButton);
  console.log('PASS 320×568 움직임 줄이기에서 Tab 순환 및 하단 닫기 뒤 잠자기 초점');
} finally {
  page?.close();
  await server?.close();
}
