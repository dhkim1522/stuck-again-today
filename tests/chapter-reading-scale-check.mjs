// npm run build:chapters && node tests/chapter-reading-scale-check.mjs
// BASE selects a deployed build. READING_BUILD, READING_SHOTS and CHROME_PORT override local defaults.
import assert from 'node:assert/strict';
import { createServer as portProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { recoveryFixtures, recoverySlot } from './lib/recovery-fixtures.mjs';

const host = '127.0.0.1';
const build = resolve(process.env.READING_BUILD ?? 'out/chapters');
const shots = resolve(process.env.READING_SHOTS ?? 'out/qa/checks/reading-scale');
const real = 1_800_000_000_000;
const menu = '.chapter-more-button[aria-label="메뉴"]';
const menuTabs = '.chapter-more-tabs button';
const menuContent = '.chapter-more-content:not([hidden])';
const schedule = '.chapter-schedule';
const stock = '.stock-detail';
const stockBody = '.stock-detail-scroll';
const metrics = '.holding-metrics .kv';
const newsTime = '.stock-news .article-meta > .sub';
const accessory = '[data-wardrobe-slot="accessory"]';
const wardrobeItems = '.character-wardrobe-items';
const settle = '.settle-modal';
const budget = '.nb-retirement-plan';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const issues = [];
let browser, width;

async function readingFixtures(real) {
  const { beginChapter } = await import('/src/ui/chapterPlay.ts');
  const { loadChapter } = await import('/src/ui/chapterStore.ts');
  const { save, tick, touch } = await import('/src/ui/game.ts');
  const { buy, CHAPTER_TRADE_RULES } = await import('/src/engine/player.ts');
  const { COWORKER_DINNER_MINUTE } = await import('/src/data/lifeCards.ts');

  const started = await beginChapter('읽기 크기 검수', null, reason => { throw new Error(reason); });
  if (!started.ok) throw new Error(started.reason);
  const { game } = started.session;
  const day = game.account.startDay;
  const order = buy(game.account, game.world, { day, minute: 9 * 60 + 2 }, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES);
  if (!order.ok) throw new Error('검수용 미래칩스 매수: ' + order.reason);
  game.clock.game = { day, minute: COWORKER_DINNER_MINUTE };
  game.clock.real = real;
  touch(game, tick(game));
  game.seen.push(...game.account.cards.flatMap(card => [`card:${card.key}`, `life-alerted:card:${card.key}`]));
  if (!await save(game)) throw new Error('종목·일정 검수 저장 실패');
  const { progress: dinner } = await loadChapter();

  // Payday is within the schedule window on the day of the fixed earnings result.
  const billDay = game.world.calendar.indexOf('2026-01-16');
  game.clock.game = { day: billDay, minute: 14 * 60 + 22 };
  game.clock.real = real;
  touch(game, tick(game));
  const billing = structuredClone(dinner);
  billing.account = game.account;
  billing.play.clock.game = game.clock.game;
  billing.play.lastSeen.at = game.clock.game;
  billing.play.seen.push(...game.account.cards.flatMap(card => [`card:${card.key}`, `life-alerted:card:${card.key}`]),
    ...game.account.days.map(day => `settle:${day.day}`));
  return { dinner, billing };
}

async function waitFor(expression, label, timeout = 10_000) {
  const deadline = Date.now() + timeout;
  do {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(60);
  } while (Date.now() < deadline);
  throw new Error(`${width}px ${label}\n${(await browser.text()).slice(0, 800)}\n${browser.logs.slice(-3).join('\n')}`);
}

function touchPoint(selector, label) {
  const target = [...document.querySelectorAll(selector)].find(node =>
    !node.disabled && !node.closest('[inert]') && node.getClientRects().length && (!label || node.textContent.trim() === label));
  if (!target) return null;
  target.scrollIntoView({ block: 'nearest' });
  const { x, y, width, height } = target.getBoundingClientRect();
  const point = { x: x + width / 2, y: y + height / 2 };
  return target.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
}

async function tap(selector, label) {
  const point = await waitFor(`(${touchPoint})(...${JSON.stringify([selector, label])})`, label ?? selector);
  await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function resume(fixture, phoneOpen = false) {
  await browser.eval(`localStorage.setItem('stuck-again-today-chapters:open', '${phoneOpen ? 1 : 0}');
    (${recoverySlot})(${JSON.stringify({ ...fixture, runId: fixture.runId + '-' + width })})`);
  await browser.send('Page.reload', { ignoreCache: true });
  await tap('.lobby-continue');
}

async function openMenuTab(label) {
  await tap(menu);
  await tap(menuTabs, label);
}

// 2.0 자산 탭의 요약은 접혀 있다. 안의 문구를 재려면 해당 요약을 손가락으로 펼친다.
async function openSummary(content) {
  const mark = `(() => {
    const button = document.querySelector(${JSON.stringify(content)})?.closest('.summary-content')?.previousElementSibling;
    if (!button?.matches('.summary-details > button')) return false;
    if (button.getAttribute('aria-expanded') === 'false') button.setAttribute('data-reading-open', '');
    return true;
  })()`;
  await waitFor(mark, `${content} 요약`);
  if (await browser.eval(`Boolean(document.querySelector('[data-reading-open]'))`)) {
    await tap('[data-reading-open]');
    await waitFor(`!document.querySelector(${JSON.stringify(content)})?.closest('[hidden]')`, `${content} 펼침`);
    await browser.eval(`document.querySelector('[data-reading-open]')?.removeAttribute('data-reading-open')`);
  }
}

function readLayout(selectors, rowSelectors) {
  const stage = document.querySelector('#stage');
  const scale = stage.getBoundingClientRect().width / stage.offsetWidth;
  const tolerance = 1;
  const errors = [];
  const textRects = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const rects = [];
    const range = document.createRange();
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent.trim()) continue;
      range.selectNodeContents(walker.currentNode);
      rects.push(...range.getClientRects());
    }
    return rects;
  };
  const textFits = el => {
    const boundaries = [el.getBoundingClientRect()];
    for (let parent = el.parentElement; parent && parent !== stage; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflowX === 'visible') continue;
      const { left, right } = parent.getBoundingClientRect();
      boundaries.push({ left, right, top: -Infinity, bottom: Infinity });
    }
    const rects = textRects(el);
    return rects.length > 0 && rects.every(rect => rect.left >= -tolerance && rect.right <= innerWidth + tolerance &&
      boundaries.every(bound => rect.left >= bound.left - tolerance && rect.right <= bound.right + tolerance &&
        rect.top >= bound.top - tolerance && rect.bottom <= bound.bottom + tolerance));
  };
  const fonts = {};
  for (const [selector, expected] of Object.entries(selectors)) {
    const elements = [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length);
    if (elements.length === 0) errors.push(`찾을 수 없는 문구 ${selector}`);
    const sizes = elements.map(el => Math.round(parseFloat(getComputedStyle(el).fontSize) * scale * 100) / 100);
    fonts[selector] = sizes;
    if (sizes.some(size => Math.abs(size - expected) > .05)) errors.push(`${selector} ${sizes.join(', ')}px (기준 ${expected}px)`);
    for (const el of elements) if (!textFits(el)) errors.push(`잘린 문구 ${el.textContent.trim()}`);
  }
  for (const selector of rowSelectors) {
    const rows = [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length);
    if (rows.length === 0) errors.push(`찾을 수 없는 행 ${selector}`);
    for (const row of rows) {
      const columns = [...row.children];
      for (const [index, column] of columns.entries()) {
        const first = textRects(column);
        const rest = columns.slice(index + 1).flatMap(other => other.textContent.trim() ? textRects(other) : [other.getBoundingClientRect()]);
        if (first.some(a => rest.some(b => a.right > b.left + tolerance && b.right > a.left + tolerance &&
          a.bottom > b.top + tolerance && b.bottom > a.top + tolerance))) {
          errors.push(`겹친 행 ${row.textContent.trim()}`);
        }
      }
      if (row.scrollWidth > row.clientWidth + tolerance) errors.push(`가로로 넘친 행 ${row.textContent.trim()}`);
    }
  }
  return { fonts, errors };
}

