// 연속 플레이 도구(tests/life-playthrough.mjs)가 페이지 안에서 돌리는 함수들.
// 각 함수는 toString()으로 페이지에 넘어가므로 바깥 변수를 쓰지 않는다.

/**
 * 새 문서마다 먼저 심는다.
 * - Date.now에 더하는 값(offset)으로만 시간을 민다. 한 번에 미는 폭은 도구가 정한다. 저장의 시계 값은 고치지 않는다.
 * - 화면 시계(React 상태)는 현실 1초마다 갱신된다. 그 주기만 줄여 화면이 민 시간을 빨리 따라오게 한다.
 * - 새 판 등록(/api/life-runs)은 고정한 씨앗을 돌려주고, 나머지 판 검증 요청은 서버가 없는 것처럼 503을 돌려준다.
 * - uiSpeed배로 화면 연출만 빨리 돈다: performance.now·requestAnimationFrame·setTimeout·(1초 갱신 밖의) setInterval.
 *   게임 시계는 Date.now로만 흐르므로 연출이 빨라도 게임 시간은 그대로다(잠자기 연출 10.5초 동안 흐르던 게임 시간이 줄어든다).
 */
export function installHarness(options) {
  if (location.hostname !== '127.0.0.1') return;
  const { tickMs, enrollment, uiSpeed = 1 } = options;
  const realNow = Date.now.bind(Date);
  const key = 'playthrough-offset';
  let offset = Number(sessionStorage.getItem(key) ?? 0);
  Date.now = () => realNow() + offset;
  const store = value => { offset = value; sessionStorage.setItem(key, String(value)); };
  const timerSet = window.setInterval.bind(window);
    // 연출만 빠르게 한다. 경마 결과처럼 잠깐 보였다 사라지는 장면은 __pt.uiSpeed(1)로 잠시 제 속도로 돌린다
  let speed = uiSpeed;
  const perfNow = performance.now.bind(performance);
  let anchorReal = perfNow(), anchorShown = anchorReal;
  performance.now = () => anchorShown + (perfNow() - anchorReal) * speed;
  const setSpeed = value => { anchorShown = performance.now(); anchorReal = perfNow(); speed = value; };
  const timeout = window.setTimeout.bind(window);
  window.setTimeout = (handler, ms, ...rest) => timeout(handler, (ms ?? 0) / speed, ...rest);
  const frame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => frame(() => callback(performance.now()));
  window.setInterval = (handler, ms, ...rest) => timerSet(handler, ms === 1000 ? tickMs : (ms ?? 0) / speed, ...rest);
  const normal = window.fetch.bind(window);
  window.__ptRequests = [];
  window.fetch = (input, init) => {
    const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
    if (path === '/api/life-runs') {
      window.__ptRequests.push(path);
      return Promise.resolve(Response.json(enrollment, { status: 201 }));
    }
    if (path.startsWith('/api/life-')) return Promise.resolve(new Response(null, { status: 503 }));
    return normal(input, init);
  };
  // 위쪽 시계(.hud)의 React 노드에서 위로 올라가며 Game을 품은 상태(useState·useRef)를 찾는다
  const findGame = () => {
    const el = document.querySelector('.hud');
    const key = el && Object.keys(el).find(k => k.startsWith('__reactFiber$'));
    const isGame = v => v && typeof v === 'object' && v.clock?.game && v.account && v.world?.calendar && Array.isArray(v.seen);
    for (let f = key ? el[key] : null; f; f = f.return) {
      let h = f.memoizedState;
      for (let i = 0; h && typeof h === 'object' && 'next' in h && i < 200; i++, h = h.next) {
        const v = h.memoizedState;
        if (isGame(v)) return v;
        if (v && typeof v === 'object' && isGame(v.current)) return v.current;
      }
      if (isGame(f.memoizedProps?.game)) return f.memoizedProps.game;
    }
    return null;
  };
  window.__pt = {
    findGame,
    push(ms) { store(offset + ms); return Date.now(); },
    setNow(ms) { store(ms - realNow()); return Date.now(); },
    offset: () => offset,
    uiSpeed: setSpeed,
    realNow,
  };
}

