// npm run build:chapters && node tests/chapter-reopen-life-events-check.mjs
// LIFE_WIDTH=320 또는 390, LIFE_BUILD와 LIFE_SHOTS로 빌드와 캡처 경로를 지정할 수 있다.
// LIFE_CHOICE_REFERENCE=1이면 이전 빌드의 선택 버튼 차이를 허용하고 전후 비교 캡처를 남긴다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const width = Number(process.env.LIFE_WIDTH ?? 320);
assert.ok(width === 320 || width === 390);
const height = width === 320 ? 568 : 844;
const reference = process.env.LIFE_CHOICE_REFERENCE === '1';
const shots = resolve(process.env.LIFE_SHOTS ?? `out/reopen-life-events/${width}`);
const address = { host: '127.0.0.1', port: 0 };
const menu = '.chapter-more';
const schedule = '.chapter-schedule';
const alert = '.alert';
const modal = '.event-layer.life [role="dialog"]';
const dismissLife = `${modal} [aria-label="생활 카드 닫기"]`;
const dinner = '동기가 저녁을 먹자고 했다';
const offer = '동기가 소개팅을 제안했다';
const message = '동기의 저녁 연락';
const stockSearch = '.sheet.open .discover-list input';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const hasTitle = (selector, title) => `${query(selector)}?.textContent.includes(${JSON.stringify(title)})`;
const row = key => `${schedule} [data-life-id^="${key}"]`;

