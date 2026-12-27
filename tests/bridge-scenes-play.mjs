// node tests/bridge-scenes-play.mjs [route ...]
// 「큰일 뒤의 빈자리를 잇는 장면」(다1~다9, 대본 docs/game-2.0/revamp/stories/8-bridge-scenes.md)과 새 판의 고친 글
// (나1·나2·나3·나5, 대본 9-copy-fixes.md)을 out/chapters 빌드에서 실제로 눌러 본다(먼저 `npm run build:chapters`).
// 나6의 빈 계좌의 아침은 tests/three-days-play.mjs가 본다.
// running29: 29세 달리기 모집 카드 끝의 날짜 문장(나3).
// slowArt29: 29세 소개팅 연락에 답한 판. 저녁 장면 그림이 오지 않아도 「같이 차 마시기」가 그 저녁 안에 열리고 놓침으로 남지 않는다.
// jian29: 29세 지안과 사귀는 판의 09-15·10-20 화요일(다7).
// spring35: 35세 예약할 수 없는 주총 카드(나5) → 04-26 두고 온 우산(다7).
// margin35: 35세 혼자인 판의 반대매매 날. 20시 뒤 잠자기가 21:30 엄마 메시지에서 멈춘다(다1) → 전화를 건다.
// tell35: 35세 지안과 사귀는 판의 파산 닷새 뒤(다2) → 이어하기 → 열흘 뒤(다2 뒤).
// quit35: 35세 스스로 퇴사한 첫날 18:30(다3).
// umbrella35: 35세 해원 판, 정류장에서 버스를 보낸 뒤 12-10 비 오는 저녁(다6).
// offer35: 35세 이직 지원의 최종 합격 연락(나6). 면접을 마친 지원 하나를 심고, 결과가 나오는 7시 30분에 뜨는 카드를 본다.
// jobs45: 45세 무직 두 달째 밤의 계산기(다4) → 채용 공고를 연다.
// jobs45broke: 같은 날 남은 돈이 0원 이하인 판의 글(나눌 돈이 없다). jobs45rich: 석 달 고정비보다 돈이 많은 판은 그날 밤 카드가 열리지 않는다.
// paid45: 45세 다 갚은 날(다5) → 누나의 병원(나2) → 장부와 계좌의 줄 그은 빚(다9) → 엄마의 전화(나2) → 45→55 전환 컷.
// book45: 35세에 파산한 45세 판의 장부와 계좌(다9 둘째 줄).
// housing45: 소개팅 상대와 사귀는 45세 4월의 「집을 알아본 뒤」(나1).
// housing45night: 같은 카드를 노을 끝(봄 18:40) 뒤 퇴근길에 연다. 출퇴근길 휴대폰 카드의 밤 벤치 그림(lifeMessagesWayNight).
// invite45: 35세에 지안과 정리한 판의 모임 청첩장(나6).
// family55: 45세에 누나와 병원에 다녀온 판의 「다시 온 연락」 회상(나2).
// stay55: 해원 판 55세. 공고 다음 날 통화(다8) → 면담 → 서랍 → 03-21 남는다는 말(다8 뒤).
// exit55: 해원 판 55세. 공고 다음 날 통화(다8) → 신청 → 05-01 해원에게 전할 소식(다8을 본 판의 글).
// stay55jian·exit55jian: 지안 판 55세의 같은 흐름. 03-21 지안의 답, 05-01 지안에게 전할 소식.
// blind45: 소개팅 상대와 사귀는 45세 파산 며칠 뒤(다2) → 상대의 답.
// exit55blind: 소개팅 상대와 사귀는 55세에 희망퇴직하고 나간 판. 05-02 아침에 「출근 없는 아침」에서 산책을 제안 → 05-03 금요일 09시 산책.
// family67: 67세 내 진료 일정(나2) → 엔딩 장면과 일대기의 그 줄.
// 카드마다 캡처하고, 본문 줄 수와 선택지 한 줄 여부를 남긴다. 다9는 본문 줄 수를 잰다.
// life-v3 시장 저장을 심고 「이어하기」로 연다. 배속은 1. STORY_WIDTH=320이면 320×568, 기본은 390×844다.
// STORY_CDP_PORT로 Chrome 포트를 바꿀 수 있고, 성공하거나 오류가 나면 서버와 Chrome을 모두 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
import { expectCardArt, settleScene } from './lib/story-art.mjs';

const ROUTES = ['running29', 'slowArt29', 'jian29', 'spring35', 'margin35', 'tell35', 'quit35', 'umbrella35', 'offer35', 'jobs45', 'jobs45broke', 'jobs45rich', 'paid45',
  'book45', 'housing45', 'housing45night', 'invite45', 'family55', 'stay55', 'exit55', 'stay55jian', 'exit55jian', 'exit55blind', 'blind45', 'family67'];
const requested = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
assert.ok(requested.every(route => ROUTES.includes(route)), `검수 경로는 ${ROUTES.join(', ')} 중에서 골라야 한다.`);
const configuredPort = process.env.STORY_CDP_PORT;
const requestedPort = Number(configuredPort ?? 0);
assert.ok(configuredPort === undefined || (Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535),
  'STORY_CDP_PORT는 1~65535 정수여야 한다.');
const width = Number(process.env.STORY_WIDTH ?? 390);
assert.ok(width === 320 || width === 390, 'STORY_WIDTH는 320 또는 390이어야 한다.');
const height = width === 320 ? 568 : 844;
const shots = resolve('out/bridge-scenes-ui', String(width));
// 카드 그림(대본 11절 대조표). none은 그림 없는 카드다
const ART = {
  bills: 'lifeBills', messages: 'lifeMessages', 'dinner-story': 'lifeDinnerStory',
  'returned-night-message': 'returnedNightMessage', 'returned-umbrella-left': 'returnedUmbrellaLeft',
  'bridge-umbrella-sill': 'bridgeUmbrellaSill',
};
const PHONE_ART = new Set(['messages', 'bills']);
const HOME_CARDS = new Set(['household-book-and-account']);
// 시계 옆 글 가운데 사무실이 아닌 집 쪽 자리(집, 동네 골목과 저녁에 밖에서 여는 이야기 카드의 자리)
const NOT_OFFICE = new Set(['집', '동네', '식당', '공원', '카페', '골목', '고깃집', '역 앞']);
const options = '.blind-date-options';
const controls = '.chapter-interlude-controls';
const caption = 'document.querySelector(".chapter-interlude-copy p")?.textContent';
const SEED = '0123456789abcdef0123456789abcdef';
const TIME_WAKE = 7 * 60;

