// node tests/three-days-play.mjs [call|dawn|credit|retired ...]
// 이야기 2 「다시 일어서는 사흘」과 2.0 신용 매수를 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// call: 29세, 빚을 지고 시작해 결산마다 유예를 확인해 파산한 다음 날 → 동기에게 말한다 → 답장({내일}) → 고깃집 → 셋째 날 점심 → 새로고침.
// dawn: 29세, 같은 파산 → 새벽 일 → 사흘 아침의 일당 7만 원 → 가계부 이름.
// credit: 35세 첫날 아침의 신용 알림 → 종목 매수의 신용 탭 → 최대 수량의 위험 한 줄(내릴 폭) → 신용 체결.
// retired: 67세 매수 화면의 신용 탭이 막히고 「은퇴 뒤에는 신용으로 살 수 없어요.」가 보인다.
// repaid: 지난 장 마감에 신용을 갚은 45세 아침 결산에 「장을 마치며 신용 N원을 갚았어요.」가 보인다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844다.
// STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고, 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const ROUTES = ['call', 'dawn', 'credit', 'retired', 'repaid'];
const requested = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
assert.ok(requested.every(route => ROUTES.includes(route)), '검수 경로는 call, dawn, credit, retired, repaid 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/three-days-ui', String(width));
const options = '.blind-date-options';
const order = '.trade-order';
const SEED = '0123456789abcdef0123456789abcdef';
const RETIRED_CREDIT = '은퇴 뒤에는 신용으로 살 수 없어요.';

