// 2.1 시간 규칙 시안: 현재 빌드와 시안 빌드를 같은 저장으로 재생해 같은 상태를 찍는다.
// 화면은 모두 실제 2.0 빌드가 그린다. 여기서는 저장을 넣고 시계를 맞추고 누르기만 한다.
//
//   1. 현재: npm run build:chapters && mkdir -p out/clock-rules && rm -rf out/clock-rules/before && cp -R out/chapters out/clock-rules/before
//   2. 시안: git apply docs/screens/game-2.0/clock-rules/proposal.patch && npm run build:chapters
//            && rm -rf out/clock-rules/after && cp -R out/chapters out/clock-rules/after && git apply -R docs/screens/game-2.0/clock-rules/proposal.patch
//   3. 캡처: node docs/screens/game-2.0/clock-rules/capture.mjs        (한쪽만: capture.mjs after, 한 폭만: CLOCK_WIDTH=320)
//   4. 비교: node docs/screens/game-2.0/clock-rules/compare.mjs
//
// 결과: out/clock-rules/shots/<before|after>/<폭>/<화면>.png, out/clock-rules/notes.json (화면에 실제로 찍힌 글)
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer as probePort } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, preview } from 'vite';
import { withChapterFixtureSeed } from '../../../../tests/lib/chapter-fixture.mjs';
import { launch, sleep } from '../../../../tests/lib/chrome.mjs';
import {
  configurePage, exists, navigate, query, renderCheckpoint, tap, waitFor,
} from '../../../../tests/design/visual-browser.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = resolve(root, 'out/clock-rules');
const host = '127.0.0.1';
const sides = (process.argv[2]?.split(',') ?? ['before', 'after']);
const viewports = [[320, 568], [390, 844]].filter(([width]) => !process.env.CLOCK_WIDTH || String(width) === process.env.CLOCK_WIDTH);

const menuOpen = '.chapter-more-button[aria-label="메뉴"]';
const menu = '.chapter-more[aria-label="메뉴"]';
const settings = '.chapter-more-settings';
const autoRow = `${settings} .seg[aria-label="자동 진행"] button`;
const confirm = '.set-confirm';
const back = '.back-body';
const sheet = '.sheet.open';
const event = '.event-layer.brk .modal.nw';
const watch = 'button.sleep:not(.work)';
const text = selector => `${query(selector)}?.innerText.replace(/\\s+/g, ' ').trim()`;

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

