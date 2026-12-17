// npm run build:chapters && node tests/chapter-ui-polish-check.mjs
// BASE 또는 UX_BUILD로 검사할 빌드를 지정하고 UX_SHOTS로 캡처를 남긴다.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer, preview } from 'vite';
import { withChapterFixtureSeed } from './lib/chapter-fixture.mjs';
import { launch, sleep } from './lib/chrome.mjs';

const { BASE, UX_BUILD, UX_SHOTS, CHROME_PORT } = process.env;
const phone = '.sheet.open';
const alert = '.phone-area .alert';
const lifeTitle = '동기가 저녁을 먹자고 했다';
const search = '.discover-list input';
const order = '.trade-order';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;

async function waitFor(page, expression, description, timeoutMs = 10_000) {
  const limit = Date.now() + timeoutMs;
  do {
    const value = await page.eval(expression);
    if (value) return value;
    await sleep(40);
  } while (Date.now() < limit);
  throw new Error(`${description} — ${(await page.text()).slice(0, 320)}`);
}

function hitPoint(selector, label, hitSelector) {
  const target = [...document.querySelectorAll(selector)].find(el =>
    el.getClientRects().length && !el.disabled && (!label || el.textContent.trim() === label));
  if (!target) return null;
  target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const rect = target.getBoundingClientRect();
  const x = (rect.left + rect.right) / 2, y = (rect.top + rect.bottom) / 2;
  return document.elementFromPoint(x, y)?.closest(hitSelector) ? { x, y } : null;
}

async function tap(page, selector, label = null, hitSelector = selector) {
  const point = await waitFor(page, `(${hitPoint})(...${JSON.stringify([selector, label, hitSelector])})`, label ?? selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function press(page, key, code, modifiers = 0) {
  const event = { key, code: key, windowsVirtualKeyCode: code, modifiers };
  // Chrome이 Enter의 기본 버튼 클릭을 실행하도록 키 입력 문자를 함께 보낸다.
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : undefined });
  await page.send('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
}

function setProgress(value, phoneOpen) {
  localStorage.setItem('stuck-again-today-chapters:open', phoneOpen ? '1' : '0');
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', 'readwrite');
      tx.objectStore('progress').put(value, 'current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(); };
    };
  });
}

async function loadFixture(page, fixture, at, phoneOpen = true) {
  const saved = structuredClone(fixture);
  saved.runId += `-${at.day}-${at.minute}`;
  saved.account.at = at;
  saved.play.clock.game = at;
  saved.play.lastSeen.at = at;
  await page.eval(`(${setProgress})(${JSON.stringify(saved)}, ${phoneOpen})`);
  await page.send('Page.reload', { ignoreCache: true });
  await tap(page, '.lobby-continue');
  await waitFor(page, exists(phoneOpen ? phone : '.sheet .peek-row'), '주식 화면 초기 상태');
}

const tab = (page, label) => tap(page, `${phone} .tabs button`, label);
async function capture(page, name) {
  if (!UX_SHOTS) return;
  await sleep(350);
  await page.shot(join(UX_SHOTS, `${name}.png`));
}

function measureBadge(selector) {
  const badge = document.querySelector(selector);
  const style = getComputedStyle(badge);
  const height = Math.round(badge.getBoundingClientRect().height * 100) / 100;
  return [badge.textContent, badge.dataset.tone, style.backgroundColor, style.color, height];
}

