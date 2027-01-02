// 큰 이익·큰 손실 매도와 장중 급등락을 실제 빌드에서 재현한다.
// tests/replay.mjs로 복사한 뒤: node tests/replay.mjs <up|down|payday> <sell|settle|evening>. 캡처는 out/big-moments/
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { observeAudio } from './lib/audio.mjs';
const [kind, phase] = process.argv.slice(2); const tag = kind + '-' + phase;
const out = resolve('out/big-moments'); await mkdir(out, { recursive: true });
const src = await readFile('tests/chapter-upper-limit-day-check.mjs', 'utf8');
const slot = src.slice(src.indexOf('async function slot('), src.indexOf('// 장면 캔버스와 가장'));
const minute = { sell: 15 * 60, settle: 19 * 60 + 58, evening: 18 * 60 + 12 }[phase];
async function seed(kind, minute, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress }, { newGame, playState }, player, { chapterDeadline, LIFE_AGES }, { specialMoment }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/engine/chapterLife.ts'), import('/src/ui/moments.ts')]);
  const { sync, conditionsFor, buy, maxBuy, portfolio, CHAPTER_TRADE_RULES } = player;
  for (const market of lifeMarkets) {
    const { world } = openChapterMarket(market, HOLIDAYS);
    const base = newGame('김대리', market.entryDate, world); const cutoff = chapterDeadline(world.calendar, base.account.startDay);
    for (let day = base.account.startDay + 8; day < cutoff.day; day++) {
      const cond = conditionsFor(base.account, world, { day, minute: 18 * 60 + 20 });
      if (cond.place !== 'commuteHome') continue;
      const stocks = world.day(day)?.stocks ?? {}; let stock;
      if (kind === 'payday') { if (!cond.special.includes('payday')) continue; stock = Object.keys(stocks)[0]; }
      else stock = Object.keys(stocks).find(id => kind === 'up' ? stocks[id].regularClose >= stocks[id].upper : stocks[id].regularClose <= stocks[id].lower);
      if (!stock) continue;
      const game = newGame('김대리', market.entryDate, world); const a = game.account;
      a.lifeEventAge = LIFE_AGES[0]; a.lifeEventDays = cutoff.day - a.startDay + 1;
      let bought;
      for (let d = day - 1; d > day - 6 && !bought; d--) { const at = { day: d, minute: 660 };
        const qty = Math.floor(maxBuy(a, world, at, stock, 'cash', CHAPTER_TRADE_RULES) * .9);
        if (qty > 0 && buy(a, world, at, stock, qty, 'cash', CHAPTER_TRADE_RULES).ok) bought = { d, qty }; }
      if (!bought) continue;
      const at = { day, minute }; sync(a, world, at);
      const start = createChapterProgress('feel', { market, age: LIFE_AGES[0], target: 0 }, a);
      game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 }; game.lastSeen = { at, total: a.cash };
      game.seen.push(...a.days.map(r => 'settle:' + r.day));
      await writeSlot('stuck-again-today-chapters', { ...start, chapter: 1, history: [], revision: 0, account: a, facts: [], play: playState(game) });
      const p = portfolio(a, world, at);
      return { date: cond.date, stock, bought, moment: specialMoment(game, at), total: p.total, stocks: p.stocks, special: cond.special };
    }
  }
  throw new Error('날 없음');
}
let fx, app, b;
try {
  const endpoint = { host: '127.0.0.1', port: 0 };
  fx = await createServer({ mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-feel-' + tag), server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'f', configureServer(v) { v.middlewares.use('/fixture', (_q, r) => { r.setHeader('Content-Type', 'text/html'); r.end('<!doctype html><title>f</title>'); }); } }] });
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: resolve('out/chapters') }, preview: endpoint,
    plugins: [{ name: 's', configurePreviewServer(v) { v.middlewares.use((q, r, n) => /^\/(?:fixture(?:\?|$)|src\/|docs\/pixel\/|node_modules\/|@)/.test(q.url) ? fx.middlewares(q, r, n) : n()); } }] });
  const url = app.resolvedUrls.local[0];
  b = await launch({ width: 390, height: 844 });
  await b.send('Network.enable'); await b.send('Network.setBypassServiceWorker', { bypass: true });
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `if(!location.pathname.startsWith('/fixture'))(${observeAudio})()` });
  await b.goto(url + 'fixture', 150);
  console.log(tag, JSON.stringify(await b.eval(`(${seed})(${JSON.stringify(kind)},${minute},(${slot}))`)));
  await b.goto(url, 400);
  const at = async sel => b.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent)[0];if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
  const click = async p => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
  for (let i = 0; i < 40; i++) { const p = await b.eval(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='이어하기');if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); if (p) { await click(p); break; } await sleep(150); }
  await sleep(1500); await b.shot(`${out}/${tag}-0open.png`);
  const notes = () => b.eval(`(window.audioNotes??[]).filter(n=>n).slice(-14).map(n=>JSON.stringify(n).slice(0,110))`);
  const shut = async () => { for (let q = 0; q < 2;) { const c = await b.eval(`(()=>{const x=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&(['확인','이번에는 쉰다'].includes(b.textContent.trim())||/닫기$/.test(b.getAttribute('aria-label')??'')&&!/결산/.test(b.getAttribute('aria-label'))));x?.click();return!!x})()`); q = c ? 0 : q + 1; await sleep(400); } };
  if (phase === 'settle') {
    for (let i = 0; i < 90; i++) { if (/오늘의 결산/.test(await b.text())) break; await sleep(100); }
    for (const ms of [0, 200, 800]) { await sleep(ms); await b.shot(`${out}/${tag}-s${ms}.png`); }
    console.log((await b.text()).slice(0, 500)); console.log(await notes());
  } else {
    await shut(); await sleep(600); await b.shot(`${out}/${tag}-1base.png`); console.log((await b.text()).slice(0, 200).replace(/\n/g, ' / '));
    if (phase === 'sell') {
      await click(await at('.peek-row') ?? [200, 800]); await sleep(900); await b.shot(`${out}/${tag}-2list.png`);
      let p = await b.eval(`(()=>{const e=[...document.querySelectorAll('.sheet button')].filter(e=>e.offsetParent&&e.textContent.includes('${kind === 'up' ? '깨비AI' : '충전소어디'}'))[0];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); if (p) { await click(p); await sleep(900); } await b.shot(`${out}/${tag}-3stock.png`);
      p = await at('.sheet .act.sell') ?? await at('.sheet button.act'); await click(p); await sleep(900);
      await b.clickExact('최대') || await b.clickExact('100%'); await sleep(300); await b.shot(`${out}/${tag}-4order.png`);
      await b.eval('window.audioNotes.length=0');
      await b.eval(`(()=>{window.__m=[];const t0=performance.now();const f=()=>{const d=document.querySelector('.trade-done');if(d)window.__m.push([Math.round(performance.now()-t0),d.getAnimations({subtree:true}).length,getComputedStyle(d).opacity,getComputedStyle(d).transform]);if(performance.now()-t0<2500)requestAnimationFrame(f)};f()})()`);
      const hit = await b.eval(`(()=>{const e=[...document.querySelectorAll('.sheet button.act')].filter(e=>e.offsetParent&&!e.disabled&&/매도/.test(e.textContent)).at(-1);if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
      if (hit) await click(hit); await sleep(1200); await b.shot(`${out}/${tag}-5done.png`);
      console.log('완료창', JSON.stringify(await b.eval(`document.querySelector('.trade-done')?.innerText`)), '움직임', JSON.stringify(await b.eval(`[window.__m.length,window.__m[0],Math.max(0,...window.__m.map(x=>x[1]))]`))); console.log(await notes());
    }
  }
} finally { b?.close(); await new Promise(d => app ? app.httpServer.close(d) : d()); await fx?.close(); }