async function inspect(name, fonts = {}, rows = []) {
  await browser.eval('document.fonts.ready.then(() => true)');
  const result = await browser.eval(`(${readLayout})(...${JSON.stringify([fonts, rows])})`);
  issues.push(...result.errors.map(error => `${width}px ${name} · ${error}`));
  const sizes = Object.values(result.fonts).flat();
  console.log(`${result.errors.length ? 'FAIL' : 'PASS'} ${width}px ${name}` +
    (sizes.length ? ` · ${[...new Set(sizes)].join(', ')}px` : ''));
}

async function stress(replacements) {
  // Only vary the rendered wording. Stock orders, scheduling and ownership still use the real save.
  await browser.eval(`Object.entries(${JSON.stringify(replacements)}).forEach(([selector, value]) => {
    const target = document.querySelector(selector);
    if (!target) throw new Error(selector);
    target.textContent = value;
  })`);
}

async function scroll(name, selector, { required = true, fixed } = {}) {
  const result = await browser.eval(`(() => {
    const area = ${query(selector)};
    const footer = ${fixed ? query(fixed) : 'null'};
    const before = footer?.getBoundingClientRect().bottom;
    area.scrollTop = area.scrollHeight;
    return { overflow: area.scrollHeight - area.clientHeight, top: area.scrollTop,
      horizontal: area.scrollWidth - area.clientWidth,
      fixed: before === footer?.getBoundingClientRect().bottom };
  })()`);
  if ((required && result.top <= 0) || Math.abs(result.overflow - result.top) > 2 ||
    result.horizontal > 1 || !result.fixed) issues.push(`${width}px ${name} 스크롤 ${JSON.stringify(result)}`);
}

