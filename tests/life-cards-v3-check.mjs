// npm run build:chapters && node tests/life-cards-v3-check.mjs
// 새 판(life-v3)의 실제 생활 카드: 29세의 수채화 카드, 도트 카드, 앞 카드를 고른 뒤 뜨는 뒤 카드, 확인 카드와
// 45·55·67세의 수채화·도트 카드 한 장씩, 55·67세 새 카드(#50)와 67세 낮의 바깥 카드. 기존 판(life-v2) 저장을 이어 여는 경로도 한 번 본다.
// 엔진으로 그 카드가 뜨는 날까지 진행한 저장을 넣고 이어하기로 열어, 실제 카드 창과 고른 기록을 본다.
// 45세 이상은 앞 나이를 엔진으로 정산하고 「몇 년이 흘렀다」로 넘긴 저장이다.
// 휴대폰·고지서·명세서 그림을 빌려 쓰는 카드는 겨울·봄의 집 저녁에 열어, 이야기 카드와 같은 판(src/ui/phoneArt.ts)과 그 판의 대체 글인지 본다.
// 나이 전환(#356): 29·35세 마지막 날 저장을 열어 「몇 년이 흘렀다」와 도착 창을 넘기고, 35세 새 카드 표식과 고른 기록이 이어지는지,
// 35세에 새 카드가 실제로 뜨고 새로고침 뒤에도 다시 열리는지 본다.
// LIFE_WIDTH=320 또는 390, LIFE_BUILD와 LIFE_SHOTS로 빌드와 캡처 경로를, LIFE_CASES=이름,이름으로 일부만 고를 수 있다.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { tsImport } from 'tsx/esm/api';
import { launch, sleep } from './lib/chrome.mjs';

const width = Number(process.env.LIFE_WIDTH ?? 320);
assert.ok(width === 320 || width === 390);
const height = width === 320 ? 568 : 844;
const shots = resolve(process.env.LIFE_SHOTS ?? `out/life-cards-v3/${width}`);
const address = { host: '127.0.0.1', port: 0 };
const modal = '.event-layer.life [role="dialog"]';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const runSeed = '0123456789abcdef0123456789abcdef';
const { LIFE_CARDS_V3, LEGACY_CARD_RANGES, FROM_35_NEW } = await tsImport('../src/data/lifeCardsV3.ts', import.meta.url);
const { lifeChoiceResultPlace } = await tsImport('../src/data/resultPlaces.ts', import.meta.url);
const { shortPlace } = await tsImport('../src/ui/hudPlace.ts', import.meta.url);
const { LIFE_CARDS } = await tsImport('../src/data/lifeCards.ts', import.meta.url);
const { lifeIllustrations, timedIllustrations } = await tsImport('../src/data/lifeIllustrations.ts', import.meta.url);
const byId = new Map([...LIFE_CARDS, ...LIFE_CARDS_V3].map(card => [card.id, card]));
// 새 카드는 자기 그림(src/assets/events/cards/<카드 이름>.webp)이 있으면 그 그림과 draw 설명을 쓴다.
// 없으면 기존 카드처럼 빌려 쓰는 수채화 장면(lifeIllustrations, 새 카드의 art), 그것도 없으면 도트 그림이다 (lifeCardArt.ts)
const ownArt = new Set(readdirSync(resolve('src/assets/events/cards')).filter(name => name.endsWith('.webp')).map(name => name.slice(0, -5)));
// 새 판에서만 그림을 바꾼 기존 카드(LEGACY_CARD_RANGES의 art, 지금 구독료)는 그 그림이다
const newStoryArt = new Map(LEGACY_CARD_RANGES.flatMap(range => range.art ? [[range.id, range.art]] : []));
const artOf = (card, version = 'v3') => ownArt.has(card.id) ? { alt: card.draw, own: true }
  : (version === 'v3' && newStoryArt.get(card.id)) || lifeIllustrations[card.id] || card.art;
// 그 나이에 뜨는, 그 그림을 빌려 쓰는 카드(자기 그림이 없는 것)
const borrowing = (scene, age = 29) => [...new Set([...LIFE_CARDS_V3.filter(card => card.ages.includes(age)).map(card => card.id),
  ...LEGACY_CARD_RANGES.filter(range => range.ages.includes(age)).map(range => range.id)])]
  .filter(id => byId.has(id) && artOf(byId.get(id))?.scene === scene);
const WINTER = ['12', '01', '02'];
const SPRING = ['03', '04', '05'];
// 캡처에 그린 그림 파일 이름(빌드 주소의 해시를 뗀 장면 이름)
const sceneOfSrc = src => decodeURIComponent(src).match(/\/([A-Za-z]+)-[\w-]{8}\.\w+$/)?.[1];
const v3At = (age, art) => LIFE_CARDS_V3.filter(card => card.ages.includes(age) && !!artOf(card) === art).map(card => card.id);
const { LIFE_CARD_TIMES } = await tsImport('../src/data/lifeCardTimes.ts', import.meta.url);
// 일하지 않는 판(67세)에 집 시간으로 열리는 바깥 카드는 시계 옆이 「동네」, 집 카드는 「집」이다(src/data/storyPlaces.ts LIFE_CARD_HOME_TIME_PLACES)
const v3Times = (age, times) => LIFE_CARDS_V3.filter(card => card.ages.includes(age) && times.includes(LIFE_CARD_TIMES[card.id]?.time)).map(card => card.id);
// 도트 카드는 그림이 붙을 때마다 줄어드므로 지금 그림이 없는 29세 선택 카드에서 고른다
const dotChoice = LIFE_CARDS_V3.filter(card => card.ages.includes(29) && card.choices && !card.follows && !artOf(card)).map(card => card.id);
const ownChoice = LIFE_CARDS_V3.filter(card => card.ages.includes(29) && card.choices && !card.follows && ownArt.has(card.id)).map(card => card.id);

