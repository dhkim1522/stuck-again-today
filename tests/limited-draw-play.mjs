// node tests/limited-draw-play.mjs [win|lose|short|watch ...]
// 이야기 6 「한정판 추첨」을 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// win: 35세, 응모 → 일정표의 발표 예정 → 오후 세 시 당첨 → 결제 → 새로고침 → 받는 날 52만 원에 되팔기(+금액 표시) → 뒷시세 → 45세 전환 컷.
// lose: 35세, 응모 → 낙첨 알림 → 그날 밤 52만 원 매물을 산다 → 뒷시세.
// short: 35세, 현금이 모자란 판의 당첨 결제(막힌 버튼과 부족 문장) → 포기한다.
// watch: 45세, 35세에 떨어진 판이 시계에 당첨 → 결제 → 손목에 찬다 → 뒷시세 → 55세 전환 컷.
// 당첨과 뒷시세는 판 시드로 정해진다. 경로마다 그 갈래가 나오는 시드를 쓴다(src/ui/limitedDrawStory.test.ts의 storyRoll).
// STORY_WIDTH=320이면 320×568, 기본은 390×844다.
// STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고, 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { settleScene } from './lib/story-art.mjs';
import { closePlaceResult } from './lib/place-result.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const ROUTES = ['win', 'lose', 'short', 'watch'];
const requested = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
assert.ok(requested.every(route => ROUTES.includes(route)), '검수 경로는 win, lose, short, watch 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/limited-draw-ui', String(width));
const options = '.blind-date-options';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
/** 35세 당첨·시세 오름 */
const WIN35 = '00000000000000000000000000000002';
/** 35세 낙첨·시세 오름, 45세는 35세에 떨어진 판만 당첨 */
const LOSE35 = '00000000000000000000000000000005';
const lost35 = ['draw-35-entry:apply', 'draw-35-result:lose', 'draw-35-lost:seen', 'draw-35-resale:close']
  .map((id, index) => [id, 'limited-draw', 35, `2032-08-${String(9 + index).padStart(2, '0')}`]);

await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-limited-draw-cache'),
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
    if (route === 'win') {
      await open(url, WIN35, 35, [], '2032-08-09');
      await choose(route, 'draw-35-entry', '가게 앞의 긴 줄', '응모한다', 'draw-35-entry:apply');
      await checkAppointment('구름밟기 0호 추첨 발표', ['2032-08-12', '2032-08-12T15:00'], `${route}-schedule`);
      const before = await progress();
      await choose(route, 'draw-35-buy', '오후 세 시의 알림', '결제한다', 'draw-35-buy:buy',
        () => checkText('구름밟기 0호에 당첨되셨어요'));
      assert.deepEqual((await progress()).flows.slice(before.flows.length), [['draw-35-buy', -259_000]], '결제');
      assert.ok((await progress()).ids.includes('draw-35-result:win'));
      await reopen();
      assert.ok((await progress()).ids.includes('draw-35-buy:buy'), '이어하기 뒤에도 결제 기록이 남는다.');
      await choose(route, 'draw-35-use', '문 앞의 상자', '되판다', 'draw-35-use:resell',
        () => checkOption('되판다', '+52만 원'));
      assert.deepEqual((await progress()).flows, [['draw-35-buy', -259_000], ['draw-35-use', 520_000]], '되판 돈');
      await choose(route, 'draw-35-after', '78만 원이 된 신발', '화면을 끈다', 'draw-35-after:seen',
        () => checkText('내가 판 값은 52만 원이다'));
      const cut = await transition(route, 35, 45);
      assert.ok(cut.includes('당첨된 구름밟기 0호를 뜯지도 않고 52만 원에 팔았다.'), cut.join('\n'));
    } else if (route === 'lose') {
      await open(url, LOSE35, 35, [], '2032-08-09');
      await choose(route, 'draw-35-entry', '가게 앞의 긴 줄', '응모한다', 'draw-35-entry:apply');
      await announce(35);
      await choose(route, 'draw-35-lost', '오후 세 시의 알림', '알림을 닫는다', 'draw-35-lost:seen', () => checkText('41만 명'));
      assert.ok(!(await progress()).windows.some(window => window.step === 'draw-35-buy'), '떨어진 판에는 결제 카드가 없다.');
      await choose(route, 'draw-35-resale', '벌써 올라온 매물', '산다', 'draw-35-resale:buy',
        () => checkOption('산다', '52만 원'));
      assert.deepEqual((await progress()).flows, [['draw-35-resale', -520_000]], '웃돈');
      await choose(route, 'draw-35-after', '78만 원이 된 신발', '화면을 끈다', 'draw-35-after:seen',
        () => checkText('52만 원에 산 구름밟기 0호가 78만 원이 됐다'));
    } else if (route === 'short') {
      await open(url, WIN35, 35, [], '2032-08-09', 100_000);
      await choose(route, 'draw-35-entry', '가게 앞의 긴 줄', '응모한다', 'draw-35-entry:apply');
      await choose(route, 'draw-35-buy', '오후 세 시의 알림', '포기한다', 'draw-35-buy:pass', async () => {
        await checkText('결제할 돈이 부족해요.');
        assert.equal(await chrome.eval(`[...document.querySelectorAll('${options} button')].find(b => b.textContent.includes('결제한다'))?.disabled`), true,
          '현금이 모자라면 결제가 막힌다.');
      });
      assert.deepEqual((await progress()).flows, [], '포기한 판은 돈이 오가지 않는다.');
    } else {
      await open(url, LOSE35, 45, lost35, '2042-08-11');
      await choose(route, 'draw-45-entry', '십 년 만의 알림', '응모한다', 'draw-45-entry:apply',
        () => checkText('그때 떨어지고도 앱은 지우지 않았다'));
      await choose(route, 'draw-45-buy', '오후 세 시의 알림', '결제한다', 'draw-45-buy:buy', () => checkText('한결 30주년에 당첨되셨어요'));
      await choose(route, 'draw-45-use', '문 앞의 작은 상자', '손목에 찬다', 'draw-45-use:wear',
        () => checkOption('되판다', '+135만 원'));
      await choose(route, 'draw-45-after', '190만 원이 된 시계', '화면을 끈다', 'draw-45-after:seen', () => checkText('손목이 갑자기 무겁다'));
      const cut = await transition(route, 45, 55);
      assert.ok(cut.includes('당첨된 한결 30주년을 손목에 찼다. 문고리에 한 번 긁혔다.'), cut.join('\n'));
    }
    const final = await progress();
    console.log('PASS', route, final.ids.filter(id => id.startsWith('draw-')));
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

