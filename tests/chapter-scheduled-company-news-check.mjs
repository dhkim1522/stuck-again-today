// npm run build:chapters && node tests/chapter-scheduled-company-news-check.mjs
// NEWS_SITE selects the deployed 2.0 build. NEWS_BUILD and NEWS_SHOTS select the local build and screenshot directory.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createServer } from 'node:net';
import { tsImport } from 'tsx/esm/api';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkIcon, checkLayout, checkActionHeights } from './lib/ui-layout.mjs';

const local = { host: '127.0.0.1', port: 0 };
const build = resolve(process.env.NEWS_BUILD ?? 'out/chapters');
const shots = resolve(process.env.NEWS_SHOTS ?? 'tests/out/scheduled-company-news');
const menu = '.chapter-more-button';
const scheduleTab = '.chapter-more [role="tab"][id$="-schedule-tab"]';
const attention = '.chapter-schedule';
const marker = '.announcement-marker[aria-label*="미래칩스"]';
const article = '.modal.nw';
const timer = '.hud .clock .crow .t14';
const settle = '.settle-modal';
const life = '.life-choice-dialog[aria-label="생활: 동기가 저녁을 먹자고 했다"]';
const order = '.trade-order';
const feed = '.news-feed';
const official = '미래칩스, 큰나라 AI 회사에 메모리 5년 독점 공급';
const rumor = '미래칩스, 큰나라 AI 회사와 차세대 메모리 공급 협상';
const planned = '1월 15일(목) 00:30';
const published = '1월 15일(목) 00:26';
const regularOpen = '1월 15일(목) 09:00';
const openingResult = `${article} .company-announcement[aria-label="정규장 개장"]`;
const stock = 'mirae-chips';
const quantity = 5;
const signed = new Intl.NumberFormat('ko-KR', { signDisplay: 'exceptZero' });
const percent = new Intl.NumberFormat('ko-KR', { style: 'percent', signDisplay: 'exceptZero',
  minimumFractionDigits: 1, maximumFractionDigits: 1 });
const won = amount => `${amount.toLocaleString('ko-KR')}원`;
let app, browser;

const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const content = selector => `${select(selector)}?.textContent`;
const includes = (selector, value) => `${content(selector)}?.includes(${JSON.stringify(value)})`;