// 그림 종류마다 한 장. front가 있으면 그 카드를 고른 뒤 뜨는 뒤 카드를 연다.
const CASES = [
  { name: 'place-before-settle', pick: ['meetup', 'cafe-regular', 'gym-text', 'first-checkup', 'gym-pass'], openAt: 19 * 60 + 55, beforeSettle: true },
  { name: 'watercolor-choice', pick: ['wrong-chat', 'christmas-cake', 'landlord-boiler'] },
  ...(dotChoice.length ? [{ name: 'dot-choice', pick: dotChoice }] : []),
  ...(ownChoice.length ? [{ name: 'own-watercolor', pick: ownChoice }] : []),
  { name: 'follow-up', front: { card: 'mom-sidedish', choice: 0 }, pick: ['empty-kimchi-box'] },
  { name: 'watercolor-confirm', pick: ['overtime-pay', 'parking-ticket'] },
  ...[45, 55, 67].flatMap(age => [
    { name: `age${age}-watercolor`, age, pick: v3At(age, true) },
    // 도트 카드는 그림이 붙을수록 줄어든다. 남은 카드가 한두 장이면 고정한 판에서 뜨지 않을 수 있어 그때는 건너뛴다
    ...(v3At(age, false).length ? [{ name: `age${age}-dot`, age, pick: v3At(age, false), optional: true }] : []),
  ]),
  { name: 'age67-street', age: 67, pick: v3Times(67, ['out', 'meal', 'dinner', 'idleLunch', 'commute']), place: '동네' },
  // #50 새 카드(대본 11-late-life-cards.md): 글이 가장 긴 카드들과 해 있는 낮(daytime) 카드. 그림 파일이 아직 없으면 도트 대체 그림이다
  { name: 'age55-new', age: 55, pick: ['friend-medal', 'phone-face-down', 'moving-rice-cake', 'photo-booth', 'retro-menu', 'wave-stranger'] },
  { name: 'age67-new', age: 67, pick: ['sleep-order', 'moving-rice-cake', 'song-contest', 'phone-face-down'] },
  // 13-midlife-cards: 45세 가을·연말 카드. 글이 가장 긴 old-me-mail, 집(fire-alarm)·바깥(fish-bread 등)·근무(self-review, wish-tree) 시간 카드
  { name: 'age45-longest', age: 45, pick: ['old-me-mail'] },
  { name: 'age45-new', age: 45, pick: ['fire-alarm', 'year-spending'] },
  { name: 'age45-out', age: 45, pick: ['laundry-coat', 'leaf-robot', 'fish-bread'] },
  { name: 'age45-office', age: 45, pick: ['self-review', 'wish-tree'] },
  // 결과 자막: 키보드로 고른 때의 초점 표시와 돈이 들지 않는 짧은 결과
  { name: 'age45-keyboard', age: 45, pick: ['laundry-coat', 'leaf-robot', 'fish-bread'], keyboard: true },
  // 지출 금액이 자막 위에 붙는 결과(320에서 네 줄)
  { name: 'age45-amount', age: 45, pick: ['laundry-coat'] },
  { name: 'age45-short', age: 45, pick: ['reading-glasses', 'guitar-f-chord', 'kid-eleven'] },
  // 아래 패널이 없는 화면(주말·경마장처럼 휴대폰이 엿보이지 않는 때)을 휴대폰 자리를 숨겨 흉내 낸다
  { name: 'age45-no-panel', age: 45, pick: ['laundry-coat', 'leaf-robot', 'fish-bread'], noPanel: true },
  { name: 'age67-daytime', age: 67, pick: v3Times(67, ['daytime']), place: '동네' },
  { name: 'age67-home', age: 67, pick: v3Times(67, ['home']), place: '집' },
  // 집 저녁 20:00에 여는 휴대폰·고지서·명세서 그림 카드. 겨울은 잎 진 창밖의 판(N4-2, O6, O5), 봄은 저녁·밤 식탁(N4-1)이다
  { name: 'winter-evening-messages', pick: borrowing('lifeMessages'), months: WINTER, openAt: 20 * 60, scene: 'lifeMessagesHomeNightWinter' },
  { name: 'winter-evening-bills', pick: borrowing('lifeBills'), months: WINTER, openAt: 20 * 60, scene: 'lifeBillsWinter' },
  { name: 'winter-evening-finance', pick: borrowing('lifeFinance'), months: WINTER, openAt: 20 * 60, scene: 'lifeFinanceWinter' },
  // 고정한 판의 29세 봄에는 휴대폰 그림 카드가 뜨지 않아 35세 봄에서 본다
  { name: 'spring-evening-messages', age: 35, pick: borrowing('lifeMessages', 35), months: SPRING, openAt: 20 * 60, scene: 'lifeMessagesHomeNight' },
  // 35세 새 카드(#356). 말투마다 한 장, 가장 긴 글(dads-shoes)을 포함한다
  { name: 'age35-new-warm-longest', age: 35, pick: ['dads-shoes'] },
  { name: 'age35-new-funny', age: 35, pick: ['golf-screen', 'stock-candles', 'photo-cloud', 'meeting-chart'] },
  { name: 'age35-new-money', age: 35, pick: ['old-suit', 'photo-restoration', 'chart-privacy', 'group-badminton'] },
  { name: 'age35-new-awkward', age: 35, pick: ['futsal-age', 'junior-speech', 'name-card', 'stock-dictation'] },
  // 기존 판 저장: 기존 카드가 지금처럼 뜨고, 새 판 기록(lifeCardLog)은 생기지 않는다
  { name: 'v2-resume', version: 'v2', pick: ['tip', 'meetup', 'subscriptions', 'umbrella', 'wedding'] },
  // 답하지도 닫지도 않고 새로고침하면 새 판은 같은 카드가 다시 열리고, 기존 판은 연 때 읽음이라 다시 열리지 않는다(2026-12-26).
  // X로 닫은 카드·알림에서 연 카드는 다시 열리지 않고, 일정에서 열어 고른 돈은 한 번만 나간다. 닫아 둔 동안 하루가 지나도 다시 열리지 않는다
  { name: 'reopen-after-refresh', pick: ['two-servings', 'cafe-regular', 'christmas-cake'], reopen: true },
  // 같은 저장을 두 창에서 열고 같은 카드를 서로 다르게 고르면 먼저 고른 것만 남고, 늦은 창은 최신 기록으로 이어진다
  { name: 'two-windows', pick: ['meetup', 'cafe-regular', 'gym-text', 'two-servings', 'christmas-cake'], twoWindows: true },
  { name: 'v2-reopen-after-refresh', version: 'v2', pick: ['tip', 'meetup', 'subscriptions', 'umbrella', 'wedding'], reopen: true },
  // 나이 마지막 날 저장에서 다음 나이로 넘어간다(#356)
  { name: 'age29-to-35', age: 29, transition: true },
  { name: 'age35-to-45', age: 35, transition: true },
].filter(test => !process.env.LIFE_CASES || process.env.LIFE_CASES.split(',').includes(test.name));

