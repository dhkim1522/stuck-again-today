// NEWS_FIXTURE=... node tests/chapter-news-return-check.mjs makes the fixture.
// MARKET_BEFORE_BUILD=... MARKET_AFTER_BUILD=... NEWS_FIXTURE=... node tests/chapter-market-row-compare.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer as createVite, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { recoverySlot } from './lib/recovery-fixtures.mjs';

const previewPort = Number(process.env.MARKET_PREVIEW_PORT ?? 17623);
const output = resolve(process.env.MARKET_SHOTS ?? 'out/approved/market');
const { MARKET_BEFORE_BUILD, MARKET_AFTER_BUILD, NEWS_FIXTURE } = process.env;
assert.ok(MARKET_BEFORE_BUILD && MARKET_AFTER_BUILD && NEWS_FIXTURE, '이전 빌드, 변경 빌드, 같은 저장을 지정하세요.');
const fixture = JSON.parse(await readFile(NEWS_FIXTURE, 'utf8'));
fixture.account.watch = ['mirae-chips'];
const widths = [[320, 568], [390, 844]];
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const titleSelector = '.article-title, .news-feed-title, .tt, .back-headline';

function getPort() {
  const probe = createServer();
  return new Promise((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
}

async function waitFor(page, expression, label = expression) {
  const limit = Date.now() + 10_000;
  do {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(50);
  } while (Date.now() < limit);
  throw new Error(`${label}: ${(await page.text()).slice(0, 500)}`);
}

async function tap(page, selector, label, child) {
  const point = await waitFor(page, `(() => {
    const title = ${JSON.stringify(label ?? '')};
    const child = ${JSON.stringify(child ?? '')};
    const button = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el =>
      !el.disabled && el.getClientRects().length && (!title || (child ? el.querySelector(child) : el)?.textContent.trim() === title));
    if (!button) return null;
    button.scrollIntoView({ block: 'nearest', container: 'nearest' });
    const bounds = button.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2, y = bounds.top + bounds.height / 2;
    return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`, label ?? selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

function measures(selector, title) {
  const row = [...document.querySelectorAll(selector)].find(el => !title || el.querySelector('.nm .t11').textContent === title);
  if (!row) return null;
  const look = element => {
    const style = getComputedStyle(element);
    return [style.fontSize, style.fontWeight, style.lineHeight, style.color, style.backgroundColor];
  };
  const bounds = row.getBoundingClientRect();
  return {
    width: Number(bounds.width.toFixed(2)), height: Number(bounds.height.toFixed(2)),
    text: row.innerText,
    child: [...row.querySelectorAll('.nm .t11, .nm .sub, .pr > span')].map(look),
    border: getComputedStyle(row).boxShadow,
  };
}

function articleStyle(selector) {
  const row = document.querySelector(selector);
  const [heading, icon, meta] = [row.querySelector('.article-title'), row.querySelector('.article-head .icon'), row.querySelector('.article-details')];
  const get = element => {
    if (!element) return null;
    const s = getComputedStyle(element);
    return [s.fontSize, s.fontWeight, s.color, s.padding, s.gap, s.borderBottom, s.boxShadow, s.backgroundColor];
  };
  return [get(row), get(heading), get(icon), get(meta)];
}

async function resume(page, base, away = false) {
  await page.goto(base, 200);
  const saved = structuredClone(fixture);
  if (away) saved.play.lastSeen.at.minute = 480;
  await page.eval(`localStorage.removeItem('stuck-again-today-chapters:open');`);
  await page.eval(`(${recoverySlot})(${JSON.stringify(saved)})`);
  await page.send('Page.reload', { ignoreCache: true });
  await tap(page, '.lobby-continue');
  await waitFor(page, "document.fonts.ready.then(() => true)");
}

async function transitionFixture() {
  const server = await createVite({
    mode: 'chapters', logLevel: 'error',
    server: { host: '127.0.0.1', port: previewPort, strictPort: true, watch: null, ws: false, hmr: false },
  });
  try {
    await server.listen();
    const page = await launch({ port: await getPort() });
    try {
      await page.goto(server.resolvedUrls.local[0], 200);
      return await page.eval(`(async () => {
        const { beginChapter } = await import('/src/ui/chapterPlay.ts');
        const { sync } = await import('/src/engine/player.ts');
        const start = await beginChapter('장면 시계 검수', null, reason => { throw new Error(reason); }, true);
        if (!start.ok) throw new Error(start.reason);
        const game = start.session.game;
        const at = game.life.deadline;
        game.clock = { ...game.clock, game: at, real: Date.now() + 60000 };
        sync(game.account, game.world, at);
        const closed = await start.session.advance();
        if (!closed.ok) throw new Error(closed.reason);
        return closed.stage.progress;
      })()`);
    } finally {
      page.close();
    }
  } finally {
    await server.close();
  }
}

async function captureTransition(page, base, snapshot, choice) {
  await page.goto(base, 200);
  await page.eval(`(${recoverySlot})(${JSON.stringify(choice)})`);
  await page.send('Page.reload', { ignoreCache: true });
  const scene = '.chapter-interlude';
  const step = await waitFor(page, `${select(scene)} ? 'transition' : ${select('.lobby-continue')} ? 'lobby' : null`);
  if (step === 'lobby') await tap(page, '.lobby-continue');
  await waitFor(page, `!!${select(scene)}`, '마감한 장의 전환 화면');
  await tap(page, `${scene} button`, '일시정지');
  await tap(page, `${scene} button`, '다음 ›');
  await tap(page, `${scene} button`, '다음 ›');
  const dawn = '.chapter-interlude-morning';
  const hud = `${dawn} .hud .clock`;
  await waitFor(page, `${select(hud + ' .crow strong')}?.textContent === '07:00' &&
    ${select(hud + ' > .t9')}?.textContent.includes('35세')`, '35세 도착의 기상 시각과 날짜');
  await waitFor(page, `(async () => {
    const scene = document.querySelector('${dawn} #scene');
    if (!scene || !scene.getContext('2d').getImageData(40, 100, 1, 1).data[3]) return false;
    const images = [...document.querySelectorAll('${dawn} .chapter-interlude-pictures img')];
    return (await Promise.all(images.map(image => image.decode().then(() => true, () => false)))).every(Boolean);
  })()`, '기상 장면과 겹친 이미지 디코딩');
  await snapshot('interlude-clock');
  return page.eval(`(${measures})(${JSON.stringify(hud)})`);
}

async function play(page, base, dir, width, changed, choice) {
  const snapshot = name => page.shot(resolve(dir, `${name}-${width}.png`));
  const openTab = text => tap(page, '.sheet.open .tabs button', text);
  const stock = '미래칩스';
  const mine = '.mine-list button:is(.stock-row, .row)';
  const discover = '.discover-list button:is(.stock-row, .row)';
  const news = '.news-feed button:is(.article-row, .news)';
  const recent = '.stock-news button:is(.article-row, .newsrow)';
  await resume(page, base);
  await waitFor(page, `${select('.hud .clock .t14')}?.textContent === '09:30'`);
  await waitFor(page, `(() => {
    const scene = document.querySelector('#scene');
    return scene && scene.getContext('2d').getImageData(40, 100, 1, 1).data[3] > 0;
  })()`, '일상 장면 그리기');
  await snapshot('daily-clock');
  const hud = await page.eval(`(${measures})('.hud .clock')`);

  if (!await page.eval(`!!${select('.sheet.open')}`)) await tap(page, '.sheet .peek-row');
  await openTab('뉴스');
  await waitFor(page, `!!${select(news)}`);
  await snapshot('news');
  const initial = changed ? await page.eval(`(${articleStyle})(${JSON.stringify(news)})`) : null;

  await openTab('내 주식');
  await waitFor(page, `!!${select(mine)}`);
  await page.eval(`[...document.querySelectorAll(${JSON.stringify(mine)})].find(row => row.querySelector('.nm .t11').textContent === '${stock}')?.scrollIntoView({ block: 'nearest', container: 'nearest' })`);
  await snapshot('stock-hold');
  const holdMetrics = await page.eval(`(${measures})(${JSON.stringify(mine)}, '${stock}')`);
  await tap(page, '.mine-list .ui-filter-group button', '관심 1');
  await snapshot('stock-watch');
  const watchMetrics = await page.eval(`(${measures})(${JSON.stringify(mine)}, '${stock}')`);
  await tap(page, mine, stock, '.nm .t11');
  await waitFor(page, `!!${select(recent)}`);
  const articleTitle = await page.eval(`${select(recent)}.querySelector(${JSON.stringify(titleSelector)}).textContent`);
  await page.eval(`${select(recent)}.scrollIntoView({ block: 'nearest', container: 'nearest' })`);
  await snapshot('stock-article');
  if (changed) {
    assert.deepEqual(await page.eval(`(${articleStyle})(${JSON.stringify(recent)})`), initial, '뉴스와 최근 기사의 기본 스타일');
  }
  await tap(page, recent, articleTitle, titleSelector);
  await waitFor(page, `${select('.modal.nw .hd')}?.textContent === ${JSON.stringify(articleTitle)}`);
  await tap(page, '.news-actions button', '닫기');
  if (changed) await waitFor(page, `document.activeElement === ${select(recent)}`, '최근 기사 닫고 행으로 초점 복귀');

  await tap(page, '.stock-detail [aria-label="종목 목록으로"]');
  const stockTab = await page.eval(`[...document.querySelectorAll('.sheet.open .tabs button')]
    .map(button => button.textContent.trim()).find(name => name === '종목' || name === '발견')`);
  assert.ok(stockTab, '기준·후보의 종목 목록 탭');
  await openTab(stockTab);
  await tap(page, '.discover-list input');
  await page.send('Input.insertText', { text: stock });
  await waitFor(page, `${select(discover)}?.querySelector('.nm .t11').textContent === '${stock}'`);
  await snapshot('stock-discover');
  const discoverMetrics = await page.eval(`(${measures})(${JSON.stringify(discover)}, '${stock}')`);
  await tap(page, discover, stock, '.nm .t11');
  await tap(page, '.stock-detail [aria-label="종목 목록으로"]');
  await waitFor(page, `${select('.discover-list:not([hidden]) input')}?.value === '${stock}' && document.activeElement === ${select(discover)}`);

  await resume(page, base, true);
  const away = '.back .back-body button:is(.article-row, .back-news)';
  await waitFor(page, `!!${select(away)}`, '복귀 요약 기사 행');
  const awayTitle = await page.eval(`${select(away)}.querySelector(${JSON.stringify(titleSelector)}).textContent`);
  await page.eval(`${select(away)}.scrollIntoView({ block: 'nearest', container: 'nearest' })`);
  await snapshot('away-article');
  if (changed) {
    assert.deepEqual(await page.eval(`(${articleStyle})(${JSON.stringify(away)})`), initial, '뉴스와 복귀 요약 기사의 기본 스타일');
  }
  await tap(page, away, awayTitle, titleSelector);
  await waitFor(page, `!!${select('.modal.nw .hd')}`, '복귀 요약 기사 본문');
  await tap(page, '.news-actions button', '요약으로');
  await waitFor(page, `document.activeElement === ${select(away)} && !${select('.modal.nw')}`, '요약의 원래 기사로 초점 복귀');
  const interlude = await captureTransition(page, base, snapshot, choice);
  return { hud, interlude, holdMetrics, watchMetrics, discoverMetrics };
}

async function check(build, changed, choice) {
  const target = resolve(output, changed ? 'after' : 'before');
  await mkdir(target, { recursive: true });
  const app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: resolve(build) },
    preview: { host: '127.0.0.1', port: previewPort, strictPort: true },
  });
  try {
    const data = {};
    for (const [width, height] of widths) {
      const page = await launch({ width, height, port: await getPort() });
      try {
        await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${fixture.play.clock.real};` });
        data[width] = await play(page, app.resolvedUrls.local[0], target, width, changed, choice);
        console.log(`${changed ? '변경' : '기준'} ${width}×${height} 기사 열기와 복귀, 보유·관심·종목 목록, 일상 및 나이 전환 HUD`);
      } finally {
        page.close();
      }
    }
    await writeFile(resolve(target, 'measured.json'), JSON.stringify(data, null, 2));
    return data;
  } finally {
    await app.close();
  }
}

const choice = await transitionFixture();
const previous = await check(MARKET_BEFORE_BUILD, false, choice);
const candidate = await check(MARKET_AFTER_BUILD, true, choice);
assert.deepEqual(candidate, previous, '같은 저장에서 보유·관심·종목 목록의 종목 수치와 행 스타일, HUD 외형을 보존');