async function open(url, runSeed, age, facts, date, cash) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: runSeed, age, facts, date, cash })})`);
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
  await checkLayout(chrome, `한정판 추첨 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  await check?.();
  await settleScene(chrome, title);
  await chrome.shot(resolve(shots, `${route}-${step}.png`));
  await tap(label, options);
  await poll(async () => (await progress()).ids.includes(id), id);
  await closePlaceResult(chrome, poll, press, title);
  console.log('  selected', id);
}

/** 메뉴의 일정 탭에 발표 예정이 그 날짜·시각으로 보이는지 본다. */
async function checkAppointment(title, dates, capture) {
  await tap('메뉴', '.hud', () => dismissIntervening(true));
  await tap('일정', '.chapter-more-tabs');
  const scheduled = await poll(() => chrome.eval(`(() => {
    const appointment = [...document.querySelectorAll('.chapter-schedule-item')]
      .find(row => row.querySelector('h3')?.textContent === ${JSON.stringify(title)});
    appointment?.scrollIntoView({ block: 'nearest' });
    return appointment && [...appointment.querySelectorAll('time')].map(time => time.dateTime);
  })()`), '일정의 발표 예정 · ' + title);
  assert.deepEqual(scheduled, dates);
  await chrome.shot(resolve(shots, capture + '.png'));
  await tap('메뉴 닫기', '.chapter-more-header');
  console.log('  일정', title, dates);
}

/** 그 버튼 아래 줄에 금액이 보이는지 본다. */
async function checkOption(label, detail) {
  // 버튼 이름에도 금액이 들어 있어 금액 줄(.life-choice-cost)만 본다. 들어오는 돈은 색(up)도 본다.
  const shown = await poll(() => chrome.eval(`(() => {
    const cost = [...document.querySelectorAll('${options} button')].find(b => b.textContent.includes(${JSON.stringify(label)}))?.querySelector('.life-choice-cost');
    return cost?.textContent === ${JSON.stringify(detail)} && { text: cost.textContent, className: cost.className };
  })()`), `「${label}」의 ${detail}`);
  if (detail.startsWith('+')) assert.match(shown.className, /\bup\b/, `${label}의 들어오는 돈 색`);
  console.log(`  ${label}`, shown);
}

/** 오후 세 시 발표 시각으로 간다. 떨어진 판의 카드는 이때 생긴다. */
async function announce(age) {
  const window = (await progress()).windows.find(item => item.step === `draw-${age}-buy`);
  assert.ok(window, '발표 예정');
  await jump(window.from.day, window.from.minute + 4);
  await poll(async () => (await progress()).ids.some(id => id.startsWith(`draw-${age}-result:`)), '발표');
}

/** 열린 카드의 본문에 그 글이 있는지 본다. */
async function checkText(text) {
  await poll(() => chrome.eval(`document.querySelector('.scene-event-card[role=dialog]')?.innerText.includes(${JSON.stringify(text)})`),
    `본문 「${text}」`);
  console.log(`  본문 ${text}`);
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
    flows: progress.account.ledger.filter(e => e.kind === 'card' && e.card?.startsWith('draw-')).map(e => [e.card, e.amount]),
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate }) => ({ step, from, until, weekendDate })) };
}

/** life-v3 시장의 그 나이 저장을 심는다. 지난 나이는 아무 일 없이 지나간 것으로 둔다. */
async function seed({ seed, age, facts, date, cash: startCash }) {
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
  const game = newGame('추첨검수', market.entryDate, world);
  game.account.lifeEventAge = age;
  // 실제 게임은 67세로 넘어갈 때 은퇴로 바꾼다(chapterPlay.ts). HUD 장소가 「집」이 된다.
  game.account.retired = age === 67;
  // 현금이 모자란 판: 장을 열기 전에 시작 잔액을 줄인다.
  if (startCash !== undefined) game.account.cash = game.account.base = startCash;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  // 시작 잔액은 지난 장의 마감 잔액과 같아야 한다. 날짜를 옮기기 전에 장을 연다.
  const start = createChapterProgress('limited-draw-ui-' + age, { market, age, target: 0 }, game.account);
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
  if (!isChapterProgress(slot)) throw Error('Invalid limited draw story fixture');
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
