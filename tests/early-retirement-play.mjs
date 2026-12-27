// node tests/early-retirement-play.mjs [exit|stay ...]
// 이야기 7 「55세 희망퇴직」을 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// exit: 가을에 회사가 살아나는 판. 면담에서 신청서를 받고 마감 전날 밤에 신청한다(확인 창) → 일정의 다가오는 위로금 → 4월 30일 상자 하나 →
//       그날 결산의 위로금 줄과 오늘의 한 줄 → 자산의 이번 달 수입 → 5월 월급 없음 → 10월 막내 문자 → 55→67 전환 컷.
// stay: 가을에 회사가 기우는 판. 신청서를 서랍에 넣는다 → 2차 공고 → 55→67 전환 컷(남은 판의 숨은 기록).
// morning: 신청서를 받은 판이 마감 전날 21시 전에 잠자기를 누른다 → 21:00 「마감 전날 밤」에서 멈춘다 → 고르지 않은 채 게임을 닫았다가 →
//          마감 날 07:36에 다시 연 카드가 「마감 날」·출퇴근길 벤치 그림이고,
//          새로고침해 다시 열어도 같다 → 서랍에 넣는다.
// life-v3 시장의 55세 저장(첫 장날)을 심고 「이어하기」로 연다. 배속은 1, 카드마다 캡처한다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844다. STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고,
// 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { expectCardArt, settleScene } from './lib/story-art.mjs';

const ROUTES = ['exit', 'stay', 'morning'];
const requested = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
assert.ok(requested.every(route => ROUTES.includes(route)), '검수 경로는 exit, stay, morning 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/early-retirement-ui', String(width));
// 카드마다 붙은 그림(2.1 G1·G3, 셋째 묶음의 탕비실·공고). 표에 없는 카드는 예전 그림이라 보지 않는다. 검사 판에는 후배 기록이 없다
const ART = {
  'retire-offer-rumor': 'retireOfferPantry', 'retire-offer-notice': 'retireOfferNoticeMonitor',
  'retire-offer-meeting': 'retireOfferMeeting', 'retire-offer-decide': 'retireOfferNight', 'retire-offer-last-day': 'retireOfferBox',
};
const options = '.blind-date-options';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
// EMPLOYMENT_COPY.firstMorningOff, TIME.wakeMinute
const MORNING_OFF = '출근 알람 없이 아침을 맞았다.';
const TIME_WAKE = 7 * 60;
const OPENING = [
  ['retire-offer-rumor', '옆 부서의 빈자리', '자리로 돌아간다', 'retire-offer-rumor:seen'],
  ['retire-offer-notice', '희망퇴직 공고', '창을 닫는다', 'retire-offer-notice:seen'],
  ['retire-offer-meeting', '인사팀의 면담', '신청서를 받는다', 'retire-offer-meeting:take'],
];