async function reveal(selector) {
  await waitFor(exists(selector), selector);
  await browser.eval('document.fonts.ready.then(() => true)');
  const visible = await browser.eval(`(() => {
    const item = ${query(selector)};
    item.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const { top, bottom } = item.getBoundingClientRect();
    for (let parent = item.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflowY === 'visible') continue;
      const clip = parent.getBoundingClientRect();
      if (top < clip.top - 1 || bottom > clip.bottom + 1) return false;
    }
    return top >= -1 && bottom <= innerHeight + 1;
  })()`);
  if (!visible) issues.push(`${width}px 스크롤 후에도 가려짐 ${selector}`);
}

async function capture(name, target) {
  await waitFor(`(() => {
    const canvas = document.querySelector('#scene');
    if (!canvas) return false;
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = new Set();
    for (let offset = 0; offset < pixels.length; offset += 548) {
      colors.add(pixels[offset] * 65536 + pixels[offset + 1] * 256 + pixels[offset + 2]);
    }
    return colors.size >= 12;
  })()`, '도트 장면 렌더링');
  if (target) await reveal(target);
  await browser.shot(resolve(shots, `${width}-${name}.png`));
}

async function checkStock() {
  await tap('.sheet.open .tabs button', '내 주식');
  await tap('.mine-list button.stock-row');
  await waitFor(exists(newsTime), '실제 보유 종목과 최근 소식');
  await scroll('종목 상세', stockBody, { fixed: '.stock-detail > .acts' });
  await capture('stock-original');
  await stress({ [`${metrics} > :last-child`]: '-12,345,678,901원 (123.4%)',
    [`${stock} .article-title`]: '미래칩스, 큰나라 AI 회사와 차세대 메모리 장기 공급 협상 공식 발표' });
  await scroll('종목 상세', stockBody, { fixed: '.stock-detail > .acts' });
  await inspect('종목 상세', { [`${metrics} > :first-child`]: 16, [`${metrics} > :last-child`]: 18, [newsTime]: 16 },
    [metrics, '.holding-metrics', '.stock-news .article-meta', '.stock-news .article-row']);
  await capture('stock');
  await tap('.stock-news .article-row');
  await waitFor(exists('.modal.nw'), '종목 상세에서 최근 소식 열기');
}