let source, app, page;
try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null },
    plugins: [{ name: 'life-cards-v3-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>새 판 생활 카드 검수</title>');
      });
    } }],
  });
  app = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: process.env.LIFE_BUILD ?? 'out/chapters' }, preview: address,
    plugins: [{ name: 'life-cards-v3-fixture-origin', configurePreviewServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:fixture(?:\?|$)|src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  page = await launch({ width, height, port: Number(process.env.CHROME_PORT ?? 19655) });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => Number(sessionStorage.lifeCardsTime || ${Date.now()})` });
  await mkdir(shots, { recursive: true });

  for (const test of CASES) {
    const fixture = await enter(test).catch(error => {
      if (test.optional && /뜨지 않았어요/.test(error.message)) return undefined;
      throw error;
    });
    if (test.transition) {
      await crossAge(test, fixture);
      continue;
    }
    if (!fixture) {
      console.log(`${test.name}: ${test.pick.join(', ')} 카드가 이 판에 뜨지 않아 건너뜀 (그림이 없는 카드가 이것뿐)`);
      continue;
    }
    const card = byId.get(fixture.card);
    const title = JSON.stringify(card.title.split('{stock}')[0].trim());
    // 같은 시각에 열린 이야기 카드가 먼저 나오면 닫고 그다음 카드를 본다
    for (let other = 0; ; other++) {
      await waitFor(exists(modal), `${test.name}: 카드 창`);
      if (await page.eval(`${query(modal)}.textContent.includes(${title})`)) break;
      assert.ok(other < 3, `${test.name}: ${card.id} 카드 창`);
      await tap(`${modal} [aria-label="생활 카드 닫기"]`);
      await sleep(400);
    }
    if (test.reopen) {
      await reopenAfterRefresh(test, fixture, card, title);
      continue;
    }
    if (test.twoWindows) {
      await chooseInTwoWindows(test, fixture, card, title);
      continue;
    }
    const art = artOf(card, test.version);
    if (art) {
      // 빌려 쓰는 휴대폰·고지서·명세서 그림은 연 때의 판이고, 대체 글도 그 판 것이다(timedIllustrations)
      // 창이 막 열린 때는 그림 주소가 아직 비어 있을 수 있다. 다 그려진 뒤 판을 읽는다
      await waitFor(`(img => !!img?.currentSrc && img.complete && img.naturalWidth > 0)(${query(modal + ' img.life-illustration')})`, `${test.name}: 카드 그림`);
      const scene = sceneOfSrc(await page.eval(`${query(modal + ' img.life-illustration')}?.currentSrc`));
      if (test.scene) assert.equal(scene, test.scene, `${card.id} 연 때의 그림`);
      const alt = !art.own && scene !== art.scene && timedIllustrations[scene] || art.alt;
      assert.equal(await page.eval(`${query(modal + ' img.life-illustration')}?.alt`), alt, `${card.id} 수채화 대체 글`);
      if (art.own) assert.ok(await page.eval(`${query(modal + ' img.life-illustration')}?.currentSrc.includes(${JSON.stringify(`/${card.id}`)})`), `${card.id} 자기 그림`);
      assert.equal(await page.eval(exists(modal + ' canvas.pic')), false);
    } else {
      assert.equal(await page.eval(exists(modal + ' img.life-illustration')), false, `${card.id} 수채화 없음`);
      assert.equal(await page.eval(exists(modal + ' canvas.pic')), true, `${card.id} 도트 그림`);
    }
    if (test.place) {
      // 시계 옆 글은 그림 틀마다 고쳐 쓴다(움직임 줄임에서는 1초마다)
      assert.equal(await page.eval(`${query('#scene')}?.getAttribute('aria-label')`), `${test.place} 장면`, `${card.id} 장면 이름`);
      await waitFor(`${query('.hud .clock')}?.innerText.split('\\n').includes(${JSON.stringify(test.place)})`, `${card.id} 시계 옆 장소 ${test.place}`);
    }
    await shot(test.name);
    if (card.choices) {
      const pick = test.beforeSettle ? 0 : 1;
      if (test.keyboard) await press(`${modal} .ui-action`, card.choices[pick].label);
      else await tap(`${modal} .ui-action`, card.choices[pick].label);
      const chosen = `p?.account?.cards?.some(c => c.key === ${JSON.stringify(fixture.key)} && c.choice === ${pick})`;
      const logged = test.version === 'v2' ? '!p.account.lifeCardLog'
        : `p.account.lifeCardLog?.here?.some(e => e.card === ${JSON.stringify(card.id)} && e.day === ${fixture.day} && e.choice === ${pick})`;
      await waitFor(`${readProgress()}.then(p => ${chosen} && ${logged} && p)`, `${card.id} 고른 기록`);
      if (test.version !== 'v2') await afterChoice(test, card, pick);
    } else {
      assert.ok(await page.eval(`${query(modal + ' .money')}?.textContent.includes(${JSON.stringify(card.label)})`), `${card.id} 돈 줄`);
      await tap(`${modal} .ui-action`, '확인');
      await waitFor(`!${query(modal)}`, `${card.id} 닫힘`);
      if (test.version === 'v2') assert.equal(await page.eval(`${readProgress()}.then(p => !p.account.lifeCardLog)`), true, '기존 판 기록 없음');
    }
    console.log(`${test.name}: ${fixture.age}세 ${card.id} ${fixture.date} ${fixture.time} ${art ? (art.own ? '자기 수채화' : '수채화') : '도트'}${fixture.front ? ` (앞 카드 ${fixture.front.date})` : ''}`);
  }
  console.log('PASS life-v3 cards', { width, shots });
} catch (error) {
  if (page) await page.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  page?.close();
  await app?.close();
  await source?.close();
}

async function reopenAfterRefresh(test, fixture, card, title) {
  const v3 = test.version !== 'v2';
  const key = JSON.stringify(`card:${fixture.key}`);
  const cardOpen = `${exists(modal)} && ${query(modal)}.textContent.includes(${title})`;
  const banner = `button.alert[aria-label^=${JSON.stringify(`생활 · ${card.title.split('{stock}')[0].trim()}`)}]`;
  const reload = async () => {
    await page.send('Page.reload', { ignoreCache: true });
    await tap('.lobby-continue', '이어하기');
    await waitFor(exists('.chapter-more-button'), `${test.name}: 이어하기`);
    await sleep(1_500);
  };
  const cardFlows = `${readProgress()}.then(p => p.account.ledger.filter(entry => entry.card === ${JSON.stringify(card.id)}).length)`;
  assert.ok(card.choices, `${card.id}: 고르는 카드`);
  await sleep(600);
  assert.equal(await page.eval(`${readProgress()}.then(p => p.play.seen.includes(${key}))`), !v3, `${test.name}: 연 때의 읽음`);
  await reload();
  if (!v3) {
    assert.equal(await page.eval(cardOpen), false, `${test.name}: 기존 판은 새로고침 뒤 다시 열리지 않음`);
    console.log(`${test.name}: ${fixture.age}세 ${card.id} ${fixture.date} ${fixture.time} 기존 판 새로고침 뒤 다시 열리지 않음`);
    return;
  }
  await waitFor(cardOpen, `${test.name}: 새로고침 뒤 같은 카드가 다시 열림`);
  await shot(test.name);
  // X로 닫으면 읽음이고 알림이 한 번 뜬다. 새로고침 뒤 카드도 알림도 다시 뜨지 않는다
  await tap(`${modal} [aria-label="생활 카드 닫기"]`);
  await waitFor(`!${query(modal)}`, `${test.name}: X로 닫힘`);
  await waitFor(`${readProgress()}.then(p => p.play.seen.includes(${key}))`, `${test.name}: X로 닫은 카드 읽음 저장`);
  await waitFor(exists(banner), `${test.name}: 닫은 뒤 알림`);
  await tap(banner);
  await waitFor(cardOpen, `${test.name}: 알림에서 연 카드`);
  await reload();
  assert.equal(await page.eval(cardOpen), false, `${test.name}: X로 닫은 뒤 알림에서 연 카드는 새로고침 뒤 다시 열리지 않음`);
  assert.equal(await page.eval(exists(banner)), false, `${test.name}: 알림도 다시 뜨지 않음`);
  // 일정에서 열어 고르면 돈은 한 번만 나가고, 새로고침 뒤 다시 열리지 않는다
  await tap('.chapter-more-button');
  await tap('.chapter-more [role="tab"][id$="-schedule-tab"]');
  await tap(`.chapter-schedule [data-life-id=${key}]`);
  await waitFor(cardOpen, `${test.name}: 일정에서 연 카드`);
  const before = await page.eval(cardFlows);
  await tap(`${modal} .ui-action`, card.choices[1].label);
  await waitFor(`${readProgress()}.then(p => p?.account?.cards?.some(c => c.key === ${JSON.stringify(fixture.key)} && c.choice === 1))`, `${card.id} 고른 기록`);
  const after = await page.eval(cardFlows);
  assert.equal(after - before, card.choices[1].cash ? 1 : 0, `${card.id}: 고른 돈 한 번`);
  // 결과가 나온 장소에서 새로고침한다. 저장은 고를 때 한 번이다.
  await waitFor(`${query('.place-result .ln')}?.textContent.replace(/\\s+/g, ' ') === ${JSON.stringify(card.choices[1].after)}`, `${card.id}: 고른 뒤 뒷글`);
  await reload();
  assert.equal(await page.eval(cardOpen), false, `${test.name}: 고른 카드는 새로고침 뒤 다시 열리지 않음`);
  assert.equal(await page.eval(cardFlows), after, `${card.id}: 새로고침 뒤 돈이 다시 나가지 않음`);
  // 같은 카드를 열어 둔 채 창을 닫으면 현실에서 하루치가 지나도 시간이 멈춰 카드가 기다리고, 고르기 전에는 돈이 나가지 않는다
  const again = await enter(test);
  await waitFor(cardOpen, `${test.name}: 다시 연 카드`);
  await page.eval(`sessionStorage.lifeCardsTime = Date.now() + ${24 * 60 * 1000}`);
  await reload();
  await waitFor(cardOpen, `${test.name}: 닫아 둔 동안 시간이 멈춰 같은 카드가 기다림`);
  const left = await page.eval(`${readProgress()}.then(p => ({ flows: p.account.ledger.filter(entry => entry.card === ${JSON.stringify(card.id)}).length, card: p.account.cards.find(c => c.key === ${JSON.stringify(again.key)}) }))`);
  assert.equal(left.flows, 0, `${card.id}: 고르기 전에는 돈이 나가지 않음`);
  await page.eval('sessionStorage.removeItem("lifeCardsTime")');
  console.log(`${test.name}: ${fixture.age}세 ${card.id} ${fixture.date} ${fixture.time} 새로고침 뒤 다시 열림 → X·알림 → 일정에서 고름(돈 ${after - before}번) → 닫아 둔 뒤 ${left.card?.missed ? '저절로 정함' : left.card?.pending ? '남음' : '정함'}, 돈 ${left.flows}번`);
}

async function chooseInTwoWindows(test, fixture, card, title) {
  const first = page;
  const paid = card.choices.findIndex(choice => choice.cash);
  assert.ok(paid >= 0 && card.choices.length > 1, `${card.id}: 돈이 드는 선택`);
  const cardOpen = `${exists(modal)} && ${query(modal)}.textContent.includes(${title})`;
  const state = `${readProgress()}.then(p => ({ cash: p.account.cash, revision: p.revision,
    flows: p.account.ledger.filter(entry => entry.card === ${JSON.stringify(card.id)}).length,
    choice: p.account.cards.find(c => c.key === ${JSON.stringify(fixture.key)})?.choice }))`;
  const second = await first.newWindow();
  try {
    const now = await first.eval('Date.now()');
    await second.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await second.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${now}` });
    page = second;
    await page.goto(app.resolvedUrls.local[0], 100);
    await tap('.lobby-continue', '이어하기');
    await waitFor(cardOpen, `${test.name}: 둘째 창에도 같은 카드`);
    const before = await page.eval(state);
    page = first;
    assert.equal(await page.eval(cardOpen), true, `${test.name}: 첫째 창 카드 유지`);
    // 나중에 연 창에서 돈이 드는 쪽을 먼저 고르고, 먼저 열려 있던 창에서 다른 쪽을 고른다
    page = second;
    await tap(`${modal} .ui-action`, card.choices[paid].label);
    await waitFor(`${state}.then(s => s.choice === ${paid})`, `${test.name}: 먼저 고른 기록`);
    const chosen = await page.eval(state);
    assert.equal(chosen.flows - before.flows, 1, `${test.name}: 장부 한 건`);
    assert.equal(chosen.cash - before.cash, card.choices[paid].cash, `${test.name}: 돈 한 번`);
    page = first;
    await tap(`${modal} .ui-action`, card.choices[paid === 0 ? 1 : 0].label);
    await waitFor(`document.querySelector('.chapter-save-status [role="alert"]')?.textContent.includes('더 최근에 저장된 기록')`, `${test.name}: 늦은 창 안내`);
    assert.equal(await page.eval(exists('.place-result')), false, `${test.name}: 늦은 창은 결과를 보여 주지 않음`);
    await shot(test.name);
    const { revision, ...kept } = await page.eval(state);
    assert.deepEqual(kept, { cash: chosen.cash, flows: chosen.flows, choice: paid }, `${test.name}: 먼저 고른 기록 유지`);
    await tap('.chapter-save-status button', '최신 기록 불러오기');
    await tap('.lobby-continue', '이어하기');
    await waitFor(exists('.chapter-more-button'), `${test.name}: 늦은 창 이어하기`);
    await sleep(1_500);
    assert.equal(await page.eval(cardOpen), false, `${test.name}: 고른 카드는 다시 열리지 않음`);
    assert.equal(await page.eval(`${state}.then(s => s.flows)`), chosen.flows, `${test.name}: 이어한 뒤에도 돈 한 번`);
    console.log(`${test.name}: ${fixture.age}세 ${card.id} 한 번만 반영, 늦은 창 안내와 이어하기`);
  } finally {
    page = first;
    second.close?.();
  }
}

