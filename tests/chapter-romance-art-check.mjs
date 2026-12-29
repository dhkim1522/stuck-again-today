// 소개팅 상대·해원·지안 그림의 실제 화면 검사 (2.1 C1·C6).
//   npm run build:chapters && node tests/chapter-romance-art-check.mjs [판 이름,...]
// 실제 2.0 빌드에서 이야기 카드가 열리는 때의 저장을 이어하기로 열고, 카드에 새 그림이 잘리지 않고 다 들어오는지 본다.
// 판: 29세 같이 차 마시기, 29세 소개팅 주말, 29세 달리기 모임 안내, 67세 해원과 오래된 사진 보기(주말), 35세 오랜만에 차 한 잔, 35세 동기의 결혼식 초대(청첩장), 35세 결혼식 주말,
//     35세 해원과 걷기 주말·29세 지안과 걷기 주말(공원) × 390·320.
// 돌아보는 컷(35세 결혼식 reunionWedding, 29세 지안 running)은 tests/interlude-art-gallery.mjs처럼 실제 나이 전환 부품에 넣어 본다.
// 캡처는 ROMANCE_ART_SHOTS(기본 out/romance-art)에 둔다.
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = resolve(root, process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(root, process.env.ROMANCE_ART_SHOTS ?? 'out/romance-art');
const database = 'stuck-again-today-chapters';
const endpoint = { host: '127.0.0.1', port: 0 };
const only = process.argv[2]?.split(',');
const SIZES = [[390, 844], [320, 568]];

// 그림마다 꼭 보여야 하는 곳(원본 좌표). 카드가 그림을 잘라 내면 이 칸이 빠지는지 본다
const KEEP = {
  blindDateFirst: { face: [370, 10, 550, 185], cup: [370, 290, 525, 392] },
  lifeRomanceReunion: { hand: [520, 150, 760, 235], cups: [70, 205, 770, 330], hair: [650, 0, 870, 60] },
  lifeReunionInvite: { invite: [380, 115, 725, 345], envelope: [200, 15, 530, 325] },
  park: {},
  blindDateReunion: { face: [340, 10, 470, 135], cups: [345, 260, 815, 380] },
  blindDateQuestion: { face: [330, 20, 560, 270], lamp: [650, 0, 730, 90] },
  lifeMessages: {},
  lifeRunningNotice: { notice: [470, 20, 795, 365] },
  lifeReunionOldPhotos: {},
  blindDateHome: {}, blindDateClosing: {}, lifeForkApartment: {}, lifeMessagesHome: {}, lifeMessagesOffice: {}, lifeMessagesHomeNight: {},
};
const bd = (step, result) => ({ blindDate: [step, result] });
const bundle = (step, result) => ({ bundle: [step, result] });
const CASES = [
  { id: 'tea', age: 29, title: '같이 차 마시기', art: 'blindDateFirst', step: 'tea',
    facts: [bd('offer', 'yes'), bd('weekend', 'yes'), bd('contact', 'yes')] },
  // 주말 장소 고르기의 작은 그림은 공통 부품(WeekendPlaceButton)이 가운데를 잘라 낸다. 소개팅은 얼굴만 남는지 본다
  { id: 'weekend', age: 29, weekend: '소개팅', art: 'blindDateFirst', step: 'weekend', keep: ['face'], facts: [bd('offer', 'yes')] },
  { id: 'reunion', age: 35, title: '오랜만에 차 한 잔', art: 'blindDateReunion', step: 'reunion',
    earlier: [bd('offer', 'yes'), bd('weekend', 'yes'), bd('contact', 'yes'), bd('tea', 'yes'), bd('continue', 'occasional')],
    facts: [bd('reconnect', 'yes')] },
  // 청첩장만 받은 단계라 식장 그림 대신 책상 위 청첩장을 쓴다
  { id: 'invite', age: 35, title: '동기의 결혼식 초대', art: 'lifeReunionInvite', step: 'reunion-offer', facts: [] },
  // 해원 그림은 얼굴이 없어(설명서) 작은 그림에서 지킬 칸을 두지 않고 보이는 범위만 남긴다
  { id: 'wedding', age: 35, weekend: '결혼식', art: 'lifeRomanceReunion', step: 'reunion-wedding', keep: [], facts: [bundle('reunion-offer', 'yes')] },
  // 동네를 걷는 주말은 식장·운동화 그림 대신 동네 공원 그림(102×112 도트)을 쓴다
  { id: 'walk', age: 35, weekend: '해원과 걷기', art: 'park', size: [102, 112], step: 'reunion-walk',
    facts: [bundle('reunion-offer', 'yes'), bundle('reunion-wedding', 'yes'), bundle('reunion-contact', 'yes')] },
  { id: 'runwalk', age: 29, weekend: '지안과 천천히 걷기', art: 'park', size: [102, 112], step: 'running-walk',
    facts: [bundle('running-offer', 'yes'), bundle('running-first-run', 'yes'), bundle('running-second-offer', 'yes'),
      bundle('running-second-run', 'yes'), bundle('running-schedule', 'yes')] },
  // 지안을 만나기 전이라 함께 달린 뒤의 벤치 대신 동네 게시판의 안내문을 쓴다
  { id: 'notice', age: 29, title: '동네에 달리기 모임이 생겼다', art: 'lifeRunningNotice', step: 'running-offer', facts: [] },
  // 67세에 다시 보는 사진이라 35세 식장 그림 대신 탁자 위 앨범을 쓴다. 작은 그림은 가운데만 남아 지킬 칸을 두지 않는다
  // 35세 「앞으로도 만날까요」는 산책한 주말 다음 월요일 아침에 뜨고 판 끝까지 남는다. 겨울에는 눈 내린 산책길(C3), 봄에는 사무실 휴대폰 그림(N2, 08:05).
  // 사무실에서 여는 카드라 모든 판이 그 주말 뒤에 온 메시지로 읽힌다
  ...[['question', 'blindDateQuestion'], ['question-april', 'lifeMessagesOffice', '2032-04']].flatMap(([id, art, month]) => [false, true].map((v3) => ({
    id: v3 ? id + '-v3' : id, age: 35, title: '앞으로도 만날까요', art, month, v3, step: 'relationship',
    // 새 판에서 답을 여러 주 미루면 미뤄 둔 메시지로 읽히는 글로 바뀐다
    text: v3 && month ? '답장을 미룬 사이' : '주말에 같이 걸은 사람의 메시지다.',
    earlier: [bd('offer', 'yes'), bd('weekend', 'yes')],
    facts: [bd('reconnect', 'walk'), bd('reunion', 'walk'), bd('reunion-follow-up', 'weekend'), bd('reunion-weekend', 'walk')] }))),
  // 45세 4월 저녁 집 이야기: 사귀는 판은 둘이 앉은 식탁(C4), 가끔 보는 판의 안부 글은 지금의 집 그림
  { id: 'april', age: 45, title: '오랜만에 꺼낸 이야기', art: 'blindDateHome', step: 'april',
    earlier: [bd('offer', 'yes'), bd('weekend', 'yes'), bd('relationship', 'dating')], facts: [] },
  { id: 'april-occasional', age: 45, title: '오랜만에 꺼낸 이야기', art: 'lifeForkApartment', step: 'april',
    text: '예전에 만났던 사람에게 안부가 왔다.', earlier: [bd('offer', 'yes'), bd('weekend', 'yes'), bd('relationship', 'occasional')], facts: [] },
  // 67세 11월 16일 저녁, 함께 가기로 한 폐점 전 카페(C5)
  { id: 'closing-visit', age: 67, title: '다시 펼친 메뉴판', art: 'blindDateClosing', step: 'closing-visit',
    earlier: [bd('offer', 'yes'), bd('weekend', 'yes'), bd('relationship', 'dating')], facts: [bd('closing', 'together')] },
  // 67세 연락 카드는 은퇴 뒤 집에서 받는 메시지라 집 휴대폰(C10)
  { id: 'reunion-old-offer', age: 67, title: '해원과 오래된 사진을 볼까', art: 'lifeMessagesHome', step: 'reunion-old-offer',
    earlier: [bundle('reunion-relationship', 'dating')], facts: [] },
  // 같은 카드는 금요일 장 마감까지 열려 있어 가을 저녁에도 연다. 그때는 집의 저녁·밤 식탁(N4-1)이다 (src/ui/phoneArt.ts)
  { id: 'reunion-old-offer-evening', age: 67, title: '해원과 오래된 사진을 볼까', art: 'lifeMessagesHomeNight', step: 'reunion-old-offer',
    minute: 19 * 60 + 30, earlier: [bundle('reunion-relationship', 'dating')], facts: [] },
  // 노을(가을 17:50) 전에 연 카드는 열려 있는 동안 시계가 노을을 넘어가도 연 때의 그림(C10)을 둔다.
  // 이어하기 동안 몇 분이 흐르므로 10분 앞에서 연다
  { id: 'reunion-old-offer-dusk', age: 67, title: '해원과 오래된 사진을 볼까', art: 'lifeMessagesHome', step: 'reunion-old-offer',
    minute: 17 * 60 + 40, holdPast: 17 * 60 + 52, earlier: [bundle('reunion-relationship', 'dating')], facts: [] },
  { id: 'oldphotos', age: 67, weekend: '해원과 오래된 사진 보기', art: 'lifeReunionOldPhotos', keep: [], step: 'reunion-old-photos',
    facts: [bundle('reunion-old-offer', 'yes')] },
].filter((item) => !only || only.includes(item.id));

// 격리된 fixture 문서에서 돈다. 이야기 사실을 넣은 저장을 만들고, 맡은 카드의 창이 열린 직후로 시계를 맞춘다
async function seedStory(database, want, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket, chapterMarketCalendar }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { sync }, { chapterDeadline, LIFE_AGES }, { blindDateWindows, blindDateFactId },
    { bundleWindows, bundleFactId }, { BUNDLE_CARD_LIST }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/blindDateWindows.ts'), import('/src/engine/lifeStoryBundle.ts'),
    import('/src/data/lifeStoryBundle.ts'),
  ]);
  const index = LIFE_AGES.indexOf(want.age);
  // 새 판은 이야기 창이 열리는 첫 시드를 쓴다(재회 만남은 열 판에 한 판쯤 빠진다)
  let markets = lifeMarkets;
  if (want.v3) {
    const { seededLifeMarketsV3 } = await import('/src/data/lifeMarkets.ts');
    const earlyIds = (want.earlier ?? []).concat(want.facts).filter((spec) => spec.blindDate).map((spec) => blindDateFactId(...spec.blindDate));
    for (let i = 1; ; i++) {
      if (i > 50) throw new Error(`${want.id}: 새 판 시드를 찾지 못했다`);
      markets = seededLifeMarketsV3(i.toString(16).padStart(32, 'a'));
      const probe = openChapterMarket(markets[index], HOLIDAYS);
      const probeGame = newGame('그림검수', markets[index].entryDate, probe.world);
      const probeCut = chapterDeadline(probe.world.calendar, probeGame.account.startDay);
      if (blindDateWindows(want.age, probeGame.account.startDay, probeCut, earlyIds, chapterMarketCalendar(markets[index]), probeGame.account)
        .some((w) => w.step === want.step)) break;
    }
  }
  const market = markets[index];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('그림검수', market.entryDate, world);
  const { account } = game;
  const cutoff = chapterDeadline(world.calendar, account.startDay);
  const cash = 5_000_000;
  account.cash = account.base = cash;
  account.lifeEventAge = want.age;
  account.lifeEventDays = cutoff.day - account.startDay + 1;
  if (index === 0) account.firstDayDinner = account.firstWeekStories = true;
  const fact = (spec, chapter, age, date) => {
    if (spec.blindDate) {
      const [step, result] = spec.blindDate;
      return { id: blindDateFactId(step, result), storyId: 'blind-date', personId: 'blind-date-match', kind: 'choice', chapter, age, date, text: '그림 검수' };
    }
    const [step, result] = spec.bundle;
    const story = BUNDLE_CARD_LIST[step].story;
    return { id: bundleFactId(step, result), storyId: story, kind: 'choice', chapter, age, date, text: '그림 검수' };
  };
  const history = [];
  const facts = [];
  for (let i = 0; i < index; i++) {
    const before = markets[i];
    const opened = openChapterMarket(before, HOLIDAYS);
    const at = chapterDeadline(opened.world.calendar, opened.entryDay);
    const date = opened.world.calendar.dateOf(at.day);
    history.push({ chapter: i + 1, age: LIFE_AGES[i], market: before, startCash: cash, target: 0, date, reason: 'deadline', annual: true,
      quote: { at, target: 0, cashBefore: cash, cashAfter: cash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
      choice: { id: 'keep', cost: 0 } });
    // 앞 판의 기록은 한 번만 남긴다(같은 기록이 두 판에 있으면 저장 형식이 맞지 않다). 바로 앞 판에 둔다
    if (i === index - 1) facts.push(...(want.earlier ?? []).map((spec) => fact(spec, i + 1, LIFE_AGES[i], opened.world.calendar.dateOf(opened.entryDay + 10))));
  }
  const entryDate = world.calendar.dateOf(account.startDay);
  facts.push(...want.facts.map((spec) => fact(spec, index + 1, want.age, entryDate)));
  const ids = facts.map((f) => f.id);
  const calendar = chapterMarketCalendar(market);
  const windows = [...blindDateWindows(want.age, account.startDay, cutoff, ids, calendar, account),
    ...bundleWindows(want.age, account, cutoff, ids, calendar)];
  const window = windows.find((w) => w.step === want.step);
  if (!window) throw new Error(`${want.id}: ${want.step} 창이 없다 ${JSON.stringify(windows.map((w) => w.step))}`);
  let day = window.from.day;
  // month를 주면 창이 열린 채 그 달의 첫 거래일 같은 시각으로 옮긴다
  while (want.month && !calendar.dateOf(day).startsWith(want.month)) day++;
  // minute을 주면 그날 그 시각에 연다(창이 그날 열려 있어야 한다)
  const at = { day, minute: want.minute ?? window.from.minute + 3 };
  // 차 약속처럼 그날 저녁에만 열리는 창이 있어 날짜가 아니라 시각으로 견준다
  if (at.day > window.until.day || (at.day === window.until.day && at.minute >= window.until.minute)) {
    throw new Error(`${want.id}: ${want.month ?? '여는 날'}에는 창이 닫혔다 ${JSON.stringify({ at, until: window.until })}`);
  }
  sync(account, world, at);
  const start = createChapterProgress('romance-art-check-' + want.id, { market, age: want.age, target: 0 }, account);
  // 67세 판은 실제 나이 전환(chooseChapterLife)처럼 은퇴한 계좌다. 낮에도 집이다(첫 판 모양으로 만든 뒤에 표시한다)
  account.retired = want.age === 67;
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 };
  game.lastSeen = { at, total: account.cash };
  game.seen.push(...account.days.map((rec) => 'settle:' + rec.day));
  const slot = { ...start, chapter: index + 1, startCash: cash, history, revision: 3 * history.length, account, facts, play: playState(game) };
  if (!isChapterProgress(slot)) throw new Error(`${want.id}: 저장 형식이 맞지 않다`);
  await writeSlot(database, slot);
  return { date: calendar.dateOf(at.day), minute: at.minute, step: window.step, from: window.from, until: window.until,
    seed: world.calendar.lifeMarketSeed };
}