// 격리된 원본 문서에서 돈다. 화면 비교 검사(tests/design/visual-browser.mjs)와 같은 판으로 저장을 만든다.
async function makeFixtures(seeded) {
  const { beginChapter, enterNextAge } = await import('/src/ui/chapterPlay.ts');
  const { loadChapter } = await import('/src/ui/chapterStore.ts');
  const { save, tick, touch } = await import('/src/ui/game.ts');
  const { buy, chooseCard, portfolio, sync } = await import('/src/engine/player.ts');
  const { chapterTradeRules } = await import('/src/engine/account/orders.ts');
  const { lifeCardById } = await import('/src/data/lifeCardCatalog.ts');
  const { quote } = await import('/src/ui/market.ts');
  const { publishedDayNews } = await import('/src/ui/marketNews.ts');
  const { TIME } = await import('/src/data/time.ts');
  const problem = reason => { throw Error(reason); };
  const clear = () => new Promise((done, fail) => {
    const cleared = indexedDB.deleteDatabase('stuck-again-today-chapters');
    cleared.onsuccess = done;
    cleared.onerror = cleared.onblocked = () => fail(Error('검수 저장을 비우지 못함'));
  });

  const started = await beginChapter('화면검수', null, problem, true);
  if (!started.ok) throw Error(started.reason);
  const { game } = started.session;
  const account = game.account;
  const world = game.world;
  const first = account.startDay;
  const rules = chapterTradeRules(world.calendar, game.life.age);
  account.firstDayDinner = false;
  account.firstWeekStories = false;
  async function store(at, seen) {
    game.clock.game = at;
    game.clock.real = Date.now();
    game.clock.speed = 1;
    if (seen) touch(game, tick(game));
    if (!await save(game)) throw Error(`${at.day}일 ${at.minute}분 검수 저장 실패`);
    return (await loadChapter()).progress;
  }
  function hold(stock, at, budget) {
    sync(account, world, at);
    const bought = buy(account, world, at, stock, Math.floor(budget / quote(stock, at, world).price), 'cash', rules);
    if (!bought.ok) throw Error(`${stock} 매수 실패: ${bought.reason}`);
  }

  // 낮: 첫날 10시에 두 종목을 사 두었고, 그중 하나의 소식이 100분 뒤에 나온다.
  const news = publishedDayNews(world, first, TIME.regularClose).filter(item => item.date === world.calendar.dateOf(first));
  const article = news.find(item => item.stock && item.minute > 12 * 60 && item.minute < TIME.regularClose &&
    news.filter(other => other.minute === item.minute).length === 1);
  if (!article) throw Error('장중 단독 기사 검수 시점을 찾지 못함');
  const other = news.find(item => item.stock && item.stock !== article.stock && item.minute > article.minute)?.stock;
  hold(article.stock, { day: first, minute: 10 * 60 }, 1_500_000);
  if (other) hold(other, { day: first, minute: 10 * 60 }, 1_000_000);
  const wait = 100;
  const day = await store({ day: first, minute: article.minute - wait }, true);
  // 현재 빌드에서 같은 소식 창을 보려고 둔 저장: 소식 1분 전까지 지켜본 상태
  const beforeNews = await store({ day: first, minute: article.minute - 1 }, true);

  // 복귀: 고르는 생활 카드가 있는 날의 전날 20:30에 마지막으로 보았고, 그 카드가 지나간 다음 20:00에 돌아왔다.
  // 자동 진행은 아직 엔진에 없다. 지금 엔진이 놓친 카드를 정리하는 방식(돈이 덜 드는 쪽, missCards)을 그대로 적용해 둔다.
  let passedDay;
  for (let at = first; at < first + 30 && passedDay === undefined; at++) {
    sync(account, world, { day: at, minute: TIME.afterClose });
    if (account.cards.some(card => card.day === at && card.pending && lifeCardById(card.card)?.choices)) passedDay = at;
  }
  if (passedDay === undefined) throw Error('고르는 생활 카드가 있는 날을 찾지 못함');
  const card = account.cards.find(item => item.day === passedDay && item.pending);
  const [x, y] = lifeCardById(card.card).choices;
  if (!chooseCard(account, card.key, x.cash >= y.cash ? 0 : 1, { day: passedDay, minute: card.minute })) throw Error('지나간 카드 정리 실패');
  card.missed = true;
  const left = { day: passedDay - 1, minute: TIME.afterClose + 30 };
  game.lastSeen = { at: left, total: portfolio(account, world, left).total };
  game.seen = [...new Set([...game.seen, ...account.cards.map(item => 'card:' + item.key)])];
  const returned = await store({ day: passedDay, minute: TIME.afterClose }, false);

  // 신용이 열리는 35세 장 (tests/chapter-budget-check.mjs와 같은 방법)
  await clear();
  const credit = await seeded(async () => {
    const opened = await beginChapter('신용 나이 검수', null, problem, 'seeded-v3');
    if (!opened.ok) throw Error(opened.reason);
    const { session } = opened;
    session.game.clock = { ...session.game.clock, game: session.game.life.deadline, real: Date.now() };
    const closed = await session.advance();
    if (!closed.ok) throw Error('29세 정산: ' + closed.reason);
    const arrival = await enterNextAge(closed.stage);
    if (!arrival.ok) throw Error('35세 도착: ' + arrival.reason);
    const next = await arrival.stage.start();
    if (!next.ok) throw Error('35세 시작: ' + next.reason);
    const later = (await loadChapter()).progress;
    if (later?.phase !== 'playing' || later.age !== 35) throw Error('35세 저장 생성 실패');
    later.play.clock.real = Date.now();
    return later;
  });
  return { day, beforeNews, returned, credit, article: article.title, wait, card: lifeCardById(card.card).title };
}

async function openSettings(page) {
  await tap(page, menuOpen);
  await tap(page, `${menu} .chapter-more-tabs button`, '설정');
  await waitFor(page, exists(settings), '설정 탭');
}