let source, app, page;
try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null },
    plugins: [{ name: 'life-schedule-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>생활 일정 검수</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: process.env.LIFE_BUILD ?? 'out/chapters' }, preview: address,
    plugins: [{ name: 'life-schedule-fixture-origin', configurePreviewServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  page = await launch({ width, height, port: Number(process.env.CHROME_PORT ?? 19654) });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => Number(sessionStorage.lifeScheduleTime || ${Date.now()})` });
  await mkdir(shots, { recursive: true });

  const marketHeadline = await enter('market-headline');
  await tap('.peek-row');
  await tap('.sheet.open [aria-label="주식 메뉴"] button:last-child');
  await tap(`.news-feed button[data-news-id=${JSON.stringify(marketHeadline.articleId)}]`);
  const headline = '.event-layer.brk .why .hd';
  await waitFor(hasTitle(headline, '광고천재, 세계 광고제 대상… 라면 광고 하나로'), '광고천재 공식 발표');
  const headlineLines = await renderedLines(headline);
  if (!reference) assert.ok(headlineLines.at(-1).trim().includes(' '), `속보 제목의 줄바꿈: ${headlineLines.join(' / ')}`);
  await choiceShot('market-headline', '.event-layer.brk .nw');
  await tap('.event-layer.brk .news-actions button', '닫기');
  await tap('.sheet.open [aria-label="주식 닫기"]');

  await enter('weekend-summary');
  const activityResult = '.back .back-body > .box > .t11';
  await waitFor(hasTitle(activityResult, '메뉴판을 세 번 읽고'), '소개팅을 다녀온 주말 요약');
  const resultText = await page.eval(`${query(activityResult)}.textContent`);
  const resultLines = await renderedLines(activityResult);
  if (!reference) assert.equal(resultLines.map(line => line.trim()).join(' '), resultText, '주말 활동 결과가 어절 경계에서만 줄바꿈됨');
  await choiceShot('weekend-summary', '.back .sum');

  const first = await enter('first');
  await waitFor(hasTitle(modal, dinner), '첫날의 실제 저녁 카드');
  await tap(dismissLife);
  const banner = `button${alert}[aria-label^="생활 · ${dinner}"]`;
  await waitFor(exists(banner), '선택 보류 뒤 기존 배너');
  await tap(banner);
  await waitFor(hasTitle(modal, dinner), '배너에서 같은 카드 열기');
  assert.ok(!await page.eval(exists(banner)), '실제 확인 때 배너 제거');
  await tap(dismissLife);
  await waitFor(`!${query(modal)}`, '선택 없이 닫기');
  assert.ok(!await page.eval(exists(banner)), '같은 배너 다시 표시하지 않음');
  await openSchedule();
  await checkLayout(page, '선택을 보류한 생활 일정', { root: menu, touch: [row('card:')] });
  await page.shot(resolve(shots, 'pending-dinner.png'));
  await tap(row('card:'));
  await waitFor(hasTitle(modal, dinner));
  await page.eval('history.back()');
  await waitFor(`document.activeElement === ${query(row('card:'))}`, '뒤로 가면 같은 일정 행에 초점 복귀');
  await tap(row('card:'));
  await waitFor(hasTitle(modal, dinner));
  const dinnerStyles = await choiceStyles();
  assert.equal(await page.eval(`${query(modal + ' .choice-meta .choice-duration')}?.textContent`), '1시간 30분');
  assert.equal(await page.eval(exists(modal + ' .btns .choice-duration')), false, '저녁 소요 시간은 제목 위에 표시');
  await choiceShot('dinner-card');
  await tap(`${modal} .ui-action`, '같이 먹는다');
  await waitFor(exists('.settle-modal'), '소요 시간 뒤 20시 결산');
  const paid = await waitFor(`${readProgress()}.then(p => p?.account?.cards?.find(c => c.key === ${JSON.stringify(first.key)} && c.choice === 0) && p)`);
  assert.deepEqual(paid.play.clock.game, { day: first.day, minute: 1200 });
  assert.deepEqual(paid.account.ledger.filter(entry => entry.card === 'coworker-dinner').map(entry => entry.amount), [-28_000]);
  await tap('.settle-modal button', '닫기');
  await openSchedule();
  assert.ok(!await page.eval(exists(row('card:'))), '확정된 생활 카드 제거');
  console.log('첫날 저녁 배너 확인 → 일정 재열기 → 뒤로 가기 → 90분과 28,000원 한 번 → 결산');

  await enter('stories');
  await waitFor(hasTitle(modal, message), '같은 시각에 열린 장기 이야기 첫 번째');
  await tap(dismissLife);
  await waitFor(hasTitle(modal, offer), '같은 시각에 열린 장기 이야기 두 번째');
  await tap(dismissLife);
  await waitFor(hasTitle(alert, message), '첫 장기 이야기 배너');
  await tap(`button${alert}`);
  await waitFor(hasTitle(modal, message), '배너에서 같은 장기 이야기');
  await tap(dismissLife);
  await waitFor(hasTitle(alert, offer), '다른 이야기 배너가 남음');
  await openSchedule();
  assert.ok(await page.eval(hasTitle(row('story:coworker-dinner-message:'), message)));
  assert.ok(await page.eval(hasTitle(row('story:offer:'), offer)));
  await checkLayout(page, '동시에 열린 두 장기 이야기', { root: menu, touch: [row('story:')] });
  await page.shot(resolve(shots, 'multiple-stories.png'));
  await tap(row('story:offer:'));
  await waitFor(hasTitle(modal, offer));
  const offerStyles = await choiceStyles();
  if (!reference) {
    assert.equal(offerStyles.length, 2);
    assert.deepEqual(offerStyles, dinnerStyles, '일반 카드와 소개팅의 선택 버튼 스타일 일치');
    assert.equal(await page.eval(exists(modal + ' .btns .main')), false);
  }
  assert.equal(await page.eval(`${query(modal + ' .life-choice-cost')}?.textContent.includes('예정 ')`), true);
  if (!reference) assert.ok((await renderedLines(modal + ' .txt')).at(-1).trim().includes(' '), '소개팅 본문 끝에 한 어절만 남지 않음');
  await choiceShot('blind-date-card');
  await tap(dismissLife);
  await waitFor(`document.activeElement === ${query(row('story:offer:'))}`, '장기 카드 닫을 때 일정으로 복귀');
  await page.eval(`sessionStorage.lifeScheduleTime = Date.now() + ${120 * 1000}; ${query(row('story:offer:'))}.click()`);
  await waitFor(`!${query(row('story:offer:'))}`, '20시 소개팅 제안 마감');
  assert.ok(!await page.eval(exists(modal)), '이미 마감한 제안 열지 않음');
  assert.ok(await page.eval(hasTitle(row('story:coworker-dinner-message:'), message)), '별개 이야기 창은 여전히 열려 있음');
  console.log('동시 장기 이야기 → 개별 배너와 동일 카드 연결 → 마지막 클릭 시각에 각 기한 확인');

  const waiting = await enter('phone');
  await openSchedule();
  assert.ok(!await page.eval(exists(row('card:'))), '아직 발생하지 않은 카드 제외');
  await tap(`${menu} [aria-label="메뉴 닫기"]`);
  await tap('.peek-row');
  await waitFor(exists('.sheet.open'));
  await waitFor(exists(stockSearch), '종목 목록의 검색 입력');
  await tap(stockSearch);
  const stockBefore = await stockListLayout();
  assert.equal(stockBefore.focused, true);
  await page.shot(resolve(shots, 'stock-before-alert.png'));
  await moveClock(1);
  const phoneBanner = `${alert} .ttl-line`;
  await waitFor(hasTitle(phoneBanner, dinner), '주식 앱 위의 생활 배너');
  assert.ok(await page.eval(exists(`div${alert}[role="status"]`)), '폰을 접기 전에는 배너가 상태 표시');
  const started = performance.now();
  if (!reference) assert.deepEqual(await stockListLayout(), stockBefore, '알림 전후 주식 목록 위치와 검색 초점 유지');
  await page.shot(resolve(shots, 'stock-during-alert.png'));
  await sleep(7_000);
  assert.ok(await page.eval(hasTitle(phoneBanner, dinner)), '기존 6초가 지나도 생활 배너 표시');
  await waitFor(`!${query(alert)}`, '12초 생활 배너 종료', 15_000);
  const visibleFor = performance.now() - started;
  assert.ok(visibleFor >= 11_300 && visibleFor <= 13_500, `생활 배너 표시 시간 ${visibleFor.toFixed()}ms`);
  assert.deepEqual(await stockListLayout(), stockBefore, '알림 만료 뒤 주식 목록 위치와 검색 초점 유지');
  await page.shot(resolve(shots, 'stock-after-alert.png'));
  await tap('.sheet.open [aria-label="주식 닫기"]');
  await waitFor(hasTitle(modal, dinner), '폰을 접을 때 미확인 카드 최초 자동 표시');
  await tap(dismissLife);
  await openSchedule();
  assert.ok(await page.eval(hasTitle(row('card:'), dinner)), '배너가 끝나도 일정에 남음');
  const viewedKey = JSON.stringify(`card:${waiting.key}`);
  await waitFor(`${readProgress()}.then(p => p?.play?.seen.includes(${viewedKey}))`, '저녁 카드 확인 기록 저장');
  await page.send('Page.reload', { ignoreCache: true });
  await tap('.lobby-continue', '이어하기');
  await openSchedule();
  assert.ok(await page.eval(hasTitle(row('card:'), dinner)), '이어하기 뒤 미선택 카드 유지');
  // 시계가 새 거래일을 넘고 React의 목록은 아직 지난 시각일 때 누른다.
  await page.eval(`sessionStorage.lifeScheduleTime = Date.now() + ${(1560 - 1110) * 1000}; ${query(row('card:'))}.click()`);
  await waitFor(`${readProgress()}.then(p => p?.account?.cards?.find(c => c.key === ${JSON.stringify(waiting.key)} && c.missed))`, '일반 카드의 다음 거래일 자동 처리');
  assert.ok(!await page.eval(hasTitle(modal, dinner)), '만료 직전 목록을 눌러도 지난 카드를 열지 않음');
  console.log(`폰 사용 중 생활 배너 ${visibleFor.toFixed()}ms → 첫 자동 표시 → 저장과 다음 거래일 만료`);

  await enter('history');
  await waitFor(exists('.chapter-more-button'));
  await openSchedule();
  assert.ok(await page.eval(hasTitle(row('story:offer:'), offer)));
  assert.ok(await page.eval(hasTitle(row('story:coworker-dinner-message:'), message)));
  assert.ok(await page.eval(exists(row('card:'))));
  await tap(`${menu} [aria-label="메뉴 닫기"]`);
  await sleep(1_100);
  assert.ok(!await page.eval(exists(modal)), '다른 기사 300개 이후에도 확인한 카드 자동 팝업 없음');
  assert.ok(!await page.eval(exists(alert)), '다른 기사 300개 이후에도 확인한 배너가 다시 뜨지 않음');
  console.log('확인 기록 뒤 310개 기사를 읽고 이어하기 → 미선택 목록 복구, 이전 자동 팝업과 배너 없음');
  assert.deepEqual(page.logs.filter(line => line.startsWith('EXCEPTION:')), []);
} catch (error) {
  if (page) await page.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  page?.close();
  await Promise.all([source?.close(), app?.httpServer.close()]);
}

async function enter(mode) {
  const origin = app.resolvedUrls.local[0];
  await page.goto(origin + 'fixture', 50);
  const fixture = await page.eval(`(${seed})(${JSON.stringify(mode)}, ${progressSlot})`);
  await page.goto(origin, 100);
  await tap('.lobby-continue', '이어하기');
  return fixture;
}

async function choiceStyles() {
  return page.eval(`[...document.querySelectorAll(${JSON.stringify(modal + ' .btns > button')})].map(button => {
    const style = getComputedStyle(button);
    return [style.backgroundColor, style.color, style.fontSize, style.fontWeight, style.borderRadius];
  })`);
}

async function choiceShot(name, dialog = modal) {
  await page.eval(`Promise.all([document.fonts.ready, ...[...document.querySelectorAll(${JSON.stringify(dialog + ' img')})].map(img => img.decode())]).then(() => true)`);
  await page.shot(resolve(shots, name + '.png'));
}

async function stockListLayout() {
  const elements = ['.sheet.open', '.portfolio-header', '.sheet.open .grip', stockSearch, '.discover-list .stock-row', '.sheet.open .tabs'];
  return page.eval(`({
    focused: document.activeElement === ${query(stockSearch)},
    rects: [${elements.map(query).join(', ')}].map(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return [x, y, width, height];
    }),
  })`);
}

async function renderedLines(selector) {
  return page.eval(`document.fonts.ready.then(() => {
    const walker = document.createTreeWalker(${query(selector)}, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const lines = new Map();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (let index = 0; index < node.length; index++) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const { top } = range.getBoundingClientRect();
        lines.set(top, (lines.get(top) ?? '') + node.data[index]);
      }
    }
    return [...lines].sort(([a], [b]) => a - b).map(([, line]) => line);
  })`);
}

async function waitFor(expression, label = expression, timeout = 12_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(60);
  }
  throw new Error(`${label}\n${(await page.text()).slice(0, 460)}\n${page.logs.slice(-4).join('\n')}`);
}

async function tap(selector, label) {
  const hit = await waitFor(`(() => {
    for (const element of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (element.disabled || !element.getClientRects().length ||
        (${JSON.stringify(label ?? null)} && element.firstChild?.textContent.trim() !== ${JSON.stringify(label ?? null)})) continue;
      const rect = element.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      if (element.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...hit, button: 'left', clickCount: 1 });
  }
}

async function openSchedule() {
  await tap('.chapter-more-button');
  await tap(`${menu} [role="tab"][id$="-schedule-tab"]`);
  await waitFor(exists(schedule));
}

async function moveClock(minutes) {
  await page.eval(`sessionStorage.lifeScheduleTime = Date.now() + ${minutes * 1_000}`);
}

function readProgress() { return `(${progressSlot})()`; }

function progressSlot(value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const slot = tx.objectStore('progress');
      const operation = value ? slot.put(value, 'current') : slot.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(operation.result); };
    };
  });
}