// 파산한 판은 아직 갚는 중이다(빚이 남은 잔액). 잔액이 0 이상이면 그날 장 마감에 다 갚은 것으로 바뀐다
// 기록: [id, 이야기, 나이, 날짜, 일대기 글(없으면 id)]
const JIAN = [['running-relationship:dating', 'romance-running', 29, '2026-08-10']];
const JIAN_ENDED = [...JIAN, ['running-reconnect:end', 'romance-running', 35, '2032-06-03']];
const HAEWON = [...JIAN_ENDED, ['reunion-relationship:dating', 'romance-reunion', 35, '2032-09-30']];
const BLIND = [['blind-date-weekend-yes', 'blind-date', 29, '2026-05-02'], ['blind-date-relationship-dating', 'blind-date', 35, '2032-09-20']];
const bankrupt35 = { kind: 'bankrupt', age: 35, date: '2032-06-02' };
const employed29 = { mode: 'employed', age: 29, date: null };

const report = [];
await mkdir(shots, { recursive: true });
const build = resolve(process.env.STORY_BUILD ?? 'out/chapters');
const address = { host: '127.0.0.1', port: 0 };
let chrome, source, built;
let errorStatus = 0;
try {
  await access(resolve(build, 'index.html'));
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-bridge-cache'),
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
    if (route === 'slowArt29') {
      // 재주행에서 놓침이 나온 판(29세 big-loss)의 씨앗과 날짜다. 고정 SEED는 29세 소개팅을 건너뛴다
      await open(url, { age: 29, marketSeed: 'b16afd3cc8d34ac7e9721752e903ad3d', date: '2026-01-26',
        facts: [['blind-date-offer-yes', 'blind-date', 29, '2026-01-20'], ['blind-date-weekend-yes', 'blind-date', 29, '2026-01-24'],
          ['blind-date-contact-yes', 'blind-date', 29, '2026-01-26']] });
      const state = await progress();
      const tea = state.blind.find(item => item.step === 'tea');
      assert.ok(tea, `차 약속 창이 없다 ${JSON.stringify(state.blind)}`);
      // 아침 장면은 이미 받았다. 그 뒤 원화 요청은 붙잡아 저녁 장면이 그려지지 않게 한다
      const held = [];
      const release = chrome.on('Fetch.requestPaused', event => held.push(event.requestId));
      await chrome.send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/*.png', resourceType: 'Image' }] });
      try {
        await jump(tea.from.day, tea.from.minute + 4);
        await poll(() => chrome.eval(`[...document.querySelectorAll('.scene-event-card[role=dialog] h1')].some(h => h.innerText === '같이 차 마시기')`),
          '그림을 기다리느라 차 약속 카드가 열리지 않았다');
        const painted = await chrome.eval(`document.querySelector('canvas[data-painted]')?.dataset.painted ?? ''`);
        console.log('  card opened while painted', painted || '(none)', 'held', held.length);
        assert.ok(held.length > 0, '저녁 장면 원화 요청을 붙잡지 못했다');
      } finally {
        release();
        await chrome.send('Fetch.disable');
        for (const requestId of held) await chrome.send('Fetch.continueRequest', { requestId }).catch(() => {});
      }
      // 소개팅 창은 bundleWindows 밖이라 choose(arrive)를 거치지 않고 열린 카드에서 바로 고른다
      await tap('같이 차 마시기', options);
      await poll(async () => (await progress()).ids.includes('blind-date-tea-yes'), 'blind-date-tea-yes');
      await closeAfter('같이 차 마시기');
      assert.ok(!(await progress()).ids.includes('blind-date-tea-missed'), '차 약속이 놓침으로 남았다');
    } else if (route === 'running29') {
      await open(url, { age: 29, date: '2026-07-10' });
      const offer = (await progress()).windows.find(window => window.bookingDate === '2026-07-18');
      assert.ok(offer, '07-18 달리기 모집 카드');
      await choose(route, offer.step, undefined, null, text => {
        assert.ok(text.endsWith('날짜는 7월 18일(토)이다.') && !text.includes('약속 날짜'), text);
      });
    } else if (route === 'jian29') {
      await open(url, { age: 29, date: '2026-09-14', facts: JIAN });
      await choose(route, 'bridge-jian-autumn-1', '라면이라고 한다', 'bridge-jian-autumn-1:first', text => {
        assert.ok(text.endsWith('저녁 뭐 먹었어?”'), text);
      });
      const autumn = (await progress()).windows.find(window => window.step === 'bridge-jian-autumn-1');
      assert.ok(!autumn || autumn.until.day === autumn.from.day, '다7 가을 첫 장은 그날 밤에 닫는다');
      await choose(route, 'bridge-jian-autumn-2', '있다고 한다', 'bridge-jian-autumn-2:second');
    } else if (route === 'spring35') {
      await open(url, { age: 35, date: '2032-04-02', facts: JIAN });
      await choose(route, 'shareholder-reservation', '넘기기', undefined, text => {
        assert.ok(text.includes('주주총회 날짜도 나왔다. 공개 자료는 누구에게나 열려 있다.') && !text.includes('갈까'), text);
      }, '영화공장 주총 소식');
      await choose(route, 'bridge-jian-spring', '서운하다고 답한다', 'bridge-jian-spring:second', text => {
        assert.ok(text.includes('오월은 주말마다 대회 준비라'), text);
      });
    } else if (route === 'margin35') {
      const day = '2032-06-02';
      await open(url, { age: 35, date: day, account: { forced: day } });
      const card = (await progress()).windows.find(window => window.step === 'bridge-margin-night-35');
      assert.deepEqual(card?.from.minute, 21 * 60 + 30, '반대매매 날 21:30');
      // 20시 결산 뒤 잠자기. 밤 이야기가 남은 날은 그 카드 시각에서 멈춘다(dailyStop의 밤 이야기 멈춤)
      await jump(card.from.day, 20 * 60 + 10);
      await reach(day);
      await tap('잠자기', '.play-surface', () => dismissIntervening(true));
      await poll(async () => {
        const { clock } = await progress();
        return clock.day === card.from.day && clock.minute >= card.from.minute && clock.minute < card.from.minute + 30;
      }, '잠자기가 21:30에서 멈춘다');
      await choose(route, 'bridge-margin-night-35', '전화를 건다', 'bridge-margin-night-35:more', text => {
        assert.ok(text.startsWith('밤에 엄마의 메시지가 왔다.'), text);
      });
    } else if (route === 'tell35') {
      await open(url, { age: 35, date: '2032-06-09', facts: JIAN, account: { events: [bankrupt35], cash: -1_000_000 } });
      await choose(route, 'bridge-tell-35', '파산했다고 말한다', 'bridge-tell-35:tell');
      const { ids, facts } = await progress();
      assert.ok(ids.includes('bridge-tell-with-jian:35') && ids.some(id => id.startsWith('bridge-tell-at-35:')), ids.join(' '));
      // 1안(2026-12-26 비교 시안): 고른 뒤 같은 창이 고른 기록의 글과 「확인」 하나로 바뀐다. 그 화면에서 새로고침해도
      // 기록은 고를 때 한 번이고 카드는 다시 열리지 않는다
      const told = facts.find(fact => fact.id === 'bridge-tell-35:tell').text;
      await poll(() => chrome.eval(`(d => d?.querySelector('.txt')?.textContent === ${JSON.stringify(told)} &&
        [...d.querySelectorAll('.ui-action')].map(b => b.textContent.trim()).join('|') === '확인')(document.querySelector('.scene-event-card[role=dialog]'))`), '고른 뒤 뒷글과 확인');
      await chrome.shot(resolve(shots, `${route}-bridge-tell-35-after.png`));
      await reopen();
      await sleep(1500);
      assert.equal(await chrome.eval(`[...document.querySelectorAll('.scene-event-card[role=dialog] h1')].some(h => h.innerText === '요즘 말이 없다는 메시지')`), false, '새로고침 뒤 고른 이야기 카드가 다시 열렸다');
      assert.equal((await progress()).ids.filter(id => id === 'bridge-tell-35:tell').length, 1, '새로고침 뒤 고른 기록은 하나');
      await choose(route, 'bridge-tell-after-35', '먹었다고 답한다', 'bridge-tell-after-35:seen');
    } else if (route === 'quit35') {
      await open(url, { age: 35, date: '2032-06-09', account: { employment: [employed29, { mode: 'unemployed', age: 35, date: '2032-06-09' }] } });
      await choose(route, 'bridge-first-weekday-35', '봉투에 넣는다', 'bridge-first-weekday-35:first');
    } else if (route === 'umbrella35') {
      await open(url, { age: 35, date: '2032-12-08', facts: [...HAEWON, ['returned-partner:haewon', 'returned', 35, '2032-11-08'],
        ['returned-board:seen', 'returned', 35, '2032-11-01'], ['returned-rain-partner:let', 'returned', 35, '2032-11-19']] });
      await choose(route, 'bridge-umbrella', '이름표를 뗀다', 'bridge-umbrella:off', text => {
        assert.ok(text.startsWith('비는 아직 온다.'), text);
      });
    } else if (route === 'offer35') {
      await open(url, { age: 35, account: { employment: [employed29], offer: '새봄 물류' } });
      await showCard(route, 'employment-offer', '새봄 물류 최종 합격', 'messages', text => {
        assert.equal(text, '“면접 결과 최종 합격하셨습니다. 저희 팀에서 함께 일해 주시겠어요?”');
      });
    } else if (route === 'jobs45') {
      // 35세에 그만둔 뒤 직장 없이 맞은 45세. 장 첫날부터 두 달(39거래일). 석 달 고정비보다 적은 돈
      await open(url, { age: 45, date: '2042-03-07', account: { cash: 3_000_000,
        employment: [employed29, { mode: 'unemployed', age: 35, date: '2032-06-09' }] } });
      await settle('2042-03-07', 'bridge-two-months-45');
      await choose(route, 'bridge-two-months-45', '채용 공고를 연다', 'bridge-two-months-45:jobs');
    } else if (route === 'jobs45broke') {
      await open(url, { age: 45, date: '2042-03-07', account: { cash: 0,
        employment: [employed29, { mode: 'unemployed', age: 35, date: '2032-06-09' }] } });
      await settle('2042-03-07', 'bridge-two-months-45');
      await choose(route, 'bridge-two-months-45', '계산기를 덮는다', 'bridge-two-months-45:close', text => {
        assert.equal(text, '고지서 두 장 옆에서 계산기를 두드렸다. 남은 돈이 없으니 나눌 것도 없다. 고지서 두 장만 더해 봤다.');
      });
    } else if (route === 'jobs45rich') {
      await open(url, { age: 45, date: '2042-03-07', account: { cash: 30_000_000,
        employment: [employed29, { mode: 'unemployed', age: 35, date: '2032-06-09' }] } });
      await jump(await dayOf('2042-03-07'), 20 * 60 + 5);
      await reach('2042-03-07');
      // 다4가 열렸다면 21:10에 뜬다. 결산 창을 닫아 그날 기록이 생긴 뒤 그 뒤로 시계를 옮겨 카드가 없는 것을 본다
      await closeSettlement('2042-03-07');
      await jump(await dayOf('2042-03-07'), 21 * 60 + 14);
      await closeSettlement('2042-03-07 21:14');
      await settleScene(chrome, '돈이 넉넉한 판의 21:14');
      await sleep(2000);
      const state = await progress();
      assert.equal(state.windows.some(item => item.step === 'bridge-two-months-45'), false, '돈이 넉넉한 판에 다4 창이 있다');
      // 열지 않은 다 카드는 원래 열 시각 뒤에 숨은 기록 `:closed`만 남긴다(src/engine/bridgeStory.ts)
      assert.deepEqual(state.ids.filter(id => id.startsWith('bridge-two-months-45')), ['bridge-two-months-45:closed'], '돈이 넉넉한 판의 다4 기록');
      assert.equal(await chrome.eval(`!!document.querySelector('.scene-event-card[role=dialog], [role=dialog]')`), false,
        '돈이 넉넉한 판의 21:14에 창이 떠 있다');
      await chrome.shot(resolve(shots, `${route}-none.png`));
      console.log('  21:14 카드 없음');
    } else if (route === 'paid45') {
      await open(url, { age: 45, date: '2042-06-09', account: { events: [bankrupt35, { kind: 'recovered', age: 45, date: '2042-06-09' }] } });
      await settle('2042-06-09', 'bridge-paid-off-45');
      await choose(route, 'bridge-paid-off-45', '장부를 덮는다', 'bridge-paid-off-45:seen');
      await choose(route, 'family-hospital-visit', '함께 다녀온다', 'family-hospital-visit:accompany', text => {
        assert.ok(text.startsWith('누나의 문자다.'), text);
      });
      await choose(route, 'household-book-and-account', '두 숫자를 적는다', undefined, text => {
        assert.ok(text.endsWith('장부 앞쪽에는 줄을 그어 지운 빚이 있다. 주식 계좌를 열어 둔다.'), text);
      });
      await choose(route, 'passbook-call', '이번에는 어렵다', 'passbook-call:later', text => {
        assert.ok(text.includes('누나 방은 지난달에 비웠다.'), text);
      });
      const cuts = await transition(route, 45, 55);
      report.push({ route, cuts: cuts.lines });
    } else if (route === 'book45') {
      await open(url, { age: 45, date: '2042-09-04', account: { events: [bankrupt35], cash: -1_000_000 } });
      await choose(route, 'household-book-and-account', '계좌만 살펴본다', undefined, text => {
        assert.ok(text.endsWith('장부 앞쪽에는 파산한 날 적어 둔 빚이 있다. 주식 계좌를 열어 둔다.'), text);
      });
    } else if (route === 'housing45') {
      await open(url, { age: 45, date: '2042-03-31', facts: [...BLIND, ['blind-date-april-yes', 'blind-date', 45, '2042-04-01'],
        ['blind-date-housing-view', 'blind-date', 45, '2042-04-01']] });
      await jump(await dayOf('2042-04-01'), 18 * 60 + 4);
      await showCard(route, 'housing-follow-up', '집을 알아본 뒤', undefined, text => {
        assert.equal(text, '찾아본 집은 보증금 2,000만 원에 월세 85만 원이다. 이 사람이 방을 센다. “둘이 살기엔 넉넉한데, 살림 둘은 안 들어가겠어요.”');
      });
      await tap('견적을 끝까지 본다', options);
      await poll(async () => (await progress()).ids.includes('blind-date-housing-follow-up-quote'), 'blind-date-housing-follow-up-quote');
      const fact = (await progress()).facts.find(item => item.id === 'blind-date-housing-follow-up-quote');
      assert.equal(fact.text, '견적을 끝까지 봤다. 살림을 못 줄여 각자 집을 갱신하기로 했다.');
      await closeAfter('집을 알아본 뒤');
    } else if (route === 'housing45night') {
      await open(url, { age: 45, date: '2042-03-31', facts: [...BLIND, ['blind-date-april-yes', 'blind-date', 45, '2042-04-01'],
        ['blind-date-housing-view', 'blind-date', 45, '2042-04-01']] });
      await jump(await dayOf('2042-04-01'), 18 * 60 + 44);
      await showCard(route, 'housing-follow-up', '집을 알아본 뒤', 'messages');
      assert.match(report.at(-1).hud, /퇴근길/, `노을 끝 뒤 카드의 자리 ${report.at(-1).hud}`);
      assert.match(report.at(-1).art, /^lifeMessagesWayNight[-.]/, `노을 끝 뒤 퇴근길 카드 그림 ${report.at(-1).art}`);
    } else if (route === 'invite45') {
      await open(url, { age: 45, date: '2042-02-28', facts: [...JIAN_ENDED, ['returned-board:seen', 'returned', 35, '2032-11-01'],
        ['returned-left:take', 'returned', 35, '2032-11-22']] });
      await choose(route, 'returned-wedding-invite', '못 간다고 답한다', 'returned-wedding-invite:skip', text => {
        assert.equal(text, '달리기 모임 단체 문자로 청첩장이 왔다. 모임 회원 둘이 토요일에 결혼한다. 문자를 돌린 사람은 연락 담당 지안이다.');
      });
    } else if (route === 'family55') {
      await open(url, { age: 55, date: '2052-09-06', facts: [['family-hospital-visit:accompany', 'family-care', 45, '2042-06-10']] });
      await choose(route, 'family-check-in', '읽고 넘긴다', 'family-check-in:read', text => {
        assert.ok(text.startsWith('십 년 전, 함께 병원에 다녀왔다. 휴대폰에 누나의 이름이 뜬다.'), text);
      });
    } else if (route === 'blind45') {
      const bankrupt45 = { kind: 'bankrupt', age: 45, date: '2042-06-02' };
      await open(url, { age: 45, date: '2042-06-09', facts: BLIND, account: { events: [bankrupt45], cash: -1_000_000 } });
      await choose(route, 'bridge-tell-45', '파산했다고 말한다', 'bridge-tell-45:tell', text => {
        assert.ok(text.startsWith('이 사람의 메시지다.'), text);
      });
      assert.equal((await progress()).facts.find(fact => fact.id === 'bridge-tell-45:tell').text,
        '파산했다고 답했다. 답은 한참 뒤에 왔다. “말씀해 주셔서 고마워요. 식사는 하셨어요?”');
    } else if (['stay55', 'exit55', 'stay55jian', 'exit55jian', 'exit55blind'].includes(route)) {
      const jian = route.endsWith('jian');
      const blind = route.endsWith('blind');
      await chrome.goto(url + 'fixture', 100);
      await open(url, { age: 55, facts: jian ? JIAN : blind ? BLIND : HAEWON });
      await choose(route, 'retire-offer-rumor', '자리로 돌아간다', 'retire-offer-rumor:seen');
      await choose(route, 'retire-offer-notice', '창을 닫는다', 'retire-offer-notice:seen');
      await choose(route, 'bridge-notice-dinner', jian || blind ? '조건을 같이 본다' : '조건을 읽어 준다', 'bridge-notice-dinner:read', text => {
        assert.ok(text.startsWith(jian ? '지안과 저녁을 먹다가' : blind ? '이 사람과 저녁을 먹다가' : '해원과 통화하다가'), text);
      });
      assert.ok((await progress()).ids.includes(`bridge-notice-with:${jian ? 'jian' : blind ? 'blind' : 'haewon'}`));
      await choose(route, 'retire-offer-meeting', '신청서를 받는다', 'retire-offer-meeting:take');
      if (route.startsWith('stay55')) {
        await choose(route, 'retire-offer-decide', '서랍에 넣는다', 'retire-offer-decide:drawer');
        await choose(route, 'bridge-notice-stay', '남는다고 보낸다', 'bridge-notice-stay:told', text => {
          assert.ok(text.includes(jian ? '정하면 말해 달라던 지안에게는 아직 말하지 않았다.' : '정하면 말하라던 해원에게는 아직 말하지 않았다.'), text);
        });
        assert.equal((await progress()).facts.find(fact => fact.id === 'bridge-notice-stay:told').text, jian
          ? '회사에 남는다고 보냈다. 지안이 답했다. “알았어. 말해 줬으니 됐어. 밥은 먹었어?”'
          : '회사에 남는다고 보냈다. 해원이 답했다. “접수. 다음 통화는 네가 먼저 걸어.”');
      } else {
        await choose(route, 'retire-offer-decide', '신청한다', 'retire-offer-decide:apply', undefined, undefined, async () => {
          await poll(() => chrome.eval(`!!document.querySelector('.exit-confirm')`), '희망퇴직 확인 창');
          await tap('신청하기', '.exit-confirm');
        });
        // 마지막 출근 카드는 퇴사가 발효되는 4월 30일 17:30에 생긴다
        await jump(await dayOf('2052-04-30'), 17 * 60 + 34);
        await poll(async () => (await progress()).windows.some(window => window.step === 'retire-offer-last-day'), '4월 30일 17:30');
        await choose(route, 'retire-offer-last-day', '건물을 나선다', 'retire-offer-last-day:seen');
        if (blind) {
          // 소개팅 상대 카드는 05-01 아침부터 05-03 09:00까지다. 이틀째에 열어도 제목과 결과가 그날과 맞는지 본다
          await jump(await dayOf('2052-05-02'), TIME_WAKE + 4);
          await reach('2052-05-02');
          await showCard(route, 'retirement', '출근 없는 아침', undefined, text => {
            assert.equal(text, '4월 30일이 마지막 출근이었다. 평일 오전이 비었다. 함께 동네를 한 바퀴 걸어 볼까.');
          });
          await tap('산책을 제안한다', options);
          await poll(async () => (await progress()).ids.includes('blind-date-retirement-walk'), 'blind-date-retirement-walk');
          assert.equal((await progress()).facts.find(fact => fact.id === 'blind-date-retirement-walk').text, '금요일 오전에 함께 산책하기로 했다.');
          await closeAfter('출근 없는 아침');
          await jump(await dayOf('2052-05-03'), 9 * 60 + 4);
          await reach('2052-05-03');
          assert.ok(await chrome.eval(`document.querySelector('.hud')?.textContent.includes('5월 3일 금')`), '산책 날은 5월 3일 금요일');
          await showCard(route, 'retirement-walk', '같이 동네 한 바퀴', undefined, text => {
            assert.equal(text, '같이 걷기로 한 날이다. 익숙한 길을 평일 오전에 함께 걸어 본다.');
          });
          await tap('같이 걷는다', options);
          await poll(async () => (await progress()).ids.includes('blind-date-retirement-walk-walk'), 'blind-date-retirement-walk-walk');
          assert.equal((await progress()).facts.find(fact => fact.id === 'blind-date-retirement-walk-walk').text, '회사를 나온 뒤 함께 동네를 걸었다.');
          await closeAfter('같이 동네 한 바퀴');
          console.log('  selected blind-date-retirement-walk → blind-date-retirement-walk-walk');
        } else if (jian) {
          await choose(route, 'running-retirement', '다음에 한다', 'running-retirement:defer', text => {
            assert.equal(text, '4월 30일이 마지막 출근이었다. 지안에게 희망퇴직했다는 이야기를 전할까.');
          });
        } else {
          await choose(route, 'reunion-retirement', '다음에 한다', 'reunion-retirement:defer', text => {
            assert.equal(text, '4월 30일이 마지막 출근이었다. 정하면 말하라던 해원에게 소식을 전할까.');
          });
        }
      }
    } else if (route === 'family67') {
      await open(url, { age: 67, date: '2064-05-08', facts: [['family-hospital-visit:accompany', 'family-care', 45, '2042-06-10', '누나와 병원에 다녀왔다.'],
        ['family-check-in:reply', 'family-care', 55, '2052-09-09', '다시 온 연락에 누나와 안부를 나눴다.']] });
      await choose(route, 'family-own-appointment', '누나에게 부탁한다', 'family-own-appointment:ask');
      await ending(route, '내 진료 일정에 맞춰 누나에게 도움을 부탁했다.');
    }
    const final = await progress();
    console.log('PASS', route, final.ids.filter(id => id.startsWith('bridge-')));
  }
  // 경로를 골라 돌리면 전체 기록을 덮지 않게 이름을 나눈다
  const name = requested.length === ROUTES.length ? 'report.json' : `report-${requested.join('-')}.json`;
  await writeFile(resolve(shots, name), JSON.stringify(report, null, 2));
  console.log('report', resolve(shots, name));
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

async function open(url, { age, date, facts = [], account = {}, marketSeed = SEED }) {
  await chrome.goto(url + 'fixture', 100);
  await chrome.eval('window.setStoryOffset(0)');
  await chrome.eval(`(${seed.toString()})(${JSON.stringify({ seed: marketSeed, age, facts, date, account })})`);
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
  assert.ok(window, `${step} 카드가 ${state.age}세에 열리지 않았다. ${JSON.stringify(state.windows.map(item => item.step))}`);
  if (window.from.day > state.clock.day || (window.from.day === state.clock.day && window.from.minute > state.clock.minute)) {
    await jump(window.from.day, window.from.minute + 4);
  }
  return window;
}

/** 이야기 카드를 기다려 배치·그림·본문 줄 수를 보고 캡처한 뒤 고른다. label이 없으면 첫 선택지를 누른다 */
async function choose(route, step, label, id, check, title, pick) {
  const window = await arrive(step);
  await showCard(route, step, title ?? window.title, window.art, check);
  const target = label ?? await chrome.eval(`document.querySelector('${options} button')?.textContent.trim()`);
  if (pick) await tap(target, options).then(pick);
  else await tap(target, options);
  if (id) await poll(async () => (await progress()).ids.includes(id), id);
  // 1안(2026-12-26 비교 시안): 기록을 남긴 선택은 같은 창에 그 글과 「확인」이 남는다. 닫아야 시간 연출과 다음 시각으로 간다.
  // 다2(bridge-tell-35)는 그 화면에서 새로고침하는 경로를 따로 본다
  if (id && step !== 'bridge-tell-35') await closeAfter(title ?? window.title);
  if (!id) await poll(() => chrome.eval(`![...document.querySelectorAll('.scene-event-card[role=dialog] h1')].some(h => h.innerText === ${JSON.stringify(title ?? window.title)})`), step + ' 닫힘');
  console.log('  selected', id ?? `${step} · ${target}`);
}

/** 고른 뒤 같은 창에 남은 글(1안)이 있으면 「확인」으로 닫는다. 숨은 기록은 글 없이 창이 바로 닫힌다 */
async function closeAfter(title) {
  const open = `[...document.querySelectorAll('.scene-event-card[role=dialog]')].find(d => d.querySelector('h1')?.innerText === ${JSON.stringify(title)})`;
  await poll(() => chrome.eval(`(d => !d || [...d.querySelectorAll('.ui-action')].map(b => b.textContent.trim()).join('|') === '확인')(${open})`), title + ' 뒷글');
  if (await chrome.eval(`!!${open}`)) {
    await tap('확인', '.scene-event-card[role=dialog]');
    await poll(() => chrome.eval(`!${open}`), title + ' 뒷글 닫힘');
  }
}

async function showCard(route, step, title, artKey, check) {
  await poll(async () => {
    const top = await chrome.eval('document.querySelector(".scene-event-card[role=dialog] h1")?.innerText');
    // 집 안 카드는 집 장면이 캔버스에 그려진 뒤에 열린다. 19:00에 카드 뒤가 퇴근길 골목으로 남지 않는다(2026-12-26)
    if (top === title && HOME_CARDS.has(step)) {
      const painted = await chrome.eval('document.getElementById("scene")?.dataset.painted');
      assert.match(painted ?? '', /^home/, `${title}: 카드가 열린 때 캔버스의 장면 ${painted}`);
    }
    if (top === title) return true;
    // 고르지 않은 채 시계를 넘기면 카드가 닫힐 시각에 시계가 서고 위 알림으로 남는다. 그 알림을 눌러 카드를 연다
    const held = await chrome.eval(`(() => {
      const btn = document.querySelector(${JSON.stringify(`button[aria-label="생활 · ${title} 보기"]`)});
      if (!btn) return;
      const { x, y, width, height } = btn.getBoundingClientRect();
      const point = { x: x + width / 2, y: y + height / 2 };
      if (btn.contains(document.elementFromPoint(point.x, point.y))) return point;
    })()`);
    if (held && !top) { await press(held); await sleep(330); return false; }
    await dismissIntervening(Boolean(top));
    return false;
  }, title);
  await checkLayout(chrome, `빈자리 · ${title}`, {
    root: '.scene-event-card[role="dialog"]',
    targets: ['h1', options],
    touch: ['.ui-header button', `${options} button`],
    scroll: ['.scene-event-content'],
  });
  const measured = await chrome.eval(`(${measureCard.toString()})('${options}')`);
  await check?.(measured.text);
  if (artKey === 'none') {
    await settleScene(chrome, title);
    assert.equal(await chrome.eval(`!!document.querySelector('.scene-event-card[role=dialog] img.life-illustration')`), false, `${title}: 그림이 없어야 한다`);
  } else {
    // 시계를 건너뛴 직후에는 시계 옆 글이 한 박자 늦게 바뀐다. 장면이 자리 잡은 뒤, 자리 글과 그림이 맞을 때까지 몇 초 더 본다
    await settleScene(chrome, title);
    let stem = await artAt(artKey);
    for (let tries = 0; tries < 40 && !new RegExp(`^${stem}[-.]`).test(await shownArt() ?? ''); tries++) {
      await sleep(200);
      stem = await artAt(artKey);
    }
    await expectCardArt(chrome, title, stem);
    if (artKey !== stem) console.log(`  그림 ${stem}`);
  }
  for (const choice of measured.choices) assert.equal(choice.lines, 1, `${title} 「${choice.label}」가 ${width}폭에서 ${choice.lines}줄이다.`);
  // 시트(시각·자리·그림 대조)에 쓰도록 시계 옆 글과 실제 그림 파일을 함께 남긴다
  const shown = await chrome.eval(`({ hud: document.querySelector('.hud .clock')?.innerText.replace(/\\s+/g, ' ').trim(),
    art: document.querySelector('.scene-event-card[role=dialog] img.life-illustration')?.currentSrc.split('/').pop() ?? null })`);
  // 집 안 카드(src/data/storyPlaces.ts HOME_STORY_CARDS)는 열린 분에 시계 옆도 「집」이다(19:00에 「퇴근길」로 남던 것)
  if (HOME_CARDS.has(step)) assert.match(shown.hud, / 집 /, `${title}: 시계 옆 ${shown.hud}`);
  report.push({ route, step, title, ...shown, lines: measured.lines, text: measured.text, choices: measured.choices.map(choice => choice.label) });
  console.log(`  ${title} 본문 ${measured.lines}줄`);
  await chrome.shot(resolve(shots, `${route}-${step}.png`));
}

/**
 * 카드 그림의 장면 이름. 휴대폰·고지서 그림은 연 때와 곳의 판(src/ui/phoneArt.ts phoneSceneAt)이다.
 * 자리는 구현의 판정을 다시 부르지 않고 화면의 시계 옆 글로 정한다. 그 글이 집·동네·출퇴근길이 아니면 사무실이다.
 * 그래서 밖에서 연 카드에 사무실 책상(lifeMessagesOffice, 저녁 사무실 lifeMessages)이 나오면 여기서 걸린다.
 */
async function artAt(artKey) {
  const scene = ART[artKey];
  if (!PHONE_ART.has(artKey)) return scene;
  // 저장된 시계는 화면보다 늦게 갱신되므로 시각·날짜도 화면 글에서 읽는다
  const hud = await chrome.eval(`(() => {
    const clock = document.querySelector('.hud .clock');
    return { time: clock?.querySelector('.crow > span:first-child')?.textContent.trim(),
      place: clock?.querySelector('.crow > span:last-child')?.textContent.trim(),
      date: clock?.querySelector(':scope > span:last-child')?.textContent.trim() };
  })()`);
  const [hh, mm] = hud.time.split(':').map(Number);
  const [, month, day] = hud.date.match(/(\d+)월 (\d+)일/).map(Number);
  const place = hud.place === '출근길' ? 'commute' : hud.place === '퇴근길' ? 'commuteHome' : NOT_OFFICE.has(hud.place) ? 'home' : 'office';
  const date = `2000-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return chrome.eval(`(${phoneSceneNow.toString()})(${JSON.stringify(scene)}, ${JSON.stringify(place)}, ${hh * 60 + mm}, ${JSON.stringify(date)})`);
}

function shownArt() {
  return chrome.eval(`document.querySelector('.scene-event-card[role=dialog] img.life-illustration')?.currentSrc.split('/').pop()`);
}

async function phoneSceneNow(scene, place, minute, date) {
  const [{ seasonOf }, { phoneSceneAt }] = await Promise.all([import('/src/engine/conditions.ts'), import('/src/ui/phoneArt.ts')]);
  return phoneSceneAt(scene, place, minute, seasonOf(date));
}

/** 카드 본문 문단(그림·제목 아래 글)의 줄 수와 선택지마다 글자 줄 수 */
function measureCard(optionsSelector) {
  const card = document.querySelector('.scene-event-card[role=dialog]');
  const count = node => {
    const tops = new Set();
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let text;
    while ((text = walker.nextNode())) {
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
    }
    return tops.size;
  };
  const body = [...card.querySelectorAll('.scene-event-content p')].find(p => !p.closest(optionsSelector) && p.textContent.trim().length > 20)
    ?? card.querySelector('.scene-event-content p');
  const choices = [...card.querySelectorAll(`${optionsSelector} button`)].map(button => {
    const label = button.querySelector('strong, b, span')?.textContent.trim() ?? button.textContent.trim();
    const node = button.querySelector('strong, b, span') ?? button;
    return { label, lines: count(node) };
  });
  return { text: body?.textContent.trim() ?? '', lines: body ? count(body) : 0, choices };
}

/** 장 마감 뒤 전환 컷을 끝까지 넘기며 문장과 줄 수를 모으고, 다음 나이의 아침으로 들어간다. */
async function transition(route, from, next) {
  const { deadline } = await progress();
  await jump(deadline.day, deadline.minute + 1);
  let current = await poll(() => chrome.eval(caption), from + '세 첫 컷');
  await tap('일시정지', controls);
  const lines = [];
  const record = async () => {
    const count = await chrome.eval(`(${captionLines.toString()})()`);
    lines.push({ text: current, lines: count });
    await chrome.shot(resolve(shots, `${route}-${from}-${next}-cut${lines.length}.png`));
  };
  await sleep(400);
  await record();
  while (!(await chrome.eval('!!document.querySelector(".chapter-arrival")'))) {
    await tap('다음 ›', controls);
    const value = await poll(async () => {
      if (await chrome.eval('!!document.querySelector(".chapter-arrival")')) return { done: true };
      const text = await chrome.eval(caption);
      return text && text !== current && { text };
    }, `${from}세 다음 컷`);
    if (value.done) break;
    current = value.text;
    await sleep(600);
    await record();
  }
  await poll(() => chrome.eval(`document.querySelector('.chapter-arrival h1')?.innerText === '${next}세의 아침'`), next + '세 결산');
  console.log(`  ${from}→${next}`, lines.map(item => `${item.lines}줄 ${item.text}`));
  return { lines };
}

function captionLines() {
  const node = document.querySelector('.chapter-interlude-copy p');
  if (!node) return 0;
  const tops = new Set();
  const range = document.createRange();
  range.selectNodeContents(node);
  for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
  return tops.size;
}

/** 67세 장 마감 → 엔딩 장면 → 일대기에서 그 줄을 찾아 줄 수를 잰다 */
async function ending(route, memory) {
  const { deadline } = await progress();
  await jump(deadline.day, deadline.minute + 1);
  await poll(async () => await chrome.eval('document.querySelector(".life-ending-scene")?.dataset.ready === "true"'), '엔딩 장면');
  await checkLayout(chrome, '엔딩 장면', { root: '.life-ending-scene', targets: ['.life-ending-scene-line'], touch: ['.life-ending-skip'] });
  const scene = await chrome.eval(`[...document.querySelectorAll('.life-ending-scene-line')].map(line => {
    const range = document.createRange();
    range.selectNodeContents(line);
    return { text: line.textContent.trim(), lines: new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top))).size };
  })`);
  report.push({ route, ending: scene });
  console.log('  엔딩 장면', scene.map(line => `${line.lines}줄 ${line.text}`));
  await chrome.shot(resolve(shots, `${route}-ending.png`));
  await tap('일대기 보기', '.life-ending-scene');
  const lines = await poll(() => chrome.eval(`(() => {
    const entry = [...document.querySelectorAll('.life-ending-chapter li')].find(row => row.querySelector('p')?.textContent === ${JSON.stringify(memory)});
    if (!entry) return null;
    entry.scrollIntoView({ block: 'center' });
    const range = document.createRange();
    range.selectNodeContents(entry.querySelector('p'));
    return new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top))).size;
  })()`), '일대기의 ' + memory);
  await sleep(300);
  await chrome.shot(resolve(shots, `${route}-memoir.png`));
  report.push({ route, memoir: memory, lines });
  console.log(`  일대기 「${memory}」 ${lines}줄`);
}

async function dayOf(date) {
  return chrome.eval(`(async () => (await import('/src/engine/chapterMarket.ts')).chapterMarketCalendar((await (await import('/src/ui/chapterStore.ts')).loadChapter()).progress.market).indexOf(${JSON.stringify(date)}))()`);
}

/** 그날 결산(20:00) 뒤로 옮긴다. 결산 기록으로 정하는 장면(다4·다5)은 이때 창이 생긴다 */
async function settle(date, step) {
  await jump(await dayOf(date), 20 * 60 + 5);
  await reach(date);
  await poll(async () => {
    await dismissIntervening(true);
    return (await progress()).windows.some(window => window.step === step);
  }, `${date} 결산 뒤 ${step}`);
}

async function closeSettlement(label) {
  let quiet = 0;
  await poll(async () => {
    await dismissIntervening(true);
    quiet = await chrome.eval(`document.body.innerText.includes('오늘의 결산')`) ? 0 : quiet + 1;
    if (quiet < 4) await sleep(250);
    return quiet >= 4;
  }, `${label} 결산 닫기`);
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
  const { blindDateWindows } = await import('/src/engine/blindDateWindows.ts');
  const { progress } = await loadChapter();
  const calendar = chapterMarketCalendar(progress.market);
  const deadline = chapterDeadline(calendar, progress.account.startDay);
  const ids = progress.facts.map(f => f.id);
  return { age: progress.age, phase: progress.phase, ids, deadline, clock: progress.play.clock.game,
    facts: progress.facts.map(({ id, text, date }) => ({ id, text, date })),
    windows: bundleWindows(progress.age, progress.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate, bookingDate, card }) => ({ step, from, until, weekendDate, bookingDate, title: card.title, art: card.art })),
    blind: blindDateWindows(progress.age, progress.account.startDay, deadline, ids, calendar, progress.account)
      .map(({ step, from, until }) => ({ step, from, until })) };
}

/**
 * life-v3 시장의 그 나이 저장을 심는다. 지난 나이는 아무 일 없이 지나간 것으로 둔다.
 * account: forced(그날 09:00 반대매매 한 줄), events(재기 기록), employment(직장 전이, date가 없으면 그 나이 첫날), cash.
 */
async function seed({ seed, age, facts, date, account }) {
  const [{ seededLifeMarketsV3 }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { LIFE_AGES }, { TIME }, { FIRST_EMPLOYER }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'), import('/src/data/employment.ts'),
  ]);
  const markets = seededLifeMarketsV3(seed);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index];
  date ??= market.entryDate;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('빈자리검수', market.entryDate, world);
  game.account.lifeEventAge = age;
  game.account.retired = age === 67;
  if (account.cash >= 0) game.account.cash = account.cash;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex], target: 0,
    date: markets[previousIndex].entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  // 시작 잔액은 지난 장의 마감 잔액과 같아야 한다. 날짜를 옮기기 전에 장을 연다.
  const start = createChapterProgress('bridge-ui-' + age, { market, age, target: 0 }, game.account);
  // 빚이 남은 잔액은 장을 연 뒤에 둔다(장 시작 잔액은 0 이상이어야 한다)
  if (account.cash < 0) game.account.cash = account.cash;
  const day = world.calendar.indexOf(date);
  if (day < 0) throw Error('Not a trading day ' + date);
  const at = { day, minute: TIME.wakeMinute + 5 };
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  if (account.forced) {
    game.account.ledger.push({ day: world.calendar.indexOf(account.forced), minute: 540, kind: 'sell', stock: 'mirae-chips',
      qty: 1, price: 1, amount: 1, forced: true });
  }
  if (account.events) {
    // 파산은 유예 → 파산 두 줄, 다 갚은 날은 recovered 한 줄. 금액은 검사 규칙(validRecoveryState)을 맞추는 값이다
    const events = account.events.flatMap(event => event.kind === 'bankrupt' ? [
      { kind: 'grace', age: event.age, date: event.date, minute: 1190, amount: 1 },
      { kind: 'bankrupt', age: event.age, date: event.date, minute: 1200, amount: 2, before: 4, liquidated: 0, adjusted: 2 },
    ] : [{ kind: event.kind, age: event.age, date: event.date, minute: 1200, amount: 0 }]);
    const recovered = events.some(event => event.kind === 'recovered');
    game.account.recovery = { phase: recovered ? 'recovered' : 'repaying', remaining: null, adjusted: 2, saved: 0, shifts: 0,
      firstRebuy: false, events };
  }
  if (account.employment) {
    // 이 나이의 전이는 그날 번호, 지난 나이의 전이는 날 번호를 쓰지 않는다(나이로 먼저 가른다)
    const transitions = account.employment.map(item => ({
      ...item.mode === 'employed' ? { mode: item.mode, employer: FIRST_EMPLOYER } : { mode: item.mode }, age: item.age,
      at: { day: item.age === age && item.date ? world.calendar.indexOf(item.date) : 0, minute: TIME.wakeMinute },
      date: item.date ?? markets[LIFE_AGES.indexOf(item.age)].entryDate,
    }));
    game.account.employment = { completedTradingDays: 0, ...game.account.employment, version: 1, history: transitions, applications: [] };
  }
  if (account.offer) {
    // 면접을 마치고 결과를 기다리는 지원 하나. 그날 아침 7시 30분에 최종 합격 연락이 온다
    const time = minute => ({ day, minute });
    game.account.employment.applications.push({ id: 'bridge-offer', employer: { id: 'saebom-logistics', name: account.offer },
      minSalary: 2_800_000, maxSalary: 3_300_000, experience: 4, source: 'direct', age, status: 'waiting',
      appliedAt: time(TIME.wakeMinute), appliedDate: date, interviewAt: time(TIME.wakeMinute),
      readyAt: time(TIME.wakeMinute + 30), deadline: time(TIME.wakeMinute + 30), deadlineDate: date, offerSalary: 3_000_000 });
  }
  sync(game.account, world, at);
  game.clock = { ...game.clock, game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const slot = { ...start, chapter: index + 1, revision: 3 * index, history, account: game.account, play: playState(game),
    facts: facts.map(([id, storyId, factAge, factDate, text = id]) => ({ id, storyId, kind: 'choice', age: factAge, date: factDate,
      chapter: LIFE_AGES.indexOf(factAge) + 1, text })) };
  if (!isChapterProgress(slot)) throw Error('Invalid bridge story fixture');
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
