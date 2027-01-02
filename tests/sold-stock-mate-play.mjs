// node tests/sold-stock-mate-play.mjs
// 먼저 `npm run build:chapters`로 out/chapters를 만든다.
// 29세 새 판의 실제 빌드에서 「첫날 10시쯤 1주 매수·전량 매도 → 12:20 점심 줄 → 15:40 동기의 성적 → 18:30 → 20:00」을 한 번에 지난다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844로 찍는다. STORY_CDP_PORT로 Chrome 포트를 고정할 수 있다.
// STORY_SEED로 판의 씨앗을 바꾼다. 15:40 그림은 등락 갈래(up·down·flat)를 따르며, STORY_MOVE를 주면 그 갈래가 나왔는지 확인한다.
// 캡처는 out/sold-stock-mate-ui/<폭>/에 남고 성적 카드는 sell-report-<갈래>.png로 찍는다.
import assert from 'node:assert/strict';
import { closePlaceResult } from './lib/place-result.mjs';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { expectCardArt } from './lib/story-art.mjs';

const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/sold-stock-mate-ui', String(width));
// 그림 기록은 docs/art/sold-stock-mate/result.md. 성적 그림은 본문 첫 문장과 같은 갈래를 따른다(src/ui/soldStockMate.ts).
const ART = { '네가 판 거, 내가 샀다': 'soldMateLunch' };
const REPORT_MOVES = [['up', '동기가 커피를 두 잔 들고 왔다', 'soldMateUp'], ['down', '동기가 자판기 앞에 오래 서 있다', 'soldMateDown'], ['flat', '동기가 휴대폰을 흔들어 본다', 'soldMateFlat']];
const expectedMove = process.env.STORY_MOVE;
assert.ok(expectedMove === undefined || REPORT_MOVES.some(([move]) => move === expectedMove), 'STORY_MOVE는 up, down, flat 중 하나여야 한다.');
const options = '.blind-date-options';
const order = '.trade-order';
const SEED = process.env.STORY_SEED ?? '0123456789abcdef0123456789abcdef';