async function checkAlert(page, width, fixture, at, marketTitle) {
  await loadFixture(page, fixture, at);
  await waitFor(page, `${select(alert)}?.textContent.includes(${JSON.stringify(lifeTitle)})`, '저녁 약속 알림');
  const status = `${alert}[role="status"]`;
  assert.equal(await page.eval(`(() => {
    const status = ${select(status)};
    return status?.tagName === 'DIV' && status.tabIndex === -1 &&
      !status.querySelector('.icon, .app-name') && !status.hasAttribute('aria-label');
  })()`), true, '열린 폰 위에는 열기 버튼이나 화살표가 없는 상태 알림');
  await page.eval(`document.activeElement.blur(); ${select(status)}.focus()`);
  await press(page, 'Enter', 13);
  assert.equal(await page.eval(`!!${select(phone)} && !${select('.card-modal')}`), true, '키보드가 열린 폰 뒤 생활 카드를 열지 않음');
  await press(page, 'Tab', 9);
  assert.equal(await page.eval(`document.activeElement === ${select(status)}`), false, '상태 알림을 키보드 탭으로 선택하지 않음');

  const title = select(`${alert} .ttl-line`);
  // 실제 알림의 활성화는 위아래에서 검수하고, 줄바꿈은 기존의 긴 기사 제목으로 화면만 확인한다.
  await page.eval(`${title}.textContent = ${JSON.stringify(marketTitle)}`);
  const readMeasurement = () => page.eval(`(() => {
    const status = ${select(alert)};
    const title = ${title};
    const rect = element => element.getBoundingClientRect();
    const panelTitle = ${select('.portfolio-header .ui-header-title > span')};
    const grip = ${select('.sheet.open .grip i')};
    const close = ${select('.portfolio-header .ui-header-actions')};
    const { lineHeight, webkitLineClamp, fontSize } = getComputedStyle(title);
    const result = {
      lines: title.clientHeight / parseFloat(lineHeight),
      clamp: webkitLineClamp,
      font: parseFloat(fontSize) * ${width} / 390,
      inBounds: rect(panelTitle).right < rect(status).left && rect(status).right < rect(close).left &&
        rect(grip).bottom <= rect(status).top && rect(status).bottom < rect(${select('.portfolio-header')}).bottom,
      textFits: rect(title).top >= rect(status).top - 0.1 && rect(title).bottom <= rect(status).bottom + 0.1,
      pointerEvents: getComputedStyle(status).pointerEvents,
    };
    return result;
  })()`);
  const measurement = await readMeasurement();
  await capture(page, `${width}-long-alert-layout`);
  assert.ok(measurement.lines > 1.9 && measurement.lines < 2.1, JSON.stringify(measurement));
  assert.deepEqual([measurement.clamp, measurement.inBounds, measurement.textFits, measurement.pointerEvents], ['2', true, true, 'none']);
  assert.ok(Math.abs(measurement.font - 12) < 0.05);
  const originalScale = await page.eval(`(() => {
    const stage = document.querySelector('#stage');
    const original = stage.style.getPropertyValue('--reading-scale');
    const scale = parseFloat(getComputedStyle(stage).getPropertyValue('--reading-scale')) || 1;
    stage.style.setProperty('--reading-scale', scale * 1.25);
    return original;
  })()`);
  try {
    const enlarged = await readMeasurement();
    assert.ok(enlarged.font > measurement.font && enlarged.inBounds && enlarged.textFits, JSON.stringify(enlarged));
    await capture(page, `${width}-large-alert-layout`);
  } finally {
    await page.eval(`document.querySelector('#stage').style.setProperty('--reading-scale', ${JSON.stringify(originalScale)});
      ${title}.textContent = ${JSON.stringify(lifeTitle)}`);
  }
  await capture(page, `${width}-phone-alert`);
  await tap(page, '.portfolio-header [aria-label="주식 닫기"]');
  await waitFor(page, `${select(alert)}?.tagName === 'BUTTON' && !${select(phone)}`, '첫 탭은 폰만 닫음');
  assert.equal(await page.eval(`(() => {
    const button = ${select(alert)};
    return button.ariaLabel === '생활 · ${lifeTitle} 보기' && !!button.querySelector('.icon') &&
      button.getBoundingClientRect().height >= 44 && !${select('.card-modal')};
  })()`), true, '닫힌 폰에서 전체 이름과 화살표가 있는 열기 버튼');
  await page.eval(`${select(alert)}.focus()`);
  await press(page, 'Enter', 13);
  await waitFor(page, `${select('.card-modal .title')}?.textContent === ${JSON.stringify(lifeTitle)}`, '키보드로 실제 생활 알림 열기');
}

