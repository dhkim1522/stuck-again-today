// node tests/proof-room-story-play.mjs [scam-stay|scam-report|plain-stay|decline ...]
// 이야기 4 「수익 인증방」을 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// scam-stay: 사기 방(갑옷산업)에 남고, 05-19 9시에 1주 사 들고 있다가 쪽지에 캡처를 보낸다 → 06-15 검거 기사 → 소식 → 35세 컷 「들고 있었다」.
// scam-report: 사기 방(폐배터리재활용)을 이틀 뒤 신고하고 나온다 → 식판을 든 동료 → 검거 기사 → 금융살핌원의 문자 → 컷 「신고했다」.
// plain-stay: 평범한 방(여행가방나라)에 남는다 → 방장의 글(납품 공시) → 커피를 든 동료 → 방장의 사과 → 컷.
// decline: 사기 방(건강즙나라)의 초대를 거절한다 → 말이 없는 동료 → 검거 기사만 뜨고 소식 카드는 없다 → 컷.
// scam-dip: 사기 방(여행가방나라)에 남아 05-19에는 사지 않고, 방장이 나간 뒤 05-26 11:00에 1주 산다 → 컷 「방장이 사라진 날 … 샀다」.
// life-v3 시장의 29세 저장(05-18 아침)을 심고 「이어하기」로 연다. 배속은 1, 카드·기사마다 캡처하고
// 카드·기사·HUD 시각을 뜬 순서대로 남긴다. 글이 단정하는 시세(「이틀째 올랐다」, 「8% 오르다 꺾였다」, 「공시 나왔습니다」)는
// 주식창 종목 탭의 그 종목 줄(현재가·전날 대비)로 대조한다.
// STORY_WIDTH=320이면 320×568, 기본은 390×844다. STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있다.
// 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { expectCardArt } from './lib/story-art.mjs';
import { closePlaceResult } from './lib/place-result.mjs';

/** 시드는 그 정체·종목이 나오는 life-v3 판이다(src/engine/proofRoomStory.test.ts의 SEEDS와 같다). */
const ROUTES = {
  'scam-stay': { seed: '32534ebd44983280d56ed04352c9a016', kind: 'scam', name: '갑옷산업', eul: '갑옷산업을', iga: '갑옷산업이' },
  'scam-report': { seed: '76225be1d3e2a5c6b40b73a462915cc4', kind: 'scam', name: '폐배터리재활용', eul: '폐배터리재활용을', iga: '폐배터리재활용이' },
  'plain-stay': { seed: '738cf8a67c5506fe11f3c59717bab589', kind: 'plain', name: '여행가방나라', eul: '여행가방나라를', iga: '여행가방나라가' },
  'scam-dip': { seed: 'a55ac8b5f4f283809b6d58ce80cff103', kind: 'scam', name: '여행가방나라', eul: '여행가방나라를', iga: '여행가방나라가' },
  decline: { seed: '9bb803c17c24f03ed3cf9116bf024a4b', kind: 'scam', name: '건강즙나라', eul: '건강즙나라를', iga: '건강즙나라가' },
};
const requested = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ROUTES);
assert.ok(requested.every(route => route in ROUTES), '검수 경로는 ' + Object.keys(ROUTES).join(', ') + ' 중에서 골라야 한다.');
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/proof-room-story-ui', String(width));
// 카드마다 붙은 그림(2.1 I1). 사기 방의 「줄줄이 올라오는」 인증 사진에만 쓰고, 평범한 방은 「한 종목은 파랗다」라 예전 그림이다
// 휴대폰 그림은 카드가 열린 때와 곳으로 고른다(phoneArt.ts). 20:30 집은 저녁 판, 평일 08:10·10:45 사무실은 사무실 판이다
const artOf = (route, step) => {
  const plain = route.startsWith('plain');
  if (step === 'proof-room-look') return plain ? 'lifeMessagesHomeNight' : 'proofRoomFeed'; // 20:30 집
  if (step === 'proof-room-notice') return 'lifeMessagesOffice';
  if (step === 'proof-room-exit') return plain ? 'lifeMessagesOffice' : 'proofRoomSilent';
  return undefined;
};
const options = '.blind-date-options';
const card = '.scene-event-card[role=dialog]';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
const hm = (h, m = 0) => h * 60 + m;

