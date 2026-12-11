// npm run build:chapters && node tests/chapter-scheduled-company-news-check.mjs
// NEWS_SITE selects the deployed 2.0 build. NEWS_SHOTS selects the screenshot directory.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createServer } from 'node:net';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const local = { host: '127.0.0.1', port: 0 };
const shots = resolve(process.env.NEWS_SHOTS ?? 'tests/out/scheduled-company-news');
const start = '.lobby-start';
const agenda = '.daily-agenda';
const attention = '.daily-attention';
const article = '.modal.nw';
const timer = '.hud .clock .crow .t14';
const settle = '.settle-modal';
const feed = '.news-feed';
const official = '미래칩스, 큰나라 AI 회사에 메모리 5년 독점 공급';
const rumor = '미래칩스, 큰나라 AI 회사와 차세대 메모리 공급 협상';
const planned = '1월 15일(목) 00:30';
const published = '1월 15일(목) 00:26';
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

function accountSlot() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', 'readonly');
      const request = tx.objectStore('progress').get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}
const slot = `(${accountSlot})()`;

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

async function viewAt(width) {
  await browser.send('Emulation.setDeviceMetricsOverride', {
    width, height: width === 320 ? 568 : 844, deviceScaleFactor: 1, mobile: true,
  });
}

async function advance(minutes, clock) {
  await browser.eval(`sessionStorage.scheduledNewsClock = Date.now() + ${1000 * minutes}`);
  await waitFor(`${content(timer)} === ${JSON.stringify(clock)}`, clock);
}

