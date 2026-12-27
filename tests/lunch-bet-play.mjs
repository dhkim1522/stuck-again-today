// node tests/lunch-bet-play.mjs [join|pass|cut ...]
// 이야기 1 「점심 내기」를 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// join: 29세 첫 회(2026-01-22). 12:10 제안 → 종목 고르기 → 14:00 순위 → 20:00 결과까지 카드마다 캡처한다.
// pass: 35세 첫 회(2032-01-20). 빠지면 결과 카드가 없다.
// cut: 29세 장 끝. 이미 세 번 한 기록을 심고 장을 넘겨 나이 전환 컷에 그해의 커피가 나오는지, 앞뒤 그림이 다른지 본다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844다. STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있다.
import assert from 'node:assert/strict';
import { closePlaceResult } from './lib/place-result.mjs';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { expectCardArt } from './lib/story-art.mjs';

const ROUTES = ['join', 'pass', 'cut'];
const requested = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
assert.ok(requested.every(route => ROUTES.includes(route)), '검수 경로는 join, pass, cut 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/lunch-bet-ui', String(width));
// 카드마다 붙은 그림(2.1 K1). 점심 식당의 두 카드는 새 그림, 두 시와 20시 뒤의 메신저 카드는 휴대폰 그림이다
// 20시 결과 카드의 제목은 내 순위다(src/data/stories/lunchBet.ts의 result.title)
const RESULT_TITLES = { 1: '오늘의 1등', 2: '오늘의 2등', 3: '오늘의 꼴찌' };
const ART = { '오늘의 점심 내기': 'lunchBetPhones', '어느 종목으로 낼까': 'lunchBetPhones', '두 시의 순위': 'lifeMessagesOffice',
  ...Object.fromEntries(Object.values(RESULT_TITLES).map(title => [title, 'lunchBetCoffee'])) };
const options = '.blind-date-options';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
const SEED = '0123456789abcdef0123456789abcdef';
const OFFER = '오늘의 점심 내기';
const done = (day, rank) => ({ day, workplace: 'first-office', line: 1, choice: 'join',
  result: { rank, loser: rank === 3 ? 'me' : 'up', changes: [0, 0, 0], paid: rank === 3, broke: false } });