async function slot(database, value) {
  const db = await new Promise((done, fail) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
  try {
    return await new Promise((done, fail) => {
      const transaction = db.transaction('progress', 'readwrite');
      const result = transaction.objectStore('progress').put(value, 'current');
      transaction.oncomplete = () => done(result.result);
      transaction.onabort = () => fail(transaction.error);
      transaction.onerror = () => fail(transaction.error);
    });
  } finally { db.close(); }
}

// 맨 앞 창의 제목을 읽고, 맡은 카드가 아니면 닫는다. 맡은 카드면 그림이 어떻게 들어갔는지 돌려준다
async function frontCard(want) {
  const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.offsetParent !== null);
  const front = dialogs.at(-1);
  if (!front) return { state: 'none' };
  const label = front.getAttribute('aria-label') ?? front.querySelector('h1, h2')?.textContent ?? '';
  const target = want.title ? label.includes(want.title) : front.textContent.includes(want.weekend);
  if (!target) {
    const close = [...front.querySelectorAll('button')].find((b) => /닫기$/.test(b.getAttribute('aria-label') ?? '') ||
      ['확인', '이번에는 쉰다'].includes(b.textContent.trim()));
    close?.click();
    return { state: 'other', label, closed: Boolean(close) };
  }
  // 주말 장소는 맡은 장소 버튼 안의 그림만 본다(다른 장소도 같은 그림을 쓸 수 있다)
  const scope = want.weekend ? [...front.querySelectorAll('button')].filter((b) => b.textContent.includes(want.weekend)) : [front];
  // 이름이 겹치는 판(lifeMessagesHome과 lifeMessagesHomeNight)을 가르게 파일 이름 끝(해시 앞의 -, 또는 확장자 .)까지 본다
  const images = scope.flatMap((node) => [...node.querySelectorAll('img')]).filter((img) => new RegExp(`/${want.art}[-.]`).test(img.currentSrc));
  const img = images[0];
  if (!img || !img.complete || !img.naturalWidth) return { state: 'loading', label };
  const box = img.getBoundingClientRect();
  const style = getComputedStyle(img);
  // object-fit에 따라 원본에서 보이는 칸을 구한다
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  let visible = [0, 0, nw, nh];
  if (style.objectFit === 'cover') {
    const scale = Math.max(box.width / nw, box.height / nh);
    const w = box.width / scale;
    const h = box.height / scale;
    const [px, py] = style.objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    visible = [(nw - w) * px, (nh - h) * py, (nw - w) * px + w, (nh - h) * py + h];
  }
  // 카드 안에서 그림이 잘려 보이지 않는지(넘치는 부모에 가리는지)도 본다
  let clipped = false;
  for (let parent = img.parentElement; parent && parent !== front.parentElement; parent = parent.parentElement) {
    const p = parent.getBoundingClientRect();
    const overflow = getComputedStyle(parent).overflow;
    if (overflow !== 'visible' && (box.left < p.left - 0.5 || box.right > p.right + 0.5)) clipped = true;
  }
  return { state: 'ready', label, text: want.text ? front.textContent.includes(want.text) : undefined, src: img.currentSrc.replace(location.origin, ''), natural: [nw, nh],
    box: [Math.round(box.left), Math.round(box.top), Math.round(box.width), Math.round(box.height)],
    fit: style.objectFit, visible: visible.map(Math.round), clipped, count: images.length };
}

