// 스토어 스크린샷을 실제 게임 화면에서 다시 찍는다.
//   npm run build:chapters:local && node src/tools/capture-store-shots.mjs
// 일반 판(/)에서 김대리로 시작해 실제로 기사를 읽고 종목을 사고 결산까지 간다.
// 나이 전환과 엔딩은 테스트 판(/test/)의 나이 이동으로 저장을 만든 뒤 일반 판 저장소에 옮겨 /에서 연다.
// 한 저장을 세 크기로 바꿔 가며 찍고, 화면을 합성하거나 글자를 얹지 않는다.
// STORE_SHOTS_RAW(기본 out/store-shots/raw)에 원본을, out/store-shots/final/<크기>/에 무손실로 줄인 PNG를 둔다. 확인한 그림만 스토어 자료 폴더로 옮긴다.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { tsImport } from 'tsx/esm/api';
import { launch, sleep } from '../../tests/lib/chrome.mjs';

const root = resolve(import.meta.dirname, '../..');
const raw = resolve(process.env.STORE_SHOTS_RAW ?? resolve(root, 'out/store-shots/raw'));
const media = resolve(root, 'out/store-shots/final');
const only = process.env.STORE_SHOTS_ONLY?.split(',');
const SIZES = [
  { dir: 'iphone-69', width: 440, height: 956, scale: 3 },
  { dir: 'android-phone', width: 360, height: 640, scale: 3 },
  { dir: 'ipad-13', width: 1032, height: 1376, scale: 2 },
];
const NAME = '김대리';
const runSeed = '0123456789abcdef0123456789abcdef';
const randomSeed = Number(process.env.STORE_SHOTS_SEED ?? 20261231);
// 기기에서 만드는 인생 시드(16바이트)를 고른다. 시드만 고르고 시장과 화면 값은 게임이 계산한다.
const lifeSeed = process.env.STORE_SHOTS_LIFE_SEED ?? 'bbad10388849c5b24a87fa48dcea4ee1';
// 첫날 함께 사는 종목(id). 기사 종목 뒤에 차례로 산다.
const extraStocks = (process.env.STORE_SHOTS_EXTRA ?? 'pyeonghwa-tech,jjal-sns,robot-chingu').split(',').filter(Boolean);
const proof = { ruleset: 'life-cash-annual-v1', marketGenerator: 'seeded-v3', runSeed, runId: '72cc2df0-2e2a-4c8c-b3ef-75cb243262a3', token: 'a'.repeat(43) };
const PUBLIC_DB = 'stuck-again-today-chapters';
const TEST_DB = 'stuck-again-today-chapters-test';
const clock = '.hud .clock .crow .t14';
const article = '.event-layer.brk .modal.nw';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const done = [];
let server, browser, origin, msPerMinuteGlobal = 1000;

async function freePort() {
  const probe = createServer();
  await new Promise((ok, fail) => probe.once('error', fail).listen(0, '127.0.0.1', ok));
  const { port } = probe.address();
  await new Promise(ok => probe.close(ok));
  return port;
}

// 같은 주소의 두 판은 저장소 이름만 다르다. 기록을 그대로 읽고 쓴다
function slotScript(db, value) {
  return `new Promise((resolve, reject) => {
    const request = indexedDB.open(${JSON.stringify(db)}, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress'); };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const write = ${value === undefined ? 'false' : 'true'};
      const tx = db.transaction('progress', write ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const current = write ? store.put(${value === undefined ? 'null' : value}, 'current') : store.get('current');
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => { db.close(); resolve(write ? true : current.result); };
    };
  })`;
}
const readSlot = (db = PUBLIC_DB) => browser.eval(slotScript(db));
const writeSlot = (db, saved) => browser.eval(slotScript(db, JSON.stringify(saved)));

async function waitFor(expression, label, ms = 15_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const result = await browser.eval(expression).catch(() => null);
    if (result) return result;
    await sleep(100);
  }
  throw new Error(`${label ?? expression}\n${(await browser.text()).slice(0, 800)}\n${browser.logs.slice(-5).join('\n')}`);
}