await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-retire-cache'),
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
    await chrome.goto(url + 'fixture', 100);
    const runSeed = await chrome.eval(`(${findSeed.toString()})(${route !== 'stay'})`);
    await open(url, 55, [], null, runSeed);
    let officePlace;
    for (const [step, title, label, id] of OPENING) {
      // 공고는 14:00에 열린다. 연 채 화장실 칸 시각(14:10~14:30)으로 넘어가도 소문 카드 때(회사 책상)와 같은 자리다
      await choose(route, step, title, label, id, step === 'retire-offer-notice' ? () => noticeAtDesk(officePlace) : undefined);
      if (step === 'retire-offer-rumor') officePlace = await place();
    }
    if (route === 'morning') {
      // 마감 전날 20:30에 잠자기를 누르면 21:00 카드 시각에서 멈춘다(goToNightStory). 카드를 고르지 않은 채 게임을 닫았다
      // 다시 열면 시계는 멈춘 자리(21:0x)에서 잇고 카드도 그대로다(새 판 시계 규칙). 카드를 띄운 채 마감 날 07:36이 되면
      // 닫지 않은 카드가 그날 글(「마감 날」)로 바뀐다
      const decide = (await progress()).windows.find(window => window.step === 'retire-offer-decide');
      await jump(decide.from.day, 20 * 60 + 30);
      await reach((await progress()).dates.eve);
      await tap('잠자기', '.play-surface', () => dismissIntervening(true));
      await poll(async () => await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText') === '마감 전날 밤',
        '잠자기 앞의 마감 전날 밤');
      const stopped = await chrome.eval('document.querySelector(".hud .crow span")?.innerText');
      assert.match(stopped, /^21:0\d$/, '잠자기는 21:00 카드 시각에서 멈춘다');
      await reopen();
      await poll(async () => await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText') === '마감 전날 밤',
        '다시 연 뒤의 마감 전날 밤');
      assert.match(await chrome.eval('document.querySelector(".hud .crow span")?.innerText'), /^21:0\d$/,
        '카드를 띄운 채 닫았다 열면 멈춘 자리에서 잇는다');
      await jump(decide.from.day + 1, 7 * 60 + 36);
      const card = async () => {
        await poll(async () => {
          const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
          if (top === '마감 날') return true;
          // 시계가 다음 날로 넘어가는 동안은 같은 카드가 전날 글로 남아 있다. 닫으면 그 창이 끝나므로 기다린다
          if (top !== '마감 전날 밤') await dismissIntervening(Boolean(top));
          return false;
        }, '마감 날 카드');
        const text = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] .scene-event-content")?.innerText');
        assert.ok(text.includes('마감은 오늘 여섯 시다.') && !text.includes('내일') && !text.includes('{위로금}'), text);
        // 3월 07:36 출근길이라 출퇴근길 벤치의 낮빛 판이다(phoneArt.ts, docs/art/v2-1/story-cards-third.md)
        await expectCardArt(chrome, '마감 날', 'lifeMessagesWayDay');
      };
      await card();
      await checkLayout(chrome, '희망퇴직 · 마감 날', {
        root: '.scene-event-card[role="dialog"]', targets: ['h1', options],
        touch: ['.ui-header button', `${options} button`], scroll: ['.scene-event-content'],
      });
      // 새로 연 뒤라 장면이 다 그려진 다음에 찍는다
      await settleScene(chrome, '마감 날');
      await chrome.shot(resolve(shots, `${route}-retire-offer-decide-0320.png`));
      await reopen();
      await card();
      await tap('서랍에 넣는다', options);
      await poll(async () => (await progress()).ids.includes('retire-offer-decide:drawer'), 'retire-offer-decide:drawer');
      assert.equal((await progress()).facts.find(fact => fact.id === 'retire-offer-decide:drawer').text,
        '희망퇴직 신청서를 서랍에 넣고 회사에 남기로 했다.');
    } else if (route === 'exit') {
      await choose(route, 'retire-offer-decide', '마감 전날 밤', '신청한다', 'retire-offer-decide:apply', undefined, async () => {
        // 확인 창: 더 생각하기 → 카드로 돌아오고, 다시 신청한다 → 신청하기
        const dialog = '.exit-confirm';
        await poll(() => chrome.eval(`!!document.querySelector('${dialog}')`), '희망퇴직 확인 창');
        const text = await chrome.eval(`document.querySelector('${dialog}').innerText`);
        assert.ok(text.includes('희망퇴직을 신청할까요?') && text.includes('2,000만\u00a0원') && !text.includes('{위로금}'), text);
        await checkLayout(chrome, '희망퇴직 확인 창', { root: dialog, targets: ['button'], touch: [`${dialog} button`] });
        await chrome.shot(resolve(shots, `${route}-decide-confirm.png`));
        await tap('더 생각하기', dialog);
        await poll(() => chrome.eval(`!document.querySelector('${dialog}')`), '확인 창 닫힘');
        assert.ok(!(await progress()).ids.includes('retire-offer-decide:apply'), '취소하면 신청하지 않는다');
        await tap('신청한다', options);
        await poll(() => chrome.eval(`!!document.querySelector('${dialog}')`), '희망퇴직 확인 창 다시');
        await tap('신청하기', dialog);
      });
      await reopen();
      assert.ok((await progress()).ids.includes('retire-offer-decide:apply'), '이어하기 뒤에도 신청이 남는다');
      // 일정의 다가오는 일: 4월 30일 위로금이 월급처럼 미리 보인다
      await jump((await progress()).exitDay - 1, 10 * 60);
      await reach((await progress()).exitEve);
      await checkMoneyRow('일정', '.chapter-schedule-item', '희망퇴직 위로금', '20,000,000원', `${route}-schedule-severance`);
      // 마지막 출근 카드는 퇴사가 발효되는 4월 30일 17:30에 열린다
      await jump((await progress()).exitDay, 17 * 60 + 34);
      await poll(async () => (await progress()).windows.some(window => window.step === 'retire-offer-last-day'), '4월 30일 17:30');
      // 카드를 읽는 동안과 닫은 뒤 퇴근 시각까지 HUD와 장면은 회사다
      await choose(route, 'retire-offer-last-day', '상자 하나', '건물을 나선다', 'retire-offer-last-day:seen',
        async () => assert.equal(await place(), '회사', '마지막 출근 카드 뒤 HUD'));
      await poll(async () => await place() === '회사', '카드를 닫은 뒤 회사');
      await chrome.shot(resolve(shots, `${route}-last-day-closed.png`));
      const last = (await progress()).facts.find(fact => fact.id === 'retire-offer-last-day:seen');
      assert.equal(last.text, '위로금 2,000만 원을 받고 회사를 나왔다.');
      // 그날 20시 결산에 위로금 줄이 보인다
      await jump((await progress()).exitDay, 20 * 60 + 2);
      // 앞서 건너뛴 날의 결산이 먼저 뜨면 닫고 4월 30일 결산을 기다린다
      const settleText = await poll(async () => {
        const text = await chrome.eval(`document.querySelector('.settle-modal')?.innerText`);
        if (text?.includes('4월 30일')) return text;
        if (text) await dismissIntervening(true);
        return null;
      }, '4월 30일 결산');
      assert.ok(settleText.includes('위로금 +20,000,000원'), settleText);
      // 오늘의 한 줄도 나온 날의 일을 말한다
      assert.ok(['출입증을 반납했다. 여덟 달 치가 들어왔다.', '마지막 퇴근이었다. 통장에 여덟 달이 왔다.',
        '내일부터 출근이 없다. 여덟 달 치는 있다.'].some(line => settleText.includes(line)), settleText);
      await chrome.shot(resolve(shots, `${route}-settle-0430.png`));
      await dismissIntervening(true);
      // 출근 없는 아침의 한 줄은 그날 저녁이 아니라 다음 날 아침에 뜬다
      assert.equal(await settle(() => chrome.eval(`document.body.innerText.includes(${JSON.stringify(MORNING_OFF)})`), 2500), undefined,
        '4월 30일 저녁에 다음 날 아침의 한 줄이 떴다');
      await checkMoneyRow('자산', '.nb-led', '희망퇴직 위로금', '+20,000,000', `${route}-budget-0430`, '이번 달 수입');
      const state = await progress();
      assert.deepEqual(state.flows, [['severance', 20_000_000]]);
      await jump(state.exitDay + 1, TIME_WAKE + 1);
      await poll(async () => {
        if (await morningNote()) return true;
        // 장면 위 한 줄(생활 이야기 닫기)은 닫지 않고, 앞을 가린 결산·알림만 닫는다
        if (!await chrome.eval(`!!document.querySelector('.guide-scene')`)) await dismissIntervening(false);
        return false;
      }, '5월 1일 07시 출근 없는 아침');
      assert.equal(await place(), '집');
      await chrome.shot(resolve(shots, `${route}-morning-0501.png`));
      // 이어하기 뒤에는 같은 아침의 한 줄을 다시 띄우지 않는다
      await reopen();
      assert.equal(await settle(morningNote, 3000), undefined, '이어하기 뒤 같은 한 줄이 다시 떴다');
      await choose(route, 'retire-offer-after', '막내에게서 온 문자', '화면을 끈다', 'retire-offer-after:seen');
      const paid = (await progress()).salary.filter(([date]) => date > state.salary.at(-1)?.[0]);
      assert.deepEqual(paid, [], '5월 뒤 월급이 없다');
      const cuts = await transition(route, 55, 67);
      // 두 번째 컷은 노을 지는 창가 그림과 그 문장이고 67세 아침의 창가와 겹치지 않는다
      assert.match(cuts.pictures[1] ?? '', /windowSeat/, cuts.pictures.join('\n'));
      assert.ok(cuts.includes('저녁이면 창가에 앉아 불이 켜지는 집들을 보았다.'), cuts.join('\n'));
      assert.ok(cuts.includes('쉰다섯 봄에 여덟 달 치를 받고 나왔다. 가을에 회사는 살아났다.'), cuts.join('\n'));
    } else {
      await choose(route, 'retire-offer-decide', '마감 전날 밤', '서랍에 넣는다', 'retire-offer-decide:drawer');
      await choose(route, 'retire-offer-after', '2차 공고', '화면을 끈다', 'retire-offer-after:seen');
      assert.deepEqual((await progress()).flows, []);
      const cuts = await transition(route, 55, 67);
      assert.ok(cuts.includes('희망퇴직 신청서를 서랍에 넣었다. 가을 공고는 두 달 치였다.'), cuts.join('\n'));
      assert.ok((await progress()).ids.includes('retire-offer-stay:end'), '남은 판의 숨은 기록');
    }
    const final = await progress();
    console.log('PASS', route, final.ids.filter(id => id.startsWith('retire-offer')));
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