const seenTops = [];
await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-sold-mate-cache'),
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

  await open(url, 29);
  const day = (await progress()).clock.day;
  await decoded(day, 600, '회사');

  // 10시쯤 한 주를 사고 곧바로 전부 판다.
  await enterOrder('buy');
  await tapFirst('.trade-quantity input');
  await chrome.send('Input.insertText', { text: '1' });
  await tap('1주 매수', `${order} .acts`);
  await tap('확인', '.trade-done .acts');
  await enterOrder('sell');
  if (!await chrome.eval(`[...document.querySelectorAll('${order} .acts button')].some(b => b.textContent.includes('1주 매도'))`)) {
    await tapFirst('.trade-quantity input');
    await chrome.send('Input.insertText', { text: '1' });
  }
  await tap('1주 매도', `${order} .acts`);
  await poll(() => chrome.eval(`document.querySelector('.trade-done')?.innerText.includes('1주를 매도했어요')`), '매도 완료');
  await tap('확인', '.trade-done .acts');
  await tap('주식 닫기', '.sheet.open');
  const sold = await progress();
  assert.deepEqual(sold.holdings, {}, '전량 매도 뒤 보유 종목');
  assert.equal(sold.soldStockMates.length, 1, JSON.stringify(sold.soldStockMates));
  assert.equal(sold.soldStockMates[0].lunchDay, day);
  assert.equal(sold.soldStockMates[0].reportDay, day);
  console.log('  sold', JSON.stringify(sold.soldStockMates[0]));

  // 12:20 점심 줄
  await jump(day, 744);
  await card('sell', 'lunch', '네가 판 거, 내가 샀다', '네가 파는 거 보고');
  await tap('왜 샀냐고 묻는다', options);
  await poll(() => chrome.eval(`document.querySelector('.place-result')?.innerText.includes('파는 사람이 있어야')`), '점심 선택 결과');
  await chrome.shot(resolve(shots, 'sell-why.png'));
  await closePlaceResult(chrome, poll, press, '네가 판 거, 내가 샀다', true);
  assert.equal((await progress()).soldStockMates[0].choice, 'why');

  // 15:40 동기의 성적: 닫기와 관련 종목 보기
  await jump(day, 944);
  await card('sell', 'report', '동기의 성적', '동기가');
  assert.deepEqual(await checkButtons(), ['닫기', '관련 종목 보기']);
  await tap('관련 종목 보기', options);
  await poll(() => chrome.eval('!!document.querySelector(".sheet.open .stock-detail")'), '관련 종목 화면');
  await sleep(400);
  await chrome.shot(resolve(shots, 'sell-stock.png'));
  await tap('주식 닫기', '.sheet.open');
  await poll(() => chrome.eval('!document.querySelector(".sheet.open")'), '주식창 닫힘');
  assert.ok((await progress()).soldStockMates[0].reportOpen, '성적 카드를 연 기록');

  // 18:30 동료와 저녁, 20:00 집
  await jump(day, 1114);
  const dinner = await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    if (top) return top;
    await dismissIntervening(false);
    return false;
  }, '18:30 이야기');
  console.log('  evening', dinner);
  assert.ok(!['네가 판 거, 내가 샀다', '동기의 성적'].includes(dinner), '동기 이야기가 다시 열렸다');
  await chrome.shot(resolve(shots, 'sell-dinner.png'));
  await tap('집에 간다', '.scene-event-card[role=dialog]');
  await closePlaceResult(chrome, poll, press, dinner);
  await jump(day, 1204);
  await poll(async () => {
    await dismissIntervening(false);
    // 저장된 시계는 멈춤 때만 갱신되므로 화면 시계로 본다
    const [h, m] = (await chrome.eval('document.querySelector(".hud .clock")?.innerText.match(/(\\d+):(\\d+)/)?.slice(1)')) ?? [0, 0];
    return Number(h) * 60 + Number(m) >= 1200 && !await chrome.eval('!!document.querySelector(".scene-event-card[role=dialog]")');
  }, '20:00');
  await sleep(600);
  await chrome.shot(resolve(shots, 'sell-evening.png'));
  const end = await progress();
  assert.equal(end.soldStockMates.length, 1);
  console.log('PASS sold-stock-mate');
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

/** 사무실 장면 그림이 다 그려진 뒤 점심으로 넘어간다. 바로 12:10으로 뛰면 카드 뒤가 빈 화면으로 찍힌다. */
async function decoded(day, minute, place) {
  await jump(day, minute);
  await poll(() => chrome.eval(`document.querySelector('.hud .clock')?.innerText.includes('${place}')`), place);
  await chrome.eval(`Promise.all([...document.images].map(image => image.decode().catch(() => {})))`);
  await sleep(2500);
  await dismissIntervening(true);
}

