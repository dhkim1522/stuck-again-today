// npm run build:chapters && node tests/chapter-clock-rules-check.mjs
// 새 판(life-v3)의 시간 규칙을 실제 빌드에서 확인한다 (handoff/features/v2-1-clock-rules.md).
// 닫으면 멈춤·새로고침 뒤에도 멈춘 자리, 자동 진행 설정과 확인 창, 자동 진행 뒤 복귀 요약의 「고르지 못한 일」과 결산,
// 지켜보기 버튼과 넘어가는 동안·끝난 뒤 결과 알림, 예전 판(life-v2)에는 둘 다 없음.
// CLOCK_BUILD는 빌드 폴더, CLOCK_SHOTS를 주면 390·320 캡처를 남긴다.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

let source, app, page;
const { CLOCK_BUILD, CLOCK_SHOTS } = process.env;
const endpoint = { host: '127.0.0.1', port: 0, strictPort: true };
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const clock = '.hud .clock .crow .t14';
const menu = '.chapter-more-button';
const menuClose = '.chapter-more [aria-label="메뉴 닫기"]';
const settingsTab = '.chapter-more [role="tab"][id$="-settings-tab"]';
const autoRow = '.chapter-more-settings [aria-label="자동 진행"]';
const sceneButton = 'button.sleep';
const back = '[aria-label="복귀 요약 본문"]';
const settlement = '.settle-modal';
const topAlert = '.alert[role="status"], button.alert';
if (CLOCK_SHOTS) mkdirSync(CLOCK_SHOTS, { recursive: true });

function progressSlot(fixture) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', fixture ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = fixture ? store.put(fixture, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(request.result); };
    };
  });
}
const slot = fixture => `(${progressSlot})(${fixture ? JSON.stringify(fixture) : ''})`;

async function waitFor(expression, label = expression, tries = 150) {
  for (let i = 0; i < tries; i++) {
    const result = await page.eval(expression);
    if (result) return result;
    await sleep(100);
  }
  throw Error(`${label}\n${await page.text()}\n${page.logs.slice(-3).join('\n')}`);
}