/** 지금 화면 맨 앞의 창과 누를 수 있는 단추를 읽는다 */
export async function scanScreen() {
  const vis = el => {
    if (!el || el.closest('[hidden]')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const hit = el => { const p = center(el); return el.contains(document.elementFromPoint(p.x, p.y)); };
  const clean = s => (s ?? '').replace(/\s+\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  const btn = (b, kind) => ({
    label: (b.getAttribute('aria-label') || b.innerText.split('\n')[0] || b.textContent).trim(),
    text: clean(b.innerText),
    kind, point: center(b),
    ok: vis(b) && hit(b) && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !b.closest('[inert]'),
    // 눌 수는 있지만 목록을 내려야 보이는 단추(주말 장소 넷째 줄 등). index로 찾아 스크롤한 뒤 누른다
    usable: !!b.getClientRects().length && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !b.closest('[inert]'),
    index: [...document.querySelectorAll('button')].indexOf(b),
  });
  const overflow = root => {
    const out = [];
    const vw = document.documentElement.clientWidth;
    for (const el of root.querySelectorAll('button, h1, h2, p, li, .btns, .blind-date-options')) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 || r.left < -1) out.push(`${el.tagName.toLowerCase()} 「${clean(el.innerText).slice(0, 20)}」 화면 밖 ${Math.round(r.left)}…${Math.round(r.right)}`);
      else if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 2) out.push(`button 「${clean(el.innerText).slice(0, 20)}」 글자 넘침 ${el.scrollWidth}>${el.clientWidth}`);
    }
    return out;
  };
  const art = root => [...root.querySelectorAll('img')].filter(vis).map(img => {
    const src = img.currentSrc || img.src;
    return { file: src.split('/').pop().split('?')[0], ready: img.complete && img.naturalWidth > 0 };
  });
  // 도착 컷(세 번째 컷)은 원화 대신 새 장의 아침 방 장면을 그린다. 그림이 없다고 오인하지 않게 장면 이름을 적는다.
  const interludeArt = copy => {
    const pictures = art(document.querySelector('.chapter-interlude-pictures') ?? copy);
    const room = document.querySelector('.chapter-interlude canvas#scene');
    return room && vis(room) ? [...pictures, { file: `scene:${room.getAttribute('aria-label') ?? ''}`, ready: true }] : pictures;
  };
  const closeLabels = ['결산 닫기', '복귀 요약 닫기', '지난 소식 닫기', '속보 닫기', '뉴스 닫기', '생활 이야기 닫기',
    '알림 닫기', '새 세상 알림 닫기', '생활 카드 닫기'];

  const hudEl = document.querySelector('.hud');
  const clock = document.querySelector('.hud .clock');
  const time = document.querySelector('.hud .clock .crow .t14')?.textContent?.trim() ?? '';
  const detail = clock ? [...clock.querySelectorAll('.t9')].map(e => e.textContent.trim()) : [];
  const out = {
    screen: document.querySelector('.view.lobby') ? 'lobby'
      : document.querySelector('.opening:not(.place-scene)') ? 'opening'
      : document.querySelector('.character-setup-start') ? 'setup'
      : document.querySelector('.life-ending') ? 'ending'
      : document.querySelector('.chapter-interlude') ? 'interlude'
      : hudEl ? 'playing' : 'other',
    hud: { time, place: detail[0] ?? '', date: detail[1] ?? '', text: clean(hudEl?.innerText) },
    overlays: [],
    main: [],
  };
  const known = new Set();
  const take = el => known.add(el);

  const result = document.querySelector('button.place-result');
  if (vis(result)) {
    take(result);
    out.overlays.push({ type: 'result', title: '선택 결과', text: clean(result.innerText),
      closes: [btn(result, 'close')], overflow: overflow(result), art: [] });
  }
  const game = window.__pt.findGame();
  if (game?.clock.paused && game.heldFor?.length) {
    const { heldChoice } = await import('/src/ui/clockPause.ts');
    const { scheduledLifeEvents } = await import('/src/ui/scheduledLifeEvents.ts');
    const key = heldChoice(game)?.replace(/^card:/, '');
    if (key) out.heldTitle = scheduledLifeEvents(game, game.clock.game).find(e => e.key === key)?.title;
  }
  // 확인 창(나가기 등)
  for (const cf of document.querySelectorAll('.set-confirm, .exit-confirm')) {
    if (!vis(cf)) continue;
    take(cf);
    out.overlays.push({ type: 'confirm', title: clean(cf.querySelector('h1,h2')?.innerText), text: clean(cf.innerText),
      opts: [...cf.querySelectorAll('button')].map(b => btn(b, 'opt')), closes: [], overflow: overflow(cf), art: [] });
  }
  // 결산
  const settle = document.querySelector('.settle-modal');
  if (settle && vis(settle)) {
    take(settle);
    const scope = settle.closest('[role=dialog]') ?? settle.parentElement ?? settle;
    out.overlays.push({ type: 'settle', title: clean(settle.querySelector('h1,h2')?.innerText), text: clean(settle.innerText),
      opts: [], closes: [...scope.querySelectorAll('button[aria-label]')].filter(b => closeLabels.includes(b.getAttribute('aria-label'))).map(b => btn(b, 'close')),
      buttons: [...settle.querySelectorAll('button')].filter(vis).map(b => btn(b, 'btn')), overflow: overflow(settle), art: [] });
  }
  // 이야기·생활 카드. 어느 부품이 그렸는지는 React 속성으로 가린다(이야기 카드는 card.actions, 생활 카드는 shown, 갈림길은 fork)
  function cardSource(el) {
    const key = Object.keys(el).find(k => k.startsWith('__reactFiber$'));
    for (let f = key ? el[key] : null, i = 0; f && i < 40; f = f.return, i++) {
      const p = f.memoizedProps;
      if (!p || typeof p !== 'object') continue;
      if (p.card && Array.isArray(p.card.actions) && p.card.id) return { kind: 'story', id: String(p.card.id) };
      if (p.shown && p.shown.card) return { kind: 'life', id: String(p.shown.card) };
      if (p.fork && p.fork.id) return { kind: 'fork', id: String(p.fork.id) };
    }
    return { kind: d0(el) };
  }
  function d0(el) { return el.querySelector('.blind-date-options') ? 'story' : 'life'; }
  for (const d of document.querySelectorAll('.scene-event-card[role=dialog]')) {
    if (!vis(d) || d.inert || d.closest('[inert]')) continue;
    take(d);
    const options = d.querySelector('.life-choice-actions');
    const source = cardSource(d);
    out.overlays.push({
      type: 'card', story: source.kind === 'story', life: source.kind === 'life', source,
      title: clean(d.querySelector('h1')?.innerText), text: clean(d.innerText),
      body: clean(d.querySelector('.scene-event-content > p.txt, .scene-event-content .txt')?.innerText ?? ''),
      content: clean(d.querySelector('.scene-event-content')?.innerText ?? d.innerText),
      opts: options ? [...options.querySelectorAll('button')].map(b => btn(b, 'opt')) : [],
      btns: [...d.querySelectorAll('.btns > button, .scene-event-actions button')].map(b => btn(b, 'btn')),
      closes: [...d.querySelectorAll('button[aria-label]')].filter(b => closeLabels.includes(b.getAttribute('aria-label'))).map(b => btn(b, 'close')),
      overflow: overflow(d), art: art(d), cls: d.className,
    });
  }
  // 속보
  for (const nw of document.querySelectorAll('.event-layer.brk .modal.nw, .modal.nw')) {
    if (!vis(nw) || known.has(nw)) continue;
    take(nw);
    out.overlays.push({ type: 'news', title: clean(nw.querySelector('.hd, h1, h2')?.innerText), text: clean(nw.innerText),
      opts: [], closes: [...(nw.closest('.event-layer') ?? nw).querySelectorAll('button[aria-label]')].filter(b => closeLabels.includes(b.getAttribute('aria-label'))).map(b => btn(b, 'close')),
      overflow: overflow(nw), art: art(nw) });
  }
  // 주말 장소
  for (const wk of document.querySelectorAll('.weekend-places')) {
    if (!vis(wk)) continue;
    const box = wk.closest('[role=dialog]') ?? wk.parentElement;
    take(box);
    out.overlays.push({ type: 'weekend', title: clean(box.querySelector('h1,h2')?.innerText), text: clean(box.innerText),
      opts: [...wk.querySelectorAll('button')].map(b => btn(b, 'opt')), closes: [], overflow: overflow(box), art: art(box) });
  }
  // 장 사이 전환
  const arrival = document.querySelector('.chapter-arrival');
  if (arrival && vis(arrival)) {
    take(arrival);
    out.overlays.push({ type: 'arrival', title: clean(arrival.querySelector('h1,h2')?.innerText), text: clean(arrival.innerText),
      opts: [], closes: [...arrival.querySelectorAll('button')].map(b => btn(b, 'close')), overflow: overflow(arrival), art: [] });
  } else {
    const copy = document.querySelector('.chapter-interlude-copy');
    if (copy && vis(copy)) {
      out.overlays.push({ type: 'interlude', title: '', text: clean(copy.innerText),
        opts: [], closes: [], controls: [...document.querySelectorAll('.chapter-interlude-controls button')].map(b => btn(b, 'ctl')),
        overflow: overflow(document.querySelector('.chapter-interlude')), art: interludeArt(copy) });
    }
  }
  // 마지막 화면
  const ending = document.querySelector('.life-ending');
  if (ending && vis(ending)) {
    out.overlays.push({ type: 'ending', title: clean(ending.querySelector('h1,h2')?.innerText), text: clean(ending.innerText),
      opts: [], closes: [], controls: [...ending.querySelectorAll('button')].map(b => btn(b, 'ctl')), overflow: overflow(ending), art: art(ending) });
  }
  // 그 밖에 앞에 뜬 창의 닫기 단추
  for (const b of document.querySelectorAll('button[aria-label$="닫기"]')) {
    if (!vis(b) || !hit(b) || [...known].some(k => k.contains(b))) continue;
    const label = b.getAttribute('aria-label');
    if (['주식 닫기', '설정 닫기', '수첩 닫기', '메뉴 닫기'].includes(label) || b.classList.contains('gclose')) continue;
    const box = b.closest('[role=dialog],[class*=modal],[class*=card],[class*=sheet]') ?? b.parentElement;
    take(box);
    out.overlays.push({ type: 'other', title: clean(box.querySelector('h1,h2,.hd')?.innerText) || clean(box.innerText.split('\n')[0]), text: clean(box.innerText),
      opts: [], closes: [btn(b, 'close')], overflow: overflow(box), art: art(box), cls: box.className });
  }
  // 장면 위 행동 단추
  for (const b of document.querySelectorAll('button')) {
    if (!vis(b) || !hit(b) || b.disabled || [...known].some(k => k.contains(b))) continue;
    const label = (b.getAttribute('aria-label') || b.textContent).trim();
    if (['출근하기', '하루 시작하기', '마지막 출근', '잠자기', '생활하기', '퇴근하기', '이어하기', '새로 시작'].includes(label)
      || b.matches('.lobby-start, .lobby-continue, .character-setup-start, .opening .skip, .daily-work'))
      out.main.push({ label, cls: b.className, point: center(b) });
  }
  out.sheetOpen = !!document.querySelector('.sheet.open');
  // 잠자기·출근하기 연출 중에는 위쪽 시계가 연출용 시각을 보이고 메뉴가 숨는다(App.tsx의 anim). 그동안 시계는 감시에 쓰지 않는다
  const ff = document.querySelector('.hud .ff');
  out.animating = !!hudEl && (!hudEl.querySelector('.hud-right') || (ff && !ff.hidden) || getComputedStyle(hudEl).visibility === 'hidden');
  out.alerts = [...document.querySelectorAll('.alert')].filter(vis).map(a => ({ text: clean(a.innerText), button: a.tagName === 'BUTTON' ? btn(a, 'alert') : null }));
  const guide = [...document.querySelectorAll('.guide.on, .guide')].find(vis);
  out.guide = guide ? { text: clean(guide.querySelector('.gtxt')?.innerText), close: guide.querySelector('.gclose') ? btn(guide.querySelector('.gclose'), 'close') : null } : null;
  const race = document.querySelector('main.weekend-race');
  out.race = race && vis(race) ? { phase: race.dataset.phase, outcome: race.dataset.outcome ?? null, text: clean(race.innerText),
    buttons: [...race.querySelectorAll('button')].map(b => btn(b, 'race')), point: center(race), art: art(race) } : null;
  return out;
}