/** 가을 형편이 원하는 쪽인 첫 시드(엔진 시험과 같은 방식) */
async function findSeed(rebound) {
  const { retireOfferRebound } = await import('/src/engine/earlyRetirement.ts');
  for (let n = 0; n < 64; n++) {
    const seed = n.toString(16).padStart(32, '0');
    if (retireOfferRebound({ lifeMarketSeed: `life-v3:${seed}:3` }) === rebound) return seed;
  }
  throw Error('seed');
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

async function open(url, age, facts, date, runSeed) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: runSeed, age, facts, date })})`);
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

/**
 * 공고 카드(모니터 그림)는 열려 있는 동안 책상 자리다. 14:10~14:30 화장실 칸 시각으로 넘어가도
 * 시계 옆 장소가 소문 카드 때와 같다(App.tsx cardAtOfficeDesk)
 */
async function noticeAtDesk(officePlace) {
  assert.ok(officePlace && officePlace !== '화장실', `소문 카드 때의 장소: ${officePlace}`);
  assert.equal(await place(), officePlace, '14:0x 공고 카드는 책상 자리다');
  const notice = (await progress()).windows.find(window => window.step === 'retire-offer-notice');
  await jump(notice.from.day, 14 * 60 + 13);
  await poll(async () => /^14:1[3-9]$/.test(await chrome.eval(`document.querySelector('.hud .clock .crow span')?.textContent`) ?? ''),
    '14:13 공고 카드');
  assert.equal(await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText'), '희망퇴직 공고');
  assert.equal(await place(), officePlace, '14:13에도 공고 카드는 책상 자리다');
  await settleScene(chrome, '14:13 희망퇴직 공고');
  await chrome.shot(resolve(shots, 'notice-1413.png'));
}

/** HUD 시계 옆 장소 */
function place() {
  return chrome.eval(`document.querySelector('.hud .clock .crow span:nth-child(2)')?.textContent`);
}

function morningNote() {
  return chrome.eval(`[...document.querySelectorAll('.guide-scene .gtxt')].some(note => note.textContent.includes(${JSON.stringify(MORNING_OFF)}))`);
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

async function choose(route, step, title, label, id, check, pick) {
  await arrive(step);
  await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    if (top === title) return true;
    await dismissIntervening(Boolean(top));
    return false;
  }, title);
  await checkLayout(chrome, `희망퇴직 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  await check?.();
  await expectCardArt(chrome, title, ART[step]);
  await chrome.shot(resolve(shots, `${route}-${step}.png`));
  if (pick) await tap(label, options).then(pick);
  else await tap(label, options);
  await poll(async () => (await progress()).ids.includes(id), id);
  await closeAfter(title);
  console.log('  selected', id);
}