async function checkOrder(page, width, fixture, at) {
  await loadFixture(page, fixture, at);
  await waitFor(page, `${select(alert)}?.role === 'status'`, '주문 전 실제 생활 알림');
  await tab(page, '종목');
  await tap(page, '.discover-list button.stock-row');
  await tap(page, '.stock-detail .act.buy');
  const layout = `() => [${[order, `${order} input`, `${order} .acts button`].map(select).join(', ')}]
    .map(el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })`;
  const withAlert = await page.eval(`(${layout})()`);
  assert.ok(await page.eval(`${select(alert)}.getBoundingClientRect().bottom <= ${select(order)}.getBoundingClientRect().top`));
  await capture(page, `${width}-order-alert`);
  // 생활 알림은 12초 뒤 실제로 사라지고, 빠르게 주문을 열면 그 시간을 대부분 기다려야 한다.
  await waitFor(page, `!${select(alert)}`, '같은 주문에서 생활 알림 시간 만료', 15_000);
  assert.deepEqual(await page.eval(`(${layout})()`), withAlert, '알림 유무에 따라 주문과 수량, 매수 버튼이 움직이지 않음');
}

async function checkEmptyAndNews(page, width, fixture, at) {
  await loadFixture(page, fixture, at);
  const empty = '.ui-empty-state';
  const currentTab = `${phone} .tabs button[aria-current="page"]`;
  await tab(page, '내 주식');
  assert.equal(await page.eval(`${select(`.mine-list ${empty} .t11`)}.textContent`), '보유 종목 없음');
  await capture(page, `${width}-empty-holdings`);
  await tap(page, `.mine-list ${empty} button`, '종목 보기');
  await waitFor(page, `${select(currentTab)}?.textContent.trim() === '종목'`, '빈 보유 목록에서 종목 열기');
  await tab(page, '내 주식');
  await tap(page, '.mine-list .ui-filter-group button', '관심 0');
  assert.equal(await page.eval(`${select(`.mine-list ${empty} .t11`)}.textContent`), '관심 종목 없음');
  await tap(page, `.mine-list ${empty} button`, '종목 보기');
  await waitFor(page, `${select(currentTab)}?.textContent.trim() === '종목'`, '빈 관심 목록에서 종목 열기');
  await tap(page, '.discover-list .sectors button', '반도체·AI');
  await tap(page, search);
  await page.send('Input.insertText', { text: 'zzzzzzz' });
  await waitFor(page, exists(`.discover-list ${empty}`), '검색 결과 없음');
  await capture(page, `${width}-empty-search`);
  // Chrome의 시각 표시 영역을 줄여 열린 키보드와 같은 배치를 검수한다.
  await page.eval(`Object.defineProperty(visualViewport, 'height', {
    value: ${width === 320 ? 304 : 385}, configurable: true
  }); visualViewport.dispatchEvent(new Event('resize'));`);
  await waitFor(page, exists('#stage[data-keyboard-panel="search"]'), '검색 키보드 배치');
  try {
    await tap(page, `.discover-list ${empty} button`, '검색어 지우기');
    assert.equal(await page.eval(`document.activeElement === ${select(search)} && ${select(search)}.value === '' &&
      ${select('.discover-list .sectors button[aria-pressed="true"]')}.textContent.trim() === '반도체·AI'`), true);
    await waitFor(page, exists('.discover-list button.stock-row'), '검색어 없이 선택한 업종으로 복귀');
  } finally {
    await page.eval(`delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize'));`);
  }

  for (const name of ['내 주식', '뉴스', '종목']) {
    await tab(page, name);
    await tap(page, `${phone} [aria-label="주식 닫기"]`);
    await waitFor(page, `!${select(phone)}`, '주식 닫기');
    await tap(page, '.sheet .peek-row');
    await waitFor(page, `${select(currentTab)}?.textContent.trim() === ${JSON.stringify(name)}`,
      `주식을 다시 열면 ${name} 탭 유지`);
  }
  await tab(page, '뉴스');
  const newsRow = '.news-feed button.article-row';
  const modalBadge = '.modal.nw .ui-status-badge';
  await capture(page, `${width}-news-badges`);
  for (const [text, tone, background] of [
    ['공식 발표', 'official', 'rgb(241, 231, 212)'],
    ['소문', 'rumor', 'rgb(243, 210, 149)'],
  ]) {
    const badge = `.ui-status-badge[data-tone="${tone}"]`;
    const sample = `${newsRow}:has(${badge})`;
    const original = await page.eval(`(${measureBadge})(${JSON.stringify(`${sample} ${badge}`)})`);
    assert.deepEqual(original.slice(0, 4), [text, tone, background, 'rgb(23, 31, 50)']);
    assert.ok(Math.abs(original[4] - 22) < 1);
    await tap(page, sample);
    await waitFor(page, exists(modalBadge), '목록에서 같은 기사 열기');
    assert.deepEqual(await page.eval(`(${measureBadge})(${JSON.stringify(modalBadge)})`), original, '뉴스와 기사에 동일한 배지');
    await tap(page, '.news-actions button', '닫기');
    await waitFor(page, `!${select('.modal.nw')}`, '뉴스로 복귀');
  }
  await tap(page, '.news-feed .ui-filter-group button', '내 종목 관련');
  await capture(page, `${width}-empty-news-filter`);
  await tap(page, `.news-feed ${empty} button`, '전체 뉴스 보기');
  assert.equal(await page.eval(`document.activeElement.textContent.trim() === '전체' &&
    document.activeElement.getAttribute('aria-pressed') === 'true' && !!${select(newsRow)}`), true);
}



