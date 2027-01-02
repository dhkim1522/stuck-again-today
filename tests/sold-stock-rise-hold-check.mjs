// 매도한 종목 상승 알림(#372)이 화면 상태별로 보류되는지, 눌러 산 뒤 다시 뜨지 않는지 실제 빌드에서 확인한다.
// npm run build:chapters 뒤: node tests/sold-stock-rise-hold-check.mjs <menu|order|watch|move|buy|partial|mate|pct> [390|320]
// 시계는 1배속(게임 1분 = 실제 1초)이라, 종목이 처음 +30%를 넘는 분 m의 20분 전으로 저장을 만들고 그 사이에 화면 상태를 연다.
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const VARIANTS = ['menu', 'order', 'watch', 'move', 'buy', 'partial', 'mate', 'pct'];
const [variant, widthArg = '390'] = process.argv.slice(2);
const width = Number(widthArg); const height = width === 320 ? 568 : 844;
if (!VARIANTS.includes(variant) || ![390, 320].includes(width)) throw new Error('사용법: <' + VARIANTS.join('|') + '> <390|320>');
const tag = `hold-${variant}-${width}`;
const out = resolve('out/sold-stock-rise'); await mkdir(out, { recursive: true });
const src = await readFile('tests/chapter-upper-limit-day-check.mjs', 'utf8');
const slot = src.slice(src.indexOf('async function slot('), src.indexOf('// 장면 캔버스와 가장'));
const LEAD = process.argv[2] === 'watch' ? 40 : 20;

