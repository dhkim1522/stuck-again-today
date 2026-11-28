// node tests/blind-date-life-play.mjs [A|B|C|D|ABCD]
// 비밀이나 기존 저장 없이 임시 Vite와 Chrome 프로필에서 단계별 65초 안에 검사한다.
// STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고, 성공하거나 오류가 나면 둘 다 닫는다.
// 첫 제안 시점의 빈 29세 저장, D의 시작 현금, 이벤트 사이 시계만 검수용으로 설정한다.
// 모든 이야기와 전환은 실제 UI를 누르고 나온 저장, 지출, 일대기와 창가 문장을 확인한다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const requestedRoutes = process.argv[2] ?? 'ABCD';
assert.ok(process.argv.length <= 3 && /^[ABCD]+$/.test(requestedRoutes), '검수 경로는 A, B, C, D 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const shots = resolve('out/blind-date-life-ui');
const options = '.blind-date-options';
const expected = {
  A: ['weekend-yes', 'tea-yes', 'weekend-walk-walk', 'connection-occasional', 'reunion-yes',
    'reunion-weekend-walk', 'relationship-dating', 'april-yes', 'housing-view', 'housing-follow-up-quote', 'retirement-walk-walk'],
  B: ['weekend-yes', 'contact-no', 'housing-apart'],
  D: ['weekend-yes', 'tea-walk', 'continue-occasional', 'reconnect-walk', 'reunion-walk', 'reunion-weekend-walk', 'relationship-dating', 'april-missed', 'retirement-walk-walk'],
  C: ['weekend-yes', 'tea-missed', 'reunion-yes', 'reunion-follow-up-occasional',
    'april-occasional', 'housing-apart', 'retirement-message'],
};
await mkdir(shots, { recursive: true });
const server = await createServer({
  mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  plugins: [{ name: 'blank-story-fixture', configureServer(vite) {
    vite.middlewares.use('/fixture', (_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Fixture</title>');
    });
  } }],
});
let chrome;
let errorStatus = 0;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browserPort = await openPort(requestedPort);
  console.log('Fixture URL', url, 'Chrome port', browserPort);
  chrome = await launch({ width: 390, height: 844, port: browserPort });
  await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const routes = ['A', 'B', 'C', 'D'].filter(key => requestedRoutes.includes(key));
  for (const route of routes) {
    const continuesDating = route === 'A' || route === 'D';
    const totals = [];
    await chrome.goto(url + 'fixture', 100);
    await chrome.eval('(' + seed.toString() + ')(' + JSON.stringify(route) + ')');
    await chrome.goto(url, 500);
    await chrome.eval(
      'window.__storyRealNow = Date.now.bind(Date); window.__storyOffset = 0;' +
      'Date.now = () => window.__storyRealNow() + window.__storyOffset;');
    await tap('이어하기', '.lobby');
    console.log(route, '29 offer');
    await choose('offer', '동기가 소개팅을 제안했다', '나간다', 'offer-yes');
    assert.deepEqual((await progress()).charges, []);
    await weekend('weekend', '소개팅 나가기', 'weekend-yes');
    assert.deepEqual((await progress()).charges, [-18_000]);
    await choose('contact', '잘 들어갔냐는 연락이 왔다', route === 'B' ? '인사하고 마친다' : '다시 만난다', route === 'B' ? 'contact-no' : 'contact-yes');
    if (route === 'A') {
      await choose('tea', '같이 차 마시기', '같이 차 마시기', 'tea-yes');
      await choose('continue', '다음 주말, 같이 걸을까', '다시 약속한다', 'continue-weekend');
      await weekend('weekend-walk', '같이 걷는다', 'weekend-walk-walk');
      await choose('connection', '가끔 안부를 묻기로', '가끔 안부', 'connection-occasional');
    } else if (route === 'D') {
      await chooseWalkAtTea();
      await choose('continue', '다음 주말, 같이 걸을까', '가끔 안부', 'continue-occasional');
    } else if (route === 'C') {
      const oldTea = (await progress()).windows.find(window => window.step === 'tea');
      await jump(oldTea.until.day, oldTea.until.minute + 5);
    }
    totals.push((await progress()).charges);
    await transition(route, 29, 35);
    if (route === 'C') await waitFact('tea-missed');

    console.log(route, '35 reunion');
    if (route !== 'B') {
      if (route === 'D') {
        await choose('reconnect', '오랜만에 안부가 왔다', '밖에서 걸을까요', 'reconnect-walk');
        await choose('reunion', '같이 동네 한 바퀴', '같이 걷는다', 'reunion-walk');
      } else {
        await choose('reconnect', '오랜만에 안부가 왔다', '시간을 낸다', 'reconnect-yes');
        await choose('reunion', '오랜만에 차 한 잔', '같이 차 마시기', 'reunion-yes');
      }
      if (continuesDating) {
        await choose('reunion-follow-up', '이번 주말에 한 번 더', '다시 약속한다', 'reunion-follow-up-weekend');
        await weekend('reunion-weekend', '같이 걷는다', 'reunion-weekend-walk');
        await choose('relationship', '앞으로도 만날까요', '교제하기', 'relationship-dating');
      } else {
        await choose('reunion-follow-up', '이번 주말에 한 번 더', '가끔 안부', 'reunion-follow-up-occasional');
        assert.equal((await progress()).ids.includes('blind-date-tea-missed'), true);
      }
    }
    totals.push((await progress()).charges);
    await transition(route, 35, 45);

    console.log(route, '45 relationship and housing');
    if (route === 'A') {
      await choose('april', '오랜만에 꺼낸 이야기', '계속 만난다', 'april-yes');
      await choose('housing', '앞으로 지낼 집', '함께 살 집을 알아본다', 'housing-view');
      const beforeQuote = (await progress()).living;
      await choose('housing-follow-up', '집을 알아본 뒤', '견적을 확인한다', 'housing-follow-up-quote', 'A-45-housing');
      assert.deepEqual((await progress()).living, beforeQuote);
    } else if (route !== 'D') {
      if (route === 'C') await choose('april', '오랜만에 꺼낸 이야기', '가끔 안부', 'april-occasional');
      await choose('housing', '앞으로 지낼 집', '지금 집에 계속 산다', 'housing-apart');
    }
    totals.push((await progress()).charges);
    await transition(route, 45, 55);

    console.log(route, '55 retirement');
    if (continuesDating) {
      await choose('retirement', '은퇴를 앞둔 산책', '산책을 제안한다', 'retirement-walk', route + '-55-retirement');
      assert.equal((await progress()).ids.includes('blind-date-retirement-walk-walk'), false);
      await choose('retirement-walk', '같이 동네 한 바퀴', '같이 걷는다', 'retirement-walk-walk');
    } else if (route === 'C') {
      await choose('retirement', '마지막 월급날의 안부', '은퇴 소식을 전한다', 'retirement-message');
    }
    totals.push((await progress()).charges);
    await transition(route, 55, 67);
    const final = await progress();
    for (const id of expected[route]) assert.equal(final.ids.filter(x => x === 'blind-date-' + id).length, 1, id);
    const age29Charges = route === 'A' ? [-18_000, -12_000] : [-18_000];
    const age35Charges = route === 'A' || route === 'C' ? [-12_000] : [];
    assert.deepEqual(totals, [age29Charges, age35Charges, [], []]);
    await complete(route);
    console.log('PASS', route, { chargesBefore67: totals, storyFactsBefore67: final.ids.filter(id => id.startsWith('blind-date-')) });
  }
} catch (error) {
  errorStatus = 1;
  console.error(error);
  if (chrome?.logs.length) console.error(chrome.logs);
} finally {
  chrome?.close();
  await Promise.race([server.close(), sleep(2500)]);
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

async function progress() {
  return chrome.eval('(' + readProgress.toString() + ')()');
}

async function waitFact(suffix) {
  const id = 'blind-date-' + suffix;
  return poll(async () => (await progress()).ids.includes(id), id);
}

async function arrive(step) {
  const state = await progress();
  const window = state.windows.find(item => item.step === step);
  assert.ok(window, 'Missing window ' + step + ' for ' + state.age);
  if (window.from.day > state.clock.day || (window.from.day === state.clock.day && window.from.minute > state.clock.minute)) {
    await jump(window.from.day, window.from.minute + 4);
  }
}

async function choose(step, title, label, fact, capture) {
  await arrive(step);
  await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    if (top === title) return true;
    await dismissIntervening();
    return false;
  }, title);
  if (capture) await chrome.shot(resolve(shots, capture + '.png'));
  await tap(label, options);
  await waitFact(fact);
  console.log('  selected', fact);
}