/** 동기 이야기 카드가 앞에 올 때까지 다른 창을 닫고, 배치를 재고 캡처한다. */
/** title은 제목 하나 또는 후보 목록이다. 열린 카드의 제목을 돌려준다 */
async function card(route, name, titles, text) {
  const wanted = [titles].flat();
  let title;
  await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    if (wanted.includes(top)) { title = top; return true; }
    if (top && !seenTops.includes(top)) seenTops.push(top);
    // 관련 종목으로 넘어가지 않게 속보의 닫기만 누른다.
    const news = await chrome.eval(`(() => { const b = [...document.querySelectorAll('.news-actions button')].find(b => b.textContent.trim() === '닫기');
      if (!b) return; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (news) { await press(news); await sleep(330); return false; }
    await dismissIntervening(Boolean(top));
    return false;
  }, wanted.join('·') + ' (앞에 열린 창: ' + seenTops.join(', ') + ')');
  const body = await chrome.eval('document.querySelector(".scene-event-card[role=dialog]")?.innerText ?? ""');
  assert.ok(body.includes(text), `${title}: ${body}`);
  await checkLayout(chrome, `동기 이야기 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  let stem = ART[title];
  let shot = name;
  if (title === '동기의 성적') {
    const found = REPORT_MOVES.find(([, first]) => body.includes(first));
    assert.ok(found, `성적 갈래를 알 수 없다: ${body}`);
    if (expectedMove) assert.equal(found[0], expectedMove, '성적 갈래');
    stem = found[2];
    shot = `${name}-${found[0]}`;
    console.log('  move', found[0]);
  }
  await expectCardArt(chrome, title, stem);
  await chrome.shot(resolve(shots, `${route}-${shot}.png`));
  console.log('  card', title);
  return title;
}

async function open(url, age, date) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: SEED, age, facts: [], date })})`);
  await chrome.goto(url, 500);
  await tap('이어하기', '.lobby');
  await poll(async () => (await progress()).phase === 'playing' && chrome.eval('!!document.querySelector(".hud .clock")'), age + '세 이어하기');
}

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
    if (top && !seenTops.includes(top)) seenTops.push(top);
    // 관련 종목으로 넘어가지 않게 속보의 닫기만 누른다.
    const news = await chrome.eval(`(() => { const b = [...document.querySelectorAll('.news-actions button')].find(b => b.textContent.trim() === '닫기');
      if (!b) return; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (news) { await press(news); await sleep(330); return false; }
    await dismissIntervening(Boolean(top));
    return false;
  }, title);
  await checkLayout(chrome, `돌아온 사람 · ${title}`, {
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

/** 버튼 글자가 한 줄인지 본다. 글자 상자의 줄 수로 센다. */
async function checkOneLine(label) {
  const lines = await chrome.eval(`(() => {
    const button = [...document.querySelectorAll('${options} button')].find(btn => btn.textContent.includes(${JSON.stringify(label)}));
    if (!button) return -1;
    const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    let node; const tops = new Set();
    while ((node = walker.nextNode())) {
      if (!node.textContent.includes(${JSON.stringify(label)})) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
    }
    return tops.size;
  })()`);
  assert.ok(lines >= 1, `「${label}」 버튼이 없다.`);
  assert.equal(lines, 1, `「${label}」가 ${width}폭에서 ${lines}줄이다.`);
  console.log(`  「${label}」 ${width}폭 ${lines}줄`);
}

async function weekend(route, step, label, id) {
  const window = await arrive(step);
  await tap('잠자기', '.play-surface', () => dismissIntervening(true));
  await poll(() => chrome.eval('!!document.querySelector(".weekend-place-modal")'), '주말 장소 선택');
  await checkLayout(chrome, '주말 장소 선택', {
    root: '.weekend-place-modal',
    targets: ['.weekend-places button'],
    touch: ['.weekend-place-actions button'],
    scroll: ['.weekend-places'],
  });
  await chrome.shot(resolve(shots, `${route}-${step}.png`));
  await tap(label, '.weekend-places');
  await poll(async () => (await progress()).ids.includes(id), id);
  const state = await progress();
  assert.equal(state.facts.find(fact => fact.id === id).date, window.weekendDate);
  console.log('  completed', id, window.weekendDate);
}

/** 장 마감 뒤 전환 컷을 끝까지 넘기며 문장을 모으고, 다음 나이의 아침으로 들어간다. */
async function transition(route, from, next) {
  const { deadline } = await progress();
  await jump(deadline.day, deadline.minute + 1);
  let current = await poll(() => chrome.eval(caption), from + '세 첫 컷');
  await tap('일시정지', controls);
  const seen = [current];
  const pictures = [await poll(picture, from + '세 첫 컷 그림')];
  let index = 1;
  await chrome.shot(resolve(shots, `${route}-${from}-${next}-cut${index}.png`));
  while (!(await chrome.eval('!!document.querySelector(".chapter-arrival")'))) {
    await tap('다음 ›', controls);
    const value = await poll(async () => {
      if (await chrome.eval('!!document.querySelector(".chapter-arrival")')) return { done: true };
      const text = await chrome.eval(caption);
      return text && text !== current && { text };
    }, `${from}세 다음 컷`);
    if (value.done) break;
    current = value.text;
    seen.push(current);
    // 마지막 「~의 아침이 왔다」 컷은 나이에 따라 그림이 없다. 그림이 있는 컷끼리만 앞뒤를 견준다.
    const art = await settle(picture, 3000);
    if (art && pictures.at(-1)) assert.notEqual(art, pictures.at(-1), `${from}세 컷 ${index}·${index + 1}이 같은 그림이다: ${art}\n${seen.join('\n')}`);
    pictures.push(art ?? null);
    index += 1;
    await sleep(400);
    await chrome.shot(resolve(shots, `${route}-${from}-${next}-cut${index}.png`));
  }
  await poll(() => chrome.eval(`document.querySelector('.chapter-arrival h1')?.innerText === '${next}세의 아침'`), next + '세 결산');
  await tap('닫기', '.chapter-arrival');
  await poll(async () => {
    const state = await progress();
    return state.phase === 'playing' && state.age === next && chrome.eval('!!document.querySelector(".hud .clock")');
  }, next + '세 아침');
  console.log(`  ${from}→${next}`, seen, pictures);
  return seen;
}

/** 지금 보이는 컷의 그림 파일. 겹친 이전 컷(aria-hidden)은 보지 않는다. */
function picture() {
  return chrome.eval(`[...document.querySelectorAll('.chapter-interlude-pictures:not([aria-hidden]) img[data-kind="still"]')].at(-1)?.getAttribute('src')`);
}

/** 정해진 시간 안에 값이 나오면 그 값, 아니면 undefined */
async function settle(check, ms) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const result = await check();
    if (result) return result;
    await sleep(100);
  }
  return undefined;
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
  // 이야기 밖의 생활 카드가 앞에 있으면 확인만 누른다. 선택을 임의로 확정하지 않는다.
  const dialogs = [...document.querySelectorAll('.event-layer.life .scene-event-card[role=dialog]')]
    .filter(dialog => !dialog.querySelector('.blind-date-options') && !dialog.inert);
  for (const dialog of dialogs) {
    const buttons = [...dialog.querySelectorAll('.btns > button:not(:disabled)')];
    const btn = buttons.find(button => button.textContent.trim() === '확인');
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
  const { loadChapter } = await import('/src/ui/chapterStore.ts');
  const { progress } = await loadChapter();
  return { age: progress.age, phase: progress.phase, clock: progress.play.clock.game,
    holdings: progress.account.holdings, soldStockMates: progress.account.soldStockMates ?? [] };
}

/** life-v3 시장의 그 나이 새 판을 심는다. 첫 장을 여는 chapterPlay.ts firstChapter처럼 새 판 표시를 켠다. */
async function seed({ seed, age, facts = [], date }) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { LIFE_AGES }, { TIME }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'),
  ]);
  const markets = seededLifeMarketsV3(seed);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('동기이야기검수', date ?? market.entryDate, world);
  game.account.lifeEventAge = age;
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.soldStockMates = [];
  const start = createChapterProgress('sold-mate-ui-' + age, { market, age, target: 0 }, game.account);
  const day = world.calendar.indexOf(date ?? market.entryDate);
  if (day < 0) throw Error('Not a trading day ' + date);
  const at = { day, minute: TIME.wakeMinute + 5 };
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  sync(game.account, world, at);
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, chapter: index + 1, revision: 3 * index, history: [], account: game.account, play: playState(game),
    facts: facts.map(([id, storyId, factAge, factDate]) => ({ id, storyId, kind: 'choice', age: factAge, date: factDate,
      chapter: LIFE_AGES.indexOf(factAge) + 1, text: id })) };
  if (!isChapterProgress(slot)) throw Error('Invalid sold mate fixture');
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

/** 주식창에서 첫 종목의 주문 화면을 연다. 이미 종목 화면이 열려 있으면 그 종목을 쓴다(three-days-play.mjs와 같은 순서). */
async function enterOrder(kind) {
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
  await tapFirst(`.stock-detail .act.${kind}`);
  await poll(() => chrome.eval(`!!document.querySelector('${order}')`), kind + ' 주문 화면');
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

function checkButtons() {
  return chrome.eval(`[...document.querySelectorAll('.scene-event-card[role=dialog] ${options} button')].map(b => b.innerText.split('\\n')[0].trim())`);
}