async function checkSchedule(page, width, fixture, at) {
  await loadFixture(page, fixture, { day: at.day, minute: 570 }, false);
  await tap(page, '.chapter-more-button[aria-label="메뉴"]');
  await tap(page, '.chapter-more-tabs button', '일정');
  const schedule = '.chapter-schedule';
  await waitFor(page, exists(schedule), '일정 탭');
  assert.equal(await page.eval(`(() => {
    const children = [...${select(schedule)}.children];
    const [empty] = children;
    return children.length === 1 && empty.matches('.ui-empty-state') && empty.textContent === '일정 없음' &&
      !!empty.querySelector('.icon') && !empty.querySelector('button');
  })()`), true, '일정과 소식이 모두 비었을 때 달력 아이콘과 일정 없음 한 번만 표시');
  await capture(page, `${width}-empty-schedule`);

  const withDinner = structuredClone(fixture);
  for (const card of withDinner.account.cards) withDinner.play.seen.push(`card:${card.key}`, `life-alerted:card:${card.key}`);
  await loadFixture(page, withDinner, at, false);
  await tap(page, '.chapter-more-button[aria-label="메뉴"]');
  await tap(page, '.chapter-more-tabs button', '일정');
  const event = `${schedule} .chapter-schedule-life`;
  await waitFor(page, `${select(event)}?.textContent.includes(${JSON.stringify(lifeTitle)})`, '선택 가능한 생활 이벤트가 일정에 남음');
  assert.equal(await page.eval(exists(`${schedule} .ui-empty-state`)), false,
    '생활 이벤트가 있으면 빈 일정 구역을 표시하지 않음');
  await capture(page, `${width}-life-schedule`);
  await tap(page, event);
  await waitFor(page, `${select('.card-modal .title')}?.textContent === ${JSON.stringify(lifeTitle)}`, '일정에서 저녁 약속 열기');
}


const period = '.stock-chart-periods > button';
const minute = '.stock-chart-minute';
const options = '.stock-chart-options:not([hidden])';
const chartTitle = '.stock-chart-caption h2';