await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
/** 지금 경로에서 본 카드·기사·시세를 뜬 순서대로 */
let timeline = [];
let route;
/** 이 경로에서 모든 카드 문장을 한 번 재 보았는지 */
let sweptRoute;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-proof-room-cache'),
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

  for (route of requested) {
    const room = ROUTES[route];
    timeline = [];
    console.log(route, room.kind, room.name);
    await open(url, room.seed, '2026-05-18');
    const scam = room.kind === 'scam';

    if (route === 'decline') {
      await choose('proof-room-invite', '동료가 보여 준 방', '됐다고 한다', 'proof-room-invite:decline', () => checkText('수익 인증방인데'));
      assert.deepEqual(await openSteps(), ['proof-room-coworker'], '거절한 판에 남는 카드는 다음 날의 동료뿐');
      await waitNews('2026-05-27', hm(8, 20), `${room.name} 찍은 인증방, 운영자 잠적`);
      await choose('proof-room-coworker', '말이 없는 동료', '밥을 먹는다', 'proof-room-coworker:seen', () => checkText('그 방 얘기는 하지 마'));
      const news = await morningNews();
      assert.equal(news.card, undefined, '안 들어간 판에는 한 달 뒤 소식 카드가 없다');
    } else {
      await choose('proof-room-invite', '동료가 보여 준 방', '들어가 본다', 'proof-room-invite:join', () => checkText('수익 인증방인데'));
      await choose('proof-room-look', '새벽종 인증 1관', '방을 닫는다', 'proof-room-look:seen',
        () => checkText(scam ? '사진 속 날짜는 석 달 전' : '저도 틀립니다'));
      await choose('proof-room-notice', '여덟 시 십 분의 공지', '공지를 닫는다', 'proof-room-notice:seen',
        () => checkText(`오늘 ${scam ? '종목은' : '보는 종목은'} ${room.name}.`));
      assert.equal((await progress()).facts.find(fact => fact.id === 'proof-room-notice:seen').text, `방장이 ${room.eul} 찍었다.`);
      if (route === 'scam-stay') await buyOne(room.name, '2026-05-19', hm(9, 5));
      await waitNews('2026-05-19', hm(10, 30), scam ? `${room.name}, 아침부터 거래량이 열 배` : `${room.name}, 납품 계약설에 오름세`);
      const day1 = await quoteAt(room.name, '2026-05-19', hm(16), '05-19 장 마감 뒤');
      assert.ok(day1.change > 0, `05-19 종가가 올랐다: ${day1.text}`);
      // 19:00에는 카드가 먼저 열려 주식창을 가린다. 같은 날 장 마감 값을 카드 앞에서 읽는다
      const day2 = await quoteAt(room.name, '2026-05-20', hm(16), '05-20 장 마감 뒤 「이틀째 올랐다」');
      assert.ok(day2.change > 0, `05-20도 올랐다: ${day2.text}`);
      const report = route === 'scam-report';
      await choose('proof-room-stay', '이틀째 오른 종목', report ? '신고하고 나간다' : '방에 남는다',
        report ? 'proof-room-stay:report' : 'proof-room-stay:stay', () => checkText(`방장이 찍은 ${room.iga} 이틀째 올랐다.`));

      if (report) {
        assert.deepEqual(await openSteps(), ['proof-room-coworker', 'proof-room-news'], '신고한 판에는 금요일·방장이 나간 날·쪽지가 없다');
        await waitNews('2026-05-27', hm(8, 20), `${room.name} 찍은 인증방, 운영자 잠적`);
        await choose('proof-room-coworker', '식판을 든 동료', '밥을 먹는다', 'proof-room-coworker:seen', () => checkText('네가 나간 그 방, 방장이 튀었어.'));
      } else {
        if (scam) await waitNews('2026-05-21', hm(13, 20), `${room.name}, 급등 사유 묻자 "없음"`);
        await choose('proof-room-friday', '연휴 앞의 금요일', '방을 닫는다', 'proof-room-friday:seen',
          () => checkText(scam ? '화요일 9시에 한 번 더 갑니다.' : '저는 조금 줄였어요.'));
        if (!scam) await waitNews('2026-05-22', hm(15), `${room.name}, 사흘 오르고 연휴 앞에 내려`);
        if (!scam) await waitNews('2026-05-26', hm(10, 30), `${room.name}, 납품 계약 공시`);
        const before = await quoteAt(room.name, '2026-05-26', hm(10, 30), '05-26 10:30 장 초반');
        await arrive('proof-room-exit', 0);
        await choose('proof-room-exit', scam ? '새벽종 님이 나갔습니다' : '방장의 글', '시세를 본다', 'proof-room-exit:seen',
          () => checkText(scam ? `${room.iga} 8% 오르다 꺾였다.` : `${room.name} 공시 나왔습니다.`));
        // 카드가 뜬 그 분의 시세도 이미 꺾여 있어야 한다(카드 뒤 주식창보다 먼저 보이는 숫자).
        const opened = timeline.findLast(item => item.kind === 'card' && item.step === 'proof-room-exit');
        const atCard = await engineQuote(ROUTES[route].seed, '2026-05-26', opened.minute);
        console.log('   카드가 뜬 분의 엔진 시세', opened.hud, `${Math.round(atCard.shown)}원 ${(atCard.change * 100).toFixed(2)}%`);
        if (scam) assert.ok(atCard.change < before.change - 0.03, `카드가 뜬 ${opened.hud}에 이미 꺾였다: ${(atCard.change * 100).toFixed(2)}%`);
        else assert.ok(atCard.change >= 0.05, `카드가 뜬 ${opened.hud}에 공시로 올라 있다: ${(atCard.change * 100).toFixed(2)}%`);
        const after = await quote(room.name, '05-26 방장이 움직인 뒤');
        if (scam) {
          assert.ok(Math.abs(before.change - 0.08) <= 0.011, `10:30에는 +8% 근처: ${before.text}`);
          assert.ok(after.change < before.change - 0.03, `카드 뒤에는 8%에서 꺾였다: ${before.text} → ${after.text}`);
        } else {
          assert.ok(after.change >= 0.05, `납품 공시 뒤 올라 있다: ${after.text}`);
        }
        if (scam) {
          await waitNews('2026-05-26', hm(10, 50), `${room.name}, 장중 급락… 이유 모를 매물`);
          if (route === 'scam-dip') await buyOne(room.name, '2026-05-26', hm(11));
          await waitNews('2026-05-27', hm(8, 20), `${room.name} 찍은 인증방, 운영자 잠적`);
        }
        const held = (await progress()).ids.filter(id => id.startsWith('proof-room-held:'));
        assert.deepEqual(held, [route === 'scam-stay' ? 'proof-room-held:yes' : 'proof-room-held:never']);
        await choose('proof-room-coworker', scam ? '점심을 거른 동료' : '커피를 든 동료', '밥을 먹는다', 'proof-room-coworker:seen',
          () => checkText(scam ? '나는 어제 아침에 더 샀는데.' : '이번엔 진짜 진짜였어.'));
        if (scam) {
          await choose('proof-room-victims', '‘점심은국밥’의 쪽지', '캡처를 보낸다', 'proof-room-victims:send', () => checkText('공지 캡처 있으세요?'));
        } else {
          assert.ok(!(await openSteps()).includes('proof-room-victims'), '평범한 방에는 쪽지가 없다');
        }
      }
      const news = await morningNews();
      const expected = {
        'scam-stay': ['‘점심은국밥’의 소식', '보내 주신 캡처가 증거로 들어갔대요.'],
        'scam-dip': ['‘점심은국밥’의 소식', '보내 주신 캡처가 증거로 들어갔대요.'],
        'scam-report': ['금융살핌원의 문자', '신고하신 내용이 수사에 참고되었습니다.'],
        'plain-stay': ['방장의 사과', '지난주 종목은 틀렸습니다.'],
      }[route];
      assert.ok(news.card, '한 달 뒤 소식 카드');
      await choose('proof-room-news', expected[0], '화면을 끈다', 'proof-room-news:seen', () => checkText(expected[1]));
    }
    if (scam) {
      const arrest = timeline.find(item => item.kind === 'news' && item.title === `${room.name} 띄운 인증방 일당 검거`);
      assert.ok(arrest, '06-15 검거 기사가 속보로 떴다\n' + JSON.stringify(timeline));
      assert.ok(arrest.minute >= hm(8, 10), `검거 기사는 08:10 이후: ${arrest.hud}`);
      const news = timeline.find(item => item.kind === 'card' && item.step === 'proof-room-news');
      if (news) assert.ok(timeline.indexOf(news) > timeline.indexOf(arrest) && news.minute >= hm(8, 30), '소식 카드는 검거 기사 뒤 08:30 이후');
    }

    const dip = (await progress()).ids.includes('proof-room-dip:bought');
    assert.equal(dip, route === 'scam-dip', '방장이 나간 날 뒤에 산 기록은 그 판에만 있다');
    const cuts = await transition(29, 35);
    const clip = {
      'scam-stay': `인증방 방장이 나간 날 ${room.eul} 들고 있었다. 방에는 1,481명이 남았다.`,
      'scam-report': '인증방을 신고하고 나왔다. 방장은 다음 달에 붙잡혔다.',
      'scam-dip': `방장이 사라진 날 ${room.eul} 샀다. 싸 보였다.`,
      'plain-stay': '인증방 방장은 틀린 날에도 계좌 사진을 올렸다.',
      decline: '동료가 보여 준 인증방에 들어가지 않았다. 동료는 한동안 말이 없었다.',
    }[route];
    const ours = cuts.filter(text => /인증방|방장/.test(text));
    console.log('  인증방 컷', ours);
    assert.ok(ours.length === 1 && ours[0] === clip, `전환 컷: ${clip}\n${cuts.join('\n')}`);
    assert.ok(!cuts.some(text => /\{|\}/.test(text)), '컷에 채우지 않은 자리가 없다');
    await writeFile(resolve(shots, `${route}-timeline.json`), JSON.stringify({ route, room, timeline, cuts }, null, 2));
    console.log('PASS', route, (await progress()).ids.filter(id => id.startsWith('proof-room')));
  }
} catch (error) {
  errorStatus = 1;
  console.error(error);
  if (chrome?.logs.length) console.error(chrome.logs);
  console.error(JSON.stringify(timeline));
  await chrome?.shot(resolve(shots, `${route ?? 'start'}-failure.png`)).catch(() => {});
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

async function open(url, seedValue, date) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: seedValue, date })})`);
  await chrome.goto(url, 500);
  await tap('이어하기', '.lobby');
  await poll(async () => (await progress()).phase === 'playing' && chrome.eval('!!document.querySelector(".hud .clock")'), '29세 이어하기');
}

async function progress() {
  return chrome.eval(`(${readProgress.toString()})()`);
}

/** 화면의 시계. 저장된 시계는 몇 분마다만 갱신되어 HUD를 읽는다. */
async function now() {
  return clockOf(await hud());
}

function clockOf(text) {
  const time = text?.match(/(\d{2}):(\d{2})/);
  const date = text?.match(/(\d+)월 (\d+)일/);
  assert.ok(time && date, 'HUD 시각: ' + text);
  return { date: `${date[1].padStart(2, '0')}-${date[2].padStart(2, '0')}`, minute: hm(Number(time[1]), Number(time[2])) };
}

/** a가 b보다 앞이면 음수 */
function order(a, b) { return a.date.localeCompare(b.date) || a.minute - b.minute; }

async function hud() {
  return chrome.eval('document.querySelector(".hud .hud-left")?.innerText.replace(/\\s+/g, " ").trim()');
}

/** 기록하며 지금 시각을 함께 남긴다. */
async function note(item) {
  const at = await now();
  const entry = { ...item, ...at, hud: await hud() };
  timeline.push(entry);
  console.log('  ', entry.kind, entry.hud, entry.title ?? '', entry.text ?? '');
  return entry;
}

/** 아직 열리지 않은 인증방 카드(지금 열려 있는 것 포함) */
async function openSteps() {
  const { windows } = await progress();
  const at = await now();
  return windows.filter(item => item.step.startsWith('proof-room-') && order(item.until, at) >= 0)
    .map(item => item.step).filter((step, index, all) => all.indexOf(step) === index);
}

async function arrive(step, offset = 4) {
  const state = await progress();
  const window = state.windows.find(item => item.step === step);
  assert.ok(window, `${step} 카드가 열리지 않았다. ${JSON.stringify(state.windows)}`);
  if (order({ ...window.from, minute: window.from.minute + offset }, await now()) > 0) {
    await jump(window.from.day, window.from.minute + offset);
  }
  return window;
}

async function choose(step, title, label, id, check) {
  const window = await arrive(step, 0);
  await poll(async () => {
    const top = await chrome.eval(`document.querySelector("${card} h1")?.innerText`);
    if (top === title) return true;
    await dismissIntervening(Boolean(top));
    return false;
  }, title);
  const seen = await note({ kind: 'card', step, title });
  assert.ok(seen.date === window.from.date && seen.minute >= window.from.minute, `${title}: ${window.from.date} ${window.from.minute}분 이후에 열린다 (${seen.hud})`);
  await checkLayout(chrome, `수익 인증방 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  await check?.();
  await checkLineStarts();
  const body = await chrome.eval(`document.querySelector("${card}")?.innerText`);
  assert.ok(!/\{|\}/.test(body), `${title} 본문에 채우지 않은 자리가 없다: ${body}`);
  await expectCardArt(chrome, title, artOf(route, step));
  await chrome.shot(resolve(shots, `${route}-${step.replace('proof-room-', '')}.png`));
  await tap(label, options);
  await poll(async () => (await progress()).ids.includes(id), id);
  await closePlaceResult(chrome, poll, press, title);
  console.log('  selected', id);
}

