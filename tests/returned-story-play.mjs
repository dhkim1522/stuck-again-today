// node tests/returned-story-play.mjs [break|hold|cafe|left ...]
// 이야기 3 「돌아온 사람」을 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// break: 해원 판 35세, 지금 사람이 있는데 지안을 붙잡고 해원과 헤어진 뒤 다시 만난다(「다」) → 45세 전환 컷 → 45세 모임 결혼식.
// hold: 해원 판 35세, 모임 사람이라고 했다가 정류장에서 해원을 붙잡는다(「라」) → 45세 전환 컷.
// cafe: 소개팅 상대 판 45세, 그 카페에서 다시 만난다 → 55세 전환 컷.
// left: 지금 사람이 없는 판 35세, 우산을 경비실에 맡겨 달라고 한다 → 경비실의 우산.
// 카드마다 붙은 수채화 그림(ART)이 맞는 파일이고 다 그려졌는지 캡처 전에 본다.
// life-v3 시장의 35세·45세 저장을 심고 「이어하기」로 연다. 배속은 1, 카드마다 캡처한다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844다. 「지안에게 안 간다」가 한 줄인지 두 폭 모두에서 재고, 나이 전환 컷의 앞뒤 그림이 다른지 본다.
// STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고, 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { expectCardArt } from './lib/story-art.mjs';
import { closePlaceResult } from './lib/place-result.mjs';

const ROUTES = ['break', 'hold', 'cafe', 'left'];
const requested = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
assert.ok(requested.every(route => ROUTES.includes(route)), '검수 경로는 break, hold, cafe, left 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/returned-story-ui', String(width));
// 카드마다 붙은 그림(2.1 E1~E8). 표에 없는 카드는 예전 그림이라 보지 않는다
const ART = {
  'returned-contact': 'returnedNightMessage', 'returned-contact-45': 'returnedNightMessage', 'returned-seen': 'returnedTableAlert',
  'returned-rain-ex': 'returnedRainPark', 'returned-rain-partner': 'returnedBusStop', 'returned-left': 'returnedUmbrellaLeft',
  // 「내려놓은 젓가락」은 해원과 간 식당 판(break 경로)이라 식당 탁자 그림이다
  'returned-answer': 'returnedEmptySeatDiner', 'returned-again': 'returnedParkAgain', 'returned-rain-ex-45': 'returnedKeyRain',
  'returned-board': 'returnedBoardAutumn', 'returned-cafe': 'returnedCafeWindow', 'returned-again-45': 'returnedKeyClear',
};
const options = '.blind-date-options';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
const SEED = '0123456789abcdef0123456789abcdef';
const HAEWON = 'returned-partner:haewon';

// 지안과 29세에 사귀고 35세 6월에 정리했다. 해원 판은 9월에 해원과 사귀기 시작했다.
const jian = [['running-relationship:dating', 'romance-running', 29, '2026-08-10'], ['running-reconnect:end', 'romance-running', 35, '2032-06-03']];
const haewon = [...jian, ['reunion-relationship:dating', 'romance-reunion', 35, '2032-09-30']];
const april = [['blind-date-weekend-yes', 'blind-date', 29, '2026-05-02'], ['blind-date-relationship-dating', 'blind-date', 35, '2032-09-20'],
  ['blind-date-april-end', 'blind-date', 45, '2042-04-15']];

