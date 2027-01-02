// 큰 손익 매도와 장중 급등락 반응(#354)을 실제 빌드에서 재현해 캡처한다.
// npm run build:chapters 뒤: node tests/big-reactions-check.mjs <gain|loss|mid|flat|buy|upper|lower> <390|320>
// 캡처는 out/big-reactions/. 확인 버튼 위치와 소리, 완료창 글자를 출력하고 기대와 다르면 실패한다.
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { observeAudio } from './lib/audio.mjs';

const [variant, widthArg = '390'] = process.argv.slice(2);
const width = Number(widthArg); const height = width === 320 ? 568 : 844;
const KIND = { gain: 'up', mid: 'up', upper: 'up', loss: 'down', lower: 'down', flat: 'flat', buy: 'flat' }[variant];
if (!KIND || ![390, 320].includes(width)) throw new Error('사용법: <gain|loss|mid|flat|buy|upper|lower> <390|320>');
const tag = `${variant}-${width}`;
const out = resolve('out/big-reactions'); await mkdir(out, { recursive: true });
const src = await readFile('tests/chapter-upper-limit-day-check.mjs', 'utf8');
const slot = src.slice(src.indexOf('async function slot('), src.indexOf('// 장면 캔버스와 가장'));
// 반응 없는 매도(flat)의 확인 버튼 top. 같은 빌드·창 크기에서 잰 값이다(화면 스크롤 0).
// 이때 버튼 줄(.acts) top은 390에서 570, 320에서 405.4로 시안 result.md의 값과 같다.
// 반응 묶음은 체크·손익 줄을 대신하므로 버튼을 밀지 않아야 한다.
// 매수 완료창은 원래 실현 손익 줄이 없어 내용이 짧고 버튼이 더 위에 있다(매수 분기는 이번 작업에서 그대로다).
const CONFIRM_TOP = variant === 'buy' ? { 390: 555, 320: 393.13 }[width] : { 390: 574, 320: 408.72 }[width];

async function seed(kind, minute0, want, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress }, { newGame, playState }, player, { chapterDeadline, LIFE_AGES }, { quote }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterProgress.ts'),
    import('/src/ui/game.ts'), import('/src/engine/player.ts'), import('/src/engine/chapterLife.ts'), import('/src/ui/market.ts')]);
  const { sync, conditionsFor, buy, maxBuy, portfolio, CHAPTER_TRADE_RULES } = player;
  for (const market of lifeMarkets) {
    const { world } = openChapterMarket(market, HOLIDAYS);
    const base = newGame('김대리', market.entryDate, world); const cutoff = chapterDeadline(world.calendar, base.account.startDay);
    for (let day = base.account.startDay + 8; day < cutoff.day; day++) {
      const cond = conditionsFor(base.account, world, { day, minute: 18 * 60 + 20 });
      if (cond.place !== 'commuteHome') continue;
      const stocks = world.day(day)?.stocks ?? {};
      let stock;
      if (kind === 'flat') stock = Object.keys(stocks).find(id => {
        const a = quote(id, { day, minute: 14 * 60 }, world), b = quote(id, { day, minute: minute0 }, world);
        return !b.limit && !b.delisted && Math.abs(b.change) < 0.03 && Math.abs(b.price / a.price - 1) < 0.01;
      });
      else stock = Object.keys(stocks).find(id => kind === 'up' ? stocks[id].regularClose >= stocks[id].upper : stocks[id].regularClose <= stocks[id].lower);
      if (!stock) continue;
      // 상·하한가 경우는 그 가격에 닿은 시각이어야 한다. 기본 시각(15:00)이 아니면 장중에서 가장 늦게 닿은 분을 쓴다.
      let minute = minute0;
      if (want && quote(stock, { day, minute }, world).limit !== want) {
        minute = undefined;
        for (let m = 15 * 60 + 20; m >= 9 * 60 + 5; m--) if (quote(stock, { day, minute: m }, world).limit === want) { minute = m; break; }
        if (minute === undefined) continue;
      }
      const game = newGame('김대리', market.entryDate, world); const a = game.account;
      a.lifeEventAge = LIFE_AGES[0]; a.lifeEventDays = cutoff.day - a.startDay + 1;
      let bought;
      const times = kind === 'flat' ? [{ day, minute: 14 * 60 }] : [1, 2, 3, 4, 5].map(n => ({ day: day - n, minute: 660 }));
      for (const at of times) {
        if (bought) break;
        const qty = Math.floor(maxBuy(a, world, at, stock, 'cash', CHAPTER_TRADE_RULES) * .9);
        if (qty > 0 && buy(a, world, at, stock, qty, 'cash', CHAPTER_TRADE_RULES).ok) bought = { ...at, qty };
      }
      if (!bought) continue;
      const at = { day, minute }; sync(a, world, at);
      const start = createChapterProgress('feel', { market, age: LIFE_AGES[0], target: 0 }, a);
      game.clock = { game: at, real: Date.now(), speed: 1, msPerMinute: 1000 }; game.lastSeen = { at, total: a.cash };
      game.seen.push(...a.days.map(r => 'settle:' + r.day));
      await writeSlot('stuck-again-today-chapters', { ...start, chapter: 1, history: [], revision: 0, account: a, facts: [], play: playState(game) });
      const p = portfolio(a, world, at); const h = p.holdings[0];
      return { date: cond.date, stock, name: quote(stock, at, world).stock.name, bought, total: p.total, qty: h.qty, avg: h.avg, price: h.price, pnl: h.pnl, change: quote(stock, at, world).change };
    }
  }
  throw new Error('날 없음');
}