// 퇴근길 날의 장중, 전량 매도한 종목이 처음 +30%를 넘는 분 m을 찾아 m-LEAD분을 현재로 둔다.
async function seed(variant, lead, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress }, { newGame, playState }, player, { chapterDeadline, LIFE_AGES }, { quote }, { SOLD_STOCK_RISE }, { unseenSoldRise }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/engine/chapterLife.ts'), import('/src/ui/market.ts'), import('/src/data/soldStockRise.ts'),
    import('/src/ui/soldStockRise.ts')]);
  const { seededLifeMarketsV3 } = await import('/src/data/lifeMarkets.ts');
  const { sync, conditionsFor, buy, sell, maxBuy, CHAPTER_TRADE_RULES } = player;
  const worlds = (variant === 'watch' || variant === 'mate' ? seededLifeMarketsV3('05050505050505050505050505050505') : lifeMarkets).map(market => ({ market, world: openChapterMarket(market, HOLIDAYS).world }));
  const full = variant !== 'partial';
  for (const { market, world } of worlds) {
    const base = newGame('김대리', market.entryDate, world); const cutoff = chapterDeadline(world.calendar, base.account.startDay);
    for (let day = base.account.startDay + 15; day < cutoff.day; day++) {
      const cond = conditionsFor(base.account, world, { day, minute: 18 * 60 + 20 });
      if (cond.place !== 'commuteHome') continue;
      const ids = Object.keys(world.day(day)?.stocks ?? {});
      for (const stock of ids) {
        const sellRange = [day - 2, day - 3, day - 4, day - 5, day - 6, day - 8, day - 10, day - 12];
        for (const sellDay of sellRange) {
          if (!world.day(sellDay)?.stocks?.[stock]) continue;
          const sellAt = { day: sellDay, minute: 660 };
          const then = quote(stock, sellAt, world); if (then.delisted || !(then.price > 0)) continue;
          // 첫 +30% 분 찾기: m-1은 30% 미만, m부터 m+40까지 유지, 시작(m-lead)~m-1 모두 30% 미만
          const pctAt = minute => { const q = quote(stock, { day, minute }, world); return q.delisted || !(q.price > 0) ? -999 : Math.floor(q.price * 100 / then.price) - 100; };
          let m = 0;
          for (let x = 600 + lead; x <= 840; x++) {
            if (pctAt(x) < 30) continue;
            let ok = true; for (let y = x - lead; y < x; y++) if (pctAt(y) >= 30) ok = false;
            for (let y = x; y <= x + 40 && y <= 1190; y++) if (pctAt(y) < 30) ok = false;
            if (ok) { m = x; break; }
          }
          if (!m) continue;
          const other = ids.find(id => id !== stock && quote(id, { day: day - 1, minute: 660 }, world).price > 0 && !quote(id, { day: day - 1, minute: 660 }, world).delisted && world.day(day - 1)?.stocks?.[id]);
          if (!other) continue;
          const game = newGame('김대리', market.entryDate, world); const a = game.account;
          a.lifeEventAge = LIFE_AGES[0]; a.lifeEventDays = cutoff.day - a.startDay + 1;
          if (variant === 'mate') a.soldStockMates = [];
          let bought;
          for (const n of [1, 2, 3, 4, 5]) {
            const bt = { day: sellDay - n, minute: 660 }; if (!world.day(bt.day)?.stocks?.[stock]) continue;
            const qty = Math.floor(maxBuy(a, world, bt, stock, 'cash', CHAPTER_TRADE_RULES) * .5);
            if (qty > 0 && buy(a, world, bt, stock, qty, 'cash', CHAPTER_TRADE_RULES).ok) { bought = { ...bt, qty }; break; }
          }
          if (!bought) continue;
          const sq = full ? bought.qty : Math.floor(bought.qty / 2); if (sq < 1) continue;
          const r = sell(a, world, sellAt, stock, sq, CHAPTER_TRADE_RULES);
          if (!r.ok || r.price !== then.price && Math.abs(r.price - then.price) > 1) continue;
          const soldPrice = r.price;
          // 동기 이야기는 매도(sell)가 스스로 적고, 아래 sync가 그날 장면을 연다. 실제로 열린 판만 쓴다.
          // 다른 종목 한 주 이상을 들고 있어야 지켜보기 단추와 종목 목록 행이 생긴다.
          const bt2 = { day: day - 1, minute: 660 };
          const q2 = Math.floor(maxBuy(a, world, bt2, other, 'cash', CHAPTER_TRADE_RULES) * .3);
          if (!(q2 > 0) || !buy(a, world, bt2, other, q2, 'cash', CHAPTER_TRADE_RULES).ok) continue;
          const at = { day, minute: m - lead };
          sync(a, world, at);
          if (variant === 'mate' && !(a.soldStockMates[0]?.stock === stock && (a.soldStockMates[0].lunchOpen || a.soldStockMates[0].reportOpen))) continue;
          const start = createChapterProgress('feel', { market, age: LIFE_AGES[0], target: 0 }, a);
          game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 }; game.lastSeen = { at, total: a.cash };
          game.seen.push(...a.days.map(x => 'settle:' + x.day));
          if (variant === 'move') game.seen.push('move:' + other + ':' + day);
          const probe = min => unseenSoldRise(game, { day, minute: min })?.key ?? null;
          const series = [];
          for (let x = m - 3; x <= m + 20; x += 1) { const q = quote(stock, { day, minute: x }, world); series.push([x, Math.floor(q.price * 100 / soldPrice) - 100, Math.round((q.price * 1000 / soldPrice - 1000)) / 10]); }
          await writeSlot('stuck-again-today-chapters', { ...start, chapter: 1, history: [], revision: 0, account: a, facts: [], play: playState(game) });
          return { date: cond.date, day, m, lead, stock, name: quote(stock, at, world).stock.name, other, otherName: quote(other, at, world).stock.name, sold: { day: sellDay, price: soldPrice, qty: sq, of: bought.qty }, holdsAfter: a.holdings[stock] ?? null, mate: variant === 'mate' ? JSON.parse(JSON.stringify(a.soldStockMates)) : undefined, keyAtM: probe(m), keyBefore: probe(m - 1), series, ...(variant === 'mate' ? { keyWithoutMate: unseenSoldRise({ ...game, account: { ...a, soldStockMates: [] } }, { day, minute: m })?.key ?? null } : {}) };
        }
      }
    }
  }
  throw new Error('날 없음');
}