await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-returned-cache'),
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
    if (route === 'break' || route === 'hold') {
      await open(url, 35, haewon, '2032-11-01');
      await choose(route, 'returned-board', '다시 붙은 모임 글', '지나간다', 'returned-board:seen', () => checkPlace('골목'));
      await choose(route, 'returned-contact', '지안의 메시지', '답장한다', 'returned-contact:reply');
      assert.ok((await progress()).ids.includes(HAEWON), '첫 메시지를 고를 때 지금 사람이 해원으로 남는다.');
      await reopen();
      assert.ok((await progress()).ids.includes(HAEWON), '이어하기 뒤에도 지금 사람이 남는다.');
    }
    if (route === 'break') {
      await choose(route, 'returned-tell', '해원과의 통화', '어젯밤 일을 말한다', 'returned-tell:tell');
      await choose(route, 'returned-second', '지안의 두 번째 메시지', '금요일에 나간다', 'returned-second:go');
      await choose(route, 'returned-rain-ex', '비 오는 공원 입구', '지안을 붙잡는다', 'returned-rain-ex:hold', () => checkPlace('공원'));
      await choose(route, 'returned-confess', '해원과 마주 앉은 저녁', '헤어지자고 말한다', 'returned-confess:break',
        async () => { await checkOneLine('지안에게 안 간다'); await checkPlace('식당'); });
      await choose(route, 'returned-answer', '내려놓은 젓가락', '혼자 남는다', 'returned-answer:seen', () => checkPlace('식당'));
      await choose(route, 'returned-again', '열하루 만의 답', '공원 입구로 간다', 'returned-again:go');
      const shots35 = await transition(route, 35, 45);
      assert.ok(shots35.includes('해원에게 헤어지자고 말했다. 열하루 뒤 지안을 다시 만났다.'), shots35.join('\n'));
      await choose(route, 'returned-wedding-invite', '모임에서 온 청첩장', '가겠다고 답한다', 'returned-wedding-invite:go');
      const before = await progress();
      await weekend(route, 'returned-wedding', '모임 결혼식에 가기', 'returned-wedding:yes');
      const after = await progress();
      assert.deepEqual(after.flows.slice(before.flows.length), [['returned-wedding', -50_000]], '모임 결혼식 축의금');
      assert.ok(after.facts.find(fact => fact.id === 'returned-wedding:yes').text.includes('우리가 먼저였다'));
    } else if (route === 'hold') {
      await choose(route, 'returned-tell', '해원과의 통화', '피곤하다고 한다', 'returned-tell:hide');
      await choose(route, 'returned-seen', '식탁 위의 알림', '모임 사람이라고 한다', 'returned-seen:lie');
      await choose(route, 'returned-rain-partner', '길 건너 정류장', '해원을 붙잡는다', 'returned-rain-partner:hold', () => checkPlace('공원'));
      await choose(route, 'returned-after', '월요일 아침', '하루를 시작한다', 'returned-after:seen', async () => {
        await checkPlace('집');
        // 비 오는 월요일 아침이다. 카드를 잠깐 가리고 창밖의 비를 캡처한다.
        await chrome.eval(`document.querySelector('.scene-event-card[role=dialog]').closest('[class*=overlay], [class*=backdrop]')?.style.setProperty('visibility', 'hidden') ?? document.querySelector('.scene-event-card[role=dialog]').style.setProperty('visibility', 'hidden')`);
        await chrome.shot(resolve(shots, 'hold-rain-window.png'));
        await chrome.eval(`document.querySelectorAll('[style*=visibility]').forEach(node => node.style.removeProperty('visibility'))`);
      });
      const shots35 = await transition(route, 35, 45);
      assert.ok(shots35.includes('정류장에서 해원을 붙잡았다. 버스는 그냥 지나갔다.'), shots35.join('\n'));
      // 비 오는 정류장 컷 옆의 「집으로 돌아오는 저녁」은 맑은 밤 귀갓길 그림이다
      const homeward = shots35.pictures[shots35.indexOf('일하는 날과 집으로 돌아오는 저녁이 이어졌다.')];
      assert.ok(/nightClear/.test(homeward ?? ''), `귀갓길 컷 그림: ${homeward}`);
    } else if (route === 'left') {
      await open(url, 35, jian, '2032-11-01');
      await choose(route, 'returned-board', '다시 붙은 모임 글', '지나간다', 'returned-board:seen', () => checkPlace('골목'));
      await choose(route, 'returned-contact', '지안의 메시지', '답장한다', 'returned-contact:reply');
      await choose(route, 'returned-second', '지안의 두 번째 메시지', '경비실에 부탁한다', 'returned-second:desk');
      await choose(route, 'returned-left', '경비실의 우산', '우산을 찾아온다', 'returned-left:take');
    } else {
      await open(url, 45, april, '2042-11-03');
      await choose(route, 'returned-cafe', '그 카페의 창가', '지나간다', 'returned-cafe:seen', () => checkPlace('카페'));
      await choose(route, 'returned-contact-45', '그 사람의 메시지', '답장한다', 'returned-contact:reply');
      await choose(route, 'returned-second-45', '그 사람의 두 번째 메시지', '금요일에 나간다', 'returned-second:go');
      await choose(route, 'returned-rain-ex-45', '탁자 위의 열쇠', '그 사람을 붙잡는다', 'returned-rain-ex:hold', () => checkPlace('카페'));
      await choose(route, 'returned-after-45', '월요일 아침', '하루를 시작한다', 'returned-after:seen');
      await choose(route, 'returned-again-45', '두 주 뒤의 그 카페', '그 카페로 간다', 'returned-again:go');
      const shots45 = await transition(route, 45, 55);
      assert.ok(shots45.includes('4월에 헤어진 사람을 처음 만난 카페에서 다시 만났다. 열쇠는 그대로 맡겼다.'), shots45.join('\n'));
    }
    const final = await progress();
    console.log('PASS', route, final.ids.filter(id => id.startsWith('returned-')));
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