/**
 * 따옴표·문장부호 바로 뒤의 한글(‘점심은국밥’만의 「만」 같은 조사)이 줄 첫머리에 혼자 떨어지지 않는지 본다.
 * 지금 열린 카드의 제목·본문을 재고, 경로마다 한 번은 이 이야기의 모든 카드·변형 문장을 네 종목 이름으로 채워
 * 같은 카드의 제목·본문 자리에 복제한 요소로 잰다(복제는 재고 바로 지운다).
 */
async function checkLineStarts() {
  let texts = [];
  if (sweptRoute !== route) {
    sweptRoute = route;
    const { PROOF_ROOM_CARDS } = await source.ssrLoadModule('/src/data/stories/proofRoom.ts');
    const { fillProofRoomStock } = await source.ssrLoadModule('/src/ui/proofRoomText.ts');
    const strings = [];
    const walk = (value, key) => {
      if (typeof value === 'string') { if (['title', 'text', 'missed', 'fact', 'label'].includes(key)) strings.push([key, value]); return; }
      if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, Array.isArray(value) ? key : k);
    };
    walk(PROOF_ROOM_CARDS);
    const stocks = ['gabot-ind', 'gabang-nara', 'geongangjeup-nara', 'battery-recycle'];
    texts = [...new Map(strings.flatMap(([key, text]) => stocks.map(stock => {
      const filled = fillProofRoomStock(text, stock);
      return [`${key}|${filled}`, { title: key === 'title', text: filled }];
    }))).values()];
  }
  const bad = await chrome.eval(`(() => {
    const root = document.querySelector(${JSON.stringify(card)});
    const tail = /[^\\s가-힣]/, head = /[가-힣]/;
    const broken = el => {
      const node = [...el.childNodes].find(child => child.nodeType === 3);
      if (!node) return [];
      const text = node.nodeValue, range = document.createRange(), out = [];
      const rect = (from, to) => { range.setStart(node, from); range.setEnd(node, to); const rects = range.getClientRects(); return rects[rects.length - 1]; };
      for (let i = 1; i < text.length; i++) {
        if (!tail.test(text[i - 1]) || !head.test(text[i])) continue;
        const a = rect(i - 1, i), b = rect(i, i + 1);
        if (a && b && b.top > a.top + a.height / 2) out.push(text.slice(Math.max(0, i - 8), i + 6));
      }
      return out;
    };
    const out = [];
    for (const el of root.querySelectorAll('h1, p.txt')) out.push(...broken(el));
    for (const item of ${JSON.stringify(texts)}) {
      const base = root.querySelector(item.title ? 'h1' : 'p.txt');
      const clone = base.cloneNode(false);
      clone.textContent = item.text;
      clone.style.visibility = 'hidden';
      base.after(clone);
      out.push(...broken(clone));
      clone.remove();
    }
    return out;
  })()`);
  assert.deepEqual(bad, [], `문장부호 뒤 글자가 줄 첫머리로 떨어진다(${width}px): ${bad.join(' / ')}`);
}