async function afterChoice(test, card, pick) {
  const { after, cash } = card.choices[pick];
  const text = after.split('{stock}')[0];
  await waitFor(`${query('.place-result .ln')}?.textContent.replace(/\\s+/g, ' ').startsWith(${JSON.stringify(text)})`, `${card.id}: 고른 뒤 결과`);
  assert.equal(await page.eval(exists(modal)), false, '고른 창은 닫힘');
  assert.equal(await page.eval(`${query('.place-result .choice-amount')}?.textContent ?? ''`),
    cash < 0 ? `−${(-cash).toLocaleString('ko-KR')}원` : '', '지출만 표시');
  const dest = lifeChoiceResultPlace(card.id, pick);
  if (dest) {
    await waitFor(`${query('#scene')}?.dataset.painted?.startsWith(${JSON.stringify(dest.scene)})`, `${card.id} 장소 그림`);
    assert.equal(await page.eval(`${query('.hud .clock .crow .sub')}?.textContent`), shortPlace(dest.label), '시계 옆 장소');
  }
  const time = `${query('.hud .clock .crow > span')}?.textContent.trim()`;
  const clock = await page.eval(time);
  const real = await page.eval('Date.now()');
  await page.eval(`sessionStorage.lifeCardsTime = ${real + 5 * 60 * 1000}`);
  await sleep(1_500);
  assert.equal(await page.eval(time), clock, `${card.id}: 읽는 동안 시각 유지`);
  assert.equal(await page.eval(exists('.settle-modal')), false, '결과를 읽기 전에 결산이 끼어들지 않음');
  if (test.noPanel) await page.eval(`document.head.append(Object.assign(document.createElement('style'), { textContent: '#stage .phone-area { display: none !important; }' })), true`);
  await resultLayout(test, card);
  await shot(test.name + '-after');
  await tap('.place-result');
  await waitFor(`!${query('.place-result')}`, `${card.id}: 결과 닫힘`);
  if (test.beforeSettle) await waitFor(exists('.settle-modal'), '20시를 지나 도착한 선택의 결과 뒤 결산');
  await sleep(1_200);
  assert.equal(await page.eval(time), clock, `${card.id}: 닫을 때 읽은 시간 제외`);
  await page.eval('sessionStorage.lifeCardsTime = Date.now() + 2000');
  await waitFor(`${time} !== ${JSON.stringify(clock)}`, `${card.id}: 닫은 뒤 새로 보낸 시간만큼 흐름`);
  await page.eval(`sessionStorage.lifeCardsTime = ${real}`);
}

