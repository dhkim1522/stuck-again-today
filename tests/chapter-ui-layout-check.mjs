// npm run build:chapters && node tests/chapter-ui-layout-check.mjs
// BASE로 정적 빌드 주소를 지정할 수 있다. LAYOUT_SHOTS가 있으면 실패 화면을 저장한다.
import { join } from 'node:path';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkNameForm } from './lib/name-form-layout.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const { BASE, CHROME_PORT, LAYOUT_SHOTS } = process.env;
const menu = '.chapter-more[aria-label="메뉴"]';
const tabs = '.chapter-more-tabs button';
const menuClose = '[aria-label="메뉴 닫기"]';
const pane = '.chapter-more-content:not([hidden])';
const sheet = '.sheet.open';
const brokerTabs = '.tabs button';
const stockClose = '[aria-label="주식 닫기"]';
const order = '.trade-order';
const discover = '.discover-list:not([hidden])';
const search = `${discover} input[type="search"]`;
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

async function backToDiscover(page) {
  await tap(page, '.stock-detail [aria-label="종목 목록으로"]');
  await waitFor(page, `!!document.querySelector(${JSON.stringify(discover)}) && !document.querySelector('.stock-detail')`, '발견 목록 복귀');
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
  await check('로비', '.lobby', { targets: ['.lobby-title'], touch: ['.lobby-actions button'] });

  await tap(page, '.lobby-start');
  await check('이름 입력과 넓은 입력칸', '.lobby-name', { touch: ['#player-name', '.lobby-form-buttons button'] }, async label => {
    await checkNameForm(page, label);
    await checkNameForm(page, `${label} · 기본 너비 확대`, { enlarge: true });
  });
  await tap(page, '#player-name');
  await page.send('Input.insertText', { text: '테스트이름칸' });
  await tap(page, '.lobby-name [type=submit]');
  await check('오프닝', '.opening', { targets: ['.cap'], touch: ['.skip', '.cut-next'] });
  await tap(page, '.opening .skip');
  await check('외형 선택', '.character-setup', {
    targets: ['.character-setup-preview', '.character-setup-choices'],
    touch: ['.character-setup-start'], scroll: ['.character-setup-form'],
  });
  await tap(page, '.character-setup-start');
  await waitFor(page, '!!document.querySelector(".morning-actions")', '아침');
  await check('아침 화면', '#stage', { targets: ['.clock'], touch: ['.chapter-more-button', '.morning-actions button'] });

  await tap(page, '.chapter-more-button');
  for (const label of ['내 정보', '자산', '일정', '설정']) {
    await tap(page, `${menu} ${tabs}`, label);
    await check(`메뉴 · ${label}`, menu, { touch: [tabs, menuClose], scroll: [pane] });
  }
  await check('설정 조작', '.chapter-more-settings', { touch: ['.seg button', '.set-lobby'] });
  await tap(page, `${menu} ${menuClose}`);
  await tap(page, '.morning-actions .work');
  await tap(page, '.sheet:not(.open) .peek-row');

  await check('증권 · 내 주식', sheet, { touch: [brokerTabs, stockClose], scroll: ['.mine-list'] });
  await tap(page, `${sheet} ${brokerTabs}`, '뉴스');
  await check('증권 · 뉴스', sheet, { touch: [brokerTabs, stockClose], scroll: ['.news-feed'] });
  await tap(page, `${sheet} ${brokerTabs}`, '발견');
  await check('증권 · 발견과 검색', sheet, {
    touch: [brokerTabs, stockClose, search], targets: ['.discover-list .sectors'], scroll: ['.discover-list'],
  });
  const lastSector = '.discover-list .sectors button:last-child';
  await tap(page, lastSector);
  await check('발견 · 가로 스크롤 뒤 마지막 업종', sheet, { touch: [lastSector] });
  await tap(page, '.discover-list .sectors button:first-child');
  const lastRow = '.discover-list .list button.row:last-child';
  await tap(page, lastRow);
  await check('발견 · 세로 스크롤 뒤 종목 진입', '.stock-detail', { touch: ['.trade-header button'] });
  await backToDiscover(page);
  await page.eval('document.querySelector(".discover-list").scrollTop = 0');
  await tap(page, search);
  await page.send('Input.insertText', { text: '미래' });
  await tap(page, '.discover-list .list button.row');
  await check('종목 상세', '.stock-detail', {
    touch: ['.trade-header button', '.acts button'], scroll: ['.stock-detail-scroll'],
  });
  await tap(page, '.stock-detail .act.buy');
  await check('매수 주문', order, {
    touch: ['.trade-header button', '.trade-quantity input', '.acts button'], scroll: ['.trade-order-scroll'],
  });
  await tap(page, `${order} .trade-quantity input`);
  await page.send('Input.insertText', { text: '1' });
  await tap(page, `${order} .acts button`);
  await check('매수 완료', '.trade-done', { touch: ['.acts button'] });
  await tap(page, '.trade-done .acts button');
  await tap(page, '.stock-detail .act.sell');
  await check('매도 주문', order, {
    touch: ['.trade-header button', '.trade-quantity input', '.acts button'], scroll: ['.trade-order-scroll'],
  });
  await tap(page, `${order} .trade-header [aria-label="종목 화면으로"]`);
  await backToDiscover(page);
  await tap(page, `${sheet} ${stockClose}`);
  await tap(page, '.chapter-more-button');
  await tap(page, `${menu} ${tabs}`, '설정');
  await tap(page, '.chapter-more-settings .set-lobby');
  await waitFor(page, '!!document.querySelector(".lobby-continue")', '이어하기 로비');
  await check('이어하기 로비', '.lobby', { touch: ['.lobby-actions button'] });
  await tap(page, '.lobby-restart');
  await check('새로하기 확인', '.set-confirm', { touch: ['.btns button'] });
  await tap(page, '.set-confirm button', '취소');
  await tap(page, '.life-rank-launch');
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
  await tap(page, '.life-rank-own button', '로그인');
  const account = '.ac-modal';
  await check('랭킹 계정 · 로그인', account, {
    targets: ['.ac-form button'], touch: ['.ac-head button', '.ac-field'],
  });
  await tap(page, `${account} button`, '비밀번호를 잊었어요');
  await check('랭킹 계정 · 비밀번호 재설정', account, {
    targets: ['.ac-form button', '.ac-field'], touch: ['.ac-head button'],
  });
  await tap(page, `${account} [aria-label="뒤로"]`);
  await tap(page, `${account} button`, '간단 가입');
  await check('랭킹 계정 · 가입', account, {
    targets: ['.ac-form button', '.ac-field'], touch: ['.ac-head button'],
  });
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
  for (const [width, height] of [[320, 568], [390, 844]]) {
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