/** 1안(2026-12-26 비교 시안): 고른 뒤 같은 창에 남은 글과 「확인」이 있으면 닫는다. 닫아야 시간 연출과 다음 시각으로 간다 */
async function closeAfter(title) {
  const open = `[...document.querySelectorAll('.scene-event-card[role=dialog]')].find(d => d.querySelector('h1')?.innerText === ${JSON.stringify(title)})`;
  await poll(() => chrome.eval(`(d => !d || [...d.querySelectorAll('.ui-action')].map(b => b.textContent.trim()).join('|') === '확인')(${open})`), title + ' 뒷글');
  if (await chrome.eval(`!!${open}`)) {
    await tap('확인', '.scene-event-card[role=dialog]');
    await poll(() => chrome.eval(`!${open}`), title + ' 뒷글 닫힘');
  }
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

/** 시계를 옮긴 뒤 화면 시계가 그날(YYYY-MM-DD)에 닿을 때까지 건너뛴 날의 결산·알림을 닫고, 더 뜨는 창이 없을 때까지 기다린다 */
async function reach(date) {
  const label = `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;
  await poll(async () => {
    await dismissIntervening(true);
    return chrome.eval(`!!document.querySelector('.hud')?.textContent.includes(${JSON.stringify(label)})`);
  }, `${date} 도착`);
  let quiet = 0;
  await poll(async () => {
    const open = await chrome.eval(`(${popupClose.toString()})(true)`);
    if (open) { await press(open); await sleep(330); quiet = 0; } else quiet++;
    return quiet >= 4;
  }, '건너뛴 날의 창 정리');
}

/** 메뉴의 한 칸을 열어 돈 한 줄(이름·금액)을 찾고 캡처한 뒤 닫는다. `sub`는 칸 안에서 먼저 누를 탭 */
async function checkMoneyRow(tab, rowSelector, title, amount, capture, sub) {
  await tap('메뉴', '.hud', () => dismissIntervening(true));
  await tap(tab, '.chapter-more-tabs');
  if (sub) {
    await chrome.eval(`[...document.querySelectorAll('.chapter-more [role="tab"]')]
      .find(tab => tab.offsetParent && tab.textContent.includes(${JSON.stringify(sub)}))?.scrollIntoView({ block: 'center' })`);
    await tap(sub, '.chapter-more');
  }
  const row = await poll(() => chrome.eval(`(() => {
    const row = [...document.querySelectorAll('.chapter-more ${rowSelector}')]
      .find(item => item.offsetParent && item.textContent.includes(${JSON.stringify(title)}));
    row?.scrollIntoView({ block: 'center' });
    return row?.innerText;
  })()`), `${tab} · ${title}`);
  assert.ok(row.includes(amount), row);
  await checkLayout(chrome, `${tab} ${title}`, { root: '.chapter-more' });
  await chrome.shot(resolve(shots, capture + '.png'));
  await chrome.eval(`document.querySelector('.chapter-more-header')?.scrollIntoView({ block: 'nearest' })`);
  await tap('메뉴 닫기', '.chapter-more-header');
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
  const exitDay = calendar.indexOf(`${progress.market.entryDate.slice(0, 4)}-04-30`);
  const dates = { eve: `${progress.market.entryDate.slice(0, 4)}-03-19` };
  return { age: progress.age, dates, phase: progress.phase, ids, deadline, exitDay, exitEve: calendar.dateOf(exitDay - 1), clock: progress.play.clock.game,
    facts: progress.facts.map(({ id, text, date }) => ({ id, text, date })),
    flows: progress.account.ledger.filter(e => e.kind === 'severance' || e.kind === 'bonus').map(e => [e.kind, e.amount]),
    salary: progress.account.ledger.filter(e => e.kind === 'salary').map(e => [calendar.dateOf(e.day), e.amount]),
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate }) => ({ step, from, until, weekendDate })) };
}

/** life-v3 시장의 그 나이 저장을 심는다. 지난 나이는 아무 일 없이 지나간 것으로 둔다. */
async function seed({ seed, age, facts, date }) {
  date ??= (await import('/src/data/lifeMarkets.ts')).seededLifeMarketsV3(seed)[(await import('/src/engine/chapterLife.ts')).LIFE_AGES.indexOf(age)].entryDate;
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
  const game = newGame('희망퇴직검수', market.entryDate, world);
  game.account.lifeEventAge = age;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  // 시작 잔액은 지난 장의 마감 잔액과 같아야 한다. 날짜를 옮기기 전에 장을 연다.
  const start = createChapterProgress('retire-ui-' + age, { market, age, target: 0 }, game.account);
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
  if (!isChapterProgress(slot)) throw Error('Invalid retire story fixture');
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
