// node tests/blind-date-life-play.mjs [A|B|C|D|AC|ABCD]
// STORY_BUILD=out/chapters를 지정하면 일반 2.0 정적 빌드에서 같은 경로를 검사한다.
// STORY_RECOVERY=1은 새 게임부터 재기 시장으로 한 생애를 재주행한다. 기본 빌드는 out/chapters다.
// 기존 저장과 분리된 Chrome 프로필에서 단계별 65초 안에 검사한다.
// STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고, 성공하거나 오류가 나면 둘 다 닫는다.
// STORY_WIDTH=320이면 320×568에서 검사하고, 기본은 390×844다.
// STORY_PREVIOUS_SERIES=1이면 67세 7월 8일 임시 휴장이 있는 이전 연재 시장을 사용한다.
// STORY_CALENDAR_AUDIT=1이면 D에서 휴장과 이웃 약속을 함께 검사한다.
// A는 다섯 나이의 옷장과 로비를 검증한다. STORY_WARDROBE_SHOTS에 캡처 경로를 지정할 수 있다.
// STORY_WARDROBE_SHOP=1은 A에서 상점 구매·장부·다음 나이의 재착용·새 판 초기화를 함께 검증한다.
// 29세 시작 저장, A의 보유 주식 한 주, D의 시작 현금, 이벤트 사이 시계를 검수용으로 설정한다.
// 실제 UI에서 이야기를 선택하고 전환의 컷·기상 알람·결산·재접속, 지출, 엔딩과 일대기를 확인한다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkCompletedLook, checkNewCharacterAfterEnding, checkPlayingAge } from './lib/character-aging.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { checkShopDuringAge } from './lib/wardrobe-shop.mjs';
import { openMonthSummary } from './lib/month-summary.mjs';
import { checkRecoveryArrival, playRecoveryLifetime } from './lib/recovery-lifetime.mjs';

