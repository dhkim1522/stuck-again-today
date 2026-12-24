// UI 1 · 표시와 버튼 통일: 현재 빌드와 통일안 빌드를 같은 저장으로 재생해 같은 상태를 찍는다.
// 화면은 모두 실제 2.0 빌드가 그린다. 여기서는 저장을 넣고 시계를 맞추고 누르기만 한다.
//
//   1. 현재:   npm run build:chapters && mkdir -p out/ui-unify && rm -rf out/ui-unify/before && cp -R out/chapters out/ui-unify/before
//   2. 통일안: git apply docs/screens/game-2.0/ui-unify/proposal.patch && npm run build:chapters
//              && rm -rf out/ui-unify/after && cp -R out/chapters out/ui-unify/after && git apply -R docs/screens/game-2.0/ui-unify/proposal.patch
//   3. 캡처:   node docs/screens/game-2.0/ui-unify/capture.mjs        (한쪽만: capture.mjs before, 한 폭만: UNIFY_WIDTH=320)
//   4. 비교:   node docs/screens/game-2.0/ui-unify/compare.mjs
//
// 결과: out/ui-unify/shots/<before|after>/<폭>/<화면>.png, out/ui-unify/measure.json (버튼 높이·글자 크기·초점 순서)
import assert from 'node:assert/strict';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer as probePort } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, preview } from 'vite';
import { withChapterFixtureSeed } from '../../../../tests/lib/chapter-fixture.mjs';
import { launch, sleep } from '../../../../tests/lib/chrome.mjs';
import { seedDesignatedDriver } from '../../../../tests/lib/side-job-fixtures.mjs';
import {
  configurePage, exists, focused, key, navigate, query, renderCheckpoint, tap, waitFor,
} from '../../../../tests/design/visual-browser.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = resolve(root, 'out/ui-unify');
const host = '127.0.0.1';
const sides = (process.argv[2]?.split(',') ?? ['before', 'after']);
const viewports = [[320, 568], [390, 844]].filter(([width]) => !process.env.UNIFY_WIDTH || String(width) === process.env.UNIFY_WIDTH);

const sheet = '.sheet.open';
const order = '.trade-order';
const event = '.event-layer.brk .modal.nw';
const settle = '.settle-modal';
const lifeCard = '.life-choice-dialog';
const evening = '.evening-life-panel';
const interlude = '.chapter-interlude';
const disabled = selector => `${query(selector)}?.disabled`;