async function resume() {
  await browser.send('Page.reload', { ignoreCache: true });
  await press('.lobby-continue', '이어하기');
}
const openAttention = () => press(agenda);
const closeAttention = () => press(`${attention} .daily-close`);
const closeArticle = () => press(`${article} .news-actions button:last-child`);
const reopenFromAttention = () => press(`${attention} button.company-announcement`, '미래칩스 · 공식 발표');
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
      actionsBottom: actions.getBoundingClientRect().bottom,
      buttons: [...actions.querySelectorAll('button')].map(button => button.getBoundingClientRect().height),
    };
  })()`, `${name} 수채화 디코딩`);
  assert.match(layout.scene, new RegExp(scene));
  assert.ok(Math.abs(layout.width - layout.textWidth) < 1, '원래 기사 본문 폭');
  assert.ok(Math.abs(layout.ratio - layout.expectedRatio) < 0.02, '원본 종횡비');
  assert.ok(layout.buttons.every(height => height >= 44), '하단 버튼 터치 높이');
  assert.ok(layout.actionsBottom < (width === 320 ? 568 : 844), '하단 버튼이 화면 안에 있음');
  await browser.shot(resolve(shots, `${name}-${width}.png`));
}

async function newGame(name) {
  await press(start);
  await press('#player-name');
  await browser.send('Input.insertText', { text: name });
  await press('.lobby-name [type=submit]');
  await press('.opening .skip');
  await press('.character-setup-start');
  await press('.daily-work', '출근하기');
  await waitFor(`${content(timer)} === '08:00'`);
  await advance(21, '08:21');
  await advance(1, '08:22');
  await waitFor(includes(`${article} .hd`, rumor), '첫날 미래칩스 속보');
  await waitFor(`${content(timer)} === '08:22'`);
}

async function firstDay(width, buy) {
  await waitFor(includes(`${article} .company-announcement`, planned));
  assert.equal(await browser.eval(includes(article, official) + ' || false'), false);
  await checkArtwork(width, 'rumor', 'heatCam');

  if (buy) {
    await press('.news-related');
    await waitFor(includes('.stock-detail .bar', '미래칩스'));
    await waitFor(includes('.stock-detail .company-announcement', planned));
    await browser.shot(resolve(shots, 'stock-waiting-390.png'));
    await press('.stock-detail .act.buy');
    await press('.trade-quantity input');
    await browser.send('Input.insertText', { text: '5' });
    await press('.trade-order .acts button', '5주 매수');
    await waitFor(includes('.trade-done', '5주를 매수했어요'));
    await press('.trade-done button', '확인');
    const paid = await waitFor(`${slot}.then(saved => saved.account.ledger.find(entry => entry.kind === 'buy'))`);
    assert.equal(paid.price, 40_300);
    assert.equal(paid.qty, 5);
    await closePhone();
  } else {
    await closeArticle();
  }

  await advance(10 * 60 + 7, '18:29');
  await advance(1, '18:30');
  await chooseFirstWeekCard('동기가 저녁을 먹자고 했다', '집에 간다', 'coworker-dinner', 0);
  await advance(90, '20:00');
  await waitFor(includes(`${settle} .company-announcement`, planned));
  await browser.shot(resolve(shots, `settlement-${width}.png`));
  await press(`${settle} [aria-label="결산 닫기"]`);
  await openAttention();
  await waitFor(includes(`${attention} .company-announcement`, planned));
  await browser.shot(resolve(shots, `attention-waiting-${width}.png`));
  await closeAttention();
  await press('.sleep:not(.work)', '잠자기');
  await waitFor(`${content(timer)} === '07:00'`);
}

async function closeSummaryIfPresent() {
  const confirm = '.back .back-summary-actions button:last-child';
  await waitFor(`${exists(confirm)} || ${exists(agenda)}`, '아침 장면 또는 밤 사이 요약');
  if (await browser.eval(exists(confirm))) await press(confirm);
}

try {
  const site = process.env.NEWS_SITE;
  if (!site) app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: 'out/chapters' }, preview: local });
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
    await newGame(buy ? '미래칩스매수' : '미래칩스관망');
    await firstDay(width, buy);

    const holding = buy ? 5 : 0;
    await advance(60, '08:00');
    await chooseFirstWeekCard('동료가 종목을 찍어 줬다', '흘려듣는다', 'tip', 1);
    await advance(4 * 60 + 30, '12:30');
    const offer = '.modal[aria-label="생활: 동기가 소개팅을 제안했다"]';
    await press(`${offer} button`, '사양한다');
    await waitFor(`${slot}.then(saved => saved?.facts?.some(fact => fact.id === 'blind-date-offer-no'))`, '소개팅 사양 저장');
    await waitFor(`!${exists(offer)}`, '소개팅 제안 카드 닫힘');
    await advance(19 * 60 + 11 * 60 + 55, '00:25');
    await press(`${settle} [aria-label="결산 닫기"]`);
    await openAttention();
    await waitFor(includes(`${attention} .company-announcement`, planned));
    assert.equal(await browser.eval(exists(`${attention} button.company-announcement`)), false);
    assert.equal(await browser.eval(includes(attention, official) + ' || false'), false);
    await closeAttention();
    await openNewsTab();
    assert.equal(await browser.eval(includes(feed, official)), false, '00:25 종목 공시가 뉴스 탭에 없음');
    await closePhone();

    await openAttention();
    await advance(1, '00:26');
    await waitFor(includes(`${attention} button.company-announcement`, published));
    assert.equal(await browser.eval(includes(attention, planned)), false, '공개 직후 예정 문구 제거');
    await reopenFromAttention();
    await waitFor(includes(`${article} .hd`, official));
    await waitFor(includes(`${article} .news-published-time`, published));
    assert.equal(await browser.eval(includes(article, '41,450원')), false, '00:26 기사에 미래 가격 없음');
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
    assert.equal(await browser.eval(includes(article, '41,450원')), false, '07:00 이어하기에서 미래 가격 없음');

    await advance(119, '08:59');
    assert.equal(await browser.eval(includes(article, '41,450원')), false, '08:59 기사에 미래 가격 없음');
    await advance(1, '09:00');
    for (const value of ['41,450원', '40,200원', '+3.1%', `${holding}주`, buy ? '+5,750원' : '0원',
      buy ? '내 평균 매수가 대비' : '소문 당시 시세 대비']) {
      await waitFor(includes(`${article} .company-announcement`, value));
    }
    await checkArtwork(width, 'opening', 'memoryShipment');
    await browser.eval(`${select(`${article} .company-announcement`)}.scrollIntoView({ block: 'nearest' })`);
    await browser.shot(resolve(shots, `opening-pnl-${width}.png`));
    await closeArticle();
    await closeAttention();

    await openNewsTab();
    await press(`${feed} button.news`, official);
    await waitFor(includes(`${article} .company-announcement`, buy ? '+5,750원' : '소문 당시 시세 대비'));
    await press('.news-related');
    await waitFor(includes('.stock-detail .bar', '미래칩스'));
    assert.equal(await browser.eval(exists('.stock-detail .company-announcement')), false, '종목 상세에는 대기 일정 없음');
    await press('.stock-detail [aria-label="뉴스 목록으로"]');
    await waitFor(`${exists(feed)} && !${exists('.stock-detail')}`);
    console.log(`PASS ${width}px ${buy ? '5주 매수' : '관망'} · 첫날 새 게임과 결산 · 00:25/00:26 · 잠자기와 이어하기 · 08:59/09:00 · 뉴스 탭 복귀`);
  }
  console.log(`캡처 ${shots}`);
} finally {
  browser?.close();
  await app?.close();
}
