// Isolated-profile 1.x -> 2.0 -> 1.x save round-trip check.
// Requires the existing legacy dev server on :5177 and chapter review server on :5179.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'chapter-review-compat-check');
mkdirSync(OUT, { recursive: true });
const c = await launch({ width: 390, height: 844, port: 9527 });
const failures = [];
const record = (ok, label, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? `: ${detail}` : ''}`);
  if (!ok) failures.push(label);
};
const evalInPage = (script) => c.eval(script);
const waitFor = async (expression, timeout = 20000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await evalInPage(expression).catch(() => false)) return true;
    await sleep(250);
  }
  return false;
};
const tap = async (x, y, delay = 500) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(delay);
};
const tapVisible = async (selector, index = 0, delay = 600) => {
  const point = await evalInPage(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(x=>x.offsetParent!==null)[${index}];if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  if (!point) throw new Error(`Visible control not found: ${selector}[${index}]`);
  await tap(point[0], point[1], delay);
};
const clickLabel = async (label, delay = 550) => {
  const point = await evalInPage(`(()=>{const es=[...document.querySelectorAll('button,[role=button]')].filter(e=>e.offsetParent!==null&&e.textContent.trim()===${JSON.stringify(label)});if(!es.length)return null;const r=es[0].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  if (!point) throw new Error(`Visible button not found: ${label}`);
  await tap(point[0], point[1], delay);
};
const shot = async (name) => c.shot(join(OUT, `${name}.png`));
const clearAmbient = async () => {
  for (let i = 0; i < 3; i++) {
    const life = await evalInPage(`(()=>{const e=[...document.querySelectorAll('.modal[aria-label^="생활:"] button')].find(x=>x.offsetParent!==null);if(!e)return false;const r=e.getBoundingClientRect();window.__tapPoint=[r.x+r.width/2,r.y+r.height/2];return true})()`);
    if (life) { const p = await evalInPage('window.__tapPoint'); await tap(...p, 600); continue; }
    const news = await evalInPage(`(()=>{const e=[...document.querySelectorAll('.event-layer.brk .modal.nw button')].find(x=>x.offsetParent!==null&&x.textContent.trim()==='닫기');if(!e)return false;const r=e.getBoundingClientRect();window.__tapPoint=[r.x+r.width/2,r.y+r.height/2];return true})()`);
    if (news) { const p = await evalInPage('window.__tapPoint'); await tap(...p, 600); continue; }
  }
};

try {
  await c.goto('http://127.0.0.1:5177/');
  record(await waitFor(`!!document.querySelector('.lobby-start')`), '5177 legacy lobby loaded');
  await shot('01-legacy-lobby');
  await tapVisible('.lobby-start');
  record(await waitFor(`!!document.querySelector('input[aria-label="이름"]')`), 'new 1.x save name entry');
  await evalInPage(`document.querySelector('input[aria-label="이름"]').focus()`);
  await c.send('Input.insertText', { text: '검수기록' });
  await tapVisible('button.go', 0, 1200);
  const opened = await waitFor(`!!document.querySelector('.opening .skip')`, 6000);
  record(opened, '1.x opening shown', (await c.text()).slice(0, 180));
  if (opened) await tapVisible('.opening .skip', 0, 1800);
  record(await waitFor(`!!document.querySelector('.sleep.work')`, 20000), '1.x first work screen');
  await tapVisible('.sleep.work', 0, 2500);
  await clearAmbient();
  if (!(await evalInPage(`!!document.querySelector('.sheet.open')`))) {
    await tap(320, 820, 1000);
    await waitFor(`!!document.querySelector('.sheet.open')`, 5000);
  }
  await clearAmbient();
  if (!(await evalInPage(`!!document.querySelector('.sheet.open .tabs')`))) await tapVisible('.peek-row', 0, 900);
  // Go to Discover, choose the first visible stock and open the normal buy form.
  await tapVisible('.sheet .tabs button', 1, 800);
  await clearAmbient();
  await tapVisible('.sheet button.row', 0, 800);
  await clearAmbient();
  await tapVisible('.sheet .act.buy:not([disabled])', 0, 800);
  const q = await evalInPage(`(()=>{const e=document.querySelector('.sheet.open .trade-quantity input');return e?{value:e.value,placeholder:e.placeholder,stock:document.querySelector('.sheet.open .bar')?.innerText}:null})()`);
  if (q) {
    await tapVisible('.sheet.open .trade-quantity input', 0, 100);
    await c.send('Input.insertText', { text: '1' });
    await sleep(250);
  }
  record(!!q, 'normal 1-share order form opened', JSON.stringify(q));
  await shot('02-legacy-one-share-order');
  const buyButton = await evalInPage(`(()=>[...document.querySelectorAll('.sheet.open button')].filter(e=>e.offsetParent!==null&&/주 매수$/.test(e.textContent.trim())).map(e=>e.textContent.trim())[0]??null)()`);
  if (buyButton) await clickLabel(buyButton, 1000);
  const oneShare = await waitFor(`!!document.querySelector('.sheet .over.done') || document.body.innerText.includes('매수 완료')`, 12000);
  if (oneShare) {
    const confirm = await evalInPage(`(()=>[...document.querySelectorAll('.sheet button')].find(e=>e.offsetParent!==null&&e.textContent.trim()==='확인')?.textContent??null)()`);
    if (confirm) await clickLabel('확인', 800);
  }
  const legacySave = await evalInPage(`localStorage.getItem('stuck-again-today')`);
  let legacy = null;
  try { legacy = JSON.parse(legacySave); } catch {}
  const held = legacy?.account?.holdings ?? {};
  const holding = Object.values(held).find(h => h?.qty > 0);
  record(!!legacySave && !!legacy?.name, 'real 1.x browser save exists', legacy?.name ?? 'missing');
  record(!!holding && holding.qty === 1, 'one share persisted in 1.x save', holding ? `${holding.qty} share(s)` : JSON.stringify(held));
  record(Array.isArray(legacy?.account?.ledger), '1.x ledger present', `${legacy?.account?.ledger?.length ?? 0} entries`);
  if (!legacySave || !holding || holding.qty !== 1) throw new Error('Could not create the expected one-share 1.x save.');
  await writeFileSync(join(OUT, 'legacy-before.json'), JSON.stringify({ raw: legacySave, parsed: legacy }, null, 2), 'utf8');
  await shot('03-legacy-saved');

  // Park on an inert same-origin page before switching builds. This avoids the live 1.x UI
  // saving its advancing clock on navigation and gives an exact before/after storage check.
  await c.goto('http://127.0.0.1:5177/docs/screens/game-2.0/pacing/index.html');
  const legacyStaticRaw = await evalInPage(`localStorage.getItem('stuck-again-today')`);
  const legacyStatic = JSON.parse(legacyStaticRaw);
  const staticHolding = Object.entries(legacyStatic?.account?.holdings ?? {}).find(([, h]) => h?.qty > 0);
  record(legacyStatic?.name === legacy?.name && staticHolding?.[1]?.qty === 1 && legacyStatic?.account?.cash === legacy?.account?.cash && legacyStatic?.account?.ledger?.length === legacy?.account?.ledger?.length,
    'legacy save retains the one-share account when leaving its live screen', `${staticHolding?.[0] ?? 'none'} × ${staticHolding?.[1]?.qty ?? 0}; ledger ${legacyStatic?.account?.ledger?.length ?? 0}`);
  await writeFileSync(join(OUT, 'legacy-static-baseline.json'), JSON.stringify({ raw: legacyStaticRaw, parsed: legacyStatic }, null, 2), 'utf8');
  await shot('04-static-baseline');

  await c.goto('http://127.0.0.1:5179/tests/chapter-review/');
  record(await waitFor(`document.body.innerText.includes('첫 장 플레이 검수')`), '2.0 review page loaded');
  const originCheck = await evalInPage(`({origin:location.origin,legacyStorage:localStorage.getItem('stuck-again-today')})`);
  record(originCheck.origin === 'http://127.0.0.1:5179' && originCheck.legacyStorage === null, '2.0 address has no 1.x save key', JSON.stringify(originCheck));
  await shot('05-chapter-start');
  await clickLabel('첫 장 시작', 2000);
  record(await waitFor(`document.body.innerText.includes('09:30 정규장으로')`), '2.0 chapter starts at Jan 12 morning');
  await clickLabel('09:30 정규장으로', 1100);
  await clickLabel('미래칩스 30주 매수', 1500);
  const afterBuy = await evalInPage(`new Promise((resolve,reject)=>{const r=indexedDB.open('stuck-again-today-chapters',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress','readonly'),q=tx.objectStore('progress').get('current');q.onsuccess=()=>{db.close();resolve(q.result??null)};q.onerror=()=>reject(q.error)}})`);
  record(afterBuy?.account?.holdings?.['mirae-chips']?.qty === 30, '2.0 first trade saved in its own IDB', `qty=${afterBuy?.account?.holdings?.['mirae-chips']?.qty ?? 'missing'}`);
  await shot('06-chapter-bought');
  await clickLabel('1/12 결산으로', 1300);
  record(await waitFor(`document.body.innerText.includes('1/13 결산으로')`, 10000), '2.0 remains below goal after Jan 12 close');
  await clickLabel('1/13 결산으로', 1300);
  record(await waitFor(`document.body.innerText.includes('정리 내역 보기')`, 10000), '2.0 reaches goal at Jan 13 close');
  await clickLabel('정리 내역 보기', 1000);
  record(await waitFor(`document.body.innerText.includes('전량 정리')`), '2.0 shows regular-close liquidation');
  await shot('07-chapter-close-quote');
  await clickLabel('전량 정리', 1600);
  record(await waitFor(`document.body.innerText.includes('원룸에 계속 살기') && document.body.innerText.includes('투룸으로 이사하기')`), '2.0 settlement leads to housing choice');
  await tapVisible('.choice', 1, 1800);
  record(await waitFor(`document.body.innerText.includes('다음 장 시작')`), '2.0 next morning arrival reached');
  await shot('08-chapter-next-morning');
  const oldBeforeReload = await evalInPage(`localStorage.getItem('stuck-again-today')`);
  const chapterArrival = await evalInPage(`new Promise((resolve,reject)=>{const r=indexedDB.open('stuck-again-today-chapters',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress','readonly'),q=tx.objectStore('progress').get('current');q.onsuccess=()=>{db.close();resolve(q.result??null)};q.onerror=()=>reject(q.error)}})`);
  record(oldBeforeReload === null, 'no 1.x save key was written at 2.0 origin');
  record(chapterArrival?.phase === 'arrival' && chapterArrival?.chapter === 2, '2.0 arrival is committed in chapter IDB', `${chapterArrival?.phase} / chapter ${chapterArrival?.chapter}`);
  await clickLabel('다음 장 시작', 1500);
  record(await waitFor(`document.body.innerText.includes('새로운 아침')`), '2.0 starts the next morning');
  const chapterMorning = await evalInPage(`new Promise((resolve,reject)=>{const r=indexedDB.open('stuck-again-today-chapters',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress','readonly'),q=tx.objectStore('progress').get('current');q.onsuccess=()=>{db.close();resolve(q.result??null)};q.onerror=()=>reject(q.error)}})`);
  record(chapterMorning?.phase === 'playing' && chapterMorning?.chapter === 2, '2.0 next morning is saved as chapter 2 play', `${chapterMorning?.phase} / chapter ${chapterMorning?.chapter}`);
  record(chapterMorning?.account?.cash === 5_001_500 && chapterMorning?.account?.ledger?.some(e => e.kind === 'living' && e.amount === -25_000),
    'first morning expense is already persisted when chapter 2 starts', `cash ${chapterMorning?.account?.cash}; living ledger ${chapterMorning?.account?.ledger?.filter(e => e.kind === 'living').length ?? 0}`);
  await c.send('Page.reload'); await sleep(1800);
  record(await waitFor(`document.body.innerText.includes('새로운 아침') && document.body.innerText.includes('남은 현금')`), '2.0 resumes at chapter 2 morning after reload');
  const afterMorningReload = await evalInPage(`new Promise((resolve,reject)=>{const r=indexedDB.open('stuck-again-today-chapters',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress','readonly'),q=tx.objectStore('progress').get('current');q.onsuccess=()=>{db.close();resolve(q.result??null)};q.onerror=()=>reject(q.error)}})`);
  record(afterMorningReload?.phase === 'playing' && afterMorningReload?.chapter === 2 && afterMorningReload?.account?.cash === 5_001_500 && afterMorningReload?.account?.ledger?.some(e => e.kind === 'living' && e.amount === -25_000),
    'reload retains the first morning expense and living ledger', `phase ${afterMorningReload?.phase}; cash ${afterMorningReload?.account?.cash}; living ledger ${afterMorningReload?.account?.ledger?.filter(e => e.kind === 'living').length ?? 0}`);
  const oldAfterReload = await evalInPage(`localStorage.getItem('stuck-again-today')`);
  record(oldAfterReload === oldBeforeReload, '2.0 reload leaves 1.x-origin save unchanged');
  await shot('09-chapter-reloaded');

  await c.goto('http://127.0.0.1:5177/docs/screens/game-2.0/pacing/index.html');
  const oldAtStaticPage = await evalInPage(`localStorage.getItem('stuck-again-today')`);
  record(oldAtStaticPage === legacyStaticRaw, '5177 legacy original is byte-for-byte unchanged across 2.0');
  await shot('10-static-page-storage-check');
  await c.goto('http://127.0.0.1:5177/');
  record(await waitFor(`!!document.querySelector('.lobby-continue')`), 'return to 1.x lobby offers continue');
  await tapVisible('.lobby-continue', 0, 3000);
  await clearAmbient();
  const roundTrip = await evalInPage(`JSON.parse(localStorage.getItem('stuck-again-today')||'null')`);
  const roundTripHold = Object.values(roundTrip?.account?.holdings??{}).find(h=>h?.qty>0);
  const broker = await evalInPage(`document.querySelector('.sheet.open')?.innerText ?? ''`);
  record(roundTrip?.name === legacyStatic?.name, '1.x resumes the same player', roundTrip?.name ?? 'missing');
  record(JSON.stringify(roundTrip?.account?.holdings) === JSON.stringify(legacyStatic?.account?.holdings) && roundTripHold?.qty === 1,
    '1.x holdings exactly match the original save', JSON.stringify(roundTrip?.account?.holdings));
  record(roundTrip?.account?.cash === legacyStatic?.account?.cash, '1.x cash exactly matches the original save', `${roundTrip?.account?.cash}원`);
  record(JSON.stringify(roundTrip?.account?.ledger) === JSON.stringify(legacyStatic?.account?.ledger),
    '1.x ledger exactly matches the original save', `${roundTrip?.account?.ledger?.length ?? 0} entries`);
  await shot('11-returned-to-legacy');
  await writeFileSync(join(OUT, 'roundtrip-summary.json'), JSON.stringify({ before: { name: legacy.name, holdings: held, ledgerLength: legacy.account.ledger.length, cash: legacy.account.cash }, after: { name: roundTrip?.name, holdings: roundTripHold, ledgerLength: roundTrip?.account?.ledger?.length, cash: roundTrip?.account?.cash }, broker, originSeparation: true, errors: c.logs.filter(x => /^(error|EXCEPTION)/.test(x)) }, null, 2), 'utf8');
  record(!c.logs.some(x => /^(error|EXCEPTION)/.test(x)), 'no browser console errors', c.logs.filter(x => /^(error|EXCEPTION)/.test(x)).slice(0, 4).join(' | '));
} catch (error) {
  console.error('ABORT', error?.stack ?? error);
  await shot('zz-aborted').catch(() => {});
  failures.push(`abort: ${error?.message ?? error}`);
} finally {
  c.close();
}
console.log(`RESULT ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} issue(s)); captures: ${OUT}`);
process.exitCode = failures.length ? 1 : 0;
