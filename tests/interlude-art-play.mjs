// npm run build:chapters && node tests/interlude-art-play.mjs
// BASE=https://example.com/ INTERLUDE_SHOTS=/tmp/interlude node tests/interlude-art-play.mjs
// BASE points to a built 2.0 game. Only its static reads are allowed in the temporary browser.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { withChapterFixtureSeed } from './lib/chapter-fixture.mjs';
import { launch, sleep } from './lib/chrome.mjs';
import { recoverySlot } from './lib/recovery-fixtures.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const host = '127.0.0.1';
const shots = resolve(process.env.INTERLUDE_SHOTS ?? 'out/interlude-art');
const fixturePath = '/__interlude_art_fixture__';
const scene = '.chapter-interlude';
const morning = '.chapter-interlude-morning';
const controls = '.chapter-interlude-controls';
const copy = '.chapter-interlude-copy p';
const first = '스물아홉에는 일하고 월급으로 살림을 꾸렸다.';
const platform = '그해에도 아침 전철은 늘 붐볐다.';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const caption = `${select(copy)}?.textContent`;
const layer = kind => `${scene} .chapter-interlude-pictures img[data-kind="${kind}"]`;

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

async function poll(read, label, timeout = 10_000) {
  const until = performance.now() + timeout;
  do {
    const result = await read();
    if (result) return result;
    await sleep(50);
  } while (performance.now() < until);
  throw new Error(`${label}: ${timeout}ms 안에 확인하지 못함`);
}

async function waitFor(page, expr, label = expr) {
  return poll(() => page.eval(expr), label).catch(async error => {
    throw new Error(`${error.message}\n${(await page.text()).slice(0, 700)}`, { cause: error });
  });
}