function chartLayout() {
  const stages = document.querySelectorAll('.stock-chart-periods > button');
  const minuteOptions = document.querySelector('.stock-chart-options:not([hidden])');
  const choices = [...minuteOptions?.querySelectorAll('button') ?? []];
  const rect = selector => document.querySelector(selector).getBoundingClientRect();
  const columnWidths = [...stages].map(button => button.getBoundingClientRect().width);
  const scroll = rect('.stock-detail-scroll');
  const visible = ({ top, bottom }) => top >= scroll.top - 0.5 && bottom <= scroll.bottom + 0.5;
  return {
    widths: columnWidths,
    touches: [...stages, ...choices].every(button => {
      const { width, height } = button.getBoundingClientRect();
      return width >= 43.99 && height >= 43.99;
    }),
    choiceRows: new Set(choices.map(button => button.getBoundingClientRect().top)).size,
    plotBottom: rect('.stock-chart-plot').bottom,
    choicesTop: minuteOptions?.getBoundingClientRect().top,
    choicesVisible: choices.length === 5 && visible(minuteOptions.getBoundingClientRect()),
    priceVisible: ['.stock-chart-price-label', '.stock-chart-detail-price .total'].every(selector => visible(rect(selector))),
    trade: [...document.querySelectorAll('.stock-detail > .acts button')].map(button => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return [x, y, width, height];
    }),
  };
}

async function checkChart(page, width) {
  await tab(page, '종목');
  await tap(page, '.discover-list button.stock-row');
  await waitFor(page, exists('.stock-chart-canvas'), '차트 진입');
  const heading = title => waitFor(page, `${select(chartTitle)}?.textContent === ${JSON.stringify(title)}`, title);
  const selected = () => page.eval(`${select(minute)}.dataset.current === 'true'`);
  const triggerFocused = () => page.eval(`document.activeElement === ${select(minute)}`);
  const initial = await page.eval(`(${chartLayout})()`);
  assert.equal(initial.widths.length, 4);
  assert.ok(Math.max(...initial.widths) - Math.min(...initial.widths) < 0.1 && initial.touches);
  assert.equal(await selected(), true);
  await tap(page, minute);
  await waitFor(page, exists(options), '전체 폭으로 분봉 간격 펼침');
  const open = await page.eval(`(${chartLayout})()`);
  assert.ok(open.touches && open.choiceRows === 1 && open.choicesTop > open.plotBottom && open.choicesVisible,
    '분봉 선택지 5개가 44px 이상으로 차트 아래 한 줄에 보임');
  assert.ok(open.priceVisible, '분봉을 펼쳐도 현재가 라벨과 금액이 온전히 보임');
  assert.deepEqual(open.trade, initial.trade, '펼치기 전후 매도·매수 위치 고정');
  await capture(page, `${width}-chart-expanded`);
  assert.equal(await page.eval('document.activeElement.textContent.trim()'), '1분');
  await press(page, 'Tab', 9, 8);
  assert.equal(await triggerFocused(), true, '첫 선택지에서 Shift+Tab은 트리거로 복귀');
  assert.equal(await page.eval(exists(options)), true);
  await press(page, 'Escape', 27);
  await waitFor(page, `!${select(options)}`, 'Escape로 접기');
  assert.equal(await triggerFocused(), true);

  await tap(page, minute);
  await tap(page, `${options} button`, '5분');
  await heading('5분봉');
  assert.equal(await triggerFocused(), true);
  await tap(page, period, '일');
  await heading('일봉');
  assert.equal(await selected(), false);
  assert.equal(await page.eval(`getComputedStyle(${select(minute)}).backgroundColor ===
    getComputedStyle(${select(`${period}[aria-pressed="false"]`)}).backgroundColor`), true);
  await tap(page, minute);
  assert.equal(await page.eval('document.activeElement.textContent.trim()'), '5분');
  await tap(page, `${options} button`, '60분');
  await heading('60분봉');
  await tap(page, minute);
  assert.equal(await page.eval(`document.activeElement.getAttribute('aria-pressed')`), 'true');
  await waitFor(page, 'history.state?.inGame', '종목 상세 뒤로 기록');
  await page.eval('history.back()');
  await waitFor(page, `!${select(options)} && ${select(chartTitle)}?.textContent === '60분봉'`, '브라우저 뒤로는 간격만 닫음');
  assert.equal(await triggerFocused(), true);
  await tap(page, minute);
  await tap(page, chartTitle);
  await waitFor(page, `!${select(options)}`, '차트 바깥 쪽 탭으로 간격 접기');

  await page.eval("document.documentElement.style.fontSize = '30px'");
  try {
    await tap(page, minute);
    await waitFor(page, exists(options), '큰 글자 설정 분봉 펼치기');
    const enlarged = await page.eval(`(${chartLayout})()`);
    assert.ok(enlarged.choiceRows > 1 && enlarged.touches);
    assert.equal(await page.eval(`(() => {
      const focused = document.activeElement.getBoundingClientRect();
      const scroll = document.querySelector('.stock-detail-scroll').getBoundingClientRect();
      return focused.top >= scroll.top && focused.bottom <= scroll.bottom + 1;
    })()`), true, '큰 글자로 줄바꿈해도 선택한 간격에 초점이 보임');
    assert.deepEqual(enlarged.trade, initial.trade);
    await capture(page, `${width}-chart-large-type`);
  } finally {
    await press(page, 'Escape', 27);
    await page.eval("document.documentElement.style.removeProperty('font-size')");
  }
}