/** 열린 카드의 본문에 그 글이 있는지 본다. */
async function checkText(text) {
  await poll(() => chrome.eval(`document.querySelector('${card}')?.innerText.includes(${JSON.stringify(text)})`), `본문 「${text}」`);
}

/** 06-15 아침. 07:02에 깨고 08:05로 옮긴 뒤로는 시계를 그대로 흘려 08:10 기사와 08:30 카드를 뜨는 대로 본다. */
async function morningNews() {
  const calendar = await dayOf('2026-06-15');
  await jump(calendar, hm(7, 2));
  await settleScreen();
  await jump(calendar, hm(8, 5));
  let cardSeen;
  await poll(async () => {
    const clock = await now();
    const top = await chrome.eval(`document.querySelector("${card} h1")?.innerText`);
    if (top && (await progress()).windows.some(item => item.step === 'proof-room-news')
      && await chrome.eval(`!!document.querySelector("${card} ${options}")`) && clock.minute >= hm(8, 30)) {
      cardSeen = top;
      return true;
    }
    await dismissIntervening(Boolean(top));
    return clock.date === '06-15' && clock.minute >= hm(8, 36);
  }, '06-15 08:30까지');
  return { card: cardSeen };
}

/** 그 시각 조금 앞으로 옮겨 시계를 흘리고, 그 제목의 속보가 뜨면 기록한다. 이미 지났으면 옮기지 않는다. */
async function waitNews(date, minute, title) {
  const target = { date: date.slice(5), minute: minute - 2 };
  if (order(target, await now()) > 0) await jump(await dayOf(date), minute - 2);
  await poll(async () => {
    if (timeline.some(item => item.kind === 'news' && item.title === title)) return true;
    const top = await chrome.eval(`document.querySelector("${card} h1")?.innerText`);
    await dismissIntervening(Boolean(top));
    return false;
  }, '속보 ' + title);
  const entry = timeline.findLast(item => item.kind === 'news' && item.title === title);
  assert.ok(entry.date === date.slice(5) && entry.minute >= minute, `${title}: ${date} ${minute}분 이후 (${entry.hud})`);
}