async function weekend(step, label, fact) {
  await arrive(step);
  await tap('잠자기', '.play-surface', dismissIntervening);
  await tap(label, '.weekend-places');
  await waitFact(fact);
  console.log('  completed', fact);
}

async function transition(route, from, next) {
  const { deadline } = await progress();
  await jump(deadline.day, deadline.minute + 1);
  await poll(() => chrome.eval('!!document.querySelector(".chapter-interlude-copy p")'), from + ' interlude');
  assert.ok(await chrome.eval('!document.querySelector(".chapter-arrival")'), '재생 중에는 도착 나이가 표시되지 않는다.');
  assert.equal((await progress()).phase, 'choice');
  await tap('일시정지', '.chapter-interlude-controls');
  const story = [];
  for (let shot = 0; shot < 3; shot++) {
    story.push(await poll(() => chrome.eval('document.querySelector(".chapter-interlude-copy p")?.textContent'), 'interlude text'));
    await tap('다음 ›', '.chapter-interlude-controls');
  }
  assert.equal(new Set(story).size, 3, '세 컷의 이야기를 확인한다.');
  await poll(() => chrome.eval('document.querySelector(".chapter-arrival h1")?.innerText.startsWith(' + JSON.stringify(next + '세') + ')'),
    from + ' -> ' + next + ' transition');
  assert.ok(await chrome.eval('document.querySelector(".chapter-interlude-morning .clock").textContent.includes("07:00")'));
  const arrived = await progress();
  assert.equal(arrived.phase, 'arrival');
  assert.equal(arrived.clock.minute, 7 * 60);
  if (from === 29 || from === 55) {
    await chrome.shot(resolve(shots, route + '-' + from + '-' + next + '.png'));
  }
  await tap('닫기', '.chapter-arrival');
  await poll(async () => (await progress()).phase === 'playing' &&
    await chrome.eval('!document.querySelector(".chapter-interlude-morning") && !!document.querySelector(".hud .clock")'), next + ' morning');
  console.log('  entered', next);
}