// 실제 나이 전환 부품(Stage·ChapterInterlude)에 맡은 컷과 제품 자막을 넣어 그린다
async function showInterlude(art) {
  // React는 제품 코드가 받는 사전 묶음 주소를 그대로 써서 한 벌만 불러온다
  const dep = async (file, name) => {
    const code = await (await fetch(file)).text();
    const url = code.match(new RegExp(`from\\s*"([^"]*/deps/${name}\\.js[^"]*)"`))?.[1];
    if (!url) throw new Error(`${file}에서 ${name} 주소를 찾지 못했다`);
    const mod = await import(url);
    return mod.default ?? mod; // 사전 묶음은 CommonJS를 기본 내보내기로 싼다
  };
  const [{ createElement }, { createRoot }, { Stage }, { ChapterInterlude }, { INTERLUDE_ART, INTERLUDE_CLIPS }] = await Promise.all([
    dep('/src/main.tsx', 'react'), dep('/src/main.tsx', 'react-dom_client'), import('/src/ui/App.tsx'),
    import('/src/ui/ChapterInterlude.tsx'), import('/src/data/chapterInterludeClips.ts'),
    import('/src/ui/style.css'), import('/src/ui/console-ui.css'), import('/src/ui/chapterJourney.css'),
  ]);
  const clip = INTERLUDE_CLIPS.find((clip) => clip.art === art);
  const shot = { ...INTERLUDE_ART[art], text: clip.text };
  const host = document.body.appendChild(document.createElement('div'));
  host.id = 'root';
  createRoot(host).render(createElement(Stage, null, createElement(ChapterInterlude, {
    shots: [shot, shot, shot], pending: false, failed: false, onComplete() {}, onClose() {},
  })));
  return { text: shot.text, alt: shot.alt };
}

