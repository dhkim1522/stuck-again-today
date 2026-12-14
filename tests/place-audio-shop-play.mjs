// TEST_BUILD=out/chapters node tests/place-audio-shop-play.mjs
// PLACE_AUDIO_SITE can exercise a deployed 2.0 build with local, isolated save fixtures.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { observeAudio } from './lib/audio.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { effects, musicOscillators, placeAudio, shopMusic } from './lib/place-audio.mjs';
import { recoveryFixtures, recoverySlot } from './lib/recovery-fixtures.mjs';

const build = resolve(process.env.TEST_BUILD ?? 'out/chapters');
const shots = resolve(process.env.PLACE_AUDIO_SHOTS ?? 'out/place-audio/shop');
const host = '127.0.0.1';
const endpoint = { host, port: 0, strictPort: true };
const real = 1_800_000_000_000;
const menu = '.chapter-more-button';
const shop = '.chapter-more[aria-label="상점"]';
const shopEntry = '.character-info-content .wardrobe-shop-entry';
const closeShop = shop + ' [aria-label="상점 닫기"]';
const detail = shop + ' .wardrobe-shop-confirm';
const detailAction = detail + ' .wardrobe-shop-actions button';
const filterButton = shop + ' .wardrobe-shop-filters button';
const garment = 'sage-sweatshirt';
const item = shop + ' [data-item="' + garment + '"]';
const closet = '.chapter-more[aria-label="내 모습"]';
const closetItem = closet + ' [data-wardrobe-item="' + garment + '"]';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `Boolean(${query(selector)})`;
const stored = `(${recoverySlot})()`;

let app, source, browser;
let phase = '초기화';
const evidence = {};