const requestedRoutes = process.argv[2] ?? 'ABCD';
assert.ok(process.argv.length <= 3 && /^[ABCD]+$/.test(requestedRoutes), '검수 경로는 A, B, C, D 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const recovery = process.env.STORY_RECOVERY === '1';
const previousSeries = process.env.STORY_PREVIOUS_SERIES === '1';
const calendarAudit = previousSeries || process.env.STORY_CALENDAR_AUDIT === '1';
const shotSeries = previousSeries ? 'previous-series' : calendarAudit ? 'calendar-audit' : '.';
const shots = recovery ? resolve('out/life-recovery/integrated/lifetime', String(width))
  : resolve('out/blind-date-life-ui', shotSeries, width === 320 ? '320' : '.');
const wardrobeShots = process.env.STORY_WARDROBE_SHOTS && resolve(process.env.STORY_WARDROBE_SHOTS, String(width));
const wardrobeShop = process.env.STORY_WARDROBE_SHOP === '1';
const options = '.blind-date-options';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
const morning = '.chapter-interlude-morning';
const expected = {
  A: ['weekend-yes', 'tea-yes', 'weekend-walk-walk', 'connection-occasional', 'reunion-yes',
    'reunion-weekend-walk', 'relationship-dating', 'april-yes', 'housing-view', 'housing-follow-up-quote', 'retirement-walk-walk'],
  B: ['weekend-yes', 'contact-no', 'housing-apart'],
  D: ['weekend-yes', 'tea-walk', 'continue-occasional', 'reconnect-walk', 'reunion-walk', 'reunion-weekend-walk', 'relationship-dating', 'april-missed', 'retirement-walk-walk'],
  C: ['weekend-yes', 'tea-missed', 'reunion-yes', 'reunion-follow-up-occasional',
    'april-occasional', 'housing-apart', 'retirement-message'],
};
await mkdir(shots, { recursive: true });
const buildPath = process.env.STORY_BUILD ?? (recovery ? 'out/chapters' : undefined);
const build = buildPath && resolve(buildPath);
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  if (build) await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-story-cache'),
    server: { ...address, middlewareMode: Boolean(build), hmr: false, watch: null, ...(build && { ws: false }) },
    plugins: [{ name: 'blank-story-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>Fixture</title>');
      });
    } }],
  });
  if (build) {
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
  } else {
    await source.listen();
  }
  const url = (built ?? source).resolvedUrls.local[0];
  const browserPort = await openPort(requestedPort);
  console.log(build ? 'Static preview' : 'Vite', url, 'Chrome port', browserPort, `${width}×${height}`);
  chrome = await launch({ width, height, port: browserPort });
  await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${installClock.toString()})()` });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${observeAlarm.toString()})()` });
  if (recovery) {
    await playRecoveryLifetime({ chrome, url, shots, progress, poll, press, tap, jump, transition,
      chooseStory, dismissIntervening, checkEndingPanel });
  }
  const routes = recovery ? [] : ['A', 'B', 'C', 'D'].filter(key => requestedRoutes.includes(key));
  for (const route of routes) {
    const continuesDating = route === 'A' || route === 'D';
    const totals = [];
    await chrome.goto(url + 'fixture', 100);
    await chrome.eval('window.setStoryOffset(0)');
    await chrome.eval(`(${seed.toString()})(${JSON.stringify(route)}, ${previousSeries})`);
    await chrome.goto(url, 500);
    await tap('이어하기', '.lobby');
    console.log(route, '29 offer');
    await choose('offer', '동기가 소개팅을 제안했다', '나간다', 'offer-yes');
    assert.deepEqual((await progress()).charges, []);
    await weekend('weekend', '소개팅 나가기', 'weekend-yes');
    assert.deepEqual((await progress()).charges, [-18_000]);
    await choose('contact', '잘 들어갔냐는 연락이 왔다', route === 'B' ? '인사하고 마친다' : '다시 만난다', route === 'B' ? 'contact-no' : 'contact-yes');
    const teaDay = (await progress()).windows.find(window => window.step === 'tea')?.from.day;
    if (route === 'A') {
      await choose('tea', '같이 차 마시기', '같이 차 마시기', 'tea-yes');
      await checkTeaSettlement(route, teaDay, '같이 차를 마셨어요', '차 12,000원 지출 · 1시간');
      await choose('continue', '다음 주말, 같이 걸을까', '다시 약속한다', 'continue-weekend');
      await weekend('weekend-walk', '같이 걷는다', 'weekend-walk-walk');
      await choose('connection', '가끔 안부를 묻기로', '가끔 안부', 'connection-occasional');
    } else if (route === 'D') {
      await chooseWalkAtTea();
      await choose('continue', '다음 주말, 같이 걸을까', '가끔 안부', 'continue-occasional');
    } else if (route === 'C') {
      await checkTeaSettlement(route, teaDay, '약속 시간 안에 만나지 못했어요', '지출 없음');
    }
    if (route === 'A' || route === 'C') await checkRentHistory(route);
    if (route === 'A') await chooseStory('career-month-end', '월말 표의 마지막 줄', '순서를 적어 공유한다', 'career-month-end-documented');
    if (route === 'A') await checkPlayingAge(agingChecks(), 29, (await progress()).wardrobe);
    totals.push((await progress()).charges);
    await transition(route, 29, 35);
    if (route === 'C') await waitFact('tea-missed');

    console.log(route, '35 reunion');
    if (route !== 'B') {
      if (route === 'D') {
        await choose('reconnect', '오랜만에 안부가 왔다', '밖에서 걸을까요', 'reconnect-walk');
        await choose('reunion', '같이 동네 한 바퀴', '같이 걷는다', 'reunion-walk');
      } else {
        const earlier = route === 'A' ? '29세에 이 사람과 다시 차를 마셨다.' : '29세에 다시 만나기로 했지만 약속 시간이 지나 그날 만나지 못했다.';
        await chooseStory('reconnect', '오랜만에 안부가 왔다', '시간을 낸다', 'blind-date-reconnect-yes', route + '-35-reconnect', earlier);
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
    if (route === 'A') await chooseStory('career-coworker', '후배와 월말 표', '함께 검산한다', 'career-coworker-checked');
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
    if (route === 'A') await chooseStory('family-hospital-visit', '병원에 가는 날', '역할을 나눈다', 'family-hospital-visit:share');
    totals.push((await progress()).charges);
    await transition(route, 45, 55);

    console.log(route, '55 retirement');
    if (route === 'A') await chooseStory('career-offer', '마지막 날의 인계', '17시에 인계하기로 한다', 'career-handover-accepted');
    if (route === 'D' && calendarAudit) {
      await chooseStory('neighbor-introduction', '이웃의 초대', '연락처를 받는다', 'neighbor-introduction:exchange');
    }
    if (continuesDating) {
      await choose('retirement', '은퇴를 앞둔 산책', '산책을 제안한다', 'retirement-walk', route + '-55-retirement');
      assert.equal((await progress()).ids.includes('blind-date-retirement-walk-walk'), false);
      await choose('retirement-walk', '같이 동네 한 바퀴', '같이 걷는다', 'retirement-walk-walk');
    } else if (route === 'C') {
      await choose('retirement', '마지막 월급날의 안부', '은퇴 소식을 전한다', 'retirement-message');
    }
    if (route === 'A') await chooseStory('career-handover', '마지막으로 넘기는 월말 표', '직접 보여 준다', 'career-handover-demonstrate');
    if (route === 'C') await chooseStory('household-last-pay', '마지막 월급', '지출 계획을 적는다', 'household-last-pay:plan');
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
  if (recovery) await chrome?.shot(resolve(shots, 'failure.png')).catch(() => {});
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

function agingChecks() {
  const checks = { chrome, tap, poll, progress, reload, dismissIntervening,
    shot: name => wardrobeShots && chrome.shot(resolve(wardrobeShots, `${name}.png`)) };
  return { ...checks, checkShop: wardrobeShop ? (age, look) => checkShopDuringAge(checks, age, look) : undefined };
}

async function progress(dates = []) {
  return chrome.eval(`(${readProgress.toString()})(${JSON.stringify(dates)})`);
}

async function waitFact(suffix) {
  return waitStoredFact('blind-date-' + suffix);
}

async function waitStoredFact(id) {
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
  await chooseStory(step, title, label, 'blind-date-' + fact, capture);
}

async function chooseStory(step, title, label, id, capture, text) {
  await arrive(step);
  await chooseVisibleStory(title, label, id, capture, text);
}

async function chooseVisibleStory(title, label, id, capture, text) {
  await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    if (top === title) return true;
    await dismissIntervening(Boolean(top));
    return false;
  }, title);
  await checkStoryCard(title);
  if (text) assert.ok((await chrome.eval('document.querySelector(".scene-event-card[role=dialog] .txt")?.innerText')).includes(text));
  if (capture) await chrome.shot(resolve(shots, capture + '.png'));
  await tap(label, options);
  await waitStoredFact(id);
  console.log('  selected', id);
}

async function checkTeaSettlement(route, day, result, details) {
  assert.ok(Number.isInteger(day));
  await jump(day, 20 * 60 + 5);
  const body = await poll(async () => {
    const text = await chrome.eval('document.querySelector(".event-layer.settle:not([inert]) .life-continuity")?.innerText');
    if (text) return text;
    await dismissIntervening(true);
  }, '차 약속 결산');
  assert.ok(body.includes(result), body);
  assert.ok(body.includes(details), body);
  assert.ok(body.includes('2월 2일(월) · 월세 650,000원 예정'), body);
  await checkLayout(chrome, '차 약속 결산', {
    root: '.settle-modal', targets: ['.life-continuity-result', '.life-continuity-rent'],
    touch: ['.ui-header button', '.settle-btns button'], scroll: ['.console-dialog-content'],
  });
  await chrome.eval('document.querySelector(".life-continuity").scrollIntoView({ block: "nearest" })');
  await chrome.shot(resolve(shots, route + '-29-tea-settle.png'));
  await tap('결산 닫기', '.settle-modal');
  const state = await progress();
  assert.equal(state.ids.includes('blind-date-tea-missed'), false);
  assert.deepEqual(state.charges, route === 'A' ? [-18_000, -12_000] : [-18_000]);
}

async function checkRentHistory(route) {
  const day = await chrome.eval(`(async () => {
    const { progress } = await (await import('/src/ui/chapterStore.ts')).loadChapter();
    const { chapterMarketCalendar } = await import('/src/engine/chapterMarket.ts');
    return chapterMarketCalendar(progress.market).indexOf('2026-02-02');
  })()`);
  await jump(day, 7 * 60 + 5);
  await poll(() => chrome.eval('document.querySelector(".hud .clock > .sub")?.textContent === "2월 2일 월"'), '2월 2일 월세 날짜');
  await tap('메뉴', '.hud', () => dismissIntervening(true));
  await tap('자산', '.chapter-more-tabs');
  await openMonthSummary(chrome, poll);
  const detail = await poll(() => chrome.eval('document.querySelector(".nb-previous-choice")?.innerText'), '월세 전 생활 기록');
  assert.ok(detail.includes('1월 21일(수) · 소개팅 이야기'), detail);
  assert.ok(detail.includes(route === 'A' ? '찻값 12,000원 지출' : '지출 없음'), detail);
  const rent = await chrome.eval('document.querySelector(".nb-previous-choice").previousElementSibling.innerText');
  assert.ok(rent.includes('월세') && rent.includes('650,000원') && rent.includes('2월 2일(월) · 납부'), rent);
  await checkLayout(chrome, '2월 월세와 지난 생활 기록', {
    root: '.chapter-more', targets: ['.nb-previous-choice'], touch: ['.chapter-more-header button'], scroll: ['.nb-page'],
  });
  await chrome.eval('document.querySelector(".nb-previous-choice").scrollIntoView({ block: "nearest" })');
  await chrome.shot(resolve(shots, route + '-29-rent-history.png'));
  await tap('메뉴 닫기', '.chapter-more-header');
}

async function checkStoryCard(title) {
  await checkLayout(chrome, `생활 카드 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', '.blind-date-options'],
    touch: ['.ui-header button', '.blind-date-options button'],
    scroll: ['.scene-event-content'],
  });
}

async function weekend(step, label, fact) {
  await arrive(step);
  await tap('잠자기', '.play-surface', () => dismissIntervening(true));
  await poll(() => chrome.eval('!!document.querySelector(".weekend-place-modal")'), '주말 장소 선택');
  await checkLayout(chrome, '주말 장소 선택', {
    root: '.weekend-place-modal',
    targets: ['.weekend-places button'],
    touch: ['.weekend-place-actions button'],
    scroll: ['.weekend-places'],
  });
  await tap(label, '.weekend-places');
  await waitFact(fact);
  console.log('  completed', fact);
}

async function transition(route, from, next) {
  const before = await progress();
  const { deadline } = before;
  const financialCheck = route === 'A' && from === 29;
  if (financialCheck) {
    assert.equal(before.holdings['mirae-chips']?.qty, 1);
    assert.deepEqual(before.charges, [-18_000, -12_000]);
    await jump(deadline.day, deadline.minute - 1, true);
    await poll(() => chrome.eval('document.querySelector(".hud .clock .crow .t14")?.textContent === "19:59"'), '마지막 거래일 19:59');
    assert.equal((await progress()).phase, 'playing');
  }
  let previousAlarmNotes = (await alarmNotes()).length;
  await jump(deadline.day, deadline.minute + 1);
  const first = await poll(() => chrome.eval(caption), from + ' 첫 컷');
  assert.ok(await chrome.eval(`!document.querySelector('${morning}, .chapter-arrival')`));
  assert.equal((await alarmNotes()).length, previousAlarmNotes, '첫 컷에서는 알람이 울리지 않는다.');
  const settled = await progress();
  assert.equal(settled.phase, 'choice');
  assert.equal(settled.age, from);
  if (financialCheck) {
    assert.deepEqual(settled.holdings, {});
    assert.deepEqual(settled.settlement.quote.at, deadline);
    const sales = settled.settlement.quote.sales;
    assert.equal(sales.length, 1);
    assert.equal(sales[0].stock, 'mirae-chips');
    assert.equal(sales[0].qty, 1);
  }

  await tap('일시정지', controls);
  await waitStill(from, 1);
  await checkLayout(chrome, `${from}세에서 ${next}세로 넘어가는 회고`, {
    root: '.chapter-interlude',
    targets: ['.chapter-interlude-copy', controls],
    touch: [`${controls} button`],
  });
  if (financialCheck) await chrome.shot(resolve(shots, `A-${from}-${next}-cut1.png`));
  const second = await nextCaption(first, from + ' 두 번째 컷');
  await waitStill(from, 2);
  if (route === 'A' && from === 45) await chrome.shot(resolve(shots, `A-${from}-${next}-cut2.png`));
  if (financialCheck) {
    await reload();
    assert.equal(await poll(() => chrome.eval(caption), '회고 새로고침 후 첫 컷'), first);
    assert.equal((await alarmNotes()).length, 0, '회고 첫 컷에서 복원할 때 알람이 울리지 않는다.');
    previousAlarmNotes = 0;
    assert.deepEqual(await progress(), settled, '회고 재접속은 확정한 결산을 다시 저장하지 않는다.');
    await tap('일시정지', controls);
    assert.equal(await nextCaption(first, '회고 재접속 후 두 번째 컷'), second);
  }
  assert.ok(await chrome.eval(`!document.querySelector('${morning}, .chapter-arrival')`));
  assert.equal((await alarmNotes()).length, previousAlarmNotes, '두 번째 컷에서는 알람이 울리지 않는다.');
  const third = await nextCaption(second, next + ' 새 아침 컷');
  assert.equal(new Set([first, second, third]).size, 3, '세 컷의 이야기를 확인한다.');
  assertTransitionCopy(route, from, [first, second, third]);
  const arrived = await progress();
  assert.equal(arrived.phase, 'arrival');
  assert.equal(arrived.age, next);
  if (recovery) assert.equal(arrived.runId, before.runId);
  assert.equal(arrived.clock.minute, 7 * 60);
  assert.equal(arrived.revision, settled.revision + 1);
  assert.equal(arrived.history.length, settled.history.length + 1);
  assert.deepEqual(arrived.history.at(-1).quote, settled.settlement.quote);
  assert.deepEqual(arrived.ids, settled.ids);
  assert.deepEqual(arrived.wardrobe, settled.wardrobe);
  assert.deepEqual(arrived.ownedWardrobe, settled.ownedWardrobe);
  assert.equal(arrived.living.cash, settled.settlement.quote.cashAfter);
  assert.deepEqual(arrived.livingDebits, []);
  assert.ok(await chrome.eval('!document.querySelector(".chapter-arrival")'));
  assert.deepEqual(await chrome.eval(`(() => {
    const clock = document.querySelector('${morning} .clock');
    return { time: clock?.querySelector('strong')?.textContent, date: clock?.querySelector('time')?.dateTime,
      age: clock?.textContent.includes('${next}세') };
  })()`), { time: '07:00', date: arrived.entryDate, age: true });
  await waitMorningRoom(next);
  await checkLayout(chrome, `${next}세의 07:00 아침`, {
    root: morning,
    targets: ['.clock', '.chapter-interlude-copy', controls],
    touch: [`${controls} button`],
  });
  const arrivalAlarm = (await alarmNotes()).slice(previousAlarmNotes);
  assert.equal(arrivalAlarm.length, 4, '세 번째 컷에서 기상 알람 한 번이 네 음을 낸다.');
  assert.ok(arrivalAlarm.every(note => note.morning), '알람을 예약할 때 07:00 컷을 표시한다.');
  previousAlarmNotes += arrivalAlarm.length;
  if (route === 'A' || route === 'C') await chrome.shot(resolve(shots, `${route}-${from}-${next}-cut3.png`));

  await tap('다음 ›', controls);
  await waitSummary(next);
  await checkLayout(chrome, `${next}세 지난 장 결산`, {
    root: '.chapter-arrival',
    targets: ['h1', '.chapter-settlement'],
    touch: ['button'],
  });
  assert.equal((await alarmNotes()).length, previousAlarmNotes, '결산이 열려도 알람이 다시 울리지 않는다.');
  await assertSummary(arrived);
  if (recovery && next === 67) await checkRecoveryArrival({ chrome, shots, arrived });
  if (financialCheck || (route === 'C' && from === 55)) {
    await reload();
    await waitSummary(next);
    assert.ok(await chrome.eval(`!(${caption})`), '도착 저장을 다시 열면 결산부터 시작한다.');
    assert.equal((await alarmNotes()).length, 0, '결산에서 복원할 때 알람이 울리지 않는다.');
    previousAlarmNotes = 0;
    await assertSummary(arrived);
  }
  if (recovery || from === 29 || from === 55) {
    await waitMorningRoom(next);
    await chrome.shot(resolve(shots, route + '-' + from + '-' + next + '.png'));
  }
  await tap('닫기', '.chapter-arrival');
  const started = await poll(async () => {
    const current = await progress();
    return current.phase === 'playing' && await chrome.eval(`!document.querySelector('${morning}') && !!document.querySelector('.hud .clock')`) && current;
  }, next + ' morning');
  assert.equal((await alarmNotes()).length, previousAlarmNotes, '결산을 닫아도 알람이 다시 울리지 않는다.');
  assert.equal(started.age, next);
  assert.equal(started.clock.minute, 7 * 60);
  assert.deepEqual(started.history, arrived.history);
  assert.deepEqual(started.ids, arrived.ids);
  assert.deepEqual(started.wardrobe, arrived.wardrobe);
  assert.deepEqual(started.ownedWardrobe, arrived.ownedWardrobe);
  if (financialCheck) {
    assert.deepEqual(started.livingDebits, [-25_000]);
    assert.equal(started.living.cash, arrived.living.cash - 25_000);
    assert.deepEqual(started.holdings, {});
  }
  console.log('  entered', next, [first, second, third]);
  if (route === 'A') await checkPlayingAge(agingChecks(), next, started.wardrobe);
}

function assertTransitionCopy(route, age, story) {
  const expected = {
    A: {
      29: ['주말에 함께 걷고 나서 가끔 서로의 안부를 묻기로 했다.', '회사에서 월말 검산 순서를 정리해 팀에 공유했다.'],
      35: ['소개로 만났던 사람과 다시 만났다. 주말에 함께 걷고 우리는 연인이 됐다.', '회사에서는 후배와 월말 표를 한 줄씩 검산했다.'],
      45: ['함께 살 집의 보증금과 월세 견적을 확인했다.', '가족과 통화해 병원에 함께 갈 사람을 정했다.'],
      55: ['은퇴를 앞두고 오랫동안 만난 사람과 평일 오전에 동네를 걸었다.', '마지막 날, 옆자리에 앉은 담당자가 검산을 해 봤다.'],
    },
    C: {
      29: ['첫 만남 뒤 다시 보기로 했지만 약속한 날 만나지 못했다.', '그해에도 아침 전철은 늘 붐볐다.'],
      35: ['오랜만에 다시 만난 사람과 가끔 서로의 안부를 묻기로 했다.', '일하는 날과 집으로 돌아오는 저녁이 이어졌다.'],
      45: ['앞으로는 가끔 서로의 안부를 묻기로 했다.', '지금 살고 있는 집의 계약을 갱신했다.'],
      55: ['마지막 월급을 확인하고 은퇴 뒤의 지출 계획을 적었다.', '은퇴 소식을 전한 뒤 짧게 안부를 주고받았다.'],
    },
    D: {
      29: ['차 대신 함께 동네를 걸었다. 그 뒤로 가끔 안부를 묻기로 했다.'],
    },
    recovery: {
      29: ['회사에서 월말 검산 순서를 정리해 팀에 공유했다.'],
      35: ['회사에서는 후배와 월말 표를 한 줄씩 검산했다.'],
      45: ['가족과 통화해 병원에 함께 갈 사람을 정했다.'],
    },
  }[route]?.[age] ?? [];
  assert.deepEqual(story.slice(0, expected.length), expected, `${route} ${age}세 실제 선택 회고`);
  const morningCopy = {
    29: '몇 해가 지나 서른다섯의 아침을 맞았다.',
    35: '시간이 흘러 마흔다섯의 아침이 왔다.',
    45: '몇 해가 더 지나 쉰다섯의 아침을 맞았다.',
    55: route === 'recovery' ? '이어받은 잔액으로 다시 생활비를 계산한다.' : '예순일곱의 아침이다. 이제 평일 아침이 내 시간이다.',
  };
  assert.equal(story[2], morningCopy[age]);
}

async function waitStill(age, shot) {
  await poll(() => chrome.eval(
    'document.querySelector(".chapter-interlude-pictures img[data-kind=still][data-ready=true]")?.naturalWidth > 0'),
  `${age}세 ${shot}번 컷 정지 그림`);
  assert.ok(await chrome.eval('!document.querySelector(".chapter-interlude-pictures img[data-kind=motion]")'));
}

async function waitMorningRoom(age) {
  await poll(() => chrome.eval(`(() => {
    const canvas = document.querySelector('${morning} canvas[role=img]');
    if (!canvas) return false;
    const row = canvas.getContext('2d').getImageData(0, Math.floor(canvas.height / 3), canvas.width, 1).data;
    return row[3] > 0 && row.some((value, index) => value !== row[index % 4]);
  })()`), age + '세 아침 방 그림');
}

async function nextCaption(previous, description) {
  await tap('다음 ›', controls);
  return poll(async () => {
    const next = await chrome.eval(caption);
    return next !== previous && next;
  }, description);
}

async function waitSummary(age) {
  return poll(() => chrome.eval(`document.querySelector('.chapter-arrival h1')?.innerText === '${age}세의 아침'`), age + ' 결산');
}

async function reload() {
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
}

async function assertSummary(arrived) {
  const { quote, startCash, realized } = arrived.history.at(-1);
  const investment = Math.round(realized ?? quote.realized);
  const ko = amount => amount.toLocaleString('ko-KR');
  const signed = amount => (amount > 0 ? '+' : amount < 0 ? '-' : '') + ko(Math.abs(amount)) + '원';
  assert.deepEqual(await chrome.eval(`(() => {
    const summary = document.querySelector('.chapter-arrival');
    return { time: document.querySelector('${morning} .clock strong')?.textContent,
      date: summary.querySelector('time')?.dateTime,
      totals: [...summary.querySelectorAll('.chapter-settlement dd')].map(el => el.textContent) };
  })()`), {
    time: '07:00', date: arrived.entryDate,
    totals: [signed(investment), signed(quote.cashAfter - startCash - investment), ko(arrived.living.cash) + '원'],
  });
  assert.deepEqual(await progress(), arrived, '결산을 보는 동안 장부와 저장 단계가 그대로다.');
}

async function chooseWalkAtTea() {
  await arrive('tea');
  await poll(async () => {
    const paidDisabled = await chrome.eval('[...document.querySelectorAll(".blind-date-options button")].find(btn => btn.textContent.includes("같이 차 마시기"))?.disabled');
    if (paidDisabled) return true;
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    await dismissIntervening(Boolean(top && top !== '같이 차 마시기'));
    return false;
  }, '29 paid tea disabled');
  await checkStoryCard('비용이 부족한 차 약속');
  await tap('밖에서 걸을까요', options);
  await poll(async () => await chrome.eval('document.querySelector(".scene-event-card h1")?.innerText === "같이 걸을까"'), 'walking confirmation');
  await checkStoryCard('산책 제안 확인');
  await tap('이전', options);
  await poll(async () => await chrome.eval('document.querySelector(".scene-event-card h1")?.innerText === "같이 차 마시기"'), '산책 제안 이전으로');
  assert.equal((await progress()).ids.includes('blind-date-tea-walk'), false, '이전으로 돌아가도 산책 선택을 확정하지 않음');
  await tap('밖에서 걸을까요', options);
  await poll(async () => await chrome.eval('document.querySelector(".scene-event-card h1")?.innerText === "같이 걸을까"'), '산책 제안 다시 열기');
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
  const checkCalendar = route === 'D' && calendarAudit;
  if (checkCalendar) await checkMarketClosure();
  await choose('closing', '문 닫기 전, 그 카페', button, 'closing-' + plan, route === 'A' ? 'A-67-closing' : undefined);
  if (checkCalendar) {
    await chooseStory('neighbor-contact', '이웃의 연락', '만날 일정을 잡는다', 'neighbor-contact:schedule');
    await checkAppointment('이웃과 만나기', ['2064-11-25', '2064-11-25T16:30'], 'D-67-neighbor-schedule');
  }
  let state = await progress();
  assert.deepEqual(state.charges, []);
  assert.equal(state.ids.some(id => id.includes('closing-visit-')), false);
  let endingFact = 'closing-message';
  if (title) {
    endingFact = 'closing-visit-' + plan;
    const visit = state.windows.find(window => window.step === 'closing-visit');
    assert.ok(visit, '예약을 확정하면 방문 가능 시간이 생긴다.');
    const visitMinute = visit.from.minute + 4;
    if (route === 'D') {
      await checkAppointment(action, ['2064-11-17', '2064-11-17T18:00'], 'D-67-closing-schedule');
      await jump(visit.from.day, visitMinute, true);
      await poll(() => chrome.eval(`
        document.querySelector('.hud .clock > .sub')?.textContent === '11월 17일 월' &&
        document.querySelector('.hud .clock .crow .t14')?.textContent === '18:04'
      `), '폐점 산책을 시작한 실제 날짜와 시각');
      await chooseVisibleStory(title, action, 'blind-date-' + endingFact, 'D-67-closing-visit');
    } else {
      await choose('closing-visit', title, action, endingFact);
    }
    state = await progress();
    assert.deepEqual(state.charges, route === 'D' ? [] : [-12_000]);
    if (route === 'D') {
      assert.equal(state.clock.day, visit.from.day);
      assert.equal(Math.floor(state.clock.minute), visitMinute + 60, '무료 산책에 한 시간이 지난다.');
      assert.deepEqual(state.closingFacts, [
        { id: 'blind-date-closing-walk', kind: 'choice', date: '2064-11-03' },
        { id: 'blind-date-closing-visit-walk', kind: 'activity', date: '2064-11-17' },
      ]);
      assert.equal(state.windows.some(window => window.step === 'closing-visit'), false, '방문을 마치면 같은 약속을 다시 진행할 수 없다.');
    }
  }
  const meetingFact = previousSeries ? 'neighbor-meeting:missed' : 'neighbor-meeting:meet';
  if (checkCalendar) {
    if (previousSeries) {
      const meeting = state.windows.find(window => window.step === 'neighbor-meeting');
      assert.ok(meeting, '예약을 확정하면 이웃 약속이 열린다.');
      await jump(meeting.until.day, meeting.until.minute + 1);
      await waitStoredFact(meetingFact);
    } else {
      await chooseStory('neighbor-meeting', '이웃과 만나기', '이웃을 만나러 간다', meetingFact, 'D-67-neighbor-visit');
    }
    await chooseStory('household-final-week', '마지막 주문 전', '오늘은 그대로 둔다', 'household-final-week:keep');
    state = await progress();
  }
  assert.equal(state.deadlineDate, '2065-01-13');
  await jump(state.deadline.day, state.deadline.minute + 1);
  assert.equal(await chrome.eval('Number.isSafeInteger(Date.now())'), true, '완주 날짜의 현실 시각은 정수 밀리초여야 한다.');
  await poll(async () => await chrome.eval('document.querySelector(".life-ending-scene")?.dataset.ready === "true"'), 'ending window');
  const { settlement } = await progress();
  assert.equal(settlement.date, '2065-01-13');
  assert.deepEqual(settlement.quote.at, { day: state.deadline.day, minute: 20 * 60 });
  assert.equal(await chrome.eval('document.querySelector(".life-ending-scene-memory")?.innerText'), memory);
  await checkLayout(chrome, '엔딩 장면', {
    root: '.life-ending-scene',
    targets: ['.life-ending-scene-line'],
    touch: ['.life-ending-skip'],
  });
  await chrome.shot(resolve(shots, route + '-ending.png'));
  await tap('일대기 보기', '.life-ending-scene');
  await poll(async () => (await chrome.text()).includes(memory), 'ending memoir');
  await checkEndingPanel('일대기');
  if (route === 'D') {
    const visitDate = await chrome.eval(`(() => {
      const entry = [...document.querySelectorAll('.life-ending-chapter li')]
        .find(row => row.querySelector('p')?.textContent === ${JSON.stringify(memory)});
      entry?.scrollIntoView({ block: 'center' });
      return entry?.querySelector('time')?.dateTime;
    })()`);
    assert.equal(visitDate, '2064-11-17');
    await chrome.shot(resolve(shots, 'D-memoir.png'));
  }
  if (checkCalendar) {
    const neighborMemory = previousSeries ? '공원에서 이웃과 만나기로 했지만 약속 시간에 가지 못했다.'
      : '약속한 날 공원에서 이웃을 만나 이야기를 나눴다.';
    const neighborDate = await chrome.eval(`(() => {
      const entry = [...document.querySelectorAll('.life-ending-chapter li')]
        .find(row => row.querySelector('p')?.textContent === ${JSON.stringify(neighborMemory)});
      entry?.scrollIntoView({ block: 'center' });
      return entry?.querySelector('time')?.dateTime;
    })()`);
    assert.equal(neighborDate, '2064-11-25');
    await chrome.shot(resolve(shots, 'D-neighbor-memoir.png'));
  }
  await tap('주식 성적 보기', '.life-ending-nav');
  const saved = await poll(() => chrome.eval("(async()=> (await (await import('/src/ui/chapterStore.ts')).loadCompletedLives()).find(record => record.runId === " + JSON.stringify(state.runId) + "))()"), 'completed record');
  await poll(() => chrome.eval('document.querySelector(".life-ending-action")?.dataset.endingCard !== "busy"'), 'ending card');
  await checkEndingPanel('주식 성적', true);
  assert.equal(await chrome.eval('!!document.querySelector(".life-ending-saved")'), false, '완주 기록 저장 안내 문장이 없다');
  assert.equal(await chrome.eval(`[...document.querySelectorAll('.life-ending button')].some(button => button.textContent.includes('랭킹'))`), false, '엔딩에 랭킹 보기 버튼이 없다');
  assert.ok(Number.isSafeInteger(saved?.completedAt), '정수 밀리초의 완주 날짜가 실제 보관함에 남는다.');
  assert.equal(saved.facts.filter(fact => fact.id === 'blind-date-' + endingFact).length, 1);
  assert.equal(saved.chapters.at(-1).date, '2065-01-13');
  if (checkCalendar) {
    const dates = saved.facts.filter(({ id }) => ['neighbor-meeting:meet', 'neighbor-meeting:missed', 'household-final-week:keep', 'household-final-settlement'].includes(id))
      .map(({ id, date }) => [id, date]);
    assert.deepEqual(dates, [
      [meetingFact, '2064-11-25'],
      ['household-final-week:keep', '2065-01-07'],
      ['household-final-settlement', '2065-01-13'],
    ]);
    console.log('  67세 일대기와 마지막 정산', dates);
  }
  await tap('완료', '.life-ending-nav');
  if (route === 'A') await checkCompletedLook(agingChecks(), state.wardrobe);
  await poll(() => chrome.eval('!!document.querySelector(".lobby-start")'), '완주 뒤 로비');
  assert.deepEqual(await chrome.eval(`[...document.querySelectorAll('.lobby-actions button')].map(button => button.textContent.trim())`), ['게임 시작'], '완주 기록이 있어도 로비는 게임 시작만 보인다');
  if (route === 'A') {
    await checkNewCharacterAfterEnding(agingChecks());
    if (wardrobeShop) assert.deepEqual((await progress()).ownedWardrobe, [], '새 판은 기본 옷으로 시작');
  }
}

async function checkAppointment(title, dates, capture) {
  await tap('메뉴', '.hud', () => dismissIntervening(true));
  await tap('일정', '.chapter-more-tabs');
  const scheduled = await poll(() => chrome.eval(`(() => {
    const appointment = [...document.querySelectorAll('.chapter-schedule-item')]
      .find(row => row.querySelector('h3')?.textContent === ${JSON.stringify(title)});
    appointment?.scrollIntoView({ block: 'nearest' });
    return appointment && [...appointment.querySelectorAll('time')].map(time => time.dateTime);
  })()`), '일정에 저장된 약속 · ' + title);
  assert.deepEqual(scheduled, dates);
  await chrome.shot(resolve(shots, capture + '.png'));
  await tap('메뉴 닫기', '.chapter-more-header');
}

async function checkMarketClosure() {
  const dates = previousSeries ? ['2064-07-07', '2064-07-08', '2064-07-09'] : ['2064-08-27', '2064-08-28', '2064-08-29'];
  const { tradeDays: [lastOpen, closed, nextOpen] } = await progress(dates);
  assert.ok(lastOpen >= 0);
  assert.equal(closed, -1);
  assert.equal(nextOpen, lastOpen + 1);

  await jump(lastOpen, 20 * 60 + 5, true);
  await tap('잠자기', '.play-surface', () => dismissIntervening(true));
  const summary = '.back [aria-label="휴장 요약"]';
  const period = await poll(() => chrome.eval(`document.querySelector('${summary} .m')?.textContent`), '휴장 요약');
  const [, month, day] = dates[1].split('-').map(Number);
  assert.match(period, new RegExp(`${month}월 ${day}일 .*거래소 임시 휴장`));
  await chrome.shot(resolve(shots, 'D-67-market-closure.png'));
  await tap('복귀 요약 닫기', summary);
  const morning = await progress();
  assert.deepEqual(morning.clock, { day: nextOpen, minute: 7 * 60 });
  assert.equal(morning.date, dates[2]);
  const reopenedLabel = previousSeries ? '7월 9일 수' : '8월 29일 금';
  await poll(() => chrome.eval(`document.querySelector('.hud .clock > .sub')?.textContent === ${JSON.stringify(reopenedLabel)} &&
    document.querySelector('.hud .clock .crow .t14')?.textContent === '07:00'`), '재개장 아침');
  console.log(`  67세 ${dates[1]} 휴장 → ${morning.date} 07:00`);
}

async function checkEndingPanel(label, result = false) {
  // 결과 단계는 카드가 제목을 대신하므로 화면 제목은 보이지 않고, 카드 버튼이 탐색 위에 고정된다.
  await checkLayout(chrome, label, {
    root: '.life-ending-panel',
    targets: result ? ['.life-ending-action', '.life-ending-nav'] : ['.life-ending-header', '.life-ending-nav'],
    touch: result ? ['.life-ending-action button', '.life-ending-nav button'] : ['.life-ending-nav button'],
    scroll: ['.life-ending-body'],
  });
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

async function jump(day, minute, hold = false) {
  await chrome.eval('(' + setStoryClock.toString() + ')(' + day + ',' + minute + ',' + hold + ')');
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

function installClock() {
  if (location.hostname !== '127.0.0.1') return;
  const realNow = Date.now.bind(Date);
  const key = 'story-clock-offset';
  let offset = Number(sessionStorage.getItem(key) ?? 0);
  let heldTime;
  Date.now = () => heldTime ?? realNow() + offset;
  window.setStoryOffset = value => {
    offset = value;
    heldTime = undefined;
    sessionStorage.setItem(key, String(value));
  };
  window.setStoryTime = (time, hold) => {
    // Date.now()는 정수 ms이고, 완주 기록도 이 계약을 검사한다.
    const stamp = Math.ceil(time);
    window.setStoryOffset(stamp - realNow());
    if (hold) heldTime = stamp;
  };
}

function observeAlarm() {
  const frequencies = new WeakMap();
  const setValueAtTime = AudioParam.prototype.setValueAtTime;
  const start = OscillatorNode.prototype.start;
  window.storyAlarmNotes = [];
  AudioParam.prototype.setValueAtTime = function (value, time) {
    frequencies.set(this, value);
    return setValueAtTime.call(this, value, time);
  };
  OscillatorNode.prototype.start = function (...args) {
    if (frequencies.get(this.frequency) === 1760) {
      window.storyAlarmNotes.push({
        morning: document.querySelector('.chapter-interlude-morning .clock strong')?.textContent === '07:00' &&
          !document.querySelector('.chapter-arrival'),
      });
    }
    return start.apply(this, args);
  };
}

async function alarmNotes() {
  return chrome.eval('window.storyAlarmNotes');
}

async function setStoryClock(day, minute, hold) {
  const { progress } = await (await import('/src/ui/chapterStore.ts')).loadChapter();
  const { TIME } = await import('/src/data/time.ts');
  const { game, real, speed, msPerMinute = TIME.realMsPerGameMinuteAt1x } = progress.play.clock;
  const delta = (day - game.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + minute - game.minute;
  window.setStoryTime(real + delta * msPerMinute / speed, hold);
}

async function readProgress(dates) {
  const [{ loadChapter }, { chapterMarketCalendar }, { chapterDeadline }, { blindDateWindows },
    { livingCosts, sceneVariants }, { careerWindow }, { bundleWindows }] = await Promise.all([
    import('/src/ui/chapterStore.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/blindDateWindows.ts'), import('/src/engine/player.ts'),
    import('/src/engine/careerStory.ts'), import('/src/engine/lifeStoryBundle.ts'),
  ]);
  const { progress } = await loadChapter();
  const calendar = chapterMarketCalendar(progress.market);
  const deadline = chapterDeadline(calendar, progress.account.startDay);
  const ids = progress.facts.map(f => f.id);
  const career = careerWindow(progress.age, progress.account.startDay, deadline, ids, calendar);
  return { age: progress.age, phase: progress.phase, ids, deadline, clock: progress.play.clock.game,
    date: calendar.dateOf(progress.play.clock.game.day), deadlineDate: calendar.dateOf(deadline.day),
    tradeDays: dates.map(date => calendar.indexOf(date)),
    entryDate: progress.market.entryDate, history: progress.history, revision: progress.revision,
    market: progress.market, recovery: progress.account.recovery,
    shiftPayments: progress.account.ledger.filter(entry => entry.kind === 'shopShift'),
    settlement: progress.settlement, runId: progress.runId, holdings: progress.account.holdings, wardrobe: progress.wardrobe,
    ownedWardrobe: progress.ownedWardrobe ?? [],
    wardrobeCharges: progress.account.ledger.filter(entry => entry.kind === 'wardrobePurchase')
      .map(entry => ({ id: entry.wardrobeItem, amount: entry.amount })),
    closingFacts: progress.facts.filter(fact => fact.id.startsWith('blind-date-closing-'))
      .map(({ id, kind, date }) => ({ id, kind, date })),
    charges: progress.account.ledger.filter(e => e.card === 'blind-date').map(e => e.amount),
    livingDebits: progress.account.ledger.filter(e => e.kind === 'living').map(e => e.amount),
    living: { cash: progress.account.cash, ...livingCosts(progress.account), ...sceneVariants(progress.account) },
    windows: [...blindDateWindows(progress.age, progress.account.startDay, deadline, ids, calendar),
      ...bundleWindows(progress.age, progress.account, deadline, ids, calendar), ...(career ? [career] : []),
    ].map(({ step, from, until }) => ({ step, from, until })) };
}

async function seed(route, previousSeries) {
  const [{ lifeMarkets, previousLifeMarkets, previousSeriesLifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { buy, CHAPTER_TRADE_RULES, sync }, { chapterDeadline }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'),
  ]);
  // 기본 C는 임시 휴장이 없는 이전 저장을, 이전 연재판은 7월 임시 휴장이 있는 저장을 이어 간다.
  const sequence = previousSeries ? previousSeriesLifeMarkets : route === 'C' ? previousLifeMarkets : lifeMarkets;
  const market = sequence[0];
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
  if (route === 'A') {
    const order = buy(game.account, world, at, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES);
    if (!order.ok) throw Error('Invalid holding fixture');
  }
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