async function play(page, site, side, fixtures, save, note) {
  const proposal = side === 'after';
  await page.send('Page.navigate', { url: site });
  await waitFor(page, exists('.lobby-start, .lobby-continue'), '로비');

  // 1·2. 설정의 자동 진행과 켤 때의 확인 창 (29세: 신용이 없다)
  await navigate(page, site, fixtures.day);
  await openSettings(page);
  await save('settings');
  note('settings', await page.eval(text(settings)));
  if (proposal) {
    await tap(page, autoRow, '켬');
    await waitFor(page, exists(confirm), '자동 진행 확인 창');
    await save('auto-confirm');
    note('auto-confirm', await page.eval(text(confirm)));
    await tap(page, `${confirm} button`, '켜기');
    await waitFor(page, `!${exists(confirm)} && ${query(`${autoRow}[aria-pressed="true"]`)}?.textContent.trim() === '켬'`, '자동 진행 켬');
    await save('settings-on');
  }

  // 2. 신용이 열리는 나이의 확인 창
  await navigate(page, site, fixtures.credit);
  await waitFor(page, `${exists('.chapter-arrival button')} || ${exists(menuOpen)}`, '35세 첫 화면');
  if (await page.eval(exists('.chapter-arrival button'))) {
    await tap(page, '.chapter-arrival button', '닫기');
    await waitFor(page, `!${exists('.chapter-arrival')}`, '새 아침 결산 닫힘');
  }
  await openSettings(page);
  await save('settings-credit');
  if (proposal) {
    await tap(page, autoRow, '켬');
    await waitFor(page, exists(confirm), '자동 진행 확인 창');
    await save('auto-confirm-credit');
    note('auto-confirm-credit', await page.eval(text(confirm)));
  }

  // 3. 자리를 비웠다 돌아온 요약
  await navigate(page, site, fixtures.returned);
  await waitFor(page, exists(back), '복귀 요약');
  await save('back');
  note('back', await page.eval(text('.back-body')));
  note('back-actions', await page.eval(text('.back-summary-actions')));

  // 4. 지켜보기 A안: 장면 버튼 자리
  await navigate(page, site, fixtures.day);
  await waitFor(page, exists('.sheet .peek-row'), '낮 장면');
  await save('scene');
  note('scene-buttons', await page.eval(`[...document.querySelectorAll('button.sleep')].map(button => button.textContent.trim())`));

  // 4. 지켜보기 B안: 내 주식 탭
  if (proposal) {
    await page.send('Page.navigate', { url: site + '?watch=mine' });
    await waitFor(page, exists('.lobby-start, .lobby-continue'), '로비');
    await navigate(page, site, fixtures.day);
  }
  await tap(page, '.sheet .peek-row');
  await tap(page, `${sheet} .tabs button`, '내 주식');
  await waitFor(page, exists(`${sheet} .mine-list`), '내 주식 탭');
  await save('mine');
  if (proposal) {
    await page.send('Page.navigate', { url: site });
    await waitFor(page, exists('.lobby-start, .lobby-continue'), '로비');
  }

  // 넘어가는 동안: 움직임을 켠 채 지켜보기를 누르고, 감기의 가운데에서 찍는다. 현재 빌드는 같은 시각의 평소 화면.
  const minute = fixtures.day.play.clock.msPerMinute;
  await navigate(page, site, fixtures.day);
  await waitFor(page, exists('.sheet .peek-row'), '낮 장면');
  if (proposal) {
    await page.send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-reduced-motion', value: 'no-preference' }, { name: 'prefers-color-scheme', value: 'light' },
    ] });
    await tap(page, watch, '지켜보기');
    await waitFor(page, `!${exists(watch)}`, '지켜보기 시작');
    // 감기는 현실 시간으로 간다(게임 1분에 8ms, src/ui/fastForward.ts). 검수 시계를 그 절반만큼 민다.
    const winding = Math.min(3000, Math.max(600, fixtures.wait * 8));
    await page.eval(`window.designClock += ${winding / 2}`);
    await sleep(700);
    await save('watching');
    await page.eval(`window.designClock += ${winding}`);
    await page.send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' },
    ] });
  } else {
    await page.eval(`window.designClock += ${minute * fixtures.wait / 2}`);
    await sleep(700);
    await save('watching');
    // 소식 창은 그 분을 지켜보고 있을 때 뜬다. 소식 1분 전 저장에서 1분을 넘긴다.
    await navigate(page, site, fixtures.beforeNews);
    await page.eval(`window.designClock += ${minute}`);
  }

  // 멈춘 순간: 들고 있는 종목의 소식. 현재 빌드에서 그 시각까지 기다렸을 때와 같은 창이다.
  await waitFor(page, `${query(`${event} .hd`)}?.textContent === ${JSON.stringify(fixtures.article)}`, '보유 종목 소식');
  await sleep(500);
  await save('stopped');
  note('stopped', await page.eval(text(event)));
}

let source, page;
const servers = [];
const notes = {};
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
  const fixtures = await page.eval(`(${makeFixtures})(${withChapterFixtureSeed})`);
  await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: setup });
  await source.close();
  source = undefined;
  notes.fixture = { article: fixtures.article, card: fixtures.card, creditAge: fixtures.credit.age };

  for (const side of sides) {
    const app = await preview({ root, mode: 'chapters', logLevel: 'error', build: { outDir: resolve(out, side) },
      preview: { host, port: await freePort(), strictPort: true } });
    servers.push(app);
    const site = app.resolvedUrls.local[0];
    for (const [width, height] of viewports) {
      const id = await configurePage(page, 1);
      await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
      const found = notes[`${side}/${width}`] = {};
      try {
        await play(page, site, side, fixtures, async name => {
          await renderCheckpoint(page);
          await page.shot(resolve(out, 'shots', side, String(width), `${name}.png`));
        }, (name, value) => { found[name] = value; });
        console.log(`${side} ${width}×${height} 완료`);
      } catch (error) {
        found.error = error.message.split('\n')[0];
        await page.shot(resolve(out, 'shots', side, String(width), 'failure.png')).catch(() => {});
        console.error(`${side} ${width}×${height} 실패: ${found.error}`);
        process.exitCode = 1;
      } finally {
        await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
      }
    }
  }
  await mkdir(out, { recursive: true });
  // 한쪽만 다시 찍어도 다른 쪽 기록은 남긴다.
  const kept = await readFile(resolve(out, 'notes.json'), 'utf8').then(JSON.parse, () => ({}));
  await writeFile(resolve(out, 'notes.json'), JSON.stringify({ ...kept, ...notes }, null, 2) + '\n');
} finally {
  page?.close();
  await source?.close();
  await Promise.all(servers.map(app => new Promise(done => app.httpServer.close(done))));
}