try {
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/place-audio/vite-shop'),
    server: { ...endpoint, hmr: false, ws: false, watch: null },
    plugins: [{ name: 'place-audio-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture', (_request, response) => {
        response.setHeader('Content-Type', 'text/html');
        response.end('<!doctype html><title>옷장 상점 검수 저장</title>');
      });
    } }],
  });
  await source.listen();
  if (!process.env.PLACE_AUDIO_SITE) {
    app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: endpoint });
  }
  const site = new URL(process.env.PLACE_AUDIO_SITE ?? app.resolvedUrls.local[0]).href;
  browser = await launch({ port: await freePort(), width: 390, height: 844 });
  await browser.send('Network.setBypassServiceWorker', { bypass: true });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${observeAudio})(); Date.now = () => ${real};`,
  });
  await navigate(source.resolvedUrls.local[0] + 'fixture');
  const fixture = await browser.eval(`(${recoveryFixtures})(${real}).then(fixtures => fixtures.plan)`);
  await navigate(site);
  await waitFor(exists('.lobby-actions'), '로비 로드');
  await browser.eval(`(${recoverySlot})(${JSON.stringify(fixture)})`);
  await reload();

  const audio = placeAudio(browser, waitFor);
  phase = '상점 진입, 빠른 뒤로 및 재진입';
  await tap(menu);
  const enter = await audio.mark();
  await tap(shopEntry);
  const [first] = await audio.hear(shopMusic, enter, '옷장 상점 전용 배경음');
  await browser.shot(resolve(shots, '390-shop.png'));
  await tap(closeShop);
  const reopenMark = await audio.mark();
  await tap(shopEntry);
  const [fresh] = await audio.hear(shopMusic, reopenMark, '빠르게 돌아온 상점의 새 입장 음악');
  assert.notEqual(fresh.bus, first.bus, '상점으로 다시 들어올 때 새로 재생');
  const oldTail = (await audio.notes({ bus: first.bus })).filter(note => note.when >= fresh.clock);
  assert.ok(oldTail.length > 0 && oldTail.every(note => note.until <= fresh.clock + 0.4),
    '빠른 출입 뒤 떠난 상점의 예약음 정리');
  const catalogMark = await audio.mark();
  await tap(filterButton, '상의');
  await audio.hear(effects.lifeTab, catalogMark, '상점 의상 필터를 바꾸면 효과음');
  const sameFilter = await audio.mark();
  await tap(filterButton, '상의');
  await audio.count(effects.lifeTab, sameFilter, 0, '선택 중인 필터를 다시 누르면 전환음 없음');

  phase = '선택·취소와 결제 저장 실패·재시도';
  const pick = await audio.mark();
  await tap(item);
  await title('구매할까요?');
  await audio.hear(effects.hanger, pick, '상품을 열면 옷걸이 효과음');
  await browser.shot(resolve(shots, '390-confirm.png'));
  await tap(detailAction, '취소');
  await waitFor(`!${exists(detail)}`, '구매 취소 뒤 카탈로그');
  await audio.count(effects.shopPaid, catalogMark, 0, '상품 선택·취소에는 결제음 없음');

  await tap(item);
  await title('구매할까요?');
  await browser.eval(`(${rejectPurchase})(${JSON.stringify(garment)})`);
  await tap(detailAction, '구매');
  await waitFor(exists('.chapter-save-status [role="alert"]'), '구매 저장 실패 알림');
  await audio.count(effects.shopPaid, catalogMark, 0, '저장 실패에는 결제음 없음');
  const before = await browser.eval(stored);
  assert.equal(before.ownedWardrobe?.includes(garment) ?? false, false);
  evidence.failedPurchase = await audio.notes({}, enter);
  await tap('.chapter-save-status button', '기록 다시 불러오기');
  await tap('.lobby-continue');
  await tap(menu);
  const retryMark = await audio.mark();
  await tap(shopEntry);
  const [retryMusic] = await audio.hear(shopMusic, retryMark, '기록을 다시 불러온 뒤 상점 곡');
  await tap(item);
  await title('구매할까요?');
  const purchaseMark = await audio.mark();
  await tap(detailAction, '구매');
  await title('구매 완료');
  await audio.hear(effects.shopPaid, purchaseMark, '저장에 성공한 뒤 결제음');
  await browser.shot(resolve(shots, '390-bought.png'));
  const bought = await browser.eval(stored);
  assert.equal(bought.account.cash, before.account.cash - 25_000);
  assert.equal(bought.ownedWardrobe.filter(id => id === garment).length, 1);
  const boughtMark = await audio.mark();
  await audio.hear(musicOscillators, boughtMark, '구매가 완료되어도 상점 음악의 다음 마디');
  await tap(detailAction, '계속 둘러보기');
  await tap(item);
  await title('보유한 의상');
  const boughtMusic = await audio.notes(musicOscillators, retryMark);
  assert.ok(boughtMusic.length > 0 && boughtMusic.every(note => note.bus === retryMusic.bus),
    '진열·상품 선택·결제 완료·보유 확인에서 같은 상점 곡 유지');
  await audio.count(effects.shopPaid, retryMark, 1, '다시 볼 때 결제음 반복 없음');
  evidence.purchase = await audio.notes({}, retryMark);

  phase = '구매한 옷 착용';
  await tap(detailAction, '내 모습');
  await waitFor(exists(closet), '보유 의상에서 옷장 진입');
  const fitting = await audio.mark();
  await tap(closetItem);
  await waitFor(`${stored}.then(saved => saved.wardrobe?.outfit === ${JSON.stringify(garment)})`, '구매한 의상 착용 저장');
  await audio.hear(effects.fitting, fitting, '실제로 다른 옷을 입었을 때 착용 효과음');
  await tap(closetItem);
  await audio.count(effects.fitting, fitting, 1, '이미 입은 옷을 다시 눌러도 착용음 없음');
  await audio.count(effects.shopPaid, fitting, 0, '착용에는 결제음 없음');
  await browser.shot(resolve(shots, '390-fitting.png'));
  evidence.fitting = await audio.notes({}, fitting);
  await tap(closet + ' .character-wardrobe-action');
  await tap('.chapter-more [aria-label="메뉴 닫기"]');
  await waitFor(`!${exists('.chapter-more')}`, '메뉴 닫기 완료');

  phase = '배경음과 효과음 끄기·켜기';
  await resizeViewport(320, 568);
  for (const [bgm, effect] of [[false, true], [true, false], [false, false]]) {
    await tap(menu);
    await tap('.chapter-more-tabs [id$="-settings-tab"]');
    await tap('[aria-label="배경음"] button', bgm ? '켬' : '끔');
    await tap('[aria-label="효과음"] button', effect ? '켬' : '끔');
    await tap('.chapter-more-tabs [id$="-info-tab"]');
    const mark = await audio.mark();
    await tap(shopEntry);
    if (bgm) await audio.hear(shopMusic, mark, '효과음 끔 상태에서도 상점 배경음 재생');
    await tap(item);
    await title('보유한 의상');
    if (effect) await audio.hear(effects.hanger, mark, '배경음 끔 상태에서도 상품 효과음 재생');
    await sleep(450);
    if (!bgm) await audio.count(musicOscillators, mark, 0, '배경음 끔 상태에서 상점 진입해도 음 예약 없음');
    await audio.count(effects.hanger, mark, Number(effect), '상품 효과음이 별도 효과음 설정을 따름');
    await audio.count(effects.shopPaid, mark, 0, '보유 상품 확인에 결제음 없음');
    evidence[`bgm-${bgm}-effect-${effect}`] = await audio.notes({}, mark);
    await tap(detailAction, '닫기');
    await tap(closeShop);
    await tap('.chapter-more [aria-label="메뉴 닫기"]');
    await waitFor(`!${exists('.chapter-more')}`, '메뉴 닫기 완료');
  }
  await reload();
  assert.equal(await browser.eval("localStorage.getItem('stuck-again-today-chapters:bgm')"), 'off');
  assert.equal(await browser.eval("localStorage.getItem('stuck-again-today-chapters:sound')"), 'off');
  await tap(menu);
  await tap(shopEntry);
  await tap(item);
  await title('보유한 의상');
  await sleep(450);
  await audio.count(musicOscillators, 0, 0, '다시 열 때 배경음 끔 유지');
  await audio.count({ kind: 'effect' }, 0, 0, '다시 열 때 효과음 끔 유지');
  await browser.shot(resolve(shots, '320-owned-muted.png'));
  evidence.restoredMute = await audio.notes({});
  await saveEvidence();
  console.log('옷장 상점 390×844, 320×568 · 진열부터 구매 완료까지 같은 BGM, 빠른 출입, 선택·저장·착용 효과음, 배경음과 효과음 네 설정 조합 통과');
} catch (error) {
  await browser?.shot(resolve(shots, 'failure.png')).catch(() => {});
  evidence.failure = { phase, message: error.message, notes: await browser?.eval('audioNotes').catch(() => []) };
  await saveEvidence();
  throw new Error(phase + ' · ' + error.message, { cause: error });
} finally {
  browser?.close();
  await Promise.all([app?.close(), source?.close()]);
}

async function saveEvidence() {
  await mkdir(shots, { recursive: true });
  await writeFile(resolve(shots, 'shop-audio.json'), JSON.stringify(evidence, null, 2));
}

function freePort() {
  const probe = createPortProbe();
  return new Promise((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
}

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 120; attempt++) {
    const result = await browser.eval(expression).catch(() => undefined);
    if (result) return result;
    await sleep(70);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1200)}\n${browser.logs.slice(-3).join('\n')}`);
}