/** 앞에 뜬 창을 다 닫을 때까지 */
async function settleScreen() {
  for (let i = 0; i < 40; i++) {
    const top = await chrome.eval(`document.querySelector("${card} h1")?.innerText`);
    if (!await dismissIntervening(Boolean(top))) {
      await sleep(400);
      if (!await dismissIntervening(Boolean(top))) return;
    }
  }
}

/** 그날 그 시각으로 옮겨 그 종목 줄을 읽는다. */
async function quoteAt(name, date, minute, reason) {
  await jump(await dayOf(date), minute);
  // 화면 시계가 그 시각에 닿은 뒤에 읽는다. 앞서 읽으면 전날 줄이 남아 있다.
  const target = { date: date.slice(5), minute };
  await poll(async () => {
    await settleScreen();
    return order(await now(), target) >= 0;
  }, `${date} ${minute}분 화면`);
  // 시계가 닿은 직후에는 그날 넘김(퇴근·장 마감 처리)이 아직 끝나지 않았을 수 있다.
  await sleep(1500);
  await settleScreen();
  return quote(name, reason);
}

/** 그 판의 life-v3 29세 장을 엔진으로 열어, 종목 줄이 보여 줄 값(정규장 끝나면 종가)과 기준가 대비를 낸다. */
async function engineQuote(seed, date, minute) {
  const { seededLifeMarketsV3 } = await source.ssrLoadModule('/src/data/lifeMarkets.ts');
  const { openChapterMarket } = await source.ssrLoadModule('/src/engine/chapterMarket.ts');
  const { proofRoomOf } = await source.ssrLoadModule('/src/engine/proofRoomStory.ts');
  const { TIME } = await source.ssrLoadModule('/src/data/time.ts');
  const { world } = openChapterMarket(seededLifeMarketsV3(seed)[0]);
  const stock = proofRoomOf(world.calendar).stock;
  const day = world.calendar.indexOf(date);
  const today = world.day(day).stocks[stock];
  const shown = minute >= TIME.regularClose ? today.regularClose : world.price(stock, { day, minute });
  return { shown, change: shown / today.base - 1 };
}