const fail = [];
let fx, app, b;
try {
  const endpoint = { host: '127.0.0.1', port: 0 };
  fx = await createServer({ mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-br-' + tag), server: { ...endpoint, middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{ name: 'f', configureServer(v) { v.middlewares.use('/fixture', (_q, r) => { r.setHeader('Content-Type', 'text/html'); r.end('<!doctype html><title>f</title>'); }); } }] });
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: resolve('out/chapters') }, preview: endpoint,
    plugins: [{ name: 's', configurePreviewServer(v) { v.middlewares.use((q, r, n) => /^\/(?:fixture(?:\?|$)|src\/|docs\/pixel\/|node_modules\/|@)/.test(q.url) ? fx.middlewares(q, r, n) : n()); } }] });
  const url = app.resolvedUrls.local[0];
  b = await launch({ width, height });
  await b.send('Network.enable'); await b.send('Network.setBypassServiceWorker', { bypass: true });
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `if(!location.pathname.startsWith('/fixture'))(${observeAudio})()` });
  await b.goto(url + 'fixture', 150);
  const info = await b.eval(`(${seed})(${JSON.stringify(KIND)},${15 * 60},${JSON.stringify(variant === 'upper' || variant === 'lower' ? variant : null)},(${slot}))`);
  console.log(tag, JSON.stringify(info));
  await b.goto(url, 400);

  const at = async sel => b.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent)[0];if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
  const click = async p => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
  const notes = () => b.eval(`(window.audioNotes??[]).filter(n=>n).map(n=>n.freq??n.f??JSON.stringify(n).slice(0,60))`);
  const alertState = () => b.eval(`(()=>{const e=document.querySelector('.alert');if(!e)return null;const badge=e.querySelector('.ui-status-badge,.tag');return{text:e.innerText.replace(/\\n/g,' / '),tag:e.tagName,aria:e.getAttribute('aria-label'),tone:badge?.dataset.tone??badge?.className,color:badge&&getComputedStyle(badge).color}})()`);
  const bumpState = () => b.eval(`(()=>{const e=document.querySelector('.peek-row .big-reaction-bump');return e?{text:e.textContent,anim:e.getAnimations().map(a=>a.animationName+':'+a.playState).join(',')}:null})()`);

  await b.eval('window.__bump=[];window.addEventListener("stuck:bump-today",()=>window.__bump.push(performance.now()))');
  for (let i = 0; i < 40; i++) { const p = await b.eval(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='이어하기');if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); if (p) { await click(p); break; } await sleep(150); }
  // 급등락 알림은 이어하기 직후 한 번 뜬다. 오늘 손익이 튀는 순간과 알림을 함께 찍는다.
  await sleep(250); await b.shot(`${out}/${tag}-0open.png`);
  const firstAlert = await alertState(); const firstBump = await bumpState();
  await sleep(900); await b.shot(`${out}/${tag}-0alert.png`);
  console.log('알림', JSON.stringify(firstAlert), '튐', JSON.stringify(firstBump), '튐 이벤트', await b.eval('window.__bump?.length ?? "새 문서"'));

  if (variant === 'upper' || variant === 'lower') {
    const want = variant === 'upper' ? '상한가' : '하한가';
    if (!firstAlert || !firstAlert.text.includes(want) || !firstAlert.text.includes(info.name)) fail.push(`${want} 알림 없음: ${JSON.stringify(firstAlert)}`);
    if (firstAlert && firstAlert.tone !== (variant === 'upper' ? 'up' : 'down')) fail.push(`알림 색 구분 없음: ${firstAlert.tone}`);
    const p = await at('.alert');
    if (p && firstAlert?.tag === 'BUTTON') {
      await click(p); await sleep(900); await b.shot(`${out}/${tag}-1detail.png`);
      const detail = await b.eval(`document.querySelector('.sheet')?.innerText.slice(0,160).replace(/\\n/g,' / ')`);
      console.log('알림 누른 뒤', JSON.stringify(detail));
      if (!detail?.includes(info.name)) fail.push('알림을 눌러도 종목 화면으로 가지 않음');
    } else fail.push(`누를 수 있는 알림이 아님: ${firstAlert?.tag}`);
    // 같은 날 다시 열어도 또 뜨지 않는다.
    await b.goto(url, 400);
    for (let i = 0; i < 40; i++) { const q = await b.eval(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='이어하기');if(!e)return null;e.click();return 1})()`); if (q) break; await sleep(150); }
    await sleep(1200); const again = await alertState(); await b.shot(`${out}/${tag}-2reload.png`);
    console.log('다시 열었을 때 알림', JSON.stringify(again));
    if (again && again.text.includes(want)) fail.push('이어하기 뒤 같은 급등락 알림이 다시 뜸');
  } else {
    // 장면에 걸린 생활 카드(선택지형)는 첫 선택지를 고른다. 이 검사의 관심은 매도 완료창이다.
    // 고른 뒤 나오는 지출 연출(.choice-feedback)이 화면을 덮는 동안은 기다렸다가 결과 창을 닫는다.
    const shut = async () => { for (let q = 0; q < 2;) { const c = await b.eval(`(()=>{const card=[...document.querySelectorAll('.card-modal button')].find(b=>b.offsetParent&&!b.disabled&&b.textContent.trim()&&!/닫기$/.test(b.getAttribute('aria-label')??''));const x=card??[...document.querySelectorAll('button')].find(b=>b.offsetParent&&(['확인','이번에는 쉰다'].includes(b.textContent.trim())||/닫기$/.test(b.getAttribute('aria-label')??'')&&!/결산/.test(b.getAttribute('aria-label'))));x?.click();return!!x||!!document.querySelector('.choice-feedback')})()`); q = c ? 0 : q + 1; await sleep(400); } };
    await shut();
    for (let i = 0; i < 40 && await alertState(); i++) await sleep(250);
    // 생활 카드는 급등락 알림이 닫힌 뒤 차례가 온다. 알림이 닫힌 뒤 한 번 더 정리한다.
    await sleep(600); await shut();
    await b.shot(`${out}/${tag}-1base.png`);
    await click(await at('.peek-row') ?? [width / 2, height - 40]); await sleep(900); await b.shot(`${out}/${tag}-1sheet.png`);
    let p = await b.eval(`(()=>{const e=[...document.querySelectorAll('.sheet button')].filter(e=>e.offsetParent&&e.textContent.includes(${JSON.stringify(info.name)}))[0];if(!e)return null;e.scrollIntoView({block:'nearest'});for(let n=e.closest('.sheet')?.parentElement;n;n=n.parentElement)n.scrollTop=0;document.scrollingElement.scrollTop=0;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
    if (p) { await click(p); await sleep(900); } else fail.push('보유 목록에서 종목을 못 찾음');
    await b.shot(`${out}/${tag}-1stock.png`);
    const side = variant === 'buy' ? 'buy' : 'sell'; const label = side === 'buy' ? '매수' : '매도';
    p = await at(`.sheet .act.${side}`); if (!p) throw new Error(label + ' 버튼 없음'); await click(p); await sleep(900);
    const pick = { gain: '최대', loss: '최대', flat: '최대', mid: '25%', buy: '50%' }[variant];
    if (!await b.clickExact(pick)) fail.push(pick + ' 버튼 없음');
    await sleep(300); await b.shot(`${out}/${tag}-2order.png`);
    await b.eval('window.audioNotes.length=0');
    const hit = await b.eval(`(()=>{const e=[...document.querySelectorAll('.sheet button.act')].filter(e=>e.offsetParent&&!e.disabled&&/${label}$/.test(e.textContent.trim())).at(-1);if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
    if (!hit) throw new Error('주문 버튼 없음');
    await click(hit);
    await sleep(250); await b.shot(`${out}/${tag}-3done250.png`);
    const early = await b.eval(`(()=>{const d=document.querySelector('.trade-done');if(!d)return null;const btn=d.querySelector('.acts button').getBoundingClientRect();return{sheet:document.querySelector('.sheet').getBoundingClientRect().top,scroll:document.scrollingElement.scrollTop,anims:d.getAnimations({subtree:true}).map(a=>a.animationName).join(','),top:btn.top,hit:document.elementFromPoint(btn.x+btn.width/2,btn.y+btn.height/2)?.closest('.acts button')?true:false}})()`);
    await sleep(950); await b.shot(`${out}/${tag}-4done.png`);
    const done = await b.eval(`(()=>{const d=document.querySelector('.trade-done');if(!d)return null;const btn=d.querySelector('.acts button').getBoundingClientRect();const r=d.querySelector('.big-reaction');const amt=d.querySelector('.big-reaction-amount');return{text:d.innerText.replace(/\\n/g,' / '),sheet:document.querySelector('.sheet').getBoundingClientRect().top,scroll:document.scrollingElement.scrollTop,top:btn.top,acts:d.querySelector('.acts').getBoundingClientRect().top,h:btn.height,w:btn.width,reaction:r?.className??null,font:amt&&getComputedStyle(amt).fontSize,color:amt&&getComputedStyle(amt).color,check:!!d.querySelector('.trade-done-mark'),box:r&&r.getBoundingClientRect().height}})()`);
    const sound = await notes();
    console.log('연출 중', JSON.stringify(early)); console.log('완료창', JSON.stringify(done)); console.log('소리', JSON.stringify(sound));
    if (!done) throw new Error('완료창 없음');
    if (!(Math.abs(done.top - CONFIRM_TOP) <= 0.6)) fail.push(`확인 버튼 y ${done.top} (기준 ${CONFIRM_TOP})`);
    if (early && !(Math.abs(early.top - CONFIRM_TOP) <= 0.6)) fail.push(`연출 중 확인 버튼 y ${early.top} (기준 ${CONFIRM_TOP})`);
    if (early && !early.hit) fail.push('연출 중 확인 버튼을 누를 수 없음');
    const want = { gain: /big-reaction-big.*big-reaction-gain/, loss: /big-reaction-big.*big-reaction-loss/, mid: /big-reaction-mid/ }[variant];
    if (want ? !want.test(done.reaction ?? '') : done.reaction) fail.push(`반응 ${done.reaction}`);
    if (!want && !done.check) fail.push('기존 체크 표시 없음');
    if (variant === 'loss' && done.check) fail.push('손실에 체크 표시');
    if (variant === 'gain' && !/\+/.test(done.text)) fail.push('이익 부호 없음');
    if (variant === 'loss' && !/-\d|−\d/.test(done.text)) fail.push('손실 부호 없음');
  }
} finally { b?.close(); await new Promise(d => app ? app.httpServer.close(d) : d()); await fx?.close(); }
if (fail.length) { console.log('실패', tag, fail); process.exitCode = 1; } else console.log('통과', tag);