async function freePort() {
  const probe = probePort();
  return new Promise((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
}

// 격리된 원본 문서에서 돈다. 화면 비교 검사(tests/design/visual-browser.mjs)와 같은 판에서 시각만 다른 저장을 만든다.
async function makeFixtures(seedDriver, seeded) {
  const { beginChapter } = await import('/src/ui/chapterPlay.ts');
  const { loadChapter } = await import('/src/ui/chapterStore.ts');
  const { save, tick, touch } = await import('/src/ui/game.ts');
  const { sync } = await import('/src/engine/player.ts');
  const { publishedDayNews } = await import('/src/ui/marketNews.ts');
  const { TIME } = await import('/src/data/time.ts');
  const { COWORKER_DINNER_MINUTE } = await import('/src/data/lifeCards.ts');
  const started = await beginChapter('화면검수', null, reason => { throw Error(reason); }, true);
  if (!started.ok) throw Error(started.reason);
  const { game } = started.session;
  const day = game.account.startDay;
  const news = publishedDayNews(game.world, day, TIME.regularClose).filter(item => item.date === game.world.calendar.dateOf(day));
  const article = news.find(item => item.stock && item.minute > TIME.regularOpen && item.minute < TIME.regularClose &&
    news.filter(other => other.minute === item.minute).length === 1);
  if (!article) throw Error('장중 단독 기사 검수 시점을 찾지 못함');
  game.account.watch = [article.stock];
  game.account.firstWeekStories = false;
  const original = structuredClone(game.account);
  async function snapshot(minute, dinner = false) {
    game.account = structuredClone(original);
    game.account.firstDayDinner = dinner;
    game.firstDayPhase = dinner ? 'dinner' : undefined;
    game.clock.game = { day, minute };
    game.clock.real = Date.now();
    game.clock.speed = 1;
    touch(game, tick(game));
    if (!await save(game)) throw Error(`${minute}분 검수 저장 실패`);
    return (await loadChapter()).progress;
  }
  const market = await snapshot(article.minute - 1);
  // 저장은 시각이 앞으로만 간다. 이른 시각부터 만든다.
  const dinner = await snapshot(COWORKER_DINNER_MINUTE - 1, true);
  const settlement = await snapshot(TIME.afterClose - 1);
  let life;
  await seedDriver(null, { runId: 'design-evening' }, (_, value) => { life = value; });
  // 나이 전환: 29세 장을 마감한 저장 (tests/interlude-art-play.mjs와 같은 방법)
  await new Promise((done, fail) => {
    const cleared = indexedDB.deleteDatabase('stuck-again-today-chapters');
    cleared.onsuccess = done;
    cleared.onerror = cleared.onblocked = () => fail(Error('검수 저장을 비우지 못함'));
  });
  const age = await seeded(async () => {
    const opened = await beginChapter('나이 전환 검수', null, reason => { throw Error(reason); }, true);
    if (!opened.ok) throw Error(opened.reason);
    const next = opened.session.game;
    const at = next.life.deadline;
    next.clock = { ...next.clock, game: at, real: Date.now() + 60_000 };
    sync(next.account, next.world, at);
    const closed = await opened.session.advance();
    if (!closed.ok) throw Error(closed.reason);
    return { ...(await loadChapter()).progress, facts: [] };
  });
  return { article: article.title, market, settlement, dinner, life, age };
}

// 화면에 보이는 크기(px)로 잰다. 무대는 설계 폭을 화면 폭에 맞춰 줄여 그리므로 설계 값과 보이는 값을 함께 적는다.
function measure(selectors) {
  const stage = document.getElementById('stage');
  const scale = stage ? stage.getBoundingClientRect().width / stage.offsetWidth : 1;
  const round = value => Math.round(value * 10) / 10;
  const result = { scale: Math.round(scale * 1000) / 1000 };
  for (const [name, selector] of Object.entries(selectors)) {
    result[name] = [...document.querySelectorAll(selector)].filter(element => element.getClientRects().length).map(element => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return {
        text: (element.getAttribute('aria-label') ?? element.textContent).trim().replace(/\s+/g, ' ').slice(0, 24),
        design: { height: round(box.height / scale), width: round(box.width / scale), font: round(parseFloat(style.fontSize)), weight: style.fontWeight },
        shown: { height: round(box.height), width: round(box.width), font: round(parseFloat(style.fontSize) * scale) },
      };
    });
  }
  return result;
}

// Tab을 눌러 가며 초점이 닿는 순서를 적는다. 창 안에서 한 바퀴 돌면 멈춘다.
async function tabOrder(page, rootSelector) {
  const name = `(() => {
    const element = document.activeElement;
    if (!element || !element.closest(${JSON.stringify(rootSelector)})) return element ? '(창 밖) ' + element.localName : null;
    if (element.matches(${JSON.stringify(rootSelector)})) return '(창)';
    return (element.getAttribute('aria-label') ?? element.textContent).trim().replace(/\\s+/g, ' ').slice(0, 24) || element.localName;
  })()`;
  const visited = [await page.eval(name)];
  for (let step = 0; step < 8; step++) {
    await key(page, 'Tab', 9);
    const current = await page.eval(name);
    if (visited.includes(current) && current !== '(창)') break;
    visited.push(current);
  }
  return visited;
}

async function play(page, site, fixtures, save, note) {
  await navigate(page, site);
  // 장면 위 버튼: 로비
  await save('lobby', { action: '.lobby-actions .btn' });
  // 종목 목록(업종 줄) → 종목 상세 → 주문
  await navigate(page, site, fixtures.market);
  await tap(page, '.sheet .peek-row');
  const tabs = `${sheet} .tabs button`;
  const list = `${sheet} .discover-list:not([hidden])`;
  const tabName = await waitFor(page, `[...document.querySelectorAll(${JSON.stringify(tabs)})]
    .map(tab => tab.textContent.trim()).find(name => name === '발견' || name === '종목')`, '종목 목록 탭');
  await tap(page, tabs, tabName);
  await waitFor(page, exists(list), '종목 목록');
  await save('stock-list', { filter: `${list} .sectors .ui-filter-button`, row: `${list} button.stock-row` });
  note('sectors', await page.eval(`(() => {
    const bar = ${query(`${list} .sectors`)};
    const style = getComputedStyle(bar);
    return { scrollWidth: bar.scrollWidth, clientWidth: bar.clientWidth, mask: style.maskImage || style.webkitMaskImage };
  })()`));
  await tap(page, `${list} button.stock-row`);
  await waitFor(page, exists('.stock-detail .act.buy'), '종목 상세');
  await save('stock-detail', { sheet, header: `${sheet} > .ui-header, .stock-detail > .ui-header`, action: '.stock-detail > .acts .act' });
  note('stock-price', await page.eval(`${query('.stock-detail .price')}?.innerText.replace(/\\s+/g, ' ')`));
  await tap(page, '.stock-detail .act.buy');
  await waitFor(page, disabled(`${order} .acts button`), '수량을 넣기 전 주문');
  await save('order-empty', { sheet, header: `${order} > .ui-header`, action: `${order} > .acts .act` });
  await tap(page, `${order} input`);
  await page.send('Input.insertText', { text: '1' });
  await key(page, 'Enter', 13);
  await waitFor(page, `!${disabled(`${order} .acts button`)}`, '1주 주문 가능');
  await save('order-quantity', { sheet, header: `${order} > .ui-header`, action: `${order} > .acts .act` });

  // 속보: 같은 저장에서 1분 뒤
  await navigate(page, site, fixtures.market);
  await page.eval(`window.designClock += ${fixtures.market.play.clock.msPerMinute}`);
  await waitFor(page, `${query(`${event} .hd`)}?.textContent === ${JSON.stringify(fixtures.article)}`, '지정한 장중 소식');
  await waitFor(page, focused(event), '속보 창에 처음 초점');
  await save('breaking', { header: `${event} > .ui-header`, close: `${event} > .ui-header button`, action: `${event} .news-actions button` });
  note('breaking-tab-order', await tabOrder(page, event));
  await save('breaking-focus');
  await key(page, 'Escape', 27);
  await waitFor(page, `!${exists(event)}`, 'Esc로 속보 닫힘');
  await sleep(500); // 닫히는 움직임이 끝나고 초점이 돌아갈 때까지
  note('breaking-after-escape', await page.eval(`document.activeElement?.className || document.activeElement?.localName`));

  // 결산
  await navigate(page, site, fixtures.settlement);
  await page.eval(`window.designClock += ${fixtures.settlement.play.clock.msPerMinute}`);
  await waitFor(page, focused(`${settle} [role="heading"]`), '20시 결산');
  await save('settlement', { header: `${settle} .ui-header`, close: `${settle} .ui-header button`, action: `${settle} .settle-btns button` });
  note('settlement-date', await page.eval(`${query(`${settle} .t9.sub`)}?.textContent`));

  // 생활 카드: 첫날 저녁 제안
  await navigate(page, site, fixtures.dinner);
  await page.eval(`window.designClock += ${fixtures.dinner.play.clock.msPerMinute}`);
  await waitFor(page, exists(lifeCard), '생활 카드');
  await save('life-card', { header: `${lifeCard} > .ui-header`, close: `${lifeCard} > .ui-header button`, action: `${lifeCard} .btns button` });

  // 오늘의 생활: 선택지의 금액 표기
  await navigate(page, site, fixtures.life);
  await save('scene-evening', { action: '.evening-night-action' });
  await tap(page, 'button', '생활하기');
  await waitFor(page, exists(evening), '오늘의 생활');
  await save('evening-list', { row: `${evening} .evening-life-row` });
  note('evening-list', await page.eval(`[...document.querySelectorAll(${JSON.stringify(`${evening} .evening-life-row`)})].map(row => row.innerText.replace(/\\s+/g, ' '))`));

  // 나이 전환: 회고 첫 컷과 새 아침 결산
  await navigate(page, site, fixtures.age).catch(() => {});
  await waitFor(page, exists(`${interlude} .chapter-interlude-controls button`), '나이 전환 회고');
  await tap(page, `${interlude} .chapter-interlude-controls button`, '일시정지');
  await waitFor(page, exists(`${interlude} .chapter-interlude-pictures img[data-ready="true"]`), '회고 그림');
  await save('age-interlude', { control: `${interlude} .chapter-interlude-controls button`, copy: `${interlude} .chapter-interlude-copy p` });
  for (let cut = 0; cut < 8 && !await page.eval(exists('.chapter-arrival button')); cut++) {
    await tap(page, `${interlude} .chapter-interlude-controls button`, '다음 ›');
    await sleep(250);
  }
  await waitFor(page, exists('.chapter-arrival button'), '새 아침 결산');
  await save('age-arrival', { action: '.chapter-arrival button', date: '.chapter-arrival-date' });
  // 장면 위 버튼: 새 아침의 출근
  await tap(page, '.chapter-arrival button', '닫기');
  await waitFor(page, exists('.sleep.work'), '아침 장면의 출근 버튼');
  await sleep(600);
  await save('scene-morning', { action: '.sleep.work' });
}

let source, page;
const servers = [];
const measured = {};
try {
  for (const side of sides) await access(resolve(out, side, 'index.html'));
  // 저장은 지금 소스의 엔진으로 한 번 만들어 두 빌드에 똑같이 넣는다.
  source = await createServer({ root, mode: 'chapters', logLevel: 'error',
    server: { host, port: await freePort(), strictPort: true, watch: null, ws: false, hmr: false } });
  await source.listen();
  page = await launch({ port: await freePort() });
  const setup = await configurePage(page, 1);
  await page.send('Page.navigate', { url: source.resolvedUrls.local[0] });
  await sleep(600);
  const fixtures = await page.eval(`(${makeFixtures})(${seedDesignatedDriver}, ${withChapterFixtureSeed})`);
  await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: setup });
  await source.close();
  source = undefined;
  assert.equal(fixtures.age.phase, 'choice', '나이 전환 저장은 장 마감 뒤');

  for (const side of sides) {
    const app = await preview({ root, mode: 'chapters', logLevel: 'error', build: { outDir: resolve(out, side) },
      preview: { host, port: await freePort(), strictPort: true } });
    servers.push(app);
    const site = app.resolvedUrls.local[0];
    for (const [width, height] of viewports) {
      const id = await configurePage(page, 1);
      await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
      const notes = measured[`${side}/${width}`] = {};
      try {
        await play(page, site, fixtures, async (name, selectors) => {
          await renderCheckpoint(page);
          await page.shot(resolve(out, 'shots', side, String(width), `${name}.png`));
          if (selectors) notes[name] = await page.eval(`(${measure})(${JSON.stringify(selectors)})`);
        }, (name, value) => { notes[name] = value; });
        console.log(`${side} ${width}×${height} 완료`);
      } catch (error) {
        notes.error = error.message.split('\n')[0];
        await page.shot(resolve(out, 'shots', side, String(width), 'failure.png')).catch(() => {});
        console.error(`${side} ${width}×${height} 실패: ${notes.error}`);
        process.exitCode = 1;
      } finally {
        await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
      }
    }
  }
  await mkdir(out, { recursive: true });
  // 한쪽만 다시 찍어도 다른 쪽 실측은 남긴다.
  const kept = await readFile(resolve(out, 'measure.json'), 'utf8').then(JSON.parse, () => ({}));
  await writeFile(resolve(out, 'measure.json'), JSON.stringify({ ...kept, ...measured }, null, 2) + '\n');
} finally {
  page?.close();
  await source?.close();
  await Promise.all(servers.map(app => new Promise(done => app.httpServer.close(done))));
}