/** 주식창 종목 탭에서 그 종목 줄의 현재가와 전날 대비를 읽는다. */
async function quote(name, reason) {
  await openSheet();
  await tap(await listTab(), '.sheet.open .tabs', clear);
  const row = await poll(() => chrome.eval(`(${findRow.toString()})(${JSON.stringify(name)})`), name + ' 줄');
  // 줄이 두 번 연달아 같게 읽힐 때까지 기다린다.
  let shown = row;
  for (let i = 0; i < 20; i++) {
    await sleep(600);
    const again = await chrome.eval(`(${findRow.toString()})(${JSON.stringify(name)})`);
    if (again.price === shown.price && again.change === shown.change && again.hud === shown.hud) break;
    shown = again;
  }
  const change = Number(shown.change.replace('%', '')) / 100;
  await chrome.shot(resolve(shots, `${route}-quote-${timeline.filter(item => item.kind === 'quote').length + 1}.png`));
  // 화면 숫자를 같은 순간 HUD 시각의 엔진 시세(src/ui/market.ts quote와 같은 계산)와 대조한다.
  const at = clockOf(shown.hud);
  const truth = await engineQuote(ROUTES[route].seed, `2026-${at.date}`, at.minute);
  const price = Number(shown.price.replace(/[^0-9]/g, ''));
  const engine = `${Math.round(truth.shown)}원 ${(truth.change * 100).toFixed(2)}% (${shown.hud})`;
  assert.ok(Math.abs(price - Math.round(truth.shown)) <= 1, `${reason}: 화면 ${shown.price}, 엔진 ${engine}`);
  assert.ok(Math.abs(change - truth.change) < 0.0006, `${reason}: 화면 ${shown.change}, 엔진 ${engine}`);
  const entry = await note({ kind: 'quote', title: reason, text: `${shown.price} ${shown.change}`, change, engine });
  await closeSheet();
  return { ...entry, change, text: entry.text, row };
}