async function checkSchedule(dinner, billing) {
  await resume(dinner);
  await openMenuTab('일정');
  await waitFor(exists(`${schedule} .chapter-schedule-life`), '실제 생활 이벤트가 있는 일정');
  await inspect('생활 일정', { [menuTabs]: 15, [`${schedule} h2`]: 16,
    '.chapter-schedule-life strong': 16 }, ['.chapter-more-tabs']);
  await capture('schedule-life');
  await tap(`${schedule} .chapter-schedule-life`);
  await waitFor(exists('.card-modal[aria-label="생활: 동기가 저녁을 먹자고 했다"]'), '일정에서 저녁 약속 열기');

  await resume(billing);
  await tap('.card-modal button', '사양한다');
  await openMenuTab('일정');
  const bill = 'li.chapter-schedule-item:has(> time.chapter-schedule-date)';
  const date = `${bill} .chapter-schedule-date`;
  const title = `${bill} h3`;
  const amount = `${bill} p`;
  await waitFor(exists(bill), '월급 날짜가 있는 일정');
  await stress({ [date]: '12월 22일(화)', [title]: '연말 성과급이 함께 들어오는 월급날', [amount]: '12,345,678,901원' });
  const announcement = `${schedule} h2:has(time) + ul .article-row[data-news-id="2026-01-14-c0:miss"]`;
  await waitFor(exists(announcement), '당일 발표의 일정 연결');
  await inspect('날짜와 금액이 긴 일정', { [date]: 14, [title]: 16, [amount]: 14,
    [`${announcement} time`]: 16 }, [bill, announcement]);
  await capture('schedule-date', bill);
  await tap(announcement);
  await waitFor(exists('.modal.nw'), '일정에서 오늘 발표 열기');
}

function holdWardrobeWrite() {
  const put = IDBObjectStore.prototype.put;
  let release = false;
  window.releaseWardrobeWrite = () => { release = true; };
  IDBObjectStore.prototype.put = function (value, key) {
    const request = put.call(this, value, key);
    if (this.name === 'progress' && key === 'current' && value.wardrobe?.accessory === 'scarf') {
      IDBObjectStore.prototype.put = put;
      const deadline = performance.now() + 5000;
      const check = () => {
        if (release || performance.now() > deadline) this.transaction.abort();
        else this.get(key).onsuccess = check;
      };
      request.onsuccess = check;
    }
    return request;
  };
}

async function checkCharacter(plan) {
  await resume(plan);
  await openMenuTab('내 정보');
  await waitFor(exists('.character-info-card'), '내 정보 표시');
  await stress({ '.character-info-card time': '2052년 12월 22일',
    '.character-day p': '이번 달 생활비와 다음 거래일까지 남은 고정 지출을 확인했다.' });
  await inspect('내 정보', { '.character-info-mood': 13, '.character-info-card dt': 12,
    '.character-info-card dd': 17, '.character-day h2': 13, '.character-day p': 17,
    '.character-info-wardrobe-actions .ui-action': 16 }, ['.character-info-card']);
  await capture('info');

  await tap('.character-info-wardrobe');
  await tap(accessory);
  const scarfName = '[data-wardrobe-item="scarf"] .character-wardrobe-item-name';
  await stress({ [scarfName]: '한겨울용 따뜻한 두꺼운 남색 목도리' });
  await inspect('내 모습 액세서리', { [accessory]: 15, [scarfName]: 12 }, [wardrobeItems]);
  await scroll('내 모습', wardrobeItems, { required: false, fixed: '.character-wardrobe-footer' });
  await capture('wardrobe');
  const saving = '.character-wardrobe-saving';
  const error = '.character-wardrobe-error';
  await browser.eval(`(${holdWardrobeWrite})()`);
  try {
    await tap('[data-wardrobe-item="scarf"]');
    await tap('.character-wardrobe-action');
    await waitFor(exists(saving), '옷차림 저장 대기');
    await inspect('내 모습 저장 대기', { [saving]: 14 });
  } finally {
    await browser.eval('window.releaseWardrobeWrite()');
  }
  await waitFor(exists(error), '옷차림 저장 오류');
  await inspect('내 모습 저장 오류', { [error]: 15 });
  await scroll('내 모습 저장 오류', wardrobeItems, { required: false, fixed: '.character-wardrobe-footer' });
  await capture('wardrobe-error');
  await tap('.character-wardrobe-footer button');
  await waitFor(exists('.character-info-card'), '내 모습에서 내 정보로 돌아가기');
}