await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-three-days-cache'),
    server: { ...address, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'blank-story-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>Fixture</title>');
      });
    } }],
  });
  built = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: address,
    plugins: [{ name: 'story-fixture-on-preview-origin', configurePreviewServer(vite) {
      // 게임 페이지와 번들은 preview가, 검수용 빈 페이지와 저장을 읽는 모듈만 Vite가 응답한다.
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  const url = built.resolvedUrls.local[0];
  const browserPort = await openPort(requestedPort);
  console.log('Static preview', url, 'Chrome port', browserPort, `${width}×${height}`);
  chrome = await launch({ width, height, port: browserPort });
  await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${installClock.toString()})()` });

  for (const route of requested) {
    console.log(route);
    if (route === 'call') {
      const first = await open(url, 29, { bankrupt: true });
      await choose(route, 'three-days-start-29', '빈 계좌의 아침', '동기에게 말한다', 'three-days-start:call',
        () => checkText('빚은 절반이 됐고'));
      await choose(route, 'three-days-call1-29', '동기의 대답', '알겠다고 한다', 'three-days-day1:seen', async () => {
        const text = await chrome.eval(`document.querySelector('.scene-event-card[role=dialog]')?.innerText`);
        assert.ok(!text.includes('{'), '답장에 자리표시가 남지 않는다: ' + text);
        assert.match(text, /(내일|[월화수목금]요일) 저녁 비워/);
      });
      await choose(route, 'three-days-call2-29', '동기가 사는 고기', '다시 한다고 한다', 'three-days-day2:again',
        () => checkText('내가 안 간 그 고깃집'));
      await reopen();
      assert.ok((await progress()).ids.includes('three-days-day2:again'), '이어하기 뒤에도 고깃집 기록이 남는다.');
      const lunch = (await progress()).windows.find(window => window.step === 'three-days-call3-29');
      assert.deepEqual(lunch?.from, { day: first + 2, minute: 12 * 60 + 20 }, '같은 직장이면 셋째 날 점심에 말한다');
      await choose(route, 'three-days-call3-29', '동기의 부탁', '그러겠다고 한다', 'three-days-day3:seen', () => checkText('동기가 말한다'));
    } else if (route === 'dawn') {
      const first = await open(url, 29, { bankrupt: true });
      await choose(route, 'three-days-start-29', '빈 계좌의 아침', '새벽 일을 구한다', 'three-days-start:dawn');
      // 새벽 일 카드가 열린 동안은 물류 센터(집 밖 거리 그림)다. 카드를 가리고 배경을 따로 캡처한다
      const atWork = async () => {
        await checkPlace('물류센터');
        await checkText('네…');
        await chrome.eval(`document.querySelector('.scene-event-card[role=dialog]').style.setProperty('visibility', 'hidden')`);
        await chrome.shot(resolve(shots, 'dawn-place.png'));
        await chrome.eval(`document.querySelector('.scene-event-card[role=dialog]').style.removeProperty('visibility')`);
      };
      await choose(route, 'three-days-dawn1-29', '새벽 다섯 시의 상자', '장갑을 낀다', 'three-days-day1:seen', atWork);
      // 닫으면 집으로 돌아와 평소처럼 출근한다
      await checkPlace('집');
      await poll(() => chrome.eval(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === '출근하기')`), '출근하기');
      await chrome.shot(resolve(shots, 'dawn-closed.png'));
      await choose(route, 'three-days-dawn2-29', '십 분의 쉬는 시간', '종가를 본다', 'three-days-day2:peek', async () => {
        await checkPlace('물류센터');
        await checkText('장은 아홉 시에 열려');
      });
      await choose(route, 'three-days-dawn3-29', '사흘째의 봉투', '번호를 받는다', 'three-days-day3:seen', () => checkPlace('물류센터'));
      const state = await progress();
      assert.deepEqual(state.dawn, [[first + 1, 70_000], [first + 2, 70_000], [first + 3, 70_000]], '사흘 아침의 일당');
      console.log('  일당', state.dawn);
    } else if (route === 'credit') {
      await open(url, 35);
      await choose(route, 'credit-notice', '신용 거래가 열렸어요', '확인', 'credit-notice:seen', () => checkText('연 8% 이자'));
      const { clock } = await progress();
      await jump(clock.day, 10 * 60);
      await enterOrder();
      await tap('신용', `${order} .order-pay`);
      await tap('최대', order);
      const risk = await poll(() => chrome.eval(`document.querySelector('${order} .trade-risk')?.innerText`), '신용 위험 한 줄');
      assert.match(risk, /^연 8% 이자 · 지금보다 \d+% 내리면 내일 아침 강제 매도돼요\.$/, risk);
      console.log('  위험', risk);
      await checkLayout(chrome, '신용 매수 · 최대', { root: order, targets: ['.trade-risk', '.acts button'], touch: [`${order} .acts button`] });
      await chrome.shot(resolve(shots, `${route}-order.png`));
      await tap('매수', `${order} .acts`);
      await poll(() => chrome.eval(`document.querySelector('.trade-done')?.textContent.includes('신용으로 빌린 돈')`), '신용 체결');
      await chrome.shot(resolve(shots, `${route}-done.png`));
      const { buys, borrowed } = await progress();
      assert.equal(buys.length, 1, '신용 매수 한 번');
      assert.ok(borrowed.length === 1 && borrowed[0] > 0, '빌린 돈이 장부에 남는다 ' + JSON.stringify(borrowed));
    } else if (route === 'repaid') {
      await chrome.goto(url + 'fixture', 100);
      await chrome.eval('window.setStoryOffset(0)');
      await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: SEED, age: 45, repaid: 1_234_000 })})`);
      // 새 장의 아침 저장은 로비를 거치지 않고 바로 결산을 띄운다
      await chrome.goto(url, 500);
      const summary = '.chapter-arrival';
      await poll(() => chrome.eval(`document.querySelector('${summary} h1')?.innerText === '45세의 아침'`), '45세 아침 결산');
      const note = await chrome.eval(`document.querySelector('${summary} .chapter-settlement-note')?.innerText`);
      assert.equal(note, '장을 마치며 신용 1,234,000원을 갚았어요.');
      await checkLayout(chrome, '아침 결산 · 신용 상환', { root: summary, targets: ['h1', '.chapter-settlement', '.chapter-settlement-note'], touch: [`${summary} button`] });
      await sleep(650);
      await chrome.shot(resolve(shots, `${route}-arrival.png`));
    } else {
      await open(url, 67);
      const { clock } = await progress();
      await jump(clock.day, 10 * 60);
      await enterOrder();
      const button = await poll(() => chrome.eval(`(() => {
        const button = [...document.querySelectorAll('${order} .order-pay button')].find(b => b.textContent.trim() === '신용');
        return button && { disabled: button.disabled };
      })()`), '67세 신용 탭');
      assert.equal(button.disabled, true, '67세 신용 탭은 막힌다');
      await tap('최대', order);
      await poll(() => chrome.eval(`document.querySelector('${order}')?.innerText.includes(${JSON.stringify(RETIRED_CREDIT)})`), RETIRED_CREDIT);
      assert.equal(await chrome.eval(`document.querySelector('.hud')?.innerText.includes('집')`), true, '67세 HUD 장소는 집');
      await chrome.shot(resolve(shots, `${route}-order.png`));
    }
    const final = await progress();
    console.log('PASS', route, final.ids.filter(id => id.startsWith('three-days-') || id.startsWith('credit-')));
  }
} catch (error) {
  errorStatus = 1;
  console.error(error);
  if (chrome?.logs.length) console.error(chrome.logs);
  await chrome?.shot(resolve(shots, 'failure.png')).catch(() => {});
} finally {
  chrome?.close();
  await Promise.race([Promise.all([built?.close(), source?.close()]), sleep(2500)]);
}
process.exit(errorStatus);

function openPort(port) {
  return new Promise((resolve, reject) => {
    const probe = createPortProbe();
    probe.once('error', reject);
    probe.listen(port, '127.0.0.1', () => {
      const { port: available } = probe.address();
      probe.close(error => error ? reject(error) : resolve(available));
    });
  });
}

/** 그 나이 저장을 심고 이어한다. 파산 판은 파산한 다음 거래일(사흘 첫날) 아침이고 그 거래일을 돌려준다 */
async function open(url, age, { bankrupt = false } = {}) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  const day = await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: SEED, age, bankrupt })})`);
  await chrome.goto(url, 500);
  await tap('이어하기', '.lobby');
  await poll(async () => (await progress()).phase === 'playing' && chrome.eval('!!document.querySelector(".hud .clock")'), age + '세 이어하기');
  return day;
}