const fail = [];
let fx, app, b;
try {
  const endpoint = { host: '127.0.0.1', port: 0 };
  fx = await createServer({ mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-sr-' + tag), server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'f', configureServer(v) { v.middlewares.use('/fixture', (_q, r) => { r.setHeader('Content-Type', 'text/html'); r.end('<!doctype html><title>f</title>'); }); } }] });
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: resolve('out/chapters') }, preview: endpoint,
    plugins: [{ name: 's', configurePreviewServer(v) { v.middlewares.use((q, r, n) => /^\/(?:fixture(?:\?|$)|src\/|docs\/pixel\/|node_modules\/|@)/.test(q.url) ? fx.middlewares(q, r, n) : n()); } }] });
  const url = app.resolvedUrls.local[0];
  b = await launch({ width, height });
  await b.send('Network.enable'); await b.send('Network.setBypassServiceWorker', { bypass: true });
  await b.goto(url + 'fixture', 150);
  const info = await b.eval(`(${seed})(${JSON.stringify(variant)},${LEAD},(${slot}))`);
  console.log(tag, JSON.stringify({ ...info, series: undefined }));
  console.log('분별 오른 폭(내림, 소수)', JSON.stringify(info.series));
  await b.goto(url, 400);
  const at = async sel => b.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent)[0];if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
  const click = async p => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
  const alertState = () => b.eval(`(()=>{const e=document.querySelector('.alert');if(!e)return null;const badge=e.querySelector('.ui-status-badge,.tag');return{text:e.innerText.replace(/\\n/g,' / '),tag:e.tagName,aria:e.getAttribute('aria-label'),tone:badge?.dataset.tone??badge?.className,color:badge&&getComputedStyle(badge).color}})()`);
  const fit = () => b.eval(`(()=>{const e=document.querySelector('.alert');if(!e)return null;const over=[e,...e.querySelectorAll('*')].filter(n=>n.scrollWidth>n.clientWidth+1&&getComputedStyle(n).overflow!=='visible').map(n=>n.className);const r=e.getBoundingClientRect();return{over,left:r.left,right:r.right,vw:innerWidth}})()`);
  const shut = async () => { for (let q = 0; q < 2;) { const c = await b.eval(`(()=>{const card=[...document.querySelectorAll('.card-modal button')].find(b=>b.offsetParent&&!b.disabled&&b.textContent.trim()&&!/닫기$/.test(b.getAttribute('aria-label')??''));const x=card??[...document.querySelectorAll('button')].find(b=>b.offsetParent&&(['확인','이번에는 쉰다'].includes(b.textContent.trim())||/닫기$/.test(b.getAttribute('aria-label')??'')&&!/결산/.test(b.getAttribute('aria-label'))));x?.click();return!!x||!!document.querySelector('.choice-feedback')})()`); q = c ? 0 : q + 1; await sleep(400); } };
  const resume = async () => { for (let i = 0; i < 40; i++) { const p = await b.eval(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='이어하기');if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); if (p) { await click(p); return true; } await sleep(150); } return false; };
  const want = new RegExp(`^(?:.* / )?${info.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} 주식이 매도한 가격보다 (\\d+)% 올랐어요$`);
  // 생활 카드·속보가 먼저 차례를 가지면 닫고, 매도 종목 알림이 뜰 때까지 기다린다.
  const waitRise = async ms => { const end = Date.now() + ms; let last; while (Date.now() < end) { last = await alertState(); if (last && want.test(last.text)) return last; if (!last) await shut(); await sleep(300); } return null; };


  const atText = async (sel, re) => b.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent&&!e.disabled&&new RegExp(${JSON.stringify(re)}).test(e.textContent.trim()))[0];if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
  const seenKeys = async () => { const s = await b.eval(`(${slot})('stuck-again-today-chapters')`); return (s?.play?.seen ?? []).filter(k => /^rise:/.test(k)); };
  const headText = () => b.eval(`document.body.innerText.slice(0,90).replace(/\\n/g,' / ')`);
  const shotName = n => `${out}/${tag}-${n}.png`;
  const enterOrder = async () => {
    for (let i = 0; i < 30; i++) {
      if (await b.eval(`!!document.querySelector('.trade-order')`)) return true;
      if (!await b.eval(`!!document.querySelector('.sheet.open')`)) { const p = await at('.sheet .peek-row'); if (p) await click(p); await sleep(500); continue; }
      await b.eval(`new Promise(r=>{const t=()=>{const s=document.querySelector('.sheet.open');if(s&&new DOMMatrix(getComputedStyle(s).transform).m42===0)r();else setTimeout(t,80)};t()})`);
      if (!await b.eval(`!!document.querySelector('.stock-detail')`)) {
        const tab = await atText('.sheet.open .tabs button', '^종목$'); if (tab) { await click(tab); await sleep(400); }
        const row = await at('.sheet.open button.stock-row'); if (row) { await click(row); await sleep(500); } continue;
      }
      const buyBtn = await at('.stock-detail .act.buy'); if (buyBtn) { await click(buyBtn); await sleep(600); }
    }
    return false;
  };
  const risePoll = async ms => { const end = Date.now() + ms; const hits = []; while (Date.now() < end) { const s = await alertState(); if (s && want.test(s.text)) hits.push(s.text); await sleep(250); } return hits; };

  if (!await resume()) throw new Error('이어하기 없음');
  const t0 = Date.now(); const since = () => ((Date.now() - t0) / 1000).toFixed(1);
  const total = info.lead; // m까지 남은 실제 초
  const lateRise = async ms => { const hit = await waitRise(ms); return hit; };
  if (['menu', 'order', 'watch'].includes(variant)) {
    let ok = false;
    if (variant === 'menu') { const p = await at('.chapter-more-button'); if (p) { await click(p); await sleep(500); ok = await b.eval(`!!document.querySelector('.chapter-more')`); } }
    if (variant === 'order') ok = await enterOrder();
    if (variant === 'watch') { await sleep(600); await b.shot(shotName('0pre')); console.log('초기 버튼', JSON.stringify(await b.eval(`[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>e.className+'|'+e.textContent.trim().slice(0,10))`))); let p = null; for (let k = 0; k < 20 && !p; k++) { p = await atText('button', '^지켜보기$'); if (!p) { await shut(); await sleep(300); } } if (!p) console.log('지켜보기 버튼 없음, 보이는 버튼', JSON.stringify(await b.eval(`[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>e.textContent.trim().slice(0,12))`))); if (p) { await click(p); await sleep(700); ok = await b.eval(`!![...document.querySelectorAll('button')].every(e=>e.textContent.trim()!=='지켜보기'||!e.offsetParent)`); } }
    const opened = Number(since()); console.log('상태 연 시각(초)', opened, '열림', ok, '머리글', JSON.stringify(await headText()));
    if (!ok) fail.push('화면 상태를 열지 못함');
    if (variant !== 'watch' && opened > total - 4) fail.push(`상태를 m 직전(${opened}s)에야 열어 검증이 무효`);
    await b.shot(shotName('0open'));
    // m(=total초)을 지나 6초 더, 열린 채로 알림이 뜨는지 본다
    const during = []; const keysNow = [];
    if (variant === 'watch') {
      // 지켜보기 중 분 m+8까지 빠르게 보고, 그때 화면을 눌러 끝낸다
      const toMin = t => { const x = /(\d+):(\d+)/.exec(t || ''); return x ? Number(x[1]) * 60 + Number(x[2]) : 0; };
      const stop = Date.now() + 20000; let cur = 0;
      while (Date.now() < stop) { const h = await headText(); cur = toMin(h); const s2 = await alertState(); if (s2) during.push(`${since()}s ${s2.text}`); if (cur >= info.m + 8) break; await sleep(60); }
      console.log('지켜보는 중 시각', cur, '(m=' + info.m + ')', '알림', JSON.stringify(during), '저장 rise키', JSON.stringify(await seenKeys()));
    }
    while (variant !== 'watch' && Number(since()) < total + 6) { const s = await alertState(); if (s) during.push(`${since()}s ${s.text}`); await sleep(250); }
    keysNow.push(...await seenKeys());
    console.log('열린 채 m 통과 뒤(', since(), 's ) 알림', JSON.stringify(during), '저장 rise키', JSON.stringify(keysNow), '머리글', JSON.stringify(await headText()));
    if (variant !== 'watch') {
      if (during.some(x => want.test(x.replace(/^\S+ /, '')))) fail.push('열린 상태에서 상승 알림이 뜸');
      if (keysNow.length) fail.push('열린 상태에서 본 것으로 기록됨 ' + keysNow);
      await b.shot(shotName('1held'));
      // 닫는다
      if (variant === 'menu') { const p = await at('.chapter-more [aria-label="메뉴 닫기"]'); if (p) await click(p); }
      if (variant === 'order') { const p = await at('.trade-order [aria-label="종목 화면으로"]'); if (p) await click(p); await sleep(500); const s = await at('.stock-detail [aria-label$="닫기"], .sheet.open [aria-label$="닫기"]'); if (s) await click(s); }
      const tClose = Date.now(); const hit = await waitRise(14000); const dt = ((Date.now() - tClose) / 1000).toFixed(1);
      await b.shot(shotName('2after')); console.log('닫은 뒤 알림', JSON.stringify(hit?.text), dt + 's 뒤', '머리글', JSON.stringify(await headText()));
      if (!hit) fail.push('닫은 뒤에도 알림이 뜨지 않음'); else if (Number(dt) > 5) console.log('참고: 닫고 ' + dt + '초 뒤에 뜸(시간이 멈췄을 가능성)');
    } else {
      // 지켜보기: 알림이 지켜보기를 끊지 않는지, 끝난 뒤 두 알림이 어떻게 이어지는지
      const stillWatching = await b.eval(`!!document.querySelector('.ffing,.ff:not([hidden])')`);
      console.log('m 지난 뒤에도 지켜보는 중', stillWatching);
      if (!stillWatching) console.log('참고: 지켜보기가 스스로 끝남(장 마감 등)');
      await b.shot(shotName('1watching'));
      await click([width / 2, Math.round(height / 2)]); await sleep(600);
      const seq = []; const end = Date.now() + 16000; let lastTxt = '';
      while (Date.now() < end) { const s = await alertState(); if (s && s.text !== lastTxt) { seq.push(`${since()}s ${s.text}`); lastTxt = s.text; await b.shot(shotName('2seq' + seq.length)); } await sleep(250); }
      console.log('지켜보기 끝난 뒤 알림 순서', JSON.stringify(seq), '저장 rise키', JSON.stringify(await seenKeys()));
      if (!seq.some(x => /지켜보기/.test(x))) fail.push('지켜보기 결과 알림이 보이지 않음');
      if (!seq.some(x => want.test(x.replace(/^\S+ /, '')))) console.log('참고: 지켜본 뒤 16초 안에 상승 알림이 뜨지 않음');
    }
  } else if (variant === 'move' || variant === 'partial' || variant === 'mate') {
    // 알림이 없어야 한다: m을 지나 25초 더 기다린다
    const hits = []; while (Number(since()) < total + 25) { const s = await alertState(); if (s && want.test(s.text)) hits.push(s.text); else if (!s) await shut(); await sleep(300); }
    await b.shot(shotName('0none'));
    console.log('m 지난 뒤 알림', JSON.stringify(hits), '저장 rise키', JSON.stringify(await seenKeys()), '머리글', JSON.stringify(await headText()));
    if (hits.length) fail.push('알림이 떠서는 안 되는 상태에서 뜸: ' + hits[0]);
  } else if (variant === 'pct') {
    const first = await waitRise((total + 12) * 1000); const tShow = since();
    console.log('알림', JSON.stringify(first?.text), '뜬 시각(초)', tShow);
    if (!first) fail.push('알림이 뜨지 않음'); else {
      const n = Number(first.text.match(want)[1]); await b.shot(shotName('0alert'));
      const p = await at('.alert'); if (p) { await click(p); await sleep(900); await b.shot(shotName('1detail')); }
      const detail = await b.eval(`document.querySelector('.sheet')?.innerText.replace(/\\n/g,' / ')`); console.log('종목 화면 글자', JSON.stringify(detail?.slice(0, 260)));
      const near = info.series.filter(s => Math.abs(s[0] - info.m - (Number(tShow) - total)) <= 3);
      console.log('알림 n', n, '뜬 분 근처', JSON.stringify(near));
      if (!(n >= 30)) fail.push('알림 폭이 30 미만 ' + n);
      if (!near.some(s => s[1] === n)) fail.push('알림 폭이 그 분 근처 내림 값과 다름 ' + n);
    }
  } else if (variant === 'buy') {
    const first = await waitRise((total + 12) * 1000); console.log('알림', JSON.stringify(first?.text), since());
    if (!first) fail.push('알림이 뜨지 않음'); else {
      const p = await at('.alert'); await click(p); await sleep(900);
      const opened = await b.eval(`document.querySelector('.sheet')?.innerText.includes(${JSON.stringify(info.name)})`); if (!opened) fail.push('종목 화면이 열리지 않음');
      const bb = await at('.stock-detail .act.buy'); if (!bb) fail.push('매수 단추 없음'); else {
        await b.eval(`new Promise(r=>{const t=()=>{const s=document.querySelector('.sheet.open');if(s&&new DOMMatrix(getComputedStyle(s).transform).m42===0)r();else setTimeout(t,80)};t()})`); await sleep(400); const bb2 = await at('.stock-detail .act.buy'); await click(bb2); await sleep(900);
        console.log('DOM 클릭', await b.eval(`(()=>{const e=document.querySelector('.stock-detail .act.buy');e.click();return e.getAttribute('aria-disabled')+'|'+e.disabled})()`)); await sleep(800); await b.shot(shotName('0afterbuytap')); console.log('매수 단추', JSON.stringify(await b.eval(`[...document.querySelectorAll('.stock-detail .act')].map(e=>e.className+'|'+e.textContent.trim()+'|'+(e.disabled?'X':'')+'|'+e.getAttribute('aria-disabled'))`)), JSON.stringify(await b.eval(`document.body.innerText.slice(0,300).replace(/\\n/g,' / ')`))); console.log('주문 창 단추', JSON.stringify(await b.eval(`[...document.querySelectorAll('.trade-order button')].map(e=>e.className+'|'+e.textContent.trim()+'|'+(e.disabled?'X':''))`)), JSON.stringify(await b.eval(`document.querySelector('.trade-order')?.innerText.slice(0,200)`))); await b.eval(`[...document.querySelectorAll('.trade-order button')].find(e=>e.textContent.trim()==='10%')?.click()`); await sleep(300); const ob = await b.eval(`(()=>{const e=document.querySelector('.trade-order .act.buy');return !!e&&!e.disabled})()`); if (!ob) fail.push('주문 창 매수 단추 없음'); else { await b.eval(`document.querySelector('.trade-order .act.buy').click()`);
          await sleep(900); await b.shot(shotName('1bought'));
          const done = await b.eval(`document.querySelector('.trade-done,.sheet')?.innerText.slice(0,120).replace(/\\n/g,' / ')`); console.log('주문 뒤', JSON.stringify(done));
          await shut(); await sleep(500);
          const blocked = await b.eval(`!!document.querySelector('.trade-order,.trade-done')`); console.log('닫은 뒤 주문 창 남음', blocked); if (blocked) fail.push('주문 뒤 창이 닫히지 않아 막힘');
          await b.shot(shotName('2closed'));
        }
      }
      console.log('저장 rise키', JSON.stringify(await seenKeys()));
      await b.goto(url, 400); await resume(); const again = await waitRise(8000); await b.shot(shotName('3reload')); console.log('다시 열었을 때', JSON.stringify(again?.text)); if (again) fail.push('새로고침 뒤 알림이 다시 뜸');
    }
  }
} finally { b?.close(); await new Promise(d => app ? app.httpServer.close(d) : d()); await fx?.close(); }
if (fail.length) { console.log('실패', tag, fail); process.exitCode = 1; } else console.log('통과', tag);