let fixtures, candidate, page;
try {
  fixtures = await createServer({ mode: 'chapters', logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
  await fixtures.listen();
  if (!BASE) candidate = await preview({ mode: 'chapters', logLevel: 'error',
    build: { outDir: UX_BUILD ?? 'out/chapters' }, preview: { port: 0, host: '127.0.0.1' } });
  const base = BASE ?? candidate.resolvedUrls.local[0];
  page = await launch({ width: 320, height: 568, port: Number(CHROME_PORT ?? 9468) });
  await page.goto(fixtures.resolvedUrls.local[0], 120);
  const { fixture, lifeAt, newsAt, marketTitle } = await page.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const { tick, touch, save } = await import('/src/ui/game.ts');
    const { recentNews } = await import('/src/ui/news.ts');
    const { COWORKER_DINNER_MINUTE } = await import('/src/data/lifeCards.ts');
    const result = await (${withChapterFixtureSeed})(() =>
      beginChapter('화면 검수', null, reason => { throw new Error(reason); }, true));
    if (!result.ok) throw new Error(result.reason);
    const { game } = result.session;
    const lifeAt = { day: game.account.startDay, minute: COWORKER_DINNER_MINUTE };
    game.clock.game = lifeAt;
    game.clock.real = Date.now();
    touch(game, tick(game));
    if (!(await save(game))) throw new Error('검수 저장을 준비하지 못했어요');
    const { progress: fixture } = await loadChapter();
    for (let day = lifeAt.day + 4; day < lifeAt.day + 40; day++) {
      const newsAt = { day, minute: 590 };
      const items = recentNews(newsAt, 5, game.world).flatMap(group => group.items.map(({ item }) => item));
      if (items.some(item => item.layer === 'macro' && !item.stock && !item.impact)) continue;
      if (!['공식 발표', '소문'].every(tag => items.some(item => item.tag === tag))) continue;
      const marketTitle = items.find(item => item.title.length >= 28)?.title;
      if (marketTitle) return { fixture, lifeAt, newsAt, marketTitle };
    }
    throw new Error('전체 기사와 빈 내 종목 필터를 함께 검사할 거래일이 없어요');
  })()`);
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixture.play.clock.real}` });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.goto(base, 100);
  for (const [width, height] of [[320, 568], [390, 844]]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await checkAlert(page, width, fixture, lifeAt, marketTitle);
    await checkOrder(page, width, fixture, lifeAt);
    await checkEmptyAndNews(page, width, fixture, newsAt);
    await checkChart(page, width);
    await checkSchedule(page, width, fixture, lifeAt);
    console.log(`PASS Chrome ${width}×${height} 알림·주문 고정·빈 화면·뉴스 배지와 필터·일정·분봉 간격`);
  }
} finally {
  page?.close();
  await fixtures?.close();
  await new Promise(resolve => candidate ? candidate.httpServer.close(resolve) : resolve());
}