await access(resolve(build, 'index.html'));
await mkdir(shots, { recursive: true });
let fixtures;
let app;
let browser;
const results = [];
try {
  fixtures = await createServer({
    root, mode: 'chapters', logLevel: 'error', cacheDir: resolve(root, 'out/vite-romance-art-check'),
    server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    appType: 'custom',
    plugins: [{ name: 'romance-art-fixture-pages', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>Romance art fixture</title>');
      });
    } }],
  });
  app = await preview({
    root, mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint,
    plugins: [{ name: 'serve-romance-fixtures-on-game-origin', configurePreviewServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|docs\/pixel\/|out\/vite-romance-art-check\/|@)/.test(request.url)) fixtures.middlewares(request, response, next);
        else next();
      });
    } }],
  });
  const url = app.resolvedUrls.local[0];
  for (const item of CASES) {
    for (const [width, height] of SIZES) {
      const name = `${item.id}-${width}`;
      browser = await launch({ width, height, port: 9400 + Math.floor(Math.random() * 400) });
      await browser.send('Network.enable');
      await browser.send('Network.setBypassServiceWorker', { bypass: true });
      await browser.goto(url + 'fixture', 150);
      const seeded = await browser.eval(`(${seedStory})(${JSON.stringify(database)}, ${JSON.stringify(item)}, (${slot}))`);
      await browser.goto(url, 400);
      for (let i = 0; i < 40 && !(await browser.clickExact('이어하기')); i++) await sleep(150);
      let card;
      const passed = [];
      for (let i = 0; i < 80; i++) {
        card = await browser.eval(`(${frontCard})(${JSON.stringify(item)})`);
        if (card.state === 'ready') break;
        if (card.state === 'other') passed.push(card.label);
        // 주말 약속은 금요일 밤 잠자기를 누르면 열리는 주말 장소 고르기에 나온다
        if (card.state === 'none' && item.weekend && i > 6 && i % 6 === 0) await browser.clickExact('잠자기');
        await sleep(card.state === 'other' ? 500 : 150);
      }
      await sleep(600);
      const file = resolve(shots, `${name}.png`);
      await browser.shot(file);
      const clock = await browser.eval('document.querySelector(".clock")?.innerText.replace(/\\s+/g, " ").trim()');
      const errors = browser.logs.filter((line) => /^(error|EXCEPTION)/.test(line));
      results.push({ name, file });
      console.log(name, JSON.stringify({ clock, seeded: { date: seeded.date, minute: seeded.minute, seed: seeded.seed }, passed, card }));
      assert.equal(card.state, 'ready', `${name}: ${item.title ?? item.weekend} 카드에 그림이 없다`);
      const [nw, nh] = card.natural;
      assert.deepEqual([nw, nh], item.size ?? [900, 400], `${name}: 그림 크기`);
      assert.ok(!card.clipped, `${name}: 카드가 그림을 가린다`);
      if (item.text) assert.ok(card.text, `${name}: 카드 글이 「${item.text}」로 시작하지 않는다`);
      for (const [part, [x0, y0, x1, y1]] of Object.entries(KEEP[item.art]).filter(([part]) => !item.keep || item.keep.includes(part))) {
        const [vx0, vy0, vx1, vy1] = card.visible;
        assert.ok(vx0 <= x0 && vy0 <= y0 && vx1 >= x1 && vy1 >= y1, `${name}: ${part}이(가) 잘린다 ${JSON.stringify(card.visible)}`);
      }
      if (item.holdPast) {
        // 시계가 holdPast를 넘을 때까지 두었다가, 같은 카드에 같은 그림이 남았는지 본다
        let passedMinute;
        for (let i = 0; i < 150; i++) {
          const text = await browser.eval('document.querySelector(".clock")?.innerText ?? ""');
          const [, hh, mm] = text.match(/(\d{1,2}):(\d{2})/) ?? [];
          passedMinute = hh === undefined ? undefined : Number(hh) * 60 + Number(mm);
          if (passedMinute >= item.holdPast) break;
          await sleep(200);
        }
        assert.ok(passedMinute >= item.holdPast, `${name}: 시계가 ${item.holdPast}분을 넘지 않았다 (${passedMinute})`);
        const after = await browser.eval(`(${frontCard})(${JSON.stringify(item)})`);
        console.log(name, '시각이 넘어간 뒤', JSON.stringify({ minute: passedMinute, src: after.src }));
        assert.equal(after.state, 'ready', `${name}: 시각이 넘어간 뒤 그림이 바뀌었다`);
        assert.equal(after.src, card.src, `${name}: 시각이 넘어간 뒤 그림`);
        await browser.shot(resolve(shots, `${name}-after.png`));
      }
      assert.deepEqual(errors, [], `${name}: 콘솔 오류`);
      browser.close();
      browser = undefined;
    }
  }
  // 세로 컷(195×422)은 다 들어온다. 자막은 아래 3분의 1에 놓인다
  const INTERLUDES = [
    { id: 'interlude', art: 'reunionWedding', src: 'chapter-interlude/reunionWedding', size: [195, 422] },
    { id: 'running', art: 'running', src: 'chapter-interlude/running', size: [195, 422] },
  ].filter((item) => !only || only.includes(item.id));
  for (const item of INTERLUDES) {
    for (const [width, height] of SIZES) {
      const name = `${item.id}-${width}`;
      browser = await launch({ width, height, port: 9400 + Math.floor(Math.random() * 400) });
      await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await browser.goto(url + 'fixture', 150);
      await browser.eval(`(${showInterlude})(${JSON.stringify(item.art)})`);
      let still;
      for (let i = 0; i < 80; i++) {
        still = await browser.eval(`(() => {
          const img = document.querySelector('.chapter-interlude img[data-kind="still"][data-ready="true"]');
          if (!img?.naturalWidth) return null;
          const box = img.getBoundingClientRect();
          return { src: img.currentSrc.replace(location.origin, ''), natural: [img.naturalWidth, img.naturalHeight],
            box: [box.left, box.top, box.width, box.height].map(Math.round), fit: getComputedStyle(img).objectFit,
            alt: img.alt, text: document.querySelector('.chapter-interlude-copy p')?.textContent };
        })()`);
        if (still) break;
        await sleep(100);
      }
      await sleep(600);
      const file = resolve(shots, `${name}.png`);
      await browser.shot(file);
      results.push({ name, file });
      console.log(name, JSON.stringify(still));
      assert.ok(still?.src.includes(item.src), `${name}: ${item.art} 컷이 없다 ${still?.src}`);
      assert.deepEqual(still.natural, item.size, `${name}: 컷 크기`);
      browser.close();
      browser = undefined;
    }
  }
} finally {
  browser?.close();
  await new Promise((done) => (app ? app.httpServer.close(done) : done()));
  await fixtures?.close();
}

// 폭마다 한 장으로 묶는다
for (const [w, h] of SIZES) {
  const row = results.filter((r) => r.name.endsWith('-' + w));
  if (!row.length) continue;
  const gap = 12;
  const sheet = resolve(shots, `sheet-${w}.jpg`);
  await sharp({ create: { width: row.length * (w + gap) - gap, height: h, channels: 3, background: '#000' } })
    .composite(row.map((r, i) => ({ input: r.file, left: i * (w + gap), top: 0 }))).jpeg({ quality: 82 }).toFile(sheet);
  console.log('묶음', sheet, row.map((r) => r.name.slice(0, -String(w).length - 1)).join(' · '));
}
console.log(`통과 · ${results.length}장 · ${shots}`);