// 결과 자막은 아래 「내 주식 / 오늘 손익」 패널과 위 HUD 사이에 놓인다.
// 키보드로 고르면 결과 버튼이 :focus-visible이 되고, 마우스로 고르면 되지 않는다
async function resultLayout(test, card) {
  const layout = await page.eval(`(() => {
    const box = element => element && (({ top, bottom }) => ({ top, bottom }))(element.getBoundingClientRect());
    const peek = [...document.querySelectorAll('.peek-row')].find(element => element.getClientRects().length);
    const button = document.querySelector('.place-result');
    const cap = document.querySelector('.place-result-copy .cap');
    return {
      copy: box(document.querySelector('.place-result-copy')), peek: box(peek), hud: box(document.querySelector('.hud')),
      height: innerHeight, focus: button.matches(':focus-visible'),
      button: getComputedStyle(button).outlineStyle, cap: getComputedStyle(cap).outlineStyle,
    };
  })()`);
  if (process.env.LIFE_LAYOUT) console.log(test.name, card.id, JSON.stringify(layout));
  const floor = layout.peek ? layout.peek.top : layout.height;
  assert.ok(layout.copy.bottom <= floor - 8, `${card.id}: 결과 자막이 아래 패널과 떨어짐 (${layout.copy.bottom} / ${floor})`);
  assert.ok(layout.copy.top >= layout.hud.bottom + 8, `${card.id}: 결과 자막이 HUD와 떨어짐 (${layout.copy.top} / ${layout.hud.bottom})`);
  assert.equal(layout.focus, !!test.keyboard, `${card.id}: 키보드로 왔을 때만 초점 표시`);
  assert.equal(layout.cap, test.keyboard ? 'solid' : 'none', `${card.id}: 자막 상자 초점 테두리`);
  assert.equal(layout.button, 'none', `${card.id}: 화면 가장자리에는 초점 테두리가 없음`);
}