async function tap(page, selector, text) {
  const point = await waitFor(page, `(() => {
    const label = ${JSON.stringify(text)};
    const button = [...document.querySelectorAll(${JSON.stringify(selector)})].find(node =>
      !node.disabled && (node.textContent.trim() === label || node.getAttribute('aria-label') === label));
    if (!button) return null;
    const { x, y, width, height } = button.getBoundingClientRect();
    const point = { x: x + width / 2, y: y + height / 2 };
    return button.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
  })()`, text);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function navigate(page, url) {
  await page.send('Page.navigate', { url });
  await waitFor(page, `location.href === ${JSON.stringify(url)} && document.readyState !== 'loading'`, url);
}

async function isolateNetwork(page, origin) {
  const network = { delayMotion: false, held: undefined, errors: [] };
  await page.send('Network.enable');
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.send('Network.setBypassServiceWorker', { bypass: true });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (navigator.serviceWorker) ServiceWorkerContainer.prototype.register = async () => {
      throw new DOMException('Browser check', 'NotAllowedError');
    };`,
  });
  page.on('Fetch.requestPaused', async ({ requestId, request, resourceType }) => {
    const url = new URL(request.url);
    try {
      if (url.origin === origin && url.pathname === fixturePath && request.method === 'GET') {
        await page.send('Fetch.fulfillRequest', {
          requestId, responseCode: 200,
          responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
          body: Buffer.from('<!doctype html><title>나이 전환 검수 저장</title>').toString('base64'),
        });
      } else if (url.origin !== origin || !['GET', 'HEAD'].includes(request.method) ||
        /^\/(api|account|rankings?|life-runs)(?:\/|$)/i.test(url.pathname)) {
        await page.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
      } else if (network.delayMotion && resourceType === 'Image' && /-motion[.-]/.test(url.pathname)) {
        network.held = { requestId, url: url.href };
      } else {
        await page.send('Fetch.continueRequest', { requestId });
      }
    } catch (error) {
      if (error.message !== 'Invalid InterceptionId.') network.errors.push(error.message);
    }
  });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
  return network;
}

async function transitionFixture() {
  const source = await createServer({
    mode: 'chapters', logLevel: 'error',
    server: { host, port: await freePort(), strictPort: true, watch: null, ws: false, hmr: false },
  });
  let page;
  try {
    await source.listen();
    const origin = new URL(source.resolvedUrls.local[0]).origin;
    page = await launch({ port: await freePort() });
    const network = await isolateNetwork(page, origin);
    await navigate(page, origin + fixturePath);
    const fixture = await page.eval(`(${withChapterFixtureSeed})(async () => {
      const { beginChapter } = await import('/src/ui/chapterPlay.ts');
      const { sync } = await import('/src/engine/player.ts');
      const { loadChapter } = await import('/src/ui/chapterStore.ts');
      const started = await beginChapter('나이 전환 검수', null, reason => { throw new Error(reason); }, true);
      if (!started.ok) throw new Error(started.reason);
      const { game } = started.session;
      const at = game.life.deadline;
      game.clock = { ...game.clock, game: at, real: Date.now() + 60_000 };
      sync(game.account, game.world, at);
      const closed = await started.session.advance();
      if (!closed.ok) throw new Error(closed.reason);
      const saved = await loadChapter();
      if (!saved.ok || !saved.progress) throw new Error("장 마감 저장을 읽을 수 없음");
      // The replay isolates the ordinary branch from automatic missed-offer records.
      return { ...saved.progress, facts: [] };
    })`);
    assert.equal(fixture.age, 29);
    assert.equal(fixture.phase, 'choice');
    assert.equal(fixture.settlement.quote.at.minute, 1200);
    assert.deepEqual(fixture.facts, [], '생활 기록이 없는 장 마감 저장');
    assert.deepEqual(network.errors, []);
    return fixture;
  } finally {
    page?.close();
    await source.close();
  }
}

async function motionPreference(page, value) {
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
}

async function resume(page, base, fixture) {
  await navigate(page, new URL(fixturePath, base).href);
  await page.eval(`localStorage.removeItem('stuck-again-today-chapters:open');
    (${recoverySlot})(${JSON.stringify(fixture)})`);
  await navigate(page, base);
  const state = await waitFor(page, `${select(scene)} ? 'transition' : ${select('.lobby-continue')} ? 'lobby' : null`);
  if (state === 'lobby') await tap(page, '.lobby-continue', '이어하기');
  await waitFor(page, `${caption} === ${JSON.stringify(first)}`, '29세 회고 첫 컷');
}

async function image(page, kind) {
  const selector = layer(kind);
  await waitFor(page, `(() => {
    const node = ${select(selector)};
    return node?.dataset.ready === 'true' && node.naturalWidth > 0 && Number(getComputedStyle(node).opacity) === 1;
  })()`, `${kind} 이미지 표시`);
  return page.eval(`(async () => {
    const node = ${select(selector)};
    await node.decode();
    return { url: node.currentSrc, width: node.naturalWidth, height: node.naturalHeight };
  })()`);
}

async function play(page, base, fixture, width, height) {
  const shift = text => tap(page, `${controls} button`, text);
  const capture = async name => {
    await page.eval('document.fonts.ready.then(() => true)');
    await page.shot(resolve(shots, `${width}-${name}.png`));
  };
  const waitPlatform = () => waitFor(page, `${caption} === ${JSON.stringify(platform)}`, '붐비는 아침 전철 컷');
  const frozen = `${select(scene)}?.dataset.frozen`;
  const currentMotion = select(layer('motion'));
  const checkCuts = () => checkLayout(page, `${width}×${height} 전철 회고`, {
    root: scene, targets: [copy, controls], touch: [`${controls} button`],
  });
  const network = await isolateNetwork(page, new URL(base).origin);
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await motionPreference(page, 'no-preference');
  await resume(page, base, fixture);
  await image(page, 'still');
  await capture('01-first');

  network.delayMotion = true;
  await shift('다음 ›');
  await waitPlatform();
  const held = await poll(() => network.held, '전철 모션 요청 지연');
  const still = await image(page, 'still');
  assert.equal(await page.eval(`${currentMotion}?.src`), held.url);
  assert.equal(await page.eval(`getComputedStyle(${currentMotion}).opacity`), '0', '아직 로드되지 않은 모션의 투명도');
  await checkCuts();
  await capture('02-delayed-still');

  network.delayMotion = false;
  await page.send('Fetch.continueRequest', { requestId: held.requestId });
  const motion = await image(page, 'motion');
  assert.equal(motion.url, held.url);
  await sleep(500);
  await capture('03-motion');
  await shift('일시정지');
  await waitFor(page, `${frozen} === 'true' && !${currentMotion}`, '일시정지 후 정지 이미지만 표시');
  await image(page, 'still');
  await capture('04-paused');
  await sleep(6_250);
  assert.equal(await page.eval(caption), platform, '컷 재생 시간보다 오래 일시정지해도 같은 컷 유지');
  await shift('계속 재생');
  await waitFor(page, `${frozen} === 'false'`, '모션 재개');
  await image(page, 'motion');
  await waitFor(page, `${select(morning + ' .clock strong')}?.textContent === '07:00' &&
    ${select(morning + ' .clock')}?.textContent.includes('35세')`, '자동 재생 뒤 35세 07:00 도착');
  await waitFor(page, `(async () => {
    const canvas = ${select(morning + ' #scene')};
    if (!canvas || !canvas.getContext('2d').getImageData(40, 100, 1, 1).data[3]) return false;
    const images = [...document.querySelectorAll('${morning} .chapter-interlude-pictures img')];
    await Promise.all(images.map(img => img.decode()));
    return true;
  })()`, '아침 캔버스와 이미지 그리기');
  await capture('05-arrival');
  const arrival = await page.eval(`(${recoverySlot})()`);
  assert.equal(arrival.age, 35);
  assert.equal(arrival.phase, 'arrival');
  assert.equal(arrival.play.clock.game.minute, 420);
  assert.equal(await page.eval(`${select(morning + ' .clock time')}.dateTime`), arrival.market.entryDate);
  await shift('다음 ›');
  await waitFor(page, `${select('.chapter-arrival h1')}?.textContent === '35세의 아침'`, '35세 아침 결산');
  await capture('06-summary');
  await tap(page, '.chapter-arrival button', '닫기');
  await waitFor(page, `!${select(scene)} && Boolean(${select('.hud .clock')})`, '아침 결산 닫고 실제 플레이');

  await motionPreference(page, 'reduce');
  await resume(page, base, fixture);
  await shift('다음 ›');
  await waitPlatform();
  assert.equal(await page.eval(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
  assert.equal(await page.eval(frozen), 'true');
  assert.equal(await page.eval(`Boolean(${currentMotion})`), false, '모션 줄이기에서 애니메이션 이미지 제거');
  const reduced = await image(page, 'still');
  assert.deepEqual(reduced, still);
  assert.equal(await page.eval(`getComputedStyle(${select(layer('still'))}).animationName`), 'none');
  await checkCuts();
  await capture('07-reduced');
  assert.deepEqual(network.errors, []);
  console.log(`${width}×${height} 전철 회고, 다운로드 지연, 일시정지·재개, 모션 줄이기, 35세 아침 결산 통과`);
  const source = still.url.startsWith('data:')
    ? 'inline sha256:' + createHash('sha256').update(still.url).digest('hex')
    : still.url;
  return { viewport: [width, height], still: { ...still, url: source }, motion, arrivalDate: arrival.market.entryDate };
}

const fixture = await transitionFixture();
const build = resolve('out/chapters');
const app = process.env.BASE ? undefined : await preview({
  mode: 'chapters', logLevel: 'error', build: { outDir: build },
  preview: { host, port: await freePort(), strictPort: true },
});
try {
  const base = new URL(process.env.BASE ?? app.resolvedUrls.local[0]).href;
  await mkdir(shots, { recursive: true });
  const checks = [];
  for (const [width, height] of [[320, 568], [390, 844]]) {
    const page = await launch({ width, height, port: await freePort() });
    try {
      checks.push(await play(page, base, fixture, width, height));
    } finally {
      page.close();
    }
  }
  await writeFile(resolve(shots, 'report.json'), JSON.stringify({ base, checks }, null, 2) + '\n');
} finally {
  await app?.close();
}