async function open(url, age, facts, date) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: SEED, age, facts, date })})`);
  await chrome.goto(url, 500);
  await tap('이어하기', '.lobby');
  await poll(async () => (await progress()).phase === 'playing' && chrome.eval('!!document.querySelector(".hud .clock")'), age + '세 이어하기');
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
  await checkLayout(chrome, `돌아온 사람 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  await check?.();
  await expectCardArt(chrome, title, ART[step]);
  await chrome.shot(resolve(shots, `${route}-${step}.png`));
  await tap(label, options);
  await poll(async () => (await progress()).ids.includes(id), id);
  await closePlaceResult(chrome, poll, press, title);
  console.log('  selected', id);
}

/** 카드가 열린 동안 화면 위 시계 옆 장소 글을 본다. */
async function checkPlace(place) {
  await poll(() => chrome.eval(`document.querySelector('.hud .clock')?.innerText.includes(${JSON.stringify(place)})`),
    `장소 「${place}」`);
  // 바뀐 배경 그림이 내려받혀 칠해질 때까지 기다린 뒤 캡처한다.
  await sleep(2000);
  console.log(`  장소 ${place}`);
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
  return Object.assign(seen, { pictures });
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
    facts: progress.facts.map(({ id, text, date }) => ({ id, text, date })),
    flows: progress.account.ledger.filter(e => e.kind === 'card' && e.card?.startsWith('returned-')).map(e => [e.card, e.amount]),
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate }) => ({ step, from, until, weekendDate })) };
}

/** life-v3 시장의 그 나이 저장을 심는다. 지난 나이는 아무 일 없이 지나간 것으로 둔다. */
async function seed({ seed, age, facts, date }) {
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
  const game = newGame('돌아온사람검수', market.entryDate, world);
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
  const start = createChapterProgress('returned-ui-' + age, { market, age, target: 0 }, game.account);
  const day = world.calendar.indexOf(date);
  if (day < 0) throw Error('Not a trading day ' + date);
  const at = { day, minute: TIME.wakeMinute + 5 };
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  sync(game.account, world, at);
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, chapter: index + 1, revision: 3 * index, history, account: game.account, play: playState(game),
    facts: facts.map(([id, storyId, factAge, factDate]) => ({ id, storyId, kind: 'choice', age: factAge, date: factDate,
      chapter: LIFE_AGES.indexOf(factAge) + 1, text: id })) };
  if (!isChapterProgress(slot)) throw Error('Invalid returned story fixture');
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