function findRow(name) {
  const row = [...document.querySelectorAll('.sheet.open button.stock-row')]
    .find(button => button.querySelector('.nm .t11')?.textContent === name);
  if (!row) return null;
  row.scrollIntoView({ block: 'center' });
  const price = row.querySelector('.stock-row-price');
  return {
    price: price.querySelector('.t11').textContent, change: price.querySelector('.t9').textContent,
    hud: document.querySelector('.hud .hud-left')?.innerText.replace(/\s+/g, ' ').trim(),
  };
}

/** 모든 종목 탭. 2.0 화면은 「종목」, 예전 화면은 「발견」이다. */
async function listTab() {
  return poll(() => chrome.eval(`[...document.querySelectorAll('.sheet.open .tabs button')]
    .map(button => button.textContent.trim()).find(name => name === '종목' || name === '발견')`), '종목 탭');
}

async function openSheet() {
  if (!await chrome.eval('!!document.querySelector(".sheet.open")')) {
    await settleScreen();
    await press(await poll(() => chrome.eval(`(${center.toString()})('.sheet .peek-row')`), '주식 열기'));
  }
  await poll(() => chrome.eval(`(() => {
    const sheet = document.querySelector('.sheet.open');
    return sheet && new DOMMatrix(getComputedStyle(sheet).transform).m42 === 0;
  })()`), '주식창 열림');
}

async function closeSheet() {
  if (await chrome.eval('!!document.querySelector(".sheet.open .stock-detail")')) {
    await press(await chrome.eval(`(${center.toString()})('.sheet.open .stock-detail .trade-header button')`));
    await poll(() => chrome.eval('!document.querySelector(".sheet.open .stock-detail")'), '종목 상세 닫힘');
  }
  if (await chrome.eval('!!document.querySelector(".sheet.open")')) await tap('주식 닫기', '.sheet.open', clear);
  await poll(() => chrome.eval('!document.querySelector(".sheet.open")'), '주식창 닫힘');
}

/** 주식창 위에 뜬 속보·생활 카드를 닫는다. */
function clear() { return dismissIntervening(true); }

function center(selector) {
  const el = document.querySelector(selector);
  if (!el) return null;
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
}

/** 그날 그 시각에 종목 탭에서 그 종목을 1주 산다. */
async function buyOne(name, date, minute) {
  await jump(await dayOf(date), minute);
  await settleScreen();
  await openSheet();
  await tap(await listTab(), '.sheet.open .tabs', clear);
  // 상승률순 목록은 시세마다 줄이 움직인다. 이름으로 좁혀 그 줄 하나만 남긴다.
  const search = '.sheet.open input[aria-label="종목 이름 또는 초성으로 찾기"]';
  await press(await poll(() => chrome.eval(`(${center.toString()})(${JSON.stringify(search)})`), '종목 검색 칸'));
  await chrome.eval('document.activeElement.select?.()');
  await chrome.send('Input.insertText', { text: name });
  await poll(() => chrome.eval(`document.querySelectorAll('.sheet.open button.stock-row').length === 1 && (${findRow.toString()})(${JSON.stringify(name)})`), name + ' 줄');
  await sleep(300);
  await tap(name, '.sheet.open', clear);
  await poll(() => chrome.eval(`document.querySelector('.stock-detail .trade-header .t11b')?.textContent === ${JSON.stringify(name)}`), name + ' 상세');
  await tap('매수', '.stock-detail .acts', clear);
  await press(await poll(() => chrome.eval(`(${center.toString()})('.trade-order input')`), '수량 칸'));
  await chrome.send('Input.insertText', { text: '1' });
  await tap('1주 매수', '.trade-order .acts', clear);
  const receipt = await poll(() => chrome.eval(`document.querySelector('.trade-done')?.innerText`), '체결');
  assert.ok(receipt.includes('1주를 매수했어요'), receipt);
  await chrome.shot(resolve(shots, `${route}-buy.png`));
  await note({ kind: 'trade', title: `${name} 1주 매수`, text: receipt.replace(/\s+/g, ' ') });
  await tap('확인', '.trade-done');
  await closeSheet();
}