async function waitFor(expression, label = expression) {
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    const result = await browser.eval(expression);
    if (result) return result;
    await sleep(75);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1300)}\n${browser.logs.slice(-4).join('\n')}`);
}

async function press(selector, value) {
  const point = await waitFor(`(() => {
    const options = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const match = ${JSON.stringify(value ?? null)};
    const element = options.find(node => !node.disabled && node.getClientRects().length && (!match || node.textContent.includes(match)));
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest' });
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, value ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

function accountSlot(fixture) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', fixture ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = fixture ? store.put(fixture, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}
const slot = `(${accountSlot})()`;

async function readMarketPrices() {
  const { openChapterMarket } = await tsImport('../src/engine/chapterMarket.ts', import.meta.url);
  const market = await waitFor(`${slot}.then(saved => saved?.market)`, '새 판의 시장 설정 저장');
  const { world, entryDay } = openChapterMarket(market);
  const openDay = world.calendar.indexOf('2026-01-15');
  return {
    notice: world.price(stock, { day: entryDay, minute: 8 * 60 + 22 }),
    previousClose: world.price(stock, { day: openDay - 1, minute: 15 * 60 + 30 }),
    opening: world.price(stock, { day: openDay, minute: 9 * 60 }),
  };
}

async function checkBeforeOpen(clock, opening) {
  await waitFor(includes(`${article} .company-announcement`, regularOpen), `${clock} 개장 안내`);
  assert.equal(await browser.eval(exists(openingResult)), false, `${clock} 개장 결과 공개 전`);
  assert.equal(await browser.eval(includes(article, won(opening))), false, `${clock} 기사에 미래 가격 없음`);
}

async function checkOpening(prices, holding) {
  const { opening, previousClose, notice } = prices;
  const fluctuation = pct(opening, previousClose);
  await waitFor(`${content(`${openingResult} > strong`)} === ${JSON.stringify(`${won(opening)} ${fluctuation}`)}`, '정규장 개장가와 등락률');
  await waitFor(includes(openingResult, `전일 정규장 종가 ${won(previousClose)} 대비`), '전일 정규장 종가');
  const metrics = await browser.eval(`Object.fromEntries([...${select(openingResult)}.querySelectorAll('dt')].map(label =>
    [label.textContent, label.nextElementSibling.textContent]))`);
  assert.deepEqual(metrics, {
    '개장 직전 보유 수량': `${holding}주`,
    '개장가 기준 평가 손익': `${signed.format((opening - notice) * holding)}원`,
    [holding ? '내 평균 매수가 대비' : '소문 당시 시세 대비']: `${signed.format(opening - notice)}원 (${pct(opening, notice).replace(/^[+-]/, '')})`, // 금액 옆 괄호는 부호 없이
  });
}

function pct(price, base) {
  return percent.format(price / base - 1);
}

async function chooseFirstWeekCard(title, button, id, offset) {
  const card = `.card-modal[aria-label="생활: ${title}"]`;
  await press(`${card} button`, button);
  await waitFor(`${slot}.then(saved => saved?.account.cards.some(card =>
    card.card === ${JSON.stringify(id)} && card.choice === 1 && !card.pending && !card.missed &&
    (card.chosenDay ?? card.day) === saved.account.startDay + ${offset}))`, `${button} 선택 저장`);
  await waitFor(`!${exists(card)}`, `${title} 카드 닫힘`);
}

async function availablePort() {
  const probe = createServer();
  return await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, local.host, () => {
      const port = probe.address().port;
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function viewAt(width, height = width === 320 ? 568 : 844) {
  await browser.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: true,
  });
  if (await browser.eval(exists('#stage'))) {
    await waitFor(`Math.abs(${select('#stage')}.getBoundingClientRect().height - ${height}) < 1`, `${width}×${height} 장면 배치`);
  }
}

async function checkReading({ label, root, body, footer, fonts, stress }) {
  const scroll = select(`${root} ${body}`);
  const bounds = `[...${select(root)}.querySelectorAll(${JSON.stringify(footer + ' button')})].map(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return { x, y, width, height };
  })`;
  const checkActions = async (state) => {
    await checkLayout(browser, `${label} · ${state}`, { root, touch: [`${footer} button`], scroll: [body] });
    const buttons = await browser.eval(bounds);
    // 정확히 44px인 버튼도 화면 좌표의 소수 오차로 43.99997이 나올 수 있다.
    assert.ok(buttons.every(({ width, height }) => width >= 44 - 0.001 && height >= 44 - 0.001), `${label}: 44px 터치 영역`);
    await checkActionHeights(browser, `${label} · ${state}`, `${root} ${footer} button`);
    if (root === order) {
      const readable = await browser.eval(`(() => {
        const title = ${select(`${order} .trade-header .t11b`)};
        const header = title.closest('.trade-header').getBoundingClientRect();
        const price = ${select(`${order} .trade-price`)}.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        return [...range.getClientRects()].every(line => line.top >= header.top && line.bottom <= header.bottom &&
          line.left >= header.left && line.right <= price.left);
      })()`);
      assert.ok(readable, `주문 제목이 머리줄 안에서 단가와 겹치지 않음 · ${state}`);
    }
    return buttons;
  };

  await checkActions('320×568 기본');
  for (const [selector, minSize, minLine] of fonts) {
    const [size, line] = await browser.eval(`(() => {
      const stage = ${select('#stage')};
      const scale = stage.getBoundingClientRect().width / stage.offsetWidth;
      const node = ${select(`${root} ${selector}`)};
      if (!node) return [0, 0];
      const style = getComputedStyle(node);
      return [parseFloat(style.fontSize) * scale, parseFloat(style.lineHeight) * scale];
    })()`);
    assert.ok(size >= minSize - .05 && (!minLine || line >= minLine - .05), `${label} ${selector}: ${size}px / ${line}px`);
  }

  // 원래 화면을 먼저 확인하고, 150% 글자와 더 짧은 화면에서 스크롤이 생기는 상황을 따로 검증한다.
  await browser.eval("document.documentElement.style.fontSize = '150%'");
  let addedContent = false;
  try {
    await viewAt(320, 390);
    if (stress && !await browser.eval(`${scroll}.scrollHeight > ${scroll}.clientHeight`)) {
      // 짧은 원문도 긴 카드로 재현할 수 있게 본문만 일시적으로 늘린다. 게임 저장에는 쓰지 않는다.
      await browser.eval(`(() => {
        const clone = ${select(`${root} ${stress}`)}.cloneNode(true);
        clone.dataset.readingStress = '';
        clone.textContent = clone.textContent.repeat(10);
        ${scroll}.append(clone);
      })()`);
      addedContent = true;
    }
    const before = await checkActions('320×390 · 글자 150%');
    if (root === settle) await waitFor(exists(`${settle} .settle-more`), '아래에 결산 내용이 있을 때 표시');
    const scrolled = await browser.eval(`(() => {
      const area = ${scroll};
      area.scrollTop = area.scrollHeight;
      const panel = ${select(root)};
      panel.scrollTop = panel.scrollHeight;
      return {
        reachedEnd: area.scrollHeight - area.clientHeight - area.scrollTop < 2,
        scrollTop: area.scrollTop,
        panelScrollTop: panel.scrollTop,
      };
    })()`);
    assert.ok(scrolled.reachedEnd && scrolled.scrollTop > 0, `${label}: 본문이 끝까지 스크롤됨`);
    assert.equal(scrolled.panelScrollTop, 0, `${label}: 바깥 패널은 스크롤되지 않음`);
    assert.deepEqual(await checkActions('본문 끝'), before, `${label}: 스크롤 앞뒤에 버튼 위치 고정`);
    if (root === settle) await waitFor(`!${exists(`${settle} .settle-more`)}`, '결산 마지막 줄에서 표시 제거');
    if (process.env.NEWS_SHOTS) await browser.shot(resolve(shots, `${label}-expanded-320.png`));
  } finally {
    await browser.eval(`document.querySelector('[data-reading-stress]')?.remove();
      document.documentElement.style.removeProperty('font-size');
      ${scroll}.scrollTop = 0;`);
    await viewAt(320);
  }
  console.log(`PASS ${label} · 320px 글자 크기, 본문 스크롤, 하단 44px 조작, 가로 넘침과 가림 검사${addedContent ? ' (확대에서 본문 길이를 늘려 검증)' : ''}`);
}

async function advance(minutes, clock) {
  await browser.eval(`sessionStorage.scheduledNewsClock = Date.now() + ${1000 * minutes}`);
  await waitFor(`${content(timer)} === ${JSON.stringify(clock)}`, clock);
}

async function resume() {
  await browser.send('Page.reload', { ignoreCache: true });
  await press('.lobby-continue', '이어하기');
}
async function openAttention() {
  await press(menu);
  await press(scheduleTab);
}
const closeAttention = () => press('.chapter-more [aria-label="메뉴 닫기"]');
const closeArticle = () => press(`${article} .news-actions button:not(.news-related)`);
const reopenFromAttention = () => press(`${attention} .article-row`, official);
const closePhone = () => press('.sheet.open [aria-label="주식 닫기"]');

async function openNewsTab() {
  await press('.sheet .peek-row');
  const detailBack = '.stock-detail [aria-label$="목록으로"]';
  if (await browser.eval(exists(detailBack))) await press(detailBack);
  await press('.sheet.open .tabs button', '뉴스');
  await waitFor(exists(feed));
}

async function checkArtwork(width, name, scene) {
  const layout = await waitFor(`(() => {
    const image = ${select(`${article} .cut img`)};
    const text = ${select(`${article} .why`)};
    const actions = ${select(`${article} .news-actions`)};
    if (!image?.complete || !image.naturalWidth) return null;
    const bounds = image.getBoundingClientRect();
    return {
      scene: image.currentSrc,
      expectedRatio: image.naturalWidth / image.naturalHeight,
      ratio: bounds.width / bounds.height,
      width: bounds.width, textWidth: text.getBoundingClientRect().width,
      artworkVisible: bounds.top >= text.getBoundingClientRect().top && bounds.bottom <= actions.getBoundingClientRect().top,
      actionsBottom: actions.getBoundingClientRect().bottom,
      buttons: [...actions.querySelectorAll('button')].map(button => button.offsetHeight),
    };
  })()`, `${name} 수채화 디코딩`);
  assert.match(layout.scene, new RegExp(scene));
  assert.ok(Math.abs(layout.width - layout.textWidth) < 1, '원래 기사 본문 폭');
  assert.ok(Math.abs(layout.ratio - layout.expectedRatio) < 0.02, '원본 종횡비');
  if (name === 'rumor') assert.ok(layout.artworkVisible, '짧은 소문은 그림 전체를 처음부터 표시');
  assert.ok(layout.buttons.every(height => height >= 52), `창의 주 버튼 디자인 높이 52: ${layout.buttons}`);
  assert.ok(layout.actionsBottom < (width === 320 ? 568 : 844), '하단 버튼이 화면 안에 있음');
  await browser.shot(resolve(shots, `${name}-${width}.png`));
}

async function resumeFixedMarket(name) {
  // This regression uses the old recovery market's fixed rumor and midnight announcement.
  const api = async path => tsImport(`../src/${path}.ts`, import.meta.url);
  const [{ recoveryLifeMarkets }, { createChapterProgress }, { openChapterMarket }, { newAccount }, { TIME }] = await Promise.all([
    api('data/lifeMarkets'), api('engine/chapterProgress'), api('engine/chapterMarket'), api('engine/player'), api('data/time'),
  ]);
  const market = recoveryLifeMarkets[0];
  const { world, entryDay } = openChapterMarket(market);
  const account = newAccount(world, market.entryDate);
  account.lifeEventAge = 29;
  account.firstDayDinner = account.firstWeekStories = true;
  const saved = {
    ...createChapterProgress(crypto.randomUUID(), { market, age: 29, target: 0 }, account),
    facts: [],
    play: {
      name, seen: [], guide: { seen: [], opens: 0, usedFull: false },
      clock: { game: { day: entryDay, minute: TIME.wakeMinute }, real: 1800000000000, speed: 1,
        msPerMinute: TIME.chapterMsPerGameMinuteAt1x },
    },
  };
  await browser.eval(`(${accountSlot})(${JSON.stringify(saved)})`);
  await resume();
  if (await browser.eval(exists('.sheet.open'))) await closePhone();
  await press('.daily-work', '출근하기');
  await waitFor(`${content(timer)} === '08:00'`);
  await advance(21, '08:21');
  await checkFirstDayNews();
  await advance(1, '08:22');
  await waitFor(includes(`${article} .hd`, rumor), '첫날 미래칩스 속보');
  await waitFor(`${content(timer)} === '08:22'`);
}

async function checkFirstDayNews() {
  const filter = label => press(`${feed} .ui-filter-group button`, label);
  await openNewsTab();
  for (const label of ['전체', '보유 종목']) {
    await filter(label);
    assert.equal(await browser.eval(content(`${feed} .ui-empty-state`)), '소식 없음',
      `08:21 ${label}에는 장 시작 전 기사와 08:22 소문이 없음`);
    assert.equal(await browser.eval(exists(`${feed} [data-news-id]`)), false);
  }
  await press('.sheet.open .tabs button', '종목');
  await press('.discover-list input');
  await browser.send('Input.insertText', { text: '미래칩스' });
  await press('.discover-list button.stock-row', '미래칩스');
  await waitFor(exists('.stock-detail'));
  assert.equal(await browser.eval(exists('.stock-detail .stock-news [data-news-id]')), false,
    '첫날 08:21 미래칩스 최근 소식에 장 시작 전 기사와 08:22 소문이 없음');
  await closePhone();
}

async function firstDay(width, buy, noticePrice) {
  await waitFor(includes(`${article} .company-announcement`, planned));
  assert.equal(await browser.eval(includes(article, official) + ' || false'), false);
  await checkArtwork(width, 'rumor', 'heatCam');
  const radio = await checkIcon(browser, `${article} .ui-header .icon`, 'radio', { size: 22, color: 'rgb(255, 255, 255)' });
  if (width === 320) {
    assert.ok(radio.bounds.every(value => Math.abs(value - 18) < 1), '320px 속보 머리줄의 실제 아이콘 크기는 약 18px');
    console.log(`PASS 320px 흰 전파 아이콘 · ${radio.bounds.map(value => value.toFixed(1)).join('×')}px`);
    await checkReading({ label: 'news', root: article, body: '.news-article', footer: '.news-actions',
      fonts: [['.hd', 20, 25], ['.why .txt', 16, 23], ['.ui-status-badge', 14], ['.company-announcement strong', 16]] });
  }

  await press('.news-related');
  await waitFor(includes('.stock-detail .bar', '미래칩스'));
  await waitFor(includes('.stock-detail .company-announcement', planned));
  const recentIds = await browser.eval(`[...document.querySelectorAll('.stock-detail .stock-news [data-news-id]')]
    .map(row => row.dataset.newsId)`);
  assert.deepEqual(recentIds, ['2026-01-12-c3:rumor'], '08:22 종목의 최근 소식에 당일 소문이 공개됨');
  if (buy) {
    await press(menu);
    await waitFor(`${select('.chapter-more [aria-selected="true"][id$="-info-tab"]')} !== null`, '첫날의 종목 상세에서 내 정보 열기');
    await press('.chapter-more [aria-label="메뉴 닫기"]');
    await waitFor(includes('.sheet.open:not(.phone-covered) .stock-detail .bar', '미래칩스'), '첫날 메뉴 닫기 뒤 같은 종목으로 돌아옴');
    assert.equal(await browser.eval(content(timer)), '08:22', '메뉴를 다녀와도 첫날 거래 차례 유지');
    await browser.shot(resolve(shots, 'stock-waiting-390.png'));
  }
  const quote = await waitFor(content('.stock-detail .trade-main-price .total'), '매수 전 미래칩스 현재가');
  assert.equal(quote, won(noticePrice), '08:22 종목 상세 시세');
  const unitPrice = Number(quote.replace(/[,원]/g, ''));
  const cost = unitPrice * quantity;
  await press('.stock-detail .act.buy');
  await waitFor(includes(`${order} .trade-price`, `1주 ${won(unitPrice)}`), '상세 시세와 주문 단가 일치');
  await press(`${order} .trade-quantity input`);
  if (!buy) {
    await browser.send('Input.insertText', { text: '999999' });
    await waitFor(includes(`${order} [role="status"]`, '현금이 모자라요.'));
    assert.equal(await browser.eval(`${select(`${order} .acts button`)}.disabled`), true);
    await browser.eval(`${select(`${order} .trade-quantity input`)}.select()`);
  }
  await browser.send('Input.insertText', { text: String(quantity) });
  await waitFor(`${content(`${order} .trade-estimate strong`)} === ${JSON.stringify(won(cost))}`, '5주 예상 금액');
  if (buy) {
    await press('.trade-order .acts button', `${quantity}주 매수`);
    await waitFor(includes('.trade-done', `${quantity}주를 매수했어요`));
    await press('.trade-done button', '확인');
    const paid = await waitFor(`${slot}.then(saved => saved.account.ledger.find(entry => entry.kind === 'buy'))`, '매수 원장 저장');
    assert.deepEqual({ stock: paid.stock, price: paid.price, qty: paid.qty, amount: paid.amount },
      { stock, price: unitPrice, qty: quantity, amount: -cost }, '표시 시세로 5주 결제');
  } else {
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
    await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor(`document.activeElement !== ${select(`${order} .trade-quantity input`)} &&
      ${content(`${order} .trade-estimate strong`)} === ${JSON.stringify(won(cost))}`, 'Enter로 입력을 마친 뒤 5주 예상 금액 유지');
    await checkReading({ label: 'order', root: order, body: '.trade-order-scroll', footer: '.acts',
      fonts: [['.trade-header .t11b', 18], ['.trade-quantity-label .t9', 15], ['.trade-estimate strong', 24],
        ['.trade-order-values .kv:last-child > :last-child', 15]] });
    if (process.env.NEWS_SHOTS) await browser.shot(resolve(shots, 'order-320.png'));
    await press(`${order} [aria-label="종목 화면으로"]`);
  }
  await closePhone();

  await advance(10 * 60 + 7, '18:29');
  await advance(1, '18:30');
  if (width === 320) {
    await waitFor(exists(life));
    await checkIcon(browser, `${life} .ui-header .icon`, 'wallet', { size: 22 });
    if (process.env.NEWS_SHOTS) await browser.shot(resolve(shots, 'life-320.png'));
    await checkReading({ label: 'life', root: life, body: '.scene-event-content', footer: '.btns',
      fonts: [['.title', 20, 25], ['.txt', 16, 23], ['.choice-duration', 14], ['.life-choice-cost', 14]],
      stress: '.scene-event-content .txt' });
  }
  await chooseFirstWeekCard('동기가 저녁을 먹자고 했다', '집에 간다', 'coworker-dinner', 0);
  await advance(90, '20:00');
  await waitFor(includes(`${settle} .company-announcement`, planned));
  await checkIcon(browser, `${settle} .ui-header-title .icon`, 'receipt', { size: 22 });
  await browser.shot(resolve(shots, `settlement-${width}.png`));
  if (width === 320) {
    await checkReading({ label: 'settlement', root: settle, body: '.body', footer: '.settle-btns',
      // 2.0 결산의 총자산은 접힌 요약과 같은 보조 글자(다른 화면의 기간·비용 줄과 같은 14px)이고, 손익 이름표가 예전 소제목(16px)의 위계를 잇는다.
      fonts: [['.pnl .big', 24], ['.settle-pnl-label', 16], ['.settle-assets .summary-values > :first-child', 14], ['.say .tx > :last-child', 16]] });
  }
  await press(`${settle} [aria-label="결산 닫기"]`);
  await waitFor(exists(menu));
  assert.equal(await browser.eval(`${select(menu)}.ariaLabel`), '메뉴');
  await checkIcon(browser, `${menu} .icon`, 'menu', { size: 24 });
  await checkLayout(browser, `${width}px 메뉴 열기`, { root: '#stage', touch: [menu] });
  await openAttention();
  await waitFor(includes(`${attention} .company-announcement`, planned));
  assert.deepEqual(await browser.eval(`[...${select(attention)}.querySelectorAll('h2')].map(heading => heading.textContent)`),
    ['다가오는 일정'], '다가오는 발표가 있으면 비어 있는 오늘 구역을 생략');
  assert.equal(await browser.eval(exists(`${attention} .ui-empty-state`)), false);
  assert.equal(await browser.eval(`[...${select(attention)}.querySelectorAll('.article-row')].filter(row =>
    row.textContent.includes(${JSON.stringify(rumor)})).length`), 1, '같은 소문은 다가오는 공시에 한 번만 표시');
  assert.equal(await browser.eval(`${select(scheduleTab)}.getAttribute('aria-selected')`), 'true');
  await checkLayout(browser, `${width}px 일정 탭`, { root: '.chapter-more[aria-label="메뉴"]', touch: [scheduleTab] });
  await browser.shot(resolve(shots, `attention-waiting-${width}.png`));
  await closeAttention();
  await press('.sleep:not(.work)', '잠자기');
  await waitFor(`${content(timer)} === '07:00'`);
}

async function closeSummaryIfPresent() {
  const confirm = '.back .back-summary-actions button:last-child';
  await waitFor(`${exists(confirm)} || ${exists(menu)}`, '아침 장면 또는 밤 사이 요약');
  if (await browser.eval(exists(confirm))) await press(confirm);
}

try {
  const site = process.env.NEWS_SITE;
  if (!site) app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: local });
  const url = site ?? app.resolvedUrls.local[0];
  browser = await launch({ port: await availablePort(), width: 390, height: 844 });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Date.now = () => Number(sessionStorage.scheduledNewsClock ?? 1800000000000);
    const originalFetch = fetch.bind(window);
    window.fetch = (input, init) => String(input).includes('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : originalFetch(input, init);
  ` });
  for (const buy of [true, false]) {
    const width = buy ? 390 : 320;
    await viewAt(width);
    await browser.goto(url, 200);
    if (!buy) {
      await browser.eval(`(async () => {
        const erase = indexedDB.deleteDatabase('stuck-again-today-chapters');
        await new Promise((resolve, reject) => { erase.onsuccess = resolve; erase.onerror = reject; });
        sessionStorage.removeItem('scheduledNewsClock');
      })()`);
      await browser.send('Page.reload', { ignoreCache: true });
    }
    await resumeFixedMarket(buy ? '미래칩스매수' : '미래칩스관망');
    const prices = await readMarketPrices();
    await firstDay(width, buy, prices.notice);

    const holding = buy ? quantity : 0;
    await advance(60, '08:00');
    await chooseFirstWeekCard('동료가 종목을 찍어 줬다', '흘려듣는다', 'tip', 1);
    await advance(4 * 60 + 30, '12:30');
    const offer = '.modal[aria-label="생활: 동기가 소개팅을 제안했다"]';
    await press(`${offer} button`, '사양한다');
    await waitFor(`${slot}.then(saved => saved?.facts?.some(fact => fact.id === 'blind-date-offer-no'))`, '소개팅 사양 저장');
    await waitFor(`!${exists(offer)}`, '소개팅 제안 카드 닫힘');
    await advance(19 * 60 + 11 * 60 + 55, '00:25');
    await press(`${settle} [aria-label="결산 닫기"]`);
    await waitFor(includes(`${marker}:not([hidden])`, '00:30'), '00:25 장면에 예정 시각 00:30이 보임');
    await openAttention();
    await waitFor(includes(`${attention} .company-announcement`, planned));
    assert.equal(await browser.eval(includes(attention, '미래칩스 · 공식 발표') + ' || false'), false);
    assert.equal(await browser.eval(includes(attention, official) + ' || false'), false);
    await closeAttention();
    await openNewsTab();
    assert.equal(await browser.eval(includes(feed, official)), false, '00:25 종목 공시가 뉴스 탭에 없음');
    await closePhone();

    await openAttention();
    await advance(1, '00:26');
    await waitFor(includes(`${attention} .article-row`, published));
    assert.equal(await browser.eval(includes(attention, planned)), false, '공개 직후 예정 문구 제거');
    assert.equal(await browser.eval(exists(marker)), false, '00:30이 되기 전 실제 공개 00:26에 표식 제거');
    await reopenFromAttention();
    await waitFor(includes(`${article} .hd`, official));
    await waitFor(includes(`${article} .news-published-time`, published));
    await checkBeforeOpen('00:26', prices.opening);
    await checkArtwork(width, 'publication-midnight', 'memoryShipment');
    await closeArticle();
    await waitFor(exists(attention), '기사 닫기 뒤 일정으로 복귀');
    await closeAttention();
    await press('.sleep:not(.work)', '잠자기');
    await waitFor(`${content(timer)} === '07:00'`);
    await closeSummaryIfPresent();
    await resume();
    await closeSummaryIfPresent();
    await openAttention();
    await reopenFromAttention();
    await waitFor(includes(`${article} .news-published-time`, published));
    await checkBeforeOpen('07:00 이어하기', prices.opening);

    await advance(119, '08:59');
    await checkBeforeOpen('08:59', prices.opening);
    await advance(1, '09:00');
    await checkOpening(prices, holding);
    await checkArtwork(width, 'opening', 'memoryShipment');
    await browser.eval(`${select(`${article} .company-announcement`)}.scrollIntoView({ block: 'nearest' })`);
    await browser.shot(resolve(shots, `opening-pnl-${width}.png`));
    await closeArticle();
    await closeAttention();

    await openNewsTab();
    await press(`${feed} button.article-row`, official);
    await checkOpening(prices, holding);
    await press('.news-related');
    await waitFor(includes('.stock-detail .bar', '미래칩스'));
    assert.equal(await browser.eval(exists('.stock-detail .company-announcement')), false, '종목 상세에는 대기 일정 없음');
    await press('.stock-detail [aria-label="뉴스 목록으로"]');
    await waitFor(`${exists(feed)} && !${exists('.stock-detail')}`);
    console.log(`PASS ${width}px ${buy ? '5주 매수' : '관망'} · 기존 시장의 첫날과 결산 · 00:25/00:26 · 잠자기와 이어하기 · 08:59/09:00 · 뉴스 탭 복귀`);
  }
  console.log(`캡처 ${shots}`);
} finally {
  browser?.close();
  await app?.close();
}