async function chooseWalkAtTea() {
  await arrive('tea');
  await poll(async () => {
    const paidDisabled = await chrome.eval('[...document.querySelectorAll(".blind-date-options button")].find(btn => btn.textContent.includes("같이 차 마시기"))?.disabled');
    if (paidDisabled) return true;
    await dismissIntervening();
    return false;
  }, '29 paid tea disabled');
  await tap('밖에서 걸을까요', options);
  await poll(async () => await chrome.eval('document.querySelector(".scene-event-card h1")?.innerText === "같이 걸을까"'), 'walking confirmation');
  assert.equal((await progress()).ids.includes('blind-date-tea-walk'), false);
  await tap('같이 걷는다', options);
  await waitFact('tea-walk');
  console.log('  completed tea-walk once after the fallback confirmation');
}

async function complete(route) {
  const cases = {
    A: ['같이 가자고 한다', 'together', '다시 펼친 메뉴판', '함께 차 마시기', '문 닫기 전, 함께 메뉴판을 다시 펼쳤다.'],
    B: ['혼자 들르기로 한다', 'alone', '마지막으로 들른 카페', '혼자 차 마시기', '문 닫기 전, 혼자 차를 마시며 첫날을 떠올렸다.'],
    D: ['산책을 제안한다', 'walk', '가게 앞까지 걸을까', '가게 앞까지 걷는다', '문 닫기 전, 함께 가게 앞까지 걸었다.'],
    C: ['안부를 전한다', 'message', null, null, '카페 소식을 전하고 안부를 주고받았다.'],
  };
  const [button, plan, title, action, memory] = cases[route];
  await choose('closing', '문 닫기 전, 그 카페', button, 'closing-' + plan, route === 'A' ? 'A-67-closing' : undefined);
  let state = await progress();
  assert.deepEqual(state.charges, []);
  assert.equal(state.ids.some(id => id.includes('closing-visit-')), false);
  let endingFact = 'closing-message';
  if (title) {
    endingFact = 'closing-visit-' + plan;
    await choose('closing-visit', title, action, endingFact);
    state = await progress();
    assert.deepEqual(state.charges, route === 'D' ? [] : [-12_000]);
  }
  await jump(state.deadline.day, state.deadline.minute + 1);
  await poll(async () => await chrome.eval('document.querySelector(".life-ending-scene")?.dataset.ready === "true"'), 'ending window');
  assert.equal(await chrome.eval('document.querySelector(".life-ending-scene-memory")?.innerText'), memory);
  await chrome.shot(resolve(shots, route + '-ending.png'));
  await tap('일대기 보기', '.life-ending-scene');
  await poll(async () => (await chrome.text()).includes(memory), 'ending memoir');
  await tap('투자 성적 보기', '.life-ending-nav');
  await poll(async () => await chrome.eval('!!document.querySelector(".life-ending-saved")'), 'completed record');
  const saved = await chrome.eval("(async()=> (await (await import('/src/ui/chapterStore.ts')).loadCompletedLives()).find(record => record.runId === " + JSON.stringify(state.runId) + "))()");
  assert.equal(saved.facts.filter(fact => fact.id === 'blind-date-' + endingFact).length, 1);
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
  const target = '(() => { const entry = [...document.querySelectorAll(' + JSON.stringify(selector) +
    ')].find(btn => !btn.disabled && btn.textContent.trim().includes(' + JSON.stringify(text) + '));' +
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

async function dismissIntervening() {
  const point = await chrome.eval('(' + popupClose.toString() + ')()');
  if (point) { await press(point); await sleep(330); }
}

async function jump(day, minute) {
  await chrome.eval('(' + setStoryClock.toString() + ')(' + day + ',' + minute + ')');
}

function popupClose() {
  const labels = [
    '결산 닫기', '복귀 요약 닫기', '지난 소식 그림 닫기', '속보 닫기', '뉴스 닫기',
    '생활 이야기 닫기', '알림 닫기', '새 세상 알림 닫기', '생활 카드 닫기',
  ];
  const story = document.querySelector('.blind-date-options');
  for (const label of labels) {
    for (const btn of document.querySelectorAll('button[aria-label="' + label + '"]')) {
      if (story && btn.closest('.scene-event-card')?.contains(story)) continue;
      const r = btn.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (btn.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  }
  // 소개팅 이외의 생활 카드가 약속 앞에 있으면 확인하거나 마지막 선택을 누른다.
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
}

async function setStoryClock(day, minute) {
  const { progress } = await (await import('/src/ui/chapterStore.ts')).loadChapter();
  const { TIME } = await import('/src/data/time.ts');
  const { game, real, speed } = progress.play.clock;
  const delta = (day - game.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + minute - game.minute;
  window.__storyOffset = real + delta * TIME.realMsPerGameMinuteAt1x / speed - window.__storyRealNow();
}

async function readProgress() {
  const [{ loadChapter }, { Calendar }, { HOLIDAYS }, { chapterDeadline }, { blindDateWindows },
    { livingCosts, sceneVariants }] = await Promise.all([
    import('/src/ui/chapterStore.ts'), import('/src/engine/calendar.ts'), import('/src/data/holidays.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/blindDateWindows.ts'), import('/src/engine/player.ts'),
  ]);
  const { progress } = await loadChapter();
  const calendar = new Calendar(progress.market.startDate, HOLIDAYS);
  const deadline = chapterDeadline(calendar, progress.account.startDay);
  const ids = progress.facts.map(f => f.id);
  return { age: progress.age, phase: progress.phase, ids, deadline, clock: progress.play.clock.game,
    runId: progress.runId, charges: progress.account.ledger.filter(e => e.card === 'blind-date').map(e => e.amount),
    living: { cash: progress.account.cash, ...livingCosts(progress.account), ...sceneVariants(progress.account) },
    windows: blindDateWindows(progress.age, progress.account.startDay, deadline, ids, calendar) };
}

async function seed(route) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'),
  ]);
  const market = lifeMarkets[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('소개팅연속검수', market.entryDate, world);
  if (route === 'D') {
    // 실제 2.0 생활 카드와 일일 지출을 시작 잔액에 반영해 첫 차 약속 때 8,000원이 남게 한다.
    const { startDay } = game.account;
    const cutoff = chapterDeadline(world.calendar, startDay);
    game.account.lifeEventAge = 29;
    game.account.lifeEventDays = cutoff.day - startDay + 1;
    const teaTime = { day: game.account.startDay + 7, minute: 18 * 60 };
    const forecast = structuredClone(game.account);
    sync(forecast, world, teaTime);
    const initial = game.account.cash - forecast.cash + 18_000 + 8_000;
    game.account.cash = game.account.base = initial;
  }
  const start = createChapterProgress('story-ui-29-55-' + route, { market, age: 29, target: 0 }, game.account);
  const at = { day: game.account.startDay + 1, minute: 12 * 60 + 34 };
  sync(game.account, world, at);
  game.clock = { game: at, real: Date.now(), speed: 1 };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(slot)) throw Error('Invalid new account fixture');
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