async function tap(selector, label = null, ms) {
  const point = await waitFor(`(() => {
    for (const node of document.querySelectorAll(${JSON.stringify(selector)})) {
      const label = ${JSON.stringify(label)};
      if (node.disabled || !node.getClientRects().length) continue;
      if (label && node.textContent.trim() !== label) continue;
      node.scrollIntoView({ block: 'nearest' });
      const rect = node.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      if (node.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, label ?? selector, ms);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}
async function tapText(selector, prefix, ms) {
  const point = await waitFor(`(() => {
    for (const node of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (node.disabled || !node.getClientRects().length || !node.textContent.trim().startsWith(${JSON.stringify(prefix)})) continue;
      node.scrollIntoView({ block: 'nearest' });
      const rect = node.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      if (node.contains(document.elementFromPoint(x, y))) return { x, y };
    }
  })()`, prefix, ms);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}
const has = (selector, text) => browser.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].some(n => n.getClientRects().length && n.textContent.includes(${JSON.stringify(text)}))`);

async function clockAt(minute) {
  const expected = [Math.floor(minute / 60), minute % 60].map(n => String(n).padStart(2, '0')).join(':');
  await waitFor(`${query(clock)}?.textContent === ${JSON.stringify(expected)}`, expected, 30_000);
}
const moveClock = (minutes, msPerMinute) => browser.eval(`sessionStorage.seededGameClock = Date.now() + ${minutes * msPerMinute}`);

// 그림과 글꼴이 다 그려진 뒤에 찍는다
async function settled() {
  await browser.eval(`(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(i => i.getClientRects().length).map(i => i.decode().catch(() => {})));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
  await sleep(400);
}

async function resize(size) {
  await browser.send('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: size.scale, mobile: true });
  await sleep(500);
  await settled();
}

// 지금 화면을 세 크기로 찍는다. 크기만 바꾸고 상태는 그대로 둔다
async function shootAll(name) {
  if (only && !only.some(prefix => name.startsWith(prefix))) return;
  const marker = await browser.eval(`!!document.querySelector('[aria-label="테스트 도구"], .test-panel') || location.pathname.startsWith('/test')`);
  if (marker) throw new Error(`${name}: 테스트 표시가 보인다`);
  for (const size of SIZES) {
    await resize(size);
    const file = resolve(raw, size.dir, name + '.png');
    await browser.shot(file);
    await sharp(file).removeAlpha().png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toFile(resolve(media, size.dir, name + ".png"));
  }
  await resize(SIZES[0]);
  done.push(name);
  console.log('shot', name);
}

async function openPublic(saved, at) {
  await writeSlot(PUBLIC_DB, saved);
  await browser.eval(`sessionStorage.seededGameClock = ${at}`);
  await browser.goto(origin + '/', 300);
}
async function openTest(saved, at) {
  await writeSlot(TEST_DB, saved);
  await browser.eval(`sessionStorage.seededGameClock = ${at}`);
  await browser.goto(origin + '/test/', 300);
}
const now = () => browser.eval('Date.now()');

async function startRun() {
  await tap('.lobby-start');
  await tap('#player-name');
  await browser.send('Input.insertText', { text: NAME });
  await tap('.lobby-name [type="submit"]');
  await tap('.opening .skip');
  await tap('.character-setup-start');
  return waitFor(`${slotScript(PUBLIC_DB)}.then(s => s?.phase === 'playing' && s)`, '시작 저장');
}

async function buy(qty) {
  if (!await browser.eval(`!!${query('.trade-quantity input')}`)) await tap('.stock-detail .act.buy');
  await tap('.trade-quantity input');
  await browser.eval(`${query('.trade-quantity input')}.select()`);
  await browser.send('Input.insertText', { text: String(qty) });
  await tap('.trade-order .acts button', `${qty}주 매수`, 4000);
  await waitFor(`${query('.trade-done')}?.textContent.includes('${qty}주를 매수했어요')`, '매수 결과');
}
async function openStockByName(name) {
  const found = await browser.eval(`(() => {
    for (const row of document.querySelectorAll('.sheet.open .stock-row')) row.removeAttribute('data-shot-target');
    const row = [...document.querySelectorAll('.sheet.open .stock-row')].find(r => r.querySelector('.stock-row-name .t11')?.textContent === ${JSON.stringify(name)});
    if (row) { row.setAttribute('data-shot-target', '1'); row.scrollIntoView({ block: 'center' }); }
    return !!row;
  })()`);
  if (!found) throw new Error(`종목 없음 ${name}`);
  await sleep(400);
  await tap('.sheet.open .stock-row[data-shot-target]');
  await waitFor(`${query('.stock-detail .bar .nm .t11b')}?.textContent === ${JSON.stringify(name)}`, name);
}
async function backToList() {
  if (await browser.eval(`!!${query('.stock-detail [aria-label$="목록으로"]')}`)) {
    await tap('.stock-detail [aria-label$="목록으로"]');
    await sleep(600);
  }
}
async function buyMost(list = [30, 10, 3, 1]) {
  for (const qty of list) {
    try { await buy(qty); return qty; } catch {}
  }
  throw new Error('매수 실패');
}

// 테스트 판 나이 이동: 다음 나이(또는 엔딩) 전환점으로 옮기고 다음 나이 아침까지 넘긴다
async function dismissCards() {
  for (let i = 0; i < 4; i += 1) {
    if (!await has('.event-layer .card-modal button', '확인')) return;
    await tap('.event-layer .card-modal button', '확인');
    await sleep(600);
  }
}

async function jumpAge(age) {
  await dismissCards();
  await tap('.hud button[aria-label="테스트 도구"]');
  const dialog = '[role=dialog][aria-label="테스트 도구"]';
  await tapText(`${dialog} .tgrid:last-child > button:last-child`, '');
  for (const label of ['일시정지', '다음 ›', '다음 ›']) await tap('button', label, 30_000).catch(() => {});
  const until = Date.now() + 60_000;
  while (Date.now() < until) {
    if (age && await has('h1', `${age}세의 아침`)) { await tap('button', '닫기'); return 'chapter'; }
    if (!age && await has('h1', '세의 아침')) { await tap('button', '닫기'); return 'chapter'; }
    if (!age && await browser.eval(`!!document.querySelector('.life-ending-scene, .life-ending-nav')`)) return 'ending';
    await tap('button', '다음 ›', 1500).catch(() => {});
    await sleep(200);
  }
  throw new Error(`${age ?? '엔딩'} 이동 실패\n${(await browser.text()).slice(0, 600)}`);
}

async function buyInChapter(label) {
  await tap('.daily-work', null, 5000).catch(() => {});
  await sleep(800);
  await browser.eval(`sessionStorage.seededGameClock = Date.now() + ${90 * msPerMinuteGlobal}`);
  await sleep(800);
  await dismissCards();
  await tap('.chapter-phone button.peek-row').catch(() => {});
  await tap('.sheet.open .stock-row, .sheet.open [data-stock]', null, 4000).catch(() => {});
  if (await browser.eval(`!!${query('.stock-detail .act.buy')}`)) {
    await buyMost().then(n => console.log('bought at', label, n)).catch(e => console.log(label, 'buy failed', e.message.slice(0, 80)));
    await tap('.trade-done .acts button', '확인').catch(() => {});
  } else console.log(label, 'no stock detail');
  await tap('.sheet.open [aria-label="주식 닫기"]').catch(() => {});
  await dismissCards();
}

async function main() {
  const { openChapterMarket } = await tsImport('../engine/chapterMarket.ts', import.meta.url);
  const { publishedDayNews } = await tsImport('../ui/marketNews.ts', import.meta.url);
  const { TIME } = await tsImport('../data/time.ts', import.meta.url);
  const { COWORKER_DINNER_MINUTE } = await tsImport('../data/lifeCards.ts', import.meta.url);

  for (const size of SIZES) for (const dir of [raw, media]) mkdirSync(resolve(dir, size.dir), { recursive: true });
  const port = await freePort();
  server = spawn(process.execPath, [resolve(root, 'src/tools/preview-chapters-local.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
  origin = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 40; i++) { try { await fetch(origin + '/'); break; } catch { await sleep(250); } }
  browser = await launch({ width: 1032, height: 1376 });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    Date.now = () => Number(sessionStorage.seededGameClock ?? 1800000000000);
    // 매번 같은 시장으로 시작하도록 기기 난수를 고정한다(화면 값은 게임이 계산한 그대로다)
    let seed = Number(sessionStorage.seededRandom ?? ${randomSeed});
    const lifeSeed = ${JSON.stringify(lifeSeed)};
    crypto.getRandomValues = array => {
      const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
      if (lifeSeed && bytes.length === 16 && !sessionStorage.lifeSeedUsed) {
        sessionStorage.lifeSeedUsed = '1';
        for (let i = 0; i < 16; i++) bytes[i] = parseInt(lifeSeed.slice(i * 2, i * 2 + 2), 16);
        return array;
      }
      for (let i = 0; i < bytes.length; i++) { seed = (seed * 1103515245 + 12345) >>> 0; bytes[i] = seed >>> 16; }
      sessionStorage.seededRandom = String(seed);
      return array;
    };
    const normal = fetch.bind(window);
    window.fetch = (input, options) => {
      const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
      if (path === '/api/life-runs') return Promise.resolve(Response.json(${JSON.stringify(proof)}, { status: 201 }));
      if (path.startsWith('/api/life-') || path.startsWith('/api/')) return Promise.resolve(new Response(null, { status: 503 }));
      return normal(input, options);
    };
  })()` });
  await resize(SIZES[0]);
  await browser.goto(origin + '/', 300);

  // 1부: 일반 판, 첫날
  const first = await startRun();
  const msPerMinute = first.play.clock.msPerMinute; msPerMinuteGlobal = msPerMinute;
  // 공개판은 서버 등록이 꺼져 있어 기기에서 만든 시장을 쓴다. 저장된 시장으로 같은 기사를 계산한다.
  const market = first.market;
  console.log('market', market.dataVersion, market.seed ?? market.runSeed ?? '');
  const { world, entryDay } = openChapterMarket(market);
  const news = publishedDayNews(world, entryDay);
  const item = news.find(i => i.id === `${market.entryDate}-fixed-${i.template}:rumor`) ??
    news.find(i => i.stock && i.minute > 480 && i.minute < 900);
  const stock = world.stocks.find(({ id }) => id === item.stock);
  await tap('.daily-work');
  await clockAt(480);
  console.log('article minute', item.minute, item.title);
  await moveClock(item.minute - 481, msPerMinute);
  await clockAt(item.minute - 1);
  await moveClock(1, msPerMinute);
  await waitFor(`${query(`${article} .hd`)}?.textContent === ${JSON.stringify(item.title)}`, '첫 속보');
  await shootAll('02-breaking-news');
  await tap(`${article} .news-related`);
  await waitFor(`${query('.stock-detail .bar .nm .t11b')}?.textContent === ${JSON.stringify(stock.name)}`, '종목 상세');
  const qty = await buyMost([150, 100, 60, 30, 10]);
  console.log('bought', stock.name, qty);
  await tap('.trade-done .acts button', '확인');
  for (const id of extraStocks) {
    const other = world.stocks.find(s => s.id === id);
    if (!other) { console.log('no stock', id); continue; }
    try {
      await backToList();
      await tap('.sheet.open .tabs button', '종목').catch(() => {});
      await sleep(500);
      await openStockByName(other.name);
      const n = await buyMost([120, 80, 50, 30, 10, 3, 1]);
      console.log('bought', other.name, n);
      await tap('.trade-done .acts button', '확인');
    } catch (e) {
      console.log('extra buy failed', id, e.message.slice(0, 80));
      console.log('rows', await browser.eval(`JSON.stringify([...document.querySelectorAll('.sheet.open .stock-row')].map(r => r.querySelector('.stock-row-name .t11')?.textContent + ':' + r.getClientRects().length + ':' + r.disabled))`));
    }
  }
  await tap('.sheet.open [aria-label="주식 닫기"]');
  // 값이 움직이도록 시간을 보낸다
  await moveClock(90, msPerMinute);
  await clockAt(item.minute + 90).catch(() => {});
  await tap('.chapter-phone button.peek-row');
  await sleep(600);
  if (await browser.eval(`!!${query('.stock-detail [aria-label$="목록으로"]')}`)) {
    await tap('.stock-detail [aria-label$="목록으로"]');
    await sleep(600);
  }
  await tap('.sheet.open .tabs button', '내 주식').catch(() => {});
  await sleep(600);
  await shootAll('01-market');
  // 보유 종목 상세
  await tap('.sheet.open .tabs button', '주식').catch(() => {});
  await openStockByName(stock.name).catch(e => console.log('detail', e.message));
  if (await browser.eval(`!!${query('.stock-detail')}`)) await shootAll('03-stock-detail');
  await tap('.sheet.open [aria-label="주식 닫기"]').catch(() => {});
  await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape' });
  const day1 = await readSlot();
  const day1At = await now();
  console.log('phase A mid saved');

  // 저녁과 결산
  const toDinner = COWORKER_DINNER_MINUTE - (item.minute + 90);
  await moveClock(toDinner, msPerMinute);
  await sleep(1500);
  if (await has('.card-modal button', '집에 간다')) {
    await settled();
    await shootAll('04-life-choice');
    await tapText('.card-modal button', '집에 간다');
    // 선택 뒤 이어지는 한 줄 대사를 넘긴다
    for (let i = 0; i < 6; i += 1) {
      await sleep(700);
      const clicked = await browser.eval(`(() => {
        const all = [...document.querySelectorAll('body *')].filter(el => el.children.length === 0 && el.textContent.includes('저녁은 집에서'));
        if (!all.length) return false;
        const target = all[0].closest('button,[role=button],[tabindex]') ?? all[0].parentElement;
        target.click();
        return true;
      })()`);
      if (!clicked) break;
    }
  }
  await moveClock(TIME.afterClose - COWORKER_DINNER_MINUTE + 1, msPerMinute);
  await waitFor(`!!${query('.settle-modal')}`, '결산', 30_000);
  await shootAll('05-daily-settlement');
  if (process.env.STORE_SHOTS_STOP === '05') return;
  const settle = await readSlot();
  const settleAt = await now();

  // 로비(이어하기가 보이는 상태)
  await openPublic(settle, settleAt);
  await waitFor(`!!${query('.lobby-continue')}`, '로비');
  await shootAll('08-lobby');

  // 2부: 테스트 판 나이 이동. 저장을 옮겨 연다
  await openTest(settle, settleAt);
  await tap('.lobby-continue');
  await tap('[aria-label="결산 닫기"]', null, 5000).catch(() => {});
  await jumpAge(35);
  const at35 = await readSlot(TEST_DB);
  const at35Time = await now();
  console.log('age 35 reached', at35.play?.age ?? '');
  await openPublic(at35, at35Time);
  await tap('.lobby-continue');
  await sleep(1500);
  await settled();
  console.log((await browser.text()).slice(0, 300));
  await shootAll('06-age-35-room');
  // 35세에도 산다
  await openTest(at35, at35Time);
  await tap('.lobby-continue');
  await buyInChapter('35');
  // 이후 장마다 사고 엔딩까지 넘긴다
  for (let chapter = 0; chapter < 6; chapter += 1) {
    if (await jumpAge(null) === 'ending') break;
    const heading = await browser.eval(`document.querySelector('h1')?.textContent ?? ''`);
    await buyInChapter(heading);
  }
  const ending = await readSlot(TEST_DB);
  const endingAt = await now();
  // 「완료」 전 엔딩 표시(endingReopen.ts)를 공개판 이름으로 옮겨야 로비에 이어하기가 보인다.
  await browser.eval(`(() => { const v = localStorage.getItem('stuck-again-today-chapters-test:ending-open'); if (v) localStorage.setItem('stuck-again-today-chapters:ending-open', v); })()`);
  await openPublic(ending, endingAt);
  await tap('.lobby-continue', null, 5000).catch(() => {});
  await waitFor(`!!${query('.life-ending-scene[data-ready="true"]')}`, '엔딩 장면', 30_000);
  await tap('button', '일대기 보기');
  await tap('.life-ending-nav button', '주식 성적 보기');
  await waitFor(`!!${query('.life-ending-action')}`, '주식 인생 카드');
  await shootAll('07-ending-card');
}

try {
  await main();
} catch (error) {
  console.error('STOP', error.message);
  console.error(await browser?.eval(`document.querySelector('.event-layer')?.outerHTML.slice(0, 600) ?? 'no layer'`).catch(() => ''));
  await browser?.shot(resolve(raw, 'failure.png')).catch(() => {});
  process.exitCode = 1;
} finally {
  console.log('done', done.join(','));
  browser?.close();
  if (server) server.kill();
}