/** 장 마감 뒤 전환 컷을 끝까지 넘기며 문장을 모으고, 다음 나이의 아침으로 들어간다. */
async function transition(from, next) {
  const { deadline } = await progress();
  await jump(deadline.day, deadline.minute + 1);
  let current = await poll(async () => {
    const text = await chrome.eval(caption);
    if (!text) await dismissIntervening(true);
    return text;
  }, from + '세 첫 컷');
  await tap('일시정지', controls);
  const seen = [current];
  let index = 1;
  await chrome.shot(resolve(shots, `${route}-cut${index}.png`));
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
    index += 1;
    await sleep(400);
    if (/인증방|방장/.test(current)) await chrome.shot(resolve(shots, `${route}-cut-proof-room.png`));
  }
  await poll(() => chrome.eval(`document.querySelector('.chapter-arrival h1')?.innerText === '${next}세의 아침'`), next + '세 결산');
  console.log(`  ${from}→${next}`, seen);
  return seen;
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

/** 앞에 뜬 속보·생활 카드를 기록하고 닫는다. 닫은 것이 있으면 true */
async function dismissIntervening(allowOtherStory = false) {
  const found = await chrome.eval(`(${popupClose.toString()})(${allowOtherStory})`);
  if (!found) return false;
  if (found.kind === 'news') {
    const entry = await note({ kind: 'news', title: found.title });
    if (entry.title?.includes('인증방') || entry.title?.includes(ROUTES[route].name)) {
      await chrome.shot(resolve(shots, `${route}-news-${timeline.filter(item => item.kind === 'news').length}.png`));
    }
  } else if (found.kind === 'life') {
    await note({ kind: 'life', title: found.title });
  }
  await press(found);
  await sleep(330);
  return true;
}

/** 플레이어처럼 아침에는 출근하고 나서 시계를 옮긴다. 출근 버튼은 장이 열리면 사라진다. */
async function jump(day, minute) {
  const work = await chrome.eval(`(${center.toString()})('.daily-work')`);
  if (work) {
    await press(work);
    await poll(() => chrome.eval('!document.querySelector(".daily-work")'), '출근');
    await note({ kind: 'commute', title: '출근하기' });
  }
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
      // 인증방 카드는 이 검사가 직접 고른다.
      const dialog = btn.closest('.scene-event-card');
      if (dialog?.querySelector('.blind-date-options') && /인증|방장|동료|점심은국밥|금융살핌원|새벽종|여덟 시|이틀째|연휴 앞|아침 기사/.test(dialog.querySelector('h1')?.textContent ?? '')) continue;
      const r = btn.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (btn.contains(document.elementFromPoint(x, y))) {
        const kind = label === '속보 닫기' ? 'news' : dialog ? 'life' : 'other';
        const title = kind === 'news' ? btn.closest('.event-layer')?.querySelector('h2')?.textContent : dialog?.querySelector('h1')?.textContent;
        return { x, y, kind, title };
      }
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
      if (btn.contains(document.elementFromPoint(point.x, point.y))) return { ...point, kind: 'life', title: dialog.querySelector('h1')?.textContent };
    }
  }
  // 이 검사가 고르지 않는 주말이면 집에서 쉰다.
  const rest = [...document.querySelectorAll('.weekend-places button')].find(btn => btn.textContent.includes('집에서 쉬기'));
  if (rest) {
    const { x, y, width, height } = rest.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2, kind: 'weekend' };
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

async function dayOf(date) {
  const { day } = await chrome.eval(`(${calendarDay.toString()})(${JSON.stringify(date)})`);
  assert.ok(day >= 0, date + ' 거래일');
  return day;
}

async function calendarDay(date) {
  const [{ loadChapter }, { chapterMarketCalendar }] = await Promise.all([
    import('/src/ui/chapterStore.ts'), import('/src/engine/chapterMarket.ts'),
  ]);
  const { progress } = await loadChapter();
  return { day: chapterMarketCalendar(progress.market).indexOf(date) };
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
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until }) => ({ step,
        from: { ...from, date: calendar.dateOf(from.day).slice(5) }, until: { ...until, date: calendar.dateOf(until.day).slice(5) } })) };
}

/** life-v3 시장의 29세 저장을 심는다. 그날 아침 기상 직후에서 시작한다. */
async function seed({ seed, date }) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { TIME }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/data/time.ts'),
  ]);
  const market = seededLifeMarketsV3(seed)[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('인증방검수', market.entryDate, world);
  game.account.lifeEventAge = 29;
  const start = createChapterProgress('proof-room-ui', { market, age: 29, target: 0 }, game.account);
  const day = world.calendar.indexOf(date);
  if (day < 0) throw Error('Not a trading day ' + date);
  const at = { day, minute: TIME.wakeMinute + 5 };
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  sync(game.account, world, at);
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, chapter: 1, revision: 0, history: [], account: game.account, play: playState(game), facts: [] };
  if (!isChapterProgress(slot)) throw Error('Invalid proof room story fixture');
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