// 탭으로 선택 버튼까지 옮겨 Enter로 고른다(키 입력 문자까지 보내 브라우저의 기본 클릭을 확인)
async function press(selector, label) {
  await waitFor(`[...document.querySelectorAll(${JSON.stringify(selector)})].some(element => element.firstChild?.textContent.trim() === ${JSON.stringify(label)})`, label);
  for (let i = 0; i < 20; i++) {
    const here = await page.eval(`document.activeElement?.matches(${JSON.stringify(selector)}) && document.activeElement.firstChild?.textContent.trim() === ${JSON.stringify(label)}`);
    if (here) {
      for (const type of ['keyDown', 'keyUp']) {
        await page.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
      }
      return;
    }
    for (const type of ['rawKeyDown', 'keyUp']) {
      await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    }
  }
  throw new Error(`${label}: 탭으로 닿지 않음`);
}

async function enter(test) {
  const origin = app.resolvedUrls.local[0];
  if (test.transition) page.logs.length = 0;
  await page.goto(origin + 'fixture', 50);
  const fixture = await page.eval(`(${seed})(${JSON.stringify({ ...test, runSeed })}, ${progressSlot})`);
  await page.goto(origin, 100);
  // 마지막 날 저장은 로비 없이 바로 「몇 년이 흘렀다」로 간다(ChapterApp readyToFinish)
  if (!test.transition) await tap('.lobby-continue', '이어하기');
  return fixture;
}

// 나이 마지막 날 저장을 열면 정산 → 「몇 년이 흘렀다」 → 도착 창 → 다음 나이 놀이로 이어진다
async function crossAge(test, fixture) {
  const next = test.age === 29 ? 35 : 45;
  const label = `${test.name} ${shots}`;
  try {
    await waitFor(exists('[aria-label="흘러간 시간"]'), `${test.name}: 흘러간 시간 화면`, 40_000);
    await shot(`${test.name}-interlude`);
    for (let step = 0; step < 12 && !(await page.eval(exists('.chapter-arrival[role="dialog"]'))); step++) {
      await tap('button', '다음 ›').catch(() => undefined);
      await sleep(400);
    }
    await waitFor(exists('.chapter-arrival[role="dialog"]'), `${test.name}: 도착 창`);
    await shot(`${test.name}-arrival`);
    await tap('.chapter-arrival button', '닫기');
    await waitFor(exists('.chapter-more-button'), `${test.name}: ${next}세 놀이 화면`);
    await sleep(800);
    const saved = await page.eval(readProgress());
    assert.equal(saved.age, next, `${test.name}: 저장 나이`);
    assert.equal(saved.phase, 'playing', `${test.name}: 저장 단계`);
    assert.equal(saved.account.lifeCards35, true, `${test.name}: 35세 새 카드 표식이 이어지지 않음`);
    const before = [...(fixture.log?.seen ?? []), ...(fixture.log?.here ?? []).map(entry => entry.card ?? entry)];
    const seen = saved.account.lifeCardLog?.seen ?? [];
    assert.ok(before.length > 0, `${test.name}: 앞 나이에 본 카드가 없음`);
    for (const id of before) if (typeof id === 'string') assert.ok(seen.includes(id), `${test.name}: ${id}가 본 기록에서 빠짐`);
    await shot(`${test.name}-playing`);
    let opened = '';
    if (next === 35) opened = await openNewAt35(test);
    const errors = page.logs.filter(line => /^(EXCEPTION|error):/.test(line));
    assert.deepEqual(errors, [], `${test.name}: 콘솔 오류`);
    console.log(`PASS ${test.name}: ${test.age}→${next}세, 표식 유지, 본 카드 ${before.length}장 이어짐${opened}`);
  } catch (error) {
    await page.shot(resolve(shots, `${test.name}-failure.png`)).catch(() => undefined);
    throw new Error(`${label}\n${error.message}`);
  }
}