/** 아래 주식창에서 첫 종목을 열고 매수 화면으로 간다 */
async function enterOrder() {
  await dismissIntervening(true);
  if (!(await chrome.eval('!!document.querySelector(".sheet.open")'))) await tapFirst('.sheet .peek-row');
  await poll(() => chrome.eval(`(() => {
    const sheet = document.querySelector('.sheet.open');
    return sheet && new DOMMatrix(getComputedStyle(sheet).transform).m42 === 0;
  })()`), '주식창 열림');
  if (!(await chrome.eval('!!document.querySelector(".stock-detail")'))) {
    await tap('종목', '.sheet.open .tabs');
    await tapFirst('.sheet.open button.stock-row');
  }
  await tapFirst('.stock-detail .act.buy');
  await poll(() => chrome.eval(`!!document.querySelector('${order}')`), '매수 화면');
}

async function tapFirst(selector) {
  const point = await poll(() => chrome.eval(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el => el.getClientRects().length && !el.disabled);
    if (!el) return null;
    const r = el.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`), selector);
  await press(point);
}

async function reopen() {
  const timeOrigin = await chrome.eval('performance.timeOrigin');
  await chrome.send('Page.reload', { ignoreCache: true });
  await poll(async () => {
    try {
      return await chrome.eval('performance.timeOrigin') !== timeOrigin;
    } catch (error) {
      if (/context|navigated/i.test(error.message)) return false;
      throw error;
    }
  }, '페이지 새로고침');
  await tap('이어하기', '.lobby');
  await poll(() => chrome.eval('!!document.querySelector(".hud .clock")'), '이어하기 뒤 게임 화면');
}

async function progress() {
  return chrome.eval(`(${readProgress.toString()})()`);
}

async function arrive(step) {
  const state = await progress();
  const window = state.windows.find(item => item.step === step);
  assert.ok(window, `${step} 카드가 ${state.age}세에 열리지 않았다. ${JSON.stringify(state.windows)}`);
  if (window.from.day > state.clock.day || (window.from.day === state.clock.day && window.from.minute > state.clock.minute)) {
    await jump(window.from.day, window.from.minute + 4);
  }
  return window;
}

async function choose(route, step, title, label, id, check) {
  await arrive(step);
  await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    if (top === title) return true;
    await dismissIntervening(Boolean(top));
    return false;
  }, title);
  await checkLayout(chrome, `다시 일어서는 사흘 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  await check?.();
  await chrome.shot(resolve(shots, `${route}-${step}.png`));
  await tap(label, options);
  await poll(async () => (await progress()).ids.includes(id), id);
  console.log('  selected', id);
}




/** 화면 위 장소 글이 그 이름인지 보고, 바뀐 배경 그림이 칠해질 때까지 기다린다. */
async function checkPlace(place) {
  await poll(() => chrome.eval(`document.querySelector('.hud .clock')?.innerText.includes(${JSON.stringify(place)})`),
    `장소 「${place}」`);
  await sleep(2000);
  console.log(`  장소 ${place}`);
}

/** 열린 카드의 본문에 그 글이 있는지 본다. */
async function checkText(text) {
  await poll(() => chrome.eval(`document.querySelector('.scene-event-card[role=dialog]')?.innerText.includes(${JSON.stringify(text)})`),
    `본문 「${text}」`);
  console.log(`  본문 ${text}`);
}





async function poll(check, reason) {
  const until = Date.now() + 65000;
  while (Date.now() < until) {
    const result = await check();
    if (result) return result;
    await sleep(125);
  }
  throw Error(reason + '\n' + (await chrome.text()).slice(0, 1600));
}

async function tap(text, scope, onBlocked) {
  const selector = scope + ' button';
  const label = JSON.stringify(text);
  const target = '(() => { const entry = [...document.querySelectorAll(' + JSON.stringify(selector) +
    ')].find(btn => !btn.disabled && (btn.textContent.trim().includes(' + label + ') || btn.getAttribute("aria-label") === ' + label + '));' +
    'if (!entry) return null; const r = entry.getBoundingClientRect(); const x=r.x+r.width/2,y=r.y+r.height/2;' +
    'return entry.contains(document.elementFromPoint(x,y)) ? {x,y} : null; })()';
  const point = await poll(async () => {
    if (!await chrome.eval(target)) {
      await onBlocked?.();
      return null;
    }
    // 패널이 열리는 중에는 버튼의 좌표가 움직일 수 있다.
    await sleep(325);
    return chrome.eval(target);
  }, scope + ' > ' + text);
  await press(point);
}

async function press(point) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function dismissIntervening(allowOtherStory = false) {
  const point = await chrome.eval(`(${popupClose.toString()})(${allowOtherStory})`);
  if (point) { await press(point); await sleep(330); }
}

async function jump(day, minute) {
  await chrome.eval('(' + setStoryClock.toString() + ')(' + day + ',' + minute + ')');
}

function popupClose(allowOtherStory) {
  const labels = [
    '결산 닫기', '복귀 요약 닫기', '지난 소식 닫기', '속보 닫기', '뉴스 닫기',
    '생활 이야기 닫기', '알림 닫기', '새 세상 알림 닫기', '생활 카드 닫기',
  ];
  const story = document.querySelector('.blind-date-options');
  for (const label of labels) {
    for (const btn of document.querySelectorAll('button[aria-label="' + label + '"]')) {
      if (!allowOtherStory && story && btn.closest('.scene-event-card')?.contains(story)) continue;
      const r = btn.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (btn.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  }
  // 이야기 밖의 생활 카드가 앞에 있으면 확인하거나 마지막 선택을 누른다.
  const dialogs = [...document.querySelectorAll('.event-layer.life .scene-event-card[role=dialog]')]
    .filter(dialog => !dialog.querySelector('.blind-date-options') && !dialog.inert);
  for (const dialog of dialogs) {
    const buttons = [...dialog.querySelectorAll('.btns > button:not(:disabled)')];
    const btn = buttons.find(button => button.textContent.trim() === '확인') ?? buttons.at(-1);
    if (btn) {
      const { x, y, width, height } = btn.getBoundingClientRect();
      const point = { x: x + width / 2, y: y + height / 2 };
      if (btn.contains(document.elementFromPoint(point.x, point.y))) return point;
    }
  }
  // 이 검사가 고르지 않는 주말이면 집에서 쉰다.
  const rest = [...document.querySelectorAll('.weekend-places button')].find(btn => btn.textContent.includes('집에서 쉬기'));
  if (rest) {
    const { x, y, width, height } = rest.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  }
}

function installClock() {
  if (location.hostname !== '127.0.0.1') return;
  const realNow = Date.now.bind(Date);
  const key = 'story-clock-offset';
  let offset = Number(sessionStorage.getItem(key) ?? 0);
  Date.now = () => realNow() + offset;
  window.setStoryOffset = value => {
    offset = value;
    sessionStorage.setItem(key, String(value));
  };
  window.setStoryTime = time => window.setStoryOffset(Math.ceil(time) - realNow());
}

async function setStoryClock(day, minute) {
  const { progress } = await (await import('/src/ui/chapterStore.ts')).loadChapter();
  const { TIME } = await import('/src/data/time.ts');
  const { game, real, speed, msPerMinute = TIME.realMsPerGameMinuteAt1x } = progress.play.clock;
  const delta = (day - game.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + minute - game.minute;
  window.setStoryTime(real + delta * msPerMinute / speed);
}

async function readProgress() {
  const [{ loadChapter }, { chapterMarketCalendar }, { chapterDeadline }, { bundleWindows }] = await Promise.all([
    import('/src/ui/chapterStore.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/lifeStoryBundle.ts'),
  ]);
  const { progress } = await loadChapter();
  const calendar = chapterMarketCalendar(progress.market);
  const deadline = chapterDeadline(calendar, progress.account.startDay);
  const ids = progress.facts.map(f => f.id);
  return { age: progress.age, phase: progress.phase, ids, deadline, clock: progress.play.clock.game,
    dawn: progress.account.ledger.filter(e => e.kind === 'card' && e.card === 'three-days-dawn').map(e => [e.day, e.amount]),
    buys: progress.account.ledger.filter(e => e.kind === 'buy').map(e => e.amount),
    borrowed: progress.account.ledger.filter(e => e.kind === 'borrow').map(e => e.debt ?? 0),
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate }) => ({ step, from, until, weekendDate })) };
}

/**
 * life-v3 시장의 그 나이 저장을 심는다. 지난 나이는 아무 일 없이 지나간 것으로 둔다.
 * 파산 판은 첫날부터 빚 10만 원으로 시작해 결산마다 유예를 확인한다(재기 화면과 같은 엔진 함수). 파산한 다음 거래일을 돌려준다.
 */
async function seed({ seed, age, bankrupt, repaid = 0 }) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline, LIFE_AGES }, { TIME }, { confirmRecoveryClose, initializeRecovery }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'), import('/src/engine/recovery.ts'),
  ]);
  const markets = seededLifeMarketsV3(seed);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('사흘검수', market.entryDate, world);
  const a = game.account;
  a.lifeEventAge = age;
  // 실제 게임은 67세로 넘어갈 때 은퇴로 바꾼다(chapterPlay.ts). HUD 장소가 「집」이 된다.
  a.retired = age === 67;
  const cash = a.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  if (repaid) {
    // 지난 장 마감에 주식 하나를 팔아 신용을 갚은 결산. 마감 잔액은 그대로 둔다
    const sale = { stock: 'sold', qty: 1, price: repaid * 2, amount: repaid * 2 };
    Object.assign(history.at(-1).quote, { cashBefore: cash - repaid, sales: [sale], proceeds: sale.amount, repaid });
  }
  // 시작 잔액은 지난 장의 마감 잔액과 같아야 한다. 빚을 두기 전에 장을 연다.
  const start = createChapterProgress('three-days-ui-' + age, { market, age, target: 0 }, a);
  a.lifeEventDays = chapterDeadline(world.calendar, a.startDay).day - a.startDay + 1;
  if (repaid) {
    // 새 장의 아침은 07:00에 멈춰 있다(chapterPlay의 arrival 검사)
    game.clock = { ...game.clock, game: { day: a.startDay, minute: TIME.wakeMinute }, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
    return put({ ...start, chapter: index + 1, revision: 3 * index, history, phase: 'arrival', play: playState(game), facts: [] });
  }
  let day = a.startDay;
  if (bankrupt) {
    if (!a.recovery) initializeRecovery(a, market);
    a.cash = a.base = -100_000;
    for (;; day++) {
      if (day > a.startDay + 20) throw Error('파산하지 않았다');
      const close = { day, minute: TIME.afterClose };
      sync(a, world, close);
      confirmRecoveryClose(a, world, close);
      if (a.recovery.events.some(event => event.kind === 'bankrupt')) break;
    }
    day += 1;
  }
  const at = { day, minute: TIME.wakeMinute + 5 };
  sync(a, world, at);
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: a.cash };
  await put({ ...start, chapter: index + 1, revision: 3 * index, history, account: a, play: playState(game), facts: [] });
  return bankrupt ? day : undefined;

  async function put(slot) {
    if (!isChapterProgress(slot)) throw Error('Invalid three days story fixture');
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('stuck-again-today-chapters', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('progress');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction('progress', 'readwrite');
        tx.objectStore('progress').put(slot, 'current');
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } finally { db.close(); }
  }
}