async function tap(selector, label) {
  const { x, y } = await waitFor(`(() => {
    for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (el.disabled || !el.getClientRects().length || (${JSON.stringify(label ?? null)} && el.textContent.trim() !== ${JSON.stringify(label ?? null)})) continue;
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      if (el.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  })()`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

const visible = (selector, label) => `[...document.querySelectorAll(${JSON.stringify(selector)})].some(el => el.getClientRects().length && (${JSON.stringify(label ?? null)} === null || el.textContent.trim() === ${JSON.stringify(label ?? null)}))`;

async function shot(name) {
  if (!CLOCK_SHOTS) return;
  await sleep(400);
  await page.shot(join(CLOCK_SHOTS, name + '.png'));
}

async function resize(width, height) {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await waitFor(`Math.abs(${select('#stage')}.getBoundingClientRect().width - ${width}) < 1`, `${width}px 장면 배치`);
}
/** 두 폭으로 찍는다 (390 → 320 → 390) */
async function shots(name) {
  if (!CLOCK_SHOTS) return;
  await shot(`${name}-390`);
  await resize(320, 568);
  await shot(`${name}-320`);
  await resize(390, 844);
}

const reducedMotion = value => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
const advance = ms => page.eval(`sessionStorage.dailyReal = Date.now() + ${ms}`);
const hm = minute => [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':');
const clockText = `${select(clock)}?.textContent`;
const hide = () => page.eval(`(() => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: true });
  document.dispatchEvent(new Event('visibilitychange'));
})()`);
const show = () => page.eval(`(() => {
  delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
})()`);

async function reload() {
  await page.eval('window.beforeClockReload = true');
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor('!window.beforeClockReload');
  await waitFor(exists('.lobby-continue'));
}
async function resume(fixture) {
  if (fixture) {
    const real = await page.eval('Date.now()');
    await page.eval(slot({ ...fixture, play: { ...fixture.play, clock: { ...fixture.play.clock, real } } }));
  }
  await reload();
  await tap('.lobby-continue', '이어하기');
  await waitFor(exists(menu));
}
async function openSettings() {
  await tap(menu);
  await tap(settingsTab);
  await waitFor(exists('.chapter-more-settings'));
}

try {
  source = await createServer({ mode: 'chapters', logLevel: 'error', server: endpoint });
  await source.listen();
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: CLOCK_BUILD ?? 'out/chapters' }, preview: endpoint });
  const site = app.resolvedUrls.local[0];
  page = await launch({ width: 390, height: 844 });
  await reducedMotion('reduce');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    Date.now = () => Number(sessionStorage.dailyReal ?? ${Date.now()});
    const normal = fetch.bind(window);
    window.fetch = (input, init) => {
      const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
      return path.startsWith('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : normal(input, init);
    };
  })()` });
  await page.goto(source.resolvedUrls.local[0], 150);
  await waitFor(exists('.lobby-start'));
  // 같은 시장 시드로 새 판(v3)과 예전 판(v2)을 만들고, 첫 거래일 10:00에 첫 종목 10주를 든 저장으로 만든다
  const fixtures = await page.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { loadChapter } = await import('/src/ui/chapterStore.ts');
    const { save } = await import('/src/ui/game.ts');
    const { sync } = await import('/src/engine/player.ts');
    const { holidayFollows, pausesClock } = await import('/src/engine/clockRules.ts');
    const out = {};
    for (const edition of ['seeded-v3', 'seeded-v2']) {
      Object.defineProperty(crypto, 'getRandomValues', { configurable: true, value: bytes => bytes.fill(5) });
      const previous = (await loadChapter()).progress ?? null;
      const started = await beginChapter('시간 검수', previous, reason => { throw Error(reason); }, edition)
        .finally(() => delete crypto.getRandomValues);
      if (!started.ok) throw Error(started.reason);
      const { game } = started.session;
      const at = { day: game.account.startDay, minute: 600 };
      game.account.firstWeekStories = false;
      sync(game.account, game.world, at);
      game.clock = { ...game.clock, speed: 1, real: Date.now(), game: { ...at } };
      game.lastSeen = { at: { ...at }, total: game.account.cash };
      const stock = game.world.stocks[0].id;
      const traded = await game.commands.trade({ stock, side: 'buy', qty: 10, pay: 'cash', at });
      if (!traded?.ok) throw Error('매수 실패 ' + JSON.stringify(traded));
      if (!await save(game)) throw Error('저장 실패');
      out[edition] = { progress: (await loadChapter()).progress, pausable: pausesClock(game.world.calendar) };
      if (edition !== 'seeded-v3') continue;
      // 다음 날도 장이 서는 날의 21:00. 21:30에 생활 카드(결혼식)가 나오고, 엔진 규칙대로 다음 날 아침에 놓친다
      let day = at.day + 1;
      while (holidayFollows(game.world.calendar, day)) day++;
      const night = { day, minute: 21 * 60 };
      sync(game.account, game.world, night);
      game.account.cards.push({ key: game.world.calendar.dateOf(day) + ':wedding', card: 'wedding', day, minute: night.minute + 30, pending: true });
      game.clock = { ...game.clock, real: Date.now(), game: { ...night } };
      game.lastSeen = { at: { ...night }, total: game.account.cash };
      if (!await save(game)) throw Error('저장 실패');
      out.night = (await loadChapter()).progress;
    }
    return out;
  })()`);
  const v3 = fixtures['seeded-v3'].progress, v2 = fixtures['seeded-v2'].progress, v3night = fixtures.night;
  assert.equal(fixtures['seeded-v3'].pausable, true, '새 판은 시간 규칙 대상');
  assert.equal(fixtures['seeded-v2'].pausable, false, '예전 판은 대상 아님');
  const msPerMinute = v3.play.clock.msPerMinute;
  await page.goto(site, 150);
  await source.close();
  source = undefined;
  await waitFor(exists('.lobby-start'));

  // 1. 닫으면 멈춘다. 새로고침해도 멈춘 자리에서 이어진다
  await resume(v3);
  await waitFor(`${clockText} === '10:00'`, '10:00에서 시작');
  await hide();
  await advance(90 * msPerMinute);
  await sleep(300);
  await show();
  await sleep(1500);
  assert.match(await page.eval(clockText), /^10:0[01]$/, '닫아 둔 90분 동안 시계가 멈춤');
  await hide();
  await advance(60 * msPerMinute);
  await reload();
  await show();
  await tap('.lobby-continue', '이어하기');
  await waitFor(exists(menu));
  assert.match(await page.eval(clockText), /^10:0[0-2]$/, '숨긴 채 새로고침해도 멈춘 자리에서');

  // 2. 지켜보기 버튼 (보유, 거래일 08:00~20:00, 장면 버튼 자리)
  await waitFor(visible(sceneButton, '지켜보기'), '지켜보기 버튼');
  await shots('watch-button');

  // 3. 자동 진행: 설정 줄, 켤 때 확인 창, 판에 저장
  await openSettings();
  await waitFor(exists(autoRow), '자동 진행 줄');
  await shots('settings');
  await tap(`${autoRow} button`, '켬');
  await waitFor(`[...document.querySelectorAll('[role="alertdialog"], [role="dialog"]')].some(d => d.textContent.includes('자동 진행을 켤까요?'))`, '확인 창');
  assert.ok((await page.text()).includes('그사이 생긴 일은 고르지 못하고 지나가요.'));
  await shots('auto-confirm');
  await tap('button', '켜기');
  await waitFor(`${slot()}.then(saved => saved?.play?.autoAdvance === true)`, '자동 진행 저장');
  await tap(menuClose);
  await waitFor(`!${exists('.chapter-more')}`);
  // 21:00 저장(자동 진행 켬)으로 옮긴다. 닫아 둔 동안 다음 날 20:00까지만 흐르고, 돌아오면 복귀 요약 → 결산
  await resume({ ...v3night, play: { ...v3night.play, autoAdvance: true } });
  await waitFor(`${clockText} === '21:00' || ${exists(settlement)}`, '21:00');
  if (await page.eval(exists(settlement))) await tap(`${settlement} [aria-label="결산 닫기"]`);
  await waitFor(`${clockText} === '21:00'`, '21:00');
  await hide();
  await advance(40 * 60 * msPerMinute);
  await sleep(300);
  await show();
  await waitFor(exists(back), '자동 진행 뒤 복귀 요약');
  const summary = await page.eval(`${select(back)}.innerText`);
  assert.ok(summary.includes('고르지 못한 일'), '지나간 카드 묶음\n' + summary);
  assert.match(summary, /결혼식 -50,000원/, '지나간 카드와 오간 돈');
  assert.ok(!summary.includes('비운 사이 아무것도 안 변했다'), '지나간 일이 있으면 그 한 줄을 쓰지 않음');
  await shots('back-passed');
  await tap('.back-summary-actions button', '확인');
  await waitFor(exists(settlement), '복귀 요약 뒤 20:00 결산');
  const saved = await page.eval(slot());
  assert.equal(hm(saved.account.at.minute), '20:00', '자동 진행은 다음 날 20:00 결산까지');
  assert.equal(saved.account.at.day, v3night.account.at.day + 1);
  await shot('back-settle-390');

  // 4. 지켜보기: 넘어가는 동안(움직임 켬)과 끝난 뒤 결과 알림
  await reducedMotion('no-preference');
  await resume(v3);
  await waitFor(`${clockText} === '10:00'`);
  await tap(sceneButton, '지켜보기');
  await waitFor(`${exists('.ffing')} || ${exists('.ff:not([hidden])')}`, '넘어가는 표시');
  assert.equal(await page.eval(visible(sceneButton, '지켜보기')), false, '넘어가는 동안 버튼 숨김');
  // 시험의 Date.now는 멈춰 있다. 넘기는 연출(가장 짧아도 0.6초)을 0.3초 앞으로 보낸 자리에서 찍고 누른다
  await advance(300);
  await sleep(400);
  await shot('watching-390');
  // 화면을 누르면 멈춘다
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 195, y: 420, button: 'left', clickCount: 1 });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 195, y: 420, button: 'left', clickCount: 1 });
  await waitFor(`[...document.querySelectorAll(${JSON.stringify(topAlert)})].some(a => /지켜보기/.test(a.textContent) && /하루 동안 [+-−]?\\d/.test(a.textContent))`, '누르면 멈추고 결과 알림');
  const stopped = await page.eval(clockText);
  assert.notEqual(stopped, '10:00', '그사이 시간이 넘어감');
  await sleep(1200);
  const after = (await page.eval(slot())).play.clock.game.minute;
  assert.ok(after <= Number(stopped.slice(0, 2)) * 60 + Number(stopped.slice(3)) + 2, '누른 뒤로는 실시간');
  await shot('watch-result-390');
  await resize(320, 568);
  await shot('watch-result-320');
  await resize(390, 844);

  // 여러 날: 움직임 줄이기로 결산·잠자기·출근을 넘기며 끝까지. 뜨는 소식·결산은 닫고, 고를 카드에서 끝나면 고른 뒤 다시 누른다
  await reducedMotion('reduce');
  await resume(v3);
  await waitFor(`${clockText} === '10:00'`);
  const days = new Set(), endings = [];
  let last;
  for (let run = 0; run < 6 && days.size < 3; run++) {
    await waitFor(visible(sceneButton, '지켜보기'), '다시 지켜보기');
    await tap(sceneButton, '지켜보기');
    let ended = '';
    for (let step = 0; step < 400 && !ended; step++) {
      await sleep(150);
      const state = await page.eval(`(() => {
        const alert = [...document.querySelectorAll(${JSON.stringify(topAlert)})].find(a => /지켜보기/.test(a.textContent));
        return {
          alert: alert?.textContent ?? '',
          date: ${select('.hud .clock > .sub')}?.textContent,
          time: ${clockText},
          settle: !!${select(settlement + ' [aria-label="결산 닫기"]')},
          breaking: !!${select('.event-layer.brk .modal.nw')},
          card: !!${select('.card-modal button')},
        };
      })()`);
      if (state.date) days.add(state.date);
      if (state.alert) ended = state.alert.replace(/^지켜보기/, '') + ' @' + state.date + ' ' + state.time + (state.card ? ' (카드)' : '');
      else if (state.settle) await tap(`${settlement} [aria-label="결산 닫기"]`);
      else if (state.breaking) await tap('.event-layer.brk .modal.nw button', '닫기');
      last = state;
    }
    assert.ok(ended, '지켜보기가 끝나 결과 알림 ' + JSON.stringify(last) + '\n' + await page.text());
    assert.match(ended, /^(하루|이틀|사흘|나흘|닷새) 동안 [+-−]?\d/);
    endings.push(ended);
    await waitFor(`![...document.querySelectorAll(${JSON.stringify(topAlert)})].some(a => /지켜보기/.test(a.textContent))`, '결과 알림이 걷힘', 200);
    if (await page.eval(exists('.card-modal button'))) {
      // 마지막 버튼(회식이면 「집에 간다」)을 고른다
      const choiceLabel = await page.eval(`[...document.querySelectorAll('.card-modal button')].at(-1).textContent.trim()`);
      await tap('.card-modal button', choiceLabel);
      // 고른 뒤 결과 글이 같은 창에 남으면 확인으로 닫는다
      await waitFor(`!${exists('.card-modal')} || [...document.querySelectorAll('.card-modal button')].some(b => b.textContent.trim() === '확인')`, '선택 결과');
      if (await page.eval(exists('.card-modal button'))) await tap('.card-modal button', '확인');
      await waitFor(`!${exists('.card-modal')}`, '카드 닫힘');
    } else if (!last.card) break;
  }
  console.log(`지켜보기: ${endings.join(' / ')} · 지나간 날 ${[...days].join(', ')}`);
  assert.ok(days.size >= 2, '여러 거래일을 넘김');
  await shot('watch-days-390');

  // 5. 예전 판에는 자동 진행 줄과 지켜보기가 없다
  await resume(v2);
  await waitFor(`${clockText} === '10:00'`);
  await sleep(500);
  assert.equal(await page.eval(visible(sceneButton, '지켜보기')), false, '예전 판에는 지켜보기 없음');
  await openSettings();
  assert.equal(await page.eval(exists(autoRow)), false, '예전 판에는 자동 진행 줄 없음');
  await tap(menuClose);
  await hide();
  await advance(30 * msPerMinute);
  await sleep(300);
  await show();
  await sleep(800);
  assert.match(await page.eval(clockText), /^10:3[01]$/, '예전 판은 닫아 둔 동안에도 시간이 흐름');

  console.log(`PASS ${site} · 닫으면 멈춤·숨긴 채 새로고침, 자동 진행 설정·확인 창·20:00까지·고르지 못한 일·결산, 지켜보기 넘어가는 동안·누르면 멈춤·결과 알림·여러 날, 예전 판 그대로`);
} finally {
  page?.close();
  await app?.close();
  await source?.close();
}