// 35세 저장에서 새 카드(FROM_35_NEW)가 처음 뜨는 시각으로 맞춰 열고, 새로고침 뒤에도 같은 카드가 다시 열리는지 본다
async function openNewAt35(test) {
  const origin = app.resolvedUrls.local[0];
  await page.goto(origin + 'fixture', 50);
  const found = await page.eval(`(${seekNew})(${JSON.stringify(FROM_35_NEW.map(card => card.id))}, ${progressSlot})`);
  const title = LIFE_CARDS_V3.find(card => card.id === found.card)?.title;
  assert.ok(title, `${test.name}: ${found.card} 제목`);
  const openCard = async () => {
    await tap('.lobby-continue', '이어하기');
    await waitFor(exists('.chapter-more-button'), `${test.name}: 35세 이어하기`);
    await waitFor(`${exists(modal)} && ${query(modal)}.textContent.includes(${JSON.stringify(title)})`, `${test.name}: 새 카드 「${title}」`);
  };
  await page.goto(origin, 100);
  await openCard();
  await shot(`${test.name}-new-card`);
  await page.send('Page.reload', { ignoreCache: true });
  await openCard();
  return `, 35세 새 카드 「${title}」(${found.date} ${found.time}) 열림·새로고침 뒤 다시 열림`;
}

// 브라우저에서 돈다. 저장된 35세 첫날부터 엔진으로 날마다 진행해(뜬 카드는 첫 선택지로 고름) 새 카드가 처음 뜨는 시각으로 저장을 맞춘다
async function seekNew(ids, slot) {
  const [{ HOLIDAYS }, { openChapterMarket }, { isChapterProgress }, { newGame }, { chooseCard, sync },
    { chapterDeadline }] = await Promise.all([
    import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/engine/chapterLife.ts'),
  ]);
  const saved = await slot();
  const { world } = openChapterMarket(saved.market, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, saved.account.startDay);
  // 제품은 판을 열 때 나이와 일수를 붙인다(src/ui/chapterPlay.ts prepareLifeAccount). 나이 전환 직후 저장에는 일수가 없으니 같은 값을 붙인다
  const prepared = () => ({ ...structuredClone(saved.account), lifeEventDays: deadline.day - saved.account.startDay + 1 });
  const account = prepared();
  let shown;
  for (let day = account.startDay; day <= deadline.day && !shown; day++) {
    const at = { day, minute: 23 * 60 };
    const before = new Set(account.cards.map(c => c.key));
    sync(account, world, at);
    shown = account.cards.find(c => !before.has(c.key) && ids.includes(c.card));
    if (shown) {
      // 그 카드가 뜬 시각까지만 다시 진행한다
      const again = prepared();
      for (let d = again.startDay; d < day; d++) {
        sync(again, world, { day: d, minute: 23 * 60 });
        for (const c of again.cards) if (c.pending) chooseCard(again, c.key, 0, { day: d, minute: 23 * 60 });
      }
      sync(again, world, { day, minute: shown.minute });
      const when = { day, minute: shown.minute };
      const game = newGame('새 판 카드 검수', saved.market.entryDate, world);
      game.account = again;
      const seen = [...(saved.play?.seen ?? []), ...again.cards.filter(c => c.key !== shown.key).map(c => `card:${c.key}`),
        ...again.days.map(rec => `settle:${rec.day}`)];
      const play = { ...saved.play, seen: [...new Set(seen)], clock: { ...saved.play.clock, game: when, real: Date.now() },
        lastSeen: { at: when, total: again.cash } };
      const fixture = { ...saved, account: again, play };
      if (!isChapterProgress(fixture)) throw new Error('35세 새 카드 저장 검수값 오류');
      await slot(fixture);
      const time = `${String(Math.floor(when.minute / 60)).padStart(2, '0')}:${String(when.minute % 60).padStart(2, '0')}`;
      return { card: shown.card, date: world.calendar.dateOf(day), time };
    }
    for (const c of account.cards) if (c.pending) chooseCard(account, c.key, 0, at);
  }
  throw new Error(`35세에 새 카드가 뜨지 않았어요 (표식 ${account.lifeCards35}, ${account.startDay}~${deadline.day}일, 뜬 카드 ${account.cards.map(c => c.card).join(',')})`);
}

async function shot(name) {
  await page.eval(`Promise.all([document.fonts.ready, ...[...document.querySelectorAll(${JSON.stringify(modal + ' img')})].map(img => img.decode())]).then(() => true)`);
  await sleep(150);
  await page.shot(resolve(shots, name + '.png'));
}