async function seed(mode, writeProgress) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress, isChapterProgress },
    { markSeen, newGame, playState }, { chooseCard, sync }, { chapterDeadline }, { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE },
    { lifeStoryCardCandidates, lifeStoryDismissedKey, lifeStoryReadKey }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/lifeCards.ts'), import('/src/ui/lifeStoryCards.ts'),
  ]);
  const market = lifeMarkets[0];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('생활 일정 검수', market.entryDate, world);
  const { startDay } = game.account;
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.lifeEventAge = 29;
  const deadline = chapterDeadline(world.calendar, startDay);
  game.account.lifeEventDays = deadline.day - startDay + 1;
  game.firstDayPhase = mode === 'first' ? 'dinner' : undefined;
  const original = createChapterProgress('life-schedule-' + mode, { market, age: 29, target: 0 }, game.account);
  const start = { day: startDay, minute: COWORKER_DINNER_MINUTE };
  const key = `${world.calendar.dateOf(startDay)}:${COWORKER_DINNER_ID}`;
  const sameDayStories = mode === 'stories' || mode === 'history';
  if (sameDayStories) {
    sync(game.account, world, start);
    if (!chooseCard(game.account, key, 0, start)) throw new Error('동기와 저녁을 함께 먹은 준비 기록');
  }
  const article = mode === 'market-headline' && world.day(startDay + 1).news.find(item => item.title.includes('세계 광고제 대상'));
  if (mode === 'market-headline' && !article) throw new Error('검수 시장에 광고천재 발표가 없어요');
  const weekendFrom = mode === 'weekend-summary' ? { day: startDay + 4, minute: 22 * 60 + 29 } : undefined;
  let at = { ...start, minute: start.minute - Number(mode === 'phone') };
  if (sameDayStories) at = { day: startDay + 4, minute: 18 * 60 };
  if (article) at = { day: startDay + 1, minute: article.minute };
  if (weekendFrom) {
    at = { day: weekendFrom.day + 1, minute: 7 * 60 };
    sync(game.account, world, weekendFrom);
    game.weekendVisit = { from: weekendFrom, fromTotal: game.account.cash, weekendPlace: 'blind-date' };
  }
  sync(game.account, world, at);
  if (sameDayStories || mode === 'market-headline') {
    game.seen = game.account.cards.map(card => `card:${card.key}`);
  }
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1_000 };
  if (mode === 'history') {
    game.life = { age: 29, chapter: 1, deadline, facts: [] };
    for (const story of lifeStoryCardCandidates(game, at)) {
      markSeen(game, lifeStoryDismissedKey(story));
      markSeen(game, lifeStoryReadKey(story));
    }
    for (let index = 0; index < 310; index++) markSeen(game, `fixture-news-${index}`);
  }
  game.lastSeen = { at, total: game.account.cash };
  const fixture = { ...original, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(fixture)) throw new Error('생활 일정 저장 검수값 오류');
  await writeProgress(fixture);
  return { key, day: startDay, articleId: article?.id };
}