/** 저장에서 판단에 쓸 값을 읽는다. 이야기 창은 엔진 함수(bundleWindows)로 계산한다 */
export async function readState() {
  const [{ loadChapter }, { chapterMarketCalendar }, { chapterDeadline }, { bundleWindows }, { WeatherBook }] = await Promise.all([
    import('/src/ui/chapterStore.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterLife.ts'), import('/src/engine/lifeStoryBundle.ts'), import('/src/engine/conditions.ts'),
  ]);
  const loaded = await loadChapter();
  if (!loaded.ok || !loaded.progress) return { ok: false, reason: loaded.reason ?? 'empty' };
  const p = loaded.progress;
  const calendar = chapterMarketCalendar(p.market);
  const deadline = chapterDeadline(calendar, p.account.startDay);
  const key = p.market.seed + p.market.entryDate;
  if (window.__ptCalendar?.key !== key) {
    const dates = {};
    for (let d = p.account.startDay; d <= deadline.day + 1; d++) dates[d] = calendar.dateOf(d);
    const book = new WeatherBook(p.market.seed, calendar);
    const weather = {};
    for (const date of Object.values(dates)) { try { weather[date] = book.on(date); } catch { weather[date] = null; } }
    window.__ptCalendar = { key, weather: book, weatherByDate: weather, dates };
  }
  const cache = window.__ptCalendar;
  const ids = (p.facts ?? []).map(f => f.id);
  let windows = [];
  try {
    windows = bundleWindows(p.age, p.account, deadline, ids, calendar)
      .map(({ step, from, until, weekendDate }) => ({ step, from, until, weekendDate }));
  } catch (error) { windows = [{ error: String(error) }]; }
  const a = p.account;
  const employerOf = account => {
    if (account.retired) return undefined;
    const last = account.employment?.history?.at(-1);
    if (!last) return account.employment ? 'first-employer' : account.job?.id ?? account.employer;
    return last.mode === 'employed' ? last.employer?.id ?? last.employer?.name ?? 'employed' : undefined;
  };
  const holdings = Object.entries(a.holdings ?? {}).map(([id, h]) => ({ id, qty: h.qty ?? h.shares ?? h.quantity, avg: h.avg ?? h.cost }));
  return {
    ok: true, age: p.age, chapter: p.chapter, phase: p.phase, runId: p.runId, revision: p.revision,
    startDay: a.startDay, deadline, clock: p.play?.clock, speed: p.play?.clock?.speed ?? 1,
    msPerMinute: p.play?.clock?.msPerMinute ?? 1000,
    facts: (p.facts ?? []).map(f => ({ id: f.id, storyId: f.storyId, kind: f.kind, age: f.age, date: f.date, text: f.text })),
    cash: a.cash, debt: a.debt, holdings, recovery: a.recovery?.phase, retired: a.retired,
    // 직장은 employment.history의 마지막 전이로 본다. 전이가 없으면 첫 직장에 다니는 중이다(src/engine/employment.ts careerStatus).
    // 예전에는 없는 필드 employment.employer를 읽어 늘 비었다(2회차 alone-employed 35·45세 「직장에 다닌다」 오판)
    employer: employerOf(a), wardrobe: p.wardrobe, owned: p.ownedWardrobe ?? [],
    ledgerTail: (a.ledger ?? []).slice(-12),
    ledgerLength: (a.ledger ?? []).length,
    forcedSales: (a.ledger ?? []).filter(e => e.kind === 'sell' && e.forced).length,
    windows,
    dates: cache.dates,
    weather: cache.weatherByDate,
    marketSeed: p.market.seed,
  };
}