async function waitFor(expression, label = expression, timeout = 20_000) {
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

// 브라우저에서 돈다. 같은 시드와 같은 진행은 같은 카드를 내니, 찾은 날까지 새 계좌로 다시 진행해 저장한다.
async function seed({ name, front, pick, runSeed, age = 29, version = 'v3', months, openAt, transition }, writeProgress) {
  const [{ seededLifeMarketsV2, seededLifeMarketsV3, nextLifeMarket }, { HOLIDAYS }, { openChapterMarket },
    { advanceChapter, chooseChapterLife, createChapterProgress, isChapterProgress, startArrivedChapter },
    { newGame, playState }, { chooseCard, sync }, { chapterDeadline, LIFE_AGES }, { TIME }, { carryEmployment },
    { carryLifeCardLog }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/data/time.ts'), import('/src/engine/employment.ts'),
    import('/src/engine/account/lifeCardLog.ts'),
  ]);
  const markets = (version === 'v2' ? seededLifeMarketsV2 : seededLifeMarketsV3)(runSeed);
  const ageDays = (account, world) => chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
  // 그 나이의 첫날 저장. 앞 나이는 엔진으로 끝까지 진행해 정산하고, 화면의 「몇 년이 흘렀다」와 같은 값으로 넘긴다.
  let market = markets[0];
  let opened = openChapterMarket(market, HOLIDAYS);
  const first = newGame('새 판 카드 검수', market.entryDate, opened.world);
  first.account.firstDayDinner = true;
  first.account.firstWeekStories = true;
  // 새 판에만 붙는 35세 새 카드 표식(#356, src/ui/chapterPlay.ts firstChapter). 기존 판 저장에는 없다
  if (version !== 'v2') first.account.lifeCards35 = true;
  first.account.lifeEventAge = 29;
  first.account.lifeEventDays = ageDays(first.account, opened.world);
  let start = { ...createChapterProgress('life-cards-v3-' + name, { market, age: 29, target: 0 }, first.account), facts: [] };
  while (start.age !== age) {
    const deadline = chapterDeadline(opened.world.calendar, start.account.startDay);
    sync(start.account, opened.world, deadline);
    const closed = advanceChapter(start, opened, deadline);
    if (!closed.ok) throw new Error(`${start.age}세 정산: ${closed.reason}`);
    const nextAge = LIFE_AGES[closed.next.chapter];
    const nextMarket = nextLifeMarket(closed.next.market, closed.next.chapter);
    const nextOpened = openChapterMarket(nextMarket, HOLIDAYS);
    const chosen = chooseChapterLife(closed.next, { id: 'years-pass', cost: 0 }, cash => {
      const account = newGame('', nextMarket.entryDate, nextOpened.world).account;
      account.cash = account.base = cash;
      account.retired = nextAge === 67;
      account.lifeEventAge = nextAge;
      carryEmployment(closed.next.account, account, nextOpened.world.calendar);
      account.watch = [...closed.next.account.watch];
      account.forks = closed.next.account.forks?.filter(f => !f.pending && f.choice).map(f => ({ ...f, day: account.startDay }));
      carryLifeCardLog(closed.next.account, account, nextOpened.world.calendar, false);
      account.lifeEventDays = ageDays(account, nextOpened.world);
      return { ...nextOpened, account, market: nextMarket, age: nextAge, target: 0 };
    });
    if (!chosen.ok) throw new Error(`${nextAge}세 도착: ${chosen.reason}`);
    const started = startArrivedChapter(chosen.next);
    if (!started.ok) throw new Error(`${nextAge}세 시작: ${started.reason}`);
    start = started.next;
    market = nextMarket;
    opened = nextOpened;
  }
  const { world } = opened;
  const fresh = () => {
    const game = newGame('새 판 카드 검수', market.entryDate, world);
    game.account = structuredClone(start.account);
    return { game, deadline: chapterDeadline(world.calendar, game.account.startDay) };
  };
  // 나이 전환: 마지막 날 장 마감까지 날마다 진행하며 뜬 카드를 첫 선택지로 고르고, 그 시각에 저장한다
  if (transition) {
    const { game, deadline } = fresh();
    const account = game.account;
    const pickAll = at => { for (const c of account.cards) if (c.pending) chooseCard(account, c.key, 0, at); };
    for (let day = account.startDay; day < deadline.day; day++) {
      sync(account, world, { day, minute: 23 * 60 });
      pickAll({ day, minute: 23 * 60 });
    }
    sync(account, world, deadline);
    pickAll(deadline);
    game.seen = [...account.cards.map(c => `card:${c.key}`), ...account.days.map(rec => `settle:${rec.day}`)];
    game.clock = { game: deadline, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
    game.lastSeen = { at: deadline, total: account.cash };
    const fixture = { ...start, account, facts: [], play: playState(game) };
    if (!isChapterProgress(fixture)) throw new Error('나이 전환 저장 검수값 오류');
    await writeProgress(fixture);
    return { transition: true, age, log: account.lifeCardLog, mark: account.lifeCards35,
      picked: account.cards.filter(c => c.choice !== undefined).length };
  }
  // 앞에서 정한 걸음(그 시각까지 진행, 고르기)을 따라간 뒤, wanted 가운데 처음 뜨는 카드를 찾는다
  const find = (steps, wanted) => {
    const { game, deadline } = fresh();
    for (const step of steps) {
      sync(game.account, world, step.at);
      if (step.choose && !chooseCard(game.account, step.choose, step.pick, step.at)) throw new Error('앞 카드 고르기');
    }
    const from = steps.at(-1)?.at.day ?? game.account.startDay;
    for (let day = from; day <= deadline.day; day++) {
      sync(game.account, world, { day, minute: 23 * 60 });
      // months를 주면 그 달(MM)에 뜬 카드만 찾는다
      const shown = game.account.cards.find(c => wanted.includes(c.card) && (name !== 'place-before-settle' || c.minute <= openAt) && (!steps.length || c.day > from) &&
        (!months || months.includes(world.calendar.dateOf(c.day).slice(5, 7))));
      if (shown) return shown;
    }
    throw new Error(`${name}: ${wanted.join(', ')} 카드가 이 나이에 뜨지 않았어요`);
  };
  const steps = [];
  let frontShown;
  if (front) {
    frontShown = find([], [front.card]);
    const at = { day: frontShown.day, minute: frontShown.minute };
    steps.push({ at, choose: frontShown.key, pick: front.choice });
  }
  const shown = find(steps, pick);
  // openAt을 주면 그날 그 시각(카드가 뜬 뒤)에 연다. 카드는 그날 안에는 열려 있다(popups.ts availableLifeCards)
  const at = { day: shown.day, minute: Math.max(shown.minute, openAt ?? 0) };
  const { game } = fresh();
  for (const step of steps) {
    sync(game.account, world, step.at);
    chooseCard(game.account, step.choose, step.pick, step.at);
  }
  sync(game.account, world, at);
  game.seen = game.account.cards.filter(c => c.key !== shown.key).map(c => `card:${c.key}`);
  // 장 마감 뒤에 열면 그날 결산 창이 먼저 뜨지 않게 본 것으로 둔다
  if (openAt) game.seen.push(...game.account.days.map(rec => `settle:${rec.day}`));
  game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  game.lastSeen = { at, total: game.account.cash };
  const fixture = { ...start, account: game.account, facts: [], play: playState(game) };
  if (!isChapterProgress(fixture)) throw new Error('새 판 카드 저장 검수값 오류');
  await writeProgress(fixture);
  const time = `${String(Math.floor(at.minute / 60)).padStart(2, '0')}:${String(at.minute % 60).padStart(2, '0')}`;
  return { card: shown.card, key: shown.key, day: shown.day, age, date: world.calendar.dateOf(shown.day), time,
    front: frontShown && { date: world.calendar.dateOf(frontShown.day) } };
}