async function checkBudget(plan, grace) {
  await resume(plan);
  await openMenuTab('자산');
  await openSummary(budget);
  await openSummary('.nb-essential-budget');
  await waitFor(exists(`${budget} p`), '55세 은퇴 준비');
  await stress({ [`${budget} dd`]: '12,345,678,901원',
    [`${budget} p`]: '현금 12,345,678,901원 + 주식 평가 9,876,543,210원 · 지금 기준 예상' });
  await scroll('은퇴 예산', menuContent, { fixed: '.chapter-more-header' });
  await reveal(`${budget} p`);
  await inspect('은퇴 예산', { [`${budget} p`]: 14 }, [`${budget} dl`]);
  await capture('budget');
  await reveal('.nb-essential-budget p');
  await inspect('필수 생활비 예산', { '.nb-essential-budget p': 14 }, ['.nb-essential-budget dl']);

  await resume(grace);
  const notice = '.recovery-settlement[data-phase="grace"]';
  await waitFor(exists(`${notice} p`), '67세 유예 결산');
  await stress({ [`${notice} dd`]: '12,345,678,901원' });
  await scroll('유예 결산', `${settle} .body`, { required: false, fixed: '.settle-btns' });
  await reveal(`${notice} p`);
  await inspect('유예 결산', { [`${notice} p`]: 13 }, [`${notice} dl > div`]);
  await capture('settlement');
  await tap('.settle-btns button', '닫기');
  await openMenuTab('자산');
  await waitFor(exists('.nb-recovery-status p'), '유예 확정 뒤 자산의 납부 상태');
  await reveal('.nb-recovery-status p');
  await inspect('납부 상태', { '.nb-recovery-status p': 14 }, ['.nb-recovery-status dl']);
  await capture('budget-recovery');
}

async function availablePort() {
  const probe = portProbe();
  return new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

let source, candidate;
try {
  source = await createServer({ mode: 'chapters', logLevel: 'error', server: { host, port: 0 } });
  await source.listen();
  if (!process.env.BASE) candidate = await preview({ mode: 'chapters', logLevel: 'error',
    build: { outDir: build }, preview: { host, port: 0 } });
  browser = await launch({ port: Number(process.env.CHROME_PORT ?? await availablePort()) });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${real};` });
  await browser.goto(source.resolvedUrls.local[0], 140);
  const { dinner, billing } = await browser.eval(`(${readingFixtures})(${real})`);
  const { plan, grace } = await browser.eval(`(${recoveryFixtures})(${real})`);
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.goto(process.env.BASE ?? candidate.resolvedUrls.local[0], 160);
  for (const [viewportWidth, height] of [[390, 844], [360, 780], [320, 568]]) {
    width = viewportWidth;
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await resume(dinner, true);
    await checkStock();
    await checkSchedule(dinner, billing);
    await checkCharacter(plan);
    await checkBudget(plan, grace);
  }
  assert.deepEqual(issues, [], '좁은 화면 실제 읽기 크기와 배치');
} finally {
  browser?.close();
  await source?.close();
  await new Promise(resolve => candidate ? candidate.httpServer.close(resolve) : resolve());
}