/** 한 날짜의 날씨 (readState가 만든 기록부를 쓴다) */
export function weatherOn(date) {
  try { return window.__ptCalendar?.weather.on(date) ?? null; } catch { return null; }
}

/** IndexedDB의 판 저장을 통째로 읽는다(열쇠와 값). 값은 구조화 복제가 가능한 평범한 객체다 */
export function exportSave() {
  // 형식을 잃지 않게 꼬리표를 붙인다(Float64Array·Map·Set·Date 등)
  const encode = v => {
    if (v === null || typeof v !== 'object') return typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v;
    if (ArrayBuffer.isView(v)) return { $t: v.constructor.name, v: Array.from(v) };
    if (v instanceof ArrayBuffer) return { $t: 'ArrayBuffer', v: Array.from(new Uint8Array(v)) };
    if (v instanceof Map) return { $t: 'Map', v: [...v].map(([k, x]) => [encode(k), encode(x)]) };
    if (v instanceof Set) return { $t: 'Set', v: [...v].map(encode) };
    if (v instanceof Date) return { $t: 'Date', v: v.getTime() };
    if (Array.isArray(v)) return v.map(encode);
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = encode(x);
    return ('$t' in v || '$n' in v) ? { $t: 'Object', v: o } : o;
  };
  const read = name => new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const stores = [...db.objectStoreNames];
      if (!stores.length) { db.close(); resolve({ name, version: db.version, stores: {} }); return; }
      const tx = db.transaction(stores, 'readonly');
      const out = { name, version: db.version, stores: {} };
      for (const store of stores) {
        const entries = out.stores[store] = [];
        const cursor = tx.objectStore(store).openCursor();
        cursor.onsuccess = () => {
          const c = cursor.result;
          if (!c) return;
          entries.push([encode(c.key), encode(c.value)]);
          c.continue();
        };
      }
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
  return (async () => {
    const names = (await indexedDB.databases()).map(d => d.name).filter(n => n?.startsWith('stuck-again'));
    const dbs = [];
    for (const name of names) dbs.push(await read(name));
    return { at: Date.now(), offset: window.__pt.offset(), localStorage: { ...localStorage }, dbs };
  })();
}