const seenTops = [];
await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-lunch-cache'),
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

  for (const route of requested) {
    console.log(route);
    if (route === 'join') {
      await open(url, 29, '2026-01-22');
      const { clock } = await progress();
      await atOffice(clock.day);
      await jump(clock.day, 12 * 60 + 14);
      await card(route, 'offer', OFFER, '꼴찌가 커피');
      await tap('한 종목 고른다', options);
      await poll(async () => (await progress()).bets.at(-1)?.options, '두 후보');
      const { bets: [bet] } = await progress();
      await card(route, 'pick', '어느 종목으로 낼까', '동료와 동기는 내가 고른 뒤에 낸다.');
      const names = await chrome.eval(`[...document.querySelectorAll('${options} button')].map(b => b.textContent.trim())`);
      assert.equal(names.length, 2, names.join(','));
      await tap(names[0], options);
      await poll(async () => (await progress()).bets.at(-1)?.pick, '고른 종목');
      const after = await poll(() => chrome.eval('document.querySelector(".place-result .ln")?.innerText'), '고른 뒤의 한 줄');
      assert.ok(after.includes('동료는') && after.includes('동기는'), after);
      await chrome.shot(resolve(shots, `${route}-picked.png`));
      await closePlaceResult(chrome, poll, press, '어느 종목으로 낼까', true);
      await jump(clock.day, 14 * 60 + 4);
      await card(route, 'mid', '두 시의 순위', '두 시 현재');
      await tap('자리로 돌아간다', options);
      await decoded(clock.day, 19 * 60 + 40, '집');
      await jump(clock.day, 20 * 60 + 4);
      const resultTitle = await card(route, 'result', Object.values(RESULT_TITLES), '');
      const state = await progress();
      const result = state.bets.find(item => item.day === bet.day).result;
      assert.ok(result, '20:00 결과');
      assert.equal(resultTitle, RESULT_TITLES[result.rank], '결과 카드 제목은 내 순위');
      assert.deepEqual(state.flows, result.paid ? [[bet.day, -9000]] : [], '커피값');
      await tap('휴대폰을 내려놓는다', options);
      const line = await poll(() => chrome.eval('document.querySelector(".place-result .ln")?.innerText'), '결과 한 줄');
      await chrome.shot(resolve(shots, `${route}-done.png`));
      await closePlaceResult(chrome, poll, press, resultTitle, true);
      console.log('  result', JSON.stringify(result), line);
    } else if (route === 'pass') {
      await open(url, 35, '2032-01-20');
      const { clock } = await progress();
      await atOffice(clock.day);
      await jump(clock.day, 12 * 60 + 14);
      await card(route, 'offer', OFFER, '');
      await tap('오늘은 빠진다', options);
      await poll(async () => (await progress()).bets.at(-1)?.choice === 'pass', '빠짐');
      await closePlaceResult(chrome, poll, press, OFFER, true);
      await decoded(clock.day, 19 * 60 + 40, '집');
      await jump(clock.day, 20 * 60 + 4);
      await sleep(1500);
      await dismissIntervening(true);
      await sleep(800);
      const title = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
      assert.ok(!Object.values(RESULT_TITLES).includes(title), '빠진 날에는 결과 카드가 없다.');
      await chrome.shot(resolve(shots, `${route}-evening.png`));
    } else {
      // 장 끝 무렵에 세 번 한 기록을 심는다(두 번 꼴찌, 한 번 1등 → 「주로 내가 샀다」).
      await open(url, 29, '2026-11-02', [done(1, 3), done(2, 3), done(3, 1)]);
      const seen = await transition(route, 29, 35);
      assert.ok(seen.includes('점심마다 커피를 걸었다. 그해 커피는 주로 내가 샀다.'), seen.join('\n'));
      const { facts } = await progress();
      assert.ok(facts.some(fact => fact.id === 'lunch-bet:29:summary' && fact.text === '점심 내기를 3번 했다. 커피는 2번 샀다.'),
        JSON.stringify(facts.filter(fact => fact.id.startsWith('lunch-bet'))));
    }
    console.log('PASS', route);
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

/** 사무실 장면 그림이 다 그려진 뒤 점심으로 넘어간다. 바로 12:10으로 뛰면 카드 뒤가 빈 화면으로 찍힌다. */
async function atOffice(day) {
  await decoded(day, 11 * 60 + 50, '회사');
}

async function decoded(day, minute, place) {
  await jump(day, minute);
  await poll(() => chrome.eval(`document.querySelector('.hud .clock')?.innerText.includes('${place}')`), place);
  await chrome.eval(`Promise.all([...document.images].map(image => image.decode().catch(() => {})))`);
  await sleep(2500);
  await dismissIntervening(true);
}

/** 점심 내기 카드가 앞에 올 때까지 다른 창을 닫고, 배치를 재고 캡처한다. */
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
  await checkLayout(chrome, `점심 내기 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  await expectCardArt(chrome, title, ART[title]);
  await chrome.shot(resolve(shots, `${route}-${name}.png`));
  console.log('  card', title);
  return title;
}

async function open(url, age, date, bets) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: SEED, age, facts: [], date, bets })})`);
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
  const [{ loadChapter }, { chapterMarketCalendar }, { chapterDeadline }, { bundleWindows }] = await Promise.all([
    import('/src/ui/chapterStore.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/lifeStoryBundle.ts'),
  ]);
  const { progress } = await loadChapter();
  const calendar = chapterMarketCalendar(progress.market);
  const deadline = chapterDeadline(calendar, progress.account.startDay);
  const ids = progress.facts.map(f => f.id);
  return { age: progress.age, phase: progress.phase, ids, deadline, clock: progress.play.clock.game,
    facts: progress.facts.map(({ id, text, date }) => ({ id, text, date })),
    flows: progress.account.ledger.filter(e => e.card === 'lunch-bet').map(e => [e.day, e.amount]),
    bets: progress.account.lunchBets ?? [],
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate }) => ({ step, from, until, weekendDate })) };
}

/** life-v3 시장의 그 나이 저장을 심는다. 지난 나이는 아무 일 없이 지나간 것으로 둔다. `bets`는 그 장에 이미 끝난 점심 내기다. */
async function seed({ seed, age, facts, date, bets }) {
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
  const game = newGame('점심내기검수', market.entryDate, world);
  game.account.lifeEventAge = age;
  // 실제 게임은 67세로 넘어갈 때 은퇴로 바꾼다(chapterPlay.ts). HUD 장소가 「집」이 된다.
  game.account.retired = age === 67;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  // 시작 잔액은 지난 장의 마감 잔액과 같아야 한다. 날짜를 옮기기 전에 장을 연다.
  const start = createChapterProgress('lunch-ui-' + age, { market, age, target: 0 }, game.account);
  const day = world.calendar.indexOf(date);
  if (day < 0) throw Error('Not a trading day ' + date);
  const at = { day, minute: TIME.wakeMinute + 5 };
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  sync(game.account, world, at);
  if (bets) game.account.lunchBets = bets;
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, chapter: index + 1, revision: 3 * index, history, account: game.account, play: playState(game),
    facts: facts.map(([id, storyId, factAge, factDate]) => ({ id, storyId, kind: 'choice', age: factAge, date: factDate,
      chapter: LIFE_AGES.indexOf(factAge) + 1, text: id })) };
  if (!isChapterProgress(slot)) throw Error('Invalid lunch bet fixture');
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
