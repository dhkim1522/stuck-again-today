// 매도한 종목이 그 뒤 크게 오르면 뜨는 한 줄 알림(#372)을 실제 빌드에서 재현해 캡처한다.
// npm run build:chapters 뒤: node tests/sold-stock-rise-check.mjs <basic|long> <390|320>
// 캡처는 out/sold-stock-rise/. basic은 아무 종목, long은 가장 긴 이름에 가까운 종목으로 알림·종목 화면·새로고침을 확인한다.
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const [variant, widthArg = '390'] = process.argv.slice(2);
const width = Number(widthArg); const height = width === 320 ? 568 : 844;
if (!['basic', 'long'].includes(variant) || ![390, 320].includes(width)) throw new Error('사용법: <basic|long> <390|320>');
const tag = `${variant}-${width}`;
const out = resolve('out/sold-stock-rise'); await mkdir(out, { recursive: true });
const src = await readFile('tests/chapter-upper-limit-day-check.mjs', 'utf8');
const slot = src.slice(src.indexOf('async function slot('), src.indexOf('// 장면 캔버스와 가장'));

// 퇴근길 날(d3)의 14:00을 현재로 두고, 그 전 2~12거래일 사이에 전량 매도해 지금 30% 넘게 오른 종목을 찾는다.
async function seed(long, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress }, { newGame, playState }, player, { chapterDeadline, LIFE_AGES }, { quote }, { SOLD_STOCK_RISE }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/engine/chapterLife.ts'), import('/src/ui/market.ts'), import('/src/data/soldStockRise.ts')]);
  const { sync, conditionsFor, buy, sell, maxBuy, CHAPTER_TRADE_RULES } = player;
  const names = new Map();
  const worlds = lifeMarkets.map(market => ({ market, world: openChapterMarket(market, HOLIDAYS).world }));
  for (const { world, market } of worlds) {
    const base = newGame('김대리', market.entryDate, world);
    for (const id of Object.keys(world.day(base.account.startDay)?.stocks ?? {})) names.set(id, quote(id, { day: base.account.startDay, minute: 600 }, world).stock.name);
  }
  const longest = [...names.values()].sort((x, y) => y.length - x.length)[0];
  for (const { market, world } of worlds) {
    const base = newGame('김대리', market.entryDate, world); const cutoff = chapterDeadline(world.calendar, base.account.startDay);
    for (let day = base.account.startDay + 15; day < cutoff.day; day++) {
      const cond = conditionsFor(base.account, world, { day, minute: 18 * 60 + 20 });
      if (cond.place !== 'commuteHome') continue;
      const at = { day, minute: 14 * 60 };
      let ids = Object.keys(world.day(day)?.stocks ?? {});
      if (long) ids = ids.sort((x, y) => quote(y, at, world).stock.name.length - quote(x, at, world).stock.name.length);
      for (const stock of ids) {
        const now = quote(stock, at, world); if (now.delisted || !(now.price > 0)) continue;
        if (long && now.stock.name.length < longest.length - 2) break;
        for (let sellDay = day - 2; sellDay >= day - 12; sellDay--) {
          if (!world.day(sellDay)?.stocks?.[stock]) continue;
          const sellAt = { day: sellDay, minute: 660 };
          const then = quote(stock, sellAt, world); if (then.delisted || !(now.price >= then.price * (1 + SOLD_STOCK_RISE.rate + .05))) continue;
          const game = newGame('김대리', market.entryDate, world); const a = game.account;
          a.lifeEventAge = LIFE_AGES[0]; a.lifeEventDays = cutoff.day - a.startDay + 1;
          let bought;
          for (const n of [1, 2, 3, 4, 5]) {
            const bt = { day: sellDay - n, minute: 660 }; if (!world.day(bt.day)?.stocks?.[stock]) continue;
            const qty = Math.floor(maxBuy(a, world, bt, stock, 'cash', CHAPTER_TRADE_RULES) * .5);
            if (qty > 0 && buy(a, world, bt, stock, qty, 'cash', CHAPTER_TRADE_RULES).ok) { bought = { ...bt, qty }; break; }
          }
          if (!bought) continue;
          const r = sell(a, world, sellAt, stock, bought.qty, CHAPTER_TRADE_RULES);
          if (!r.ok) continue;
          const pct = Math.floor(now.price * 100 / r.price) - 100;
          if (pct < 31) continue;
          sync(a, world, at);
          const start = createChapterProgress('feel', { market, age: LIFE_AGES[0], target: 0 }, a);
          game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 }; game.lastSeen = { at, total: a.cash };
          game.seen.push(...a.days.map(x => 'settle:' + x.day));
          await writeSlot('stuck-again-today-chapters', { ...start, chapter: 1, history: [], revision: 0, account: a, facts: [], play: playState(game) });
          return { date: cond.date, stock, name: now.stock.name, longest, bought, sold: { day: sellDay, price: r.price }, now: now.price, pct };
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
  const info = await b.eval(`(${seed})(${variant === 'long'},(${slot}))`);
  console.log(tag, JSON.stringify(info));
  if (variant === 'long' && info.name !== info.longest) console.log('가장 긴 이름', info.longest, '은 조건을 못 맞춰 대신', info.name);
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

  if (!await resume()) throw new Error('이어하기 없음');
  const first = await waitRise(12000);
  await sleep(300); await b.shot(`${out}/${tag}-0alert.png`);
  console.log('알림', JSON.stringify(first), '폭', JSON.stringify(await fit()));
  if (!first) fail.push('매도 종목 알림이 뜨지 않음');
  else {
    const n = Number(first.text.match(want)[1]);
    if (!(n >= 30)) fail.push(`오른 폭 ${n}%`);
    if (first.tone !== 'up') fail.push(`알림 색 ${first.tone}`);
    const f = await fit(); if (f && (f.over.length || f.left < 0 || f.right > f.vw)) fail.push(`알림이 넘침 ${JSON.stringify(f)}`);
    if (variant === 'long' && info.name !== info.longest) {
      // 가장 긴 이름은 시세 조건을 못 맞췄으니, 뜬 알림의 글자만 그 이름으로 바꿔 줄바꿈과 넘침을 잰다.
      await b.eval(`(()=>{const w=document.createTreeWalker(document.querySelector('.alert'),NodeFilter.SHOW_TEXT);for(let n;(n=w.nextNode());)n.nodeValue=n.nodeValue.replace(${JSON.stringify(info.name)},${JSON.stringify(info.longest)})})()`);
      await sleep(100); await b.shot(`${out}/${tag}-0alert-longest.png`);
      const g = await fit(); console.log('가장 긴 이름 글자', JSON.stringify(await alertState()), '폭', JSON.stringify(g));
      if (g && (g.over.length || g.left < 0 || g.right > g.vw)) fail.push(`가장 긴 이름 알림이 넘침 ${JSON.stringify(g)}`);
    }
    const p = await at('.alert');
    if (p && first.tag === 'BUTTON') {
      await click(p); await sleep(900); await b.shot(`${out}/${tag}-1detail.png`);
      const detail = await b.eval(`document.querySelector('.sheet')?.innerText.slice(0,160).replace(/\\n/g,' / ')`);
      console.log('알림 누른 뒤', JSON.stringify(detail));
      if (!detail?.includes(info.name)) fail.push('알림을 눌러도 종목 화면으로 가지 않음');
    } else fail.push(`누를 수 있는 알림이 아님: ${first.tag}`);
  }
  // 새로고침해 이어해도 같은 알림이 다시 뜨지 않는다.
  await b.goto(url, 400); await resume();
  const again = await waitRise(8000); await b.shot(`${out}/${tag}-2reload.png`);
  console.log('다시 열었을 때', JSON.stringify(again));
  if (again) fail.push('새로고침 뒤 같은 알림이 다시 뜸');
} finally { b?.close(); await new Promise(d => app ? app.httpServer.close(d) : d()); await fx?.close(); }
if (fail.length) { console.log('실패', tag, fail); process.exitCode = 1; } else console.log('통과', tag);