/** exportSave로 읽은 것을 빈 페이지에서 다시 쓴다 */
export function importSave(dump) {
  const decode = v => {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(decode);
    if ('$n' in v && Object.keys(v).length === 1) return Number(v.$n);
    if ('$t' in v && Object.keys(v).length === 2) {
      const { $t: t, v: x } = v;
      if (t === 'ArrayBuffer') return new Uint8Array(x).buffer;
      if (t === 'Map') return new Map(x.map(([k, y]) => [decode(k), decode(y)]));
      if (t === 'Set') return new Set(x.map(decode));
      if (t === 'Date') return new Date(x);
      if (t === 'Object') { const o = {}; for (const [k, y] of Object.entries(x)) o[k] = decode(y); return o; }
      if (typeof globalThis[t] === 'function') return new globalThis[t](x);
    }
    const o = {};
    for (const [k, y] of Object.entries(v)) o[k] = decode(y);
    return o;
  };
  const write = ({ name, version, stores }) => new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => {
      for (const store of Object.keys(stores)) if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const names = Object.keys(stores);
      if (!names.length) { db.close(); resolve(); return; }
      const tx = db.transaction(names, 'readwrite');
      for (const store of names) {
        tx.objectStore(store).clear();
        for (const [key, value] of stores[store]) tx.objectStore(store).put(decode(value), decode(key));
      }
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
  return (async () => {
    for (const [k, v] of Object.entries(dump.localStorage ?? {})) localStorage.setItem(k, v);
    for (const db of dump.dbs) await write(db);
    // 내보낸 때의 게임 시각에서 이어지게 Date.now를 그때로 맞춘다(그 사이 현실 시간이 흐르지 않은 것처럼)
    window.__pt.setNow(dump.at);
    return true;
  })();
}

/** 화면 시계만 가볍게 읽는다(민 시간을 화면이 따라왔는지 볼 때) */
export function readHud() {
  const hudEl = document.querySelector('.hud');
  if (!hudEl) return null;
  const clock = hudEl.querySelector('.clock');
  const detail = clock ? [...clock.querySelectorAll('.t9')].map(e => e.textContent.trim()) : [];
  const ff = hudEl.querySelector('.ff');
  const game = window.__pt.findGame();
  const blocking = !!(game?.clock.paused && game.heldFor?.length) || !!document.querySelector('.place-result, .scene-event-card[role=dialog], .settle-modal, .modal.nw, .weekend-places, .set-confirm, .exit-confirm, .chapter-arrival, .chapter-interlude, main.weekend-race');
  return { time: clock?.querySelector('.crow .t14')?.textContent?.trim() ?? '', place: detail[0] ?? '', date: detail[1] ?? '',
    animating: !hudEl.querySelector('.hud-right') || (ff && !ff.hidden), blocking };
}

/**
 * 오늘 남은 '멈출 자리'(생활 카드·이야기 카드·속보가 열릴 수 있는 분)를 계산한다. 화면이 쓰는 엔진 함수를 그대로 부른다.
 * 살아 있는 Game 객체는 React 상태에서 읽기만 한다(값을 바꾸지 않는다). 생활 카드는 계좌를 베껴 그날 끝까지 정산해 본다(fastForward.ts nextStop과 같은 방법).
 */
export async function nextStops() {
  const g = window.__pt.findGame();
  if (!g) return { ok: false };
  const [{ now }, { loadAccount, saveAccount, sync }, { nextLifeStoryMinute }, { newsBetween }, { nextChapterBreakingAt, inChapterBreakingQueue }] = await Promise.all([
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/ui/lifeStoryCards.ts'), import('/src/ui/news.ts'), import('/src/ui/chapterBreaking.ts'),
  ]);
  const t = now(g);
  const stops = [];
  try {
    const copy = loadAccount(saveAccount(g.account));
    sync(copy, g.world, { day: t.day, minute: 1559 });
    for (const c of copy.cards) if (c.day === t.day && c.minute > t.minute) stops.push({ minute: c.minute, why: 'card' });
  } catch (error) { stops.push({ error: 'cards ' + error }); }
  try {
    const story = nextLifeStoryMinute(g, t);
    if (story !== undefined && story > t.minute) stops.push({ minute: story, why: 'story' });
  } catch (error) { stops.push({ error: 'story ' + error }); }
  try {
    if (g.life) {
      const first = nextChapterBreakingAt(g, t.day);
      if (first !== undefined) {
        const end = { day: t.day, minute: 1559 };
        const news = newsBetween(t, end, g.world).find(entry => inChapterBreakingQueue(g, entry, { day: t.day, minute: Math.max(entry.item.minute, first) }));
        if (news) stops.push({ minute: Math.max(first, news.item.minute), why: 'news' });
      }
    }
  } catch (error) { stops.push({ error: 'news ' + error }); }
  return { ok: true, at: t, stops };
}

/** 목록 안에 가려진 단추를 화면 가운데로 내리고 누를 자리를 돌려준다. 다른 것에 덮여 있으면 null */
export function reachButton(index, label) {
  const b = document.querySelectorAll('button')[index];
  if (!b) return null;
  const text = (b.getAttribute('aria-label') || b.innerText.split('\n')[0] || b.textContent).trim();
  if (text !== label) return null;
  b.scrollIntoView({ block: 'center', inline: 'nearest' });
  const r = b.getBoundingClientRect();
  const x = r.x + r.width / 2, y = r.y + r.height / 2;
  return b.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}