async function navigate(url) {
  await browser.send('Page.navigate', { url });
  await waitFor(`location.href === ${JSON.stringify(url)} && document.readyState !== 'loading'`, url);
}

async function reload() {
  await browser.send('Page.reload', { ignoreCache: true });
  await tap('.lobby-continue');
  await waitFor(exists('.hud .clock'), '저장 이어하기 뒤 본편');
}

async function resizeViewport(width, height) {
  await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await waitFor(`(async () => {
    const stageFits = () => {
      const rect = ${query('#stage')}?.getBoundingClientRect();
      return innerWidth === ${width} && innerHeight === ${height} && rect &&
        Math.abs(rect.width - ${width}) < 0.5 && Math.abs(rect.height - ${height}) < 0.5;
    };
    if (!stageFits()) return false;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return stageFits();
  })()`, `${width}×${height} 게임 화면의 새 레이아웃`);
}

async function tap(selector, label) {
  const point = await waitFor(`(${buttonPoint})(${JSON.stringify(selector)}, ${JSON.stringify(label ?? null)})`, label ?? selector);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

function buttonPoint(selector, label) {
  const button = [...document.querySelectorAll(selector)].find(button =>
    !button.disabled && button.getClientRects().length && (!label || button.innerText.trim() === label));
  if (!button) return null;
  button.scrollIntoView({ block: 'nearest' });
  const box = button.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

function title(label) {
  return waitFor(`${query(detail + ' h2')}?.innerText === ${JSON.stringify(label)}`, label);
}

function rejectPurchase(itemId) {
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value, key) {
    const request = put.call(this, value, key);
    if (this.name === 'progress' && key === 'current' && value.ownedWardrobe?.includes(itemId)) {
      IDBObjectStore.prototype.put = put;
      this.transaction.abort();
    }
    return request;
  };
}
