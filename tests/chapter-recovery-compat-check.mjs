// node tests/chapter-recovery-compat-check.mjs
// Creates an actual 29-year-old cash purchase in the previous chapter build,
// swaps files at the same origin, and verifies that the candidate resumes it.
// RECOVERY_KEEP_SW=1 retains an already installed public worker and its cached old build.
import assert from 'node:assert/strict';
import { createServer as netServer } from 'node:net';
import { createServer as httpServer } from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, extname, join, normalize } from 'node:path';
import { launch, sleep } from './lib/chrome.mjs';

const oldBuild = resolve(process.env.RECOVERY_COMPAT_OLD_BUILD ?? 'out/life-recovery/original/out/chapters');
const newBuild = resolve(process.env.RECOVERY_COMPAT_NEW_BUILD ?? 'out/chapters');
const keepWorker = process.env.RECOVERY_KEEP_SW === '1';
const shots = resolve(process.env.RECOVERY_COMPAT_SHOTS ?? (keepWorker
  ? 'out/life-recovery/market/compat-sw' : 'out/life-recovery/market/compat'));
const initialReal = 1_800_000_000_000;
const clockKey = 'recovery-compat-clock';
const contentTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
let root = oldBuild, server, browser, phase = 'old build';

async function freePort() {
  const s = netServer();
  return new Promise((resolve, reject) => {
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(error => error ? reject(error) : resolve(port)); });
  });
}
async function waitFor(expression, label, timeout = 15000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    const value = await browser.eval(expression).catch(() => false);
    if (value) return value;
    await sleep(80);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1300)}\n${browser.logs.slice(-5).join('\n')}`);
}
async function tap(selector, label) {
  const point = await waitFor(`(() => { const label=${JSON.stringify(label ?? null)}; const el=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.offsetParent!==null&&!e.disabled&&(!label||e.textContent.trim().includes(label)||e.getAttribute('aria-label')===label)); if(!el)return null; el.scrollIntoView({block:'nearest'}); const r=el.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2] })()`, `${label ?? selector} button`);
  for (const type of ['mousePressed', 'mouseReleased']) await browser.send('Input.dispatchMouseEvent', { type, x: point[0], y: point[1], button: 'left', clickCount: 1 });
  await sleep(500);
}
async function shot(name) { await browser.shot(join(shots, name + '.png')); }
function timeText(minute) { return [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':'); }
async function controlledPage(url, selector) {
  await browser.send('Page.navigate', { url });
  await waitFor(`location.href === ${JSON.stringify(url)} && Boolean(document.querySelector(${JSON.stringify(selector)}))`,
    '일반 탐색으로 서비스 워커 제어 페이지 열기');
  await waitFor('navigator.serviceWorker.controller?.state === "activated"', '활성 서비스 워커가 페이지를 제어');
}
async function cacheHasEntry(base, entry) {
  const index = JSON.stringify(base);
  const script = JSON.stringify(new URL('assets/' + entry, base).href);
  const expected = JSON.stringify(entry);
  return waitFor(`(async () => {
    const page = await caches.match(${index});
    return (await page?.text())?.includes(${expected}) && Boolean(await caches.match(${script}));
  })()`, '서비스 워커가 HTML과 실행 자산을 캐시: ' + entry);
}
async function progress() {
  return browser.eval(`new Promise((resolve,reject)=>{const r=indexedDB.open('stuck-again-today-chapters',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress','readonly'),q=tx.objectStore('progress').get('current');q.onsuccess=()=>{db.close();resolve(q.result??null)};q.onerror=()=>{db.close();reject(q.error)}}})`);
}
try {
  await stat(join(oldBuild, 'index.html'));
  await stat(join(newBuild, 'index.html'));
  const oldEntry = (await readFile(join(oldBuild, 'index.html'), 'utf8')).match(/src="\.\/assets\/(index-[^"]+\.js)"/)?.[1];
  const candidateEntry = (await readFile(join(newBuild, 'index.html'), 'utf8')).match(/src="\.\/assets\/(index-[^"]+\.js)"/)?.[1];
  assert.ok(oldEntry && candidateEntry && oldEntry !== candidateEntry, 'old and candidate builds are distinct');
  server = httpServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (pathname === '/review-inert') {
        response.setHeader('Content-Type', contentTypes['.html']);
        response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        response.end('<!doctype html><title>Review parking page</title>');
        return;
      }
      let file = normalize(join(root, pathname));
      if (!file.startsWith(root)) throw new Error('invalid path');
      if (pathname === '/') file = join(root, 'index.html');
      try { if (!(await stat(file)).isFile()) file = join(root, 'index.html'); }
      catch { file = join(root, 'index.html'); }
      response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      response.setHeader('Content-Type', contentTypes[extname(file)] ?? 'application/octet-stream');
      response.end(await readFile(file));
    } catch { response.statusCode = 404; response.end('not found'); }
  });
  const port = await freePort();
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${port}/`;
  browser = await launch({ width: 390, height: 844, port: await freePort() });
  await browser.goto(base + 'review-inert', 150);
  await browser.eval(`sessionStorage.setItem(${JSON.stringify(clockKey)}, ${initialReal})`);
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now=()=>Number(sessionStorage.getItem(${JSON.stringify(clockKey)})??${initialReal});` });
  let worker;
  if (keepWorker) {
    phase = '구판 진입 전 기존 공개 서비스 워커 설치';
    // The chapter app does not create a worker. Install the public worker first as on a reused public origin.
    await browser.eval("navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => true)");
    await waitFor('navigator.serviceWorker.controller?.state === "activated"', '기존 서비스 워커 활성화');
    await controlledPage(base, `script[src="./assets/${oldEntry}"]`);
    await cacheHasEntry(base, oldEntry);
    worker = { script: await browser.eval('navigator.serviceWorker.controller.scriptURL'),
      keys: await browser.eval('caches.keys()'), oldCached: oldEntry };
  } else {
    await browser.goto(base, 300);
  }

  phase = 'old build normal 29-year-old startup and work';
  await tap('.lobby-start', '게임 시작');
  await waitFor(`!!document.querySelector('#player-name')`, 'name entry');
  await tap('#player-name');
  await browser.send('Input.insertText', { text: '호환검수' });
  await tap('.lobby-form-buttons button', '시작하기');
  await tap('.opening .skip');
  await tap('.character-setup-start', '시작하기');
  await waitFor(`!!document.querySelector('.daily-work')`, '29-year-old first work screen');
  await tap('.daily-work');
  await waitFor(`document.querySelector('.hud .clock .crow .t14')?.textContent !== '07:00'`, 'first work transition');
  const initialProgress = await progress();
  assert.equal(initialProgress.age, 29);
  await waitFor(`!!document.querySelector('.sheet .peek-row, .sheet.open .tabs')`, 'broker entry');
  if (await browser.eval(`!document.querySelector('.sheet.open .tabs')`)) await tap('.sheet .peek-row');
  await waitFor(`!!document.querySelector('.sheet.open .tabs')`, 'broker tabs');
  await tap('.sheet.open .tabs button', '발견');
  await waitFor(`!!document.querySelector('.discover-list:not([hidden])')`, 'stock discovery');
  await tap('.discover-list:not([hidden]) button:is(.stock-row, .row)', '미래칩스');
  await waitFor(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent==='미래칩스'`, '29-year-old stock detail');
  const opening = await browser.eval(`({name:document.querySelector('.stock-detail .bar .nm .t11b')?.textContent,price:Number(document.querySelector('.stock-chart-canvas')?.dataset.lastPrice),minute:document.querySelector('.stock-chart-canvas')?.dataset.lastMinute})`);
  assert.equal(opening.name, '미래칩스');
  assert.ok(opening.price > 0, 'old market quote available');
  await shot('01-old-market-before-trade');
  await tap('.stock-detail .acts button', '매수');
  await waitFor(`!!document.querySelector('.trade-order input')`, 'order entry');
  await tap('.trade-order input');
  await browser.send('Input.insertText', { text: '1' });
  await tap('.trade-order .acts button', '매수');
  await waitFor(`!!document.querySelector('.trade-done')`, 'buy receipt');
  const receipt = await browser.eval(`document.querySelector('.trade-done').innerText`);
  assert.ok(receipt.includes('1주를 매수했어요') && receipt.includes(`${opening.price.toLocaleString('ko-KR')}원`), receipt);
  await shot('02-old-market-buy-receipt');
  await tap('.trade-done .acts button', '확인');
  const before = await progress();
  const oldSave = { age: before?.age, market: before?.market, phase: before?.phase, qty: before?.account?.holdings?.['mirae-chips']?.qty ?? 0,
    cash: before?.account?.cash, ledger: before?.account?.ledger?.filter(entry => ['buy','sell'].includes(entry.kind)) };
  assert.equal(oldSave.age, 29);
  assert.ok(oldSave.market?.dataVersion, 'old save records its market data version');
  assert.equal(oldSave.qty, 1);
  assert.equal(oldSave.ledger.length, 1);
  assert.equal(oldSave.ledger[0].kind, 'buy');
  assert.equal(oldSave.ledger[0].price, opening.price);
  await shot('03-old-market-saved-position');
  if (keepWorker) {
    await controlledPage(base + 'review-inert', 'title');
    await cacheHasEntry(base, oldEntry);
    assert.deepEqual(await browser.eval('caches.keys()'), worker.keys);
  } else {
    await browser.eval(`Promise.all([navigator.serviceWorker?.getRegistrations?.().then(rs=>Promise.all(rs.map(r=>r.unregister()))),caches?.keys?.().then(keys=>Promise.all(keys.map(k=>caches.delete(k))))])`);
    await browser.goto(base + 'review-inert', 250);
  }
  assert.deepEqual((await progress()).account.ledger.filter(entry=>entry.kind==='buy'||entry.kind==='sell'), oldSave.ledger, 'old save held before build switch');

  phase = 'candidate build on the same origin';
  root = newBuild;
  if (keepWorker) {
    await controlledPage(base, `script[src="./assets/${candidateEntry}"]`);
    await cacheHasEntry(base, candidateEntry);
    assert.equal(await browser.eval('navigator.serviceWorker.controller.scriptURL'), worker.script);
    assert.deepEqual(await browser.eval('caches.keys()'), worker.keys);
    const oldScript = JSON.stringify(new URL('assets/' + oldEntry, base).href);
    assert.equal(await browser.eval(`caches.match(${oldScript}).then(Boolean)`), true, '구판 번들도 캐시에 유지');
    worker.candidateCached = candidateEntry;
  } else {
    await browser.goto(base, 700);
  }
  await waitFor(`!!document.querySelector('.lobby-continue, .lobby-start')`, 'candidate lobby');
  assert.ok(await browser.eval(`!!document.querySelector('.lobby-continue')`), 'candidate offers continue');
  await tap('.lobby-continue', '이어하기');
  await waitFor(`!!document.querySelector('.hud .clock')`, 'candidate resumed game');
  const resumed = await progress();
  assert.deepEqual(resumed.market, oldSave.market, 'legacy chapter market version preserved');
  assert.equal(resumed.age, 29);
  assert.equal(resumed.phase, 'playing');
  assert.equal(resumed.account.holdings['mirae-chips']?.qty, 1);
  assert.equal(resumed.account.cash, oldSave.cash);
  assert.deepEqual(resumed.account.ledger.filter(entry=>['buy','sell'].includes(entry.kind)), oldSave.ledger);
  await shot('04-candidate-resumed-old-save');

  phase = 'reopened quote and second real trade in candidate';
  const quoteAfterReload = await browser.eval(`({price:Number(document.querySelector('.stock-chart-canvas')?.dataset.lastPrice),minute:document.querySelector('.stock-chart-canvas')?.dataset.lastMinute})`);
  // If the app resumes to the main scene, open the broker and inspect the same holding.
  if (!quoteAfterReload.price) {
    await waitFor(`!!document.querySelector('.sheet .peek-row, .sheet.open .tabs')`, 'broker after resume');
    if (await browser.eval(`!document.querySelector('.sheet.open .tabs')`)) await tap('.sheet .peek-row');
    await tap('.sheet.open .tabs button', '내 주식');
    await waitFor(`!![...document.querySelectorAll('.mine-list button:is(.stock-row, .row)')].find(e=>e.innerText.includes('미래칩스'))`, 'old holding displayed');
    await tap('.mine-list button:is(.stock-row, .row)', '미래칩스');
  }
  await waitFor(`!!document.querySelector('.stock-detail .stock-chart-canvas')`, 'candidate stock chart');
  const candidateQuote = await browser.eval(`(()=>{const hold=document.querySelector('.stock-detail .stock-hold')?.innerText??'';const match=hold.split('보유 수량')[1]?.match(/[0-9,]+주/);return {name:document.querySelector('.stock-detail .bar .nm .t11b')?.textContent,price:Number(document.querySelector('.stock-chart-canvas')?.dataset.lastPrice),minute:document.querySelector('.stock-chart-canvas')?.dataset.lastMinute,hold,held:Number(match?.[0]?.replace(/[^0-9]/g,''))}})()`);
  assert.equal(candidateQuote.name, '미래칩스');
  assert.ok(candidateQuote.price > 0);
  assert.equal(candidateQuote.price, opening.price, 'same game minute uses the original market quote');
  assert.equal(candidateQuote.held, 1);
  await shot('05-candidate-old-market-quote');
  await tap('.stock-detail .acts button', '매수');
  await waitFor(`!!document.querySelector('.trade-order input')`, 'second order entry');
  await tap('.trade-order input');
  await browser.send('Input.insertText', { text: '1' });
  await tap('.trade-order .acts button', '매수');
  await waitFor(`!!document.querySelector('.trade-done')`, 'candidate buy receipt');
  const nextReceipt = await browser.eval(`document.querySelector('.trade-done').innerText`);
  assert.ok(nextReceipt.includes('1주를 매수했어요') && nextReceipt.includes(`${candidateQuote.price.toLocaleString('ko-KR')}원`), nextReceipt);
  await shot('06-candidate-second-trade-receipt');
  await tap('.trade-done .acts button', '확인');
  const afterTrade = await progress();
  assert.equal(afterTrade.account.holdings['mirae-chips']?.qty, 2);
  assert.equal(afterTrade.account.ledger.filter(entry=>entry.kind==='buy').length, 2);
  const second = afterTrade.account.ledger.filter(entry=>entry.kind==='buy')[1];
  assert.equal(second.price, candidateQuote.price, 'ledger price equals candidate quote');
  assert.equal(afterTrade.account.ledger.filter(entry=>['buy','sell'].includes(entry.kind))[0].price, opening.price, 'old ledger retained');
  await browser.send('Page.reload', { ignoreCache: !keepWorker });
  await waitFor("Boolean(document.querySelector('.lobby-continue'))", '후보 빌드 새로고침');
  if (keepWorker) {
    await waitFor('navigator.serviceWorker.controller?.state === "activated"', '새로고침 뒤 서비스 워커 제어');
    await cacheHasEntry(base, candidateEntry);
  }
  const resumedAgain = await progress();
  assert.equal(resumedAgain.account.holdings['mirae-chips']?.qty, 2, 'both shares survive reload');
  assert.deepEqual(resumedAgain.account.ledger.filter(entry=>['buy','sell'].includes(entry.kind)), afterTrade.account.ledger.filter(entry=>['buy','sell'].includes(entry.kind)));
  assert.equal(resumedAgain.account.cash, afterTrade.account.cash, 'cash survives reload');
  assert.deepEqual(resumedAgain.play.clock.game, afterTrade.play.clock.game, 'game time survives reload');
  await waitFor(`!!document.querySelector('.lobby-continue')`, 'continue after final reload');
  await tap('.lobby-continue', '이어하기');
  await waitFor(`!!document.querySelector('.hud .clock')`, 'game resumed after final reload');
  const finalHudTime = await browser.eval(`document.querySelector('.hud .clock .crow .t14')?.textContent`);
  assert.equal(finalHudTime, timeText(afterTrade.play.clock.game.minute), 'visible game time matches saved time');
  assert.equal((await progress()).account.cash, afterTrade.account.cash, 'visible resumed game has the saved balance');
  if (await browser.eval(`!document.querySelector('.sheet.open .tabs')`)) await tap('.sheet .peek-row');
  await tap('.sheet.open .tabs button', '내 주식');
  const visibleCash = await browser.eval(`document.querySelector('.mine-list .order-available strong')?.textContent`);
  assert.equal(visibleCash, afterTrade.account.cash.toLocaleString('ko-KR') + '원', 'candidate UI shows saved available cash');
  await shot('07-candidate-reloaded-balance');
  if (!await browser.eval(`!!document.querySelector('.stock-detail .stock-chart-canvas')`)) {
    await waitFor(`!![...document.querySelectorAll('.mine-list button:is(.stock-row, .row)')].find(e=>e.innerText.includes('미래칩스'))`, 'holding in final resumed UI');
    await tap('.mine-list button:is(.stock-row, .row)', '미래칩스');
  }
  await waitFor(`!!document.querySelector('.stock-detail .stock-chart-canvas')`, 'quote after final resume');
  const finalQuote = await browser.eval(`Number(document.querySelector('.stock-chart-canvas')?.dataset.lastPrice)`);
  assert.equal(finalQuote, candidateQuote.price, 'visible quote after reload matches the old saved market');
  await shot('08-candidate-reloaded-quote');
  assert.ok(!browser.logs.some(line => /^(error|EXCEPTION)/.test(line)), browser.logs.filter(line => /^(error|EXCEPTION)/.test(line)).join('\n'));
  await mkdir(shots, { recursive: true });
  await writeFile(join(shots, 'summary.json'), JSON.stringify({
    origin: base, builds: { oldEntry, candidateEntry }, market: { old: oldSave.market, resumed: resumed.market },
    oldBuy: { quote: opening.price, ledger: oldSave.ledger[0], cash: oldSave.cash },
    candidateBuy: { quote: candidateQuote.price, ledger: second, cash: afterTrade.account.cash },
    finalReload: { time: finalHudTime, cash: resumedAgain.account.cash, quote: finalQuote,
      quantity: resumedAgain.account.holdings['mirae-chips']?.qty, ledger: resumedAgain.account.ledger.filter(entry => ['buy','sell'].includes(entry.kind)) },
    worker: worker ?? '구판 캐시 비움',
    consoleErrors: [],
  }, null, 2));
  console.log(`빌드 엔트리 ${oldEntry} → ${candidateEntry} · 서비스 워커 ${keepWorker ? '제어와 캐시 유지' : '캐시 비움'}`);
  console.log(`구판 저장 호환 통과: ${oldSave.market.dataVersion}; 29세 ${opening.price}원 매수 → 후보 이어하기·시세 ${candidateQuote.price}원 → 재매수·${finalHudTime} 재접속·잔고 ${visibleCash}·장부 유지`);
  console.log(`캡처 ${shots}`);
} catch (error) {
  await browser?.shot(join(shots, 'failure.png')).catch(() => {});
  throw new Error(`${phase}: ${error.message}`, { cause: error });
} finally {
  browser?.close();
  if (server) await new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  });
}
