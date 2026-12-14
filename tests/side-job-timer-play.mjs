// TEST_BUILD=out/chapters node tests/side-job-timer-play.mjs
// DRIVE_SITE=https://... uses the same fixtures in a fresh guest profile at the public origin.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve } from 'node:path';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { recoveryFixtures, recoverySlot } from './lib/recovery-fixtures.mjs';
import { seedDesignatedDriver } from './lib/side-job-fixtures.mjs';
import { checkSideJobReceipt, sideJobReceipt } from './lib/side-job-receipt.mjs';
import {
  holdShiftClock, observeShift, setShiftElapsed, shiftElapsedText, shiftScene, verifyShiftCompletion, waitForShiftFrame,
} from './lib/shift-play.mjs';

const endpoint = { host: '127.0.0.1', port: 0 };
const shots = resolve(process.env.DRIVE_SHOTS ?? 'out/side-job-timer-check');
const jobs = [
  { kind: 'designatedDrive', offer: '대리운전', start: '대리운전 한 건' },
  { kind: 'shopShift', offer: '가게 마감 돕기', start: '가게 마감 돕기' },
];
const duration = 90;
const msPerMinute = 125;
let browser;
let app;
let fixtures;
let currentCase;

try {
  let site = process.env.DRIVE_SITE;
  if (!site) {
    const outDir = resolve(process.env.TEST_BUILD ?? 'out/chapters');
    await access(resolve(outDir, 'index.html'));
    app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir }, preview: endpoint });
    site = app.resolvedUrls.local[0];
  }
  const real = Date.now();
  fixtures = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve('out/vite-side-job-timer'),
    server: { ...endpoint, hmr: false, watch: null, ws: false },
    plugins: [{
      name: 'side-job-timer-fixtures',
      configureServer(vite) {
        vite.middlewares.use('/fixture', (_request, response) => {
          response.setHeader('Content-Type', 'text/html');
          response.end('<!doctype html><title>Side job timer test fixture</title>');
        });
      },
    }],
  });
  await fixtures.listen();
  const port = await new Promise((done, fail) => {
    const probe = createPortProbe();
    probe.once('error', fail);
    probe.listen(0, endpoint.host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
  browser = await launch({ width: 390, height: 844, port });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${real}` });
  await browser.goto(new URL('fixture', fixtures.resolvedUrls.local[0]).href, 120);
  const saves = await browser.eval(`(async () => {
    const slot = (${recoverySlot});
    await (${seedDesignatedDriver})('stuck-again-today-chapters', { runId: 'timer-driver' }, (_database, value) => slot(value));
    const driver = await slot();
    const { race: shop } = await (${recoveryFixtures})(${real});
    shop.play.clock.game.minute = 20 * 60 + 4;
    return { designatedDrive: driver, shopShift: shop };
  })()`);
  const evidence = {};
  for (const [width, height] of [[320, 568], [390, 844]]) {
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const job of jobs) {
      currentCase = `${job.kind}-${width}x${height}`;
      evidence[currentCase] = await play(site, job, { ...saves[job.kind], runId: currentCase });
      console.log(`${currentCase} 59→60분 경계, 0·1·2시간 경과 표시, 90분 퇴근 +20,000원 통과`);
    }
  }
  await mkdir(shots, { recursive: true });
  await writeFile(resolve(shots, 'timer-activity.json'), JSON.stringify(evidence, null, 2));
} catch (error) {
  await browser?.shot(resolve(shots, `${currentCase ?? 'setup'}-failure.png`)).catch(() => {});
  throw error;
} finally {
  browser?.close();
  await fixtures?.close();
  await app?.close();
}

async function enterShift(site, { kind, offer, start }, save) {
  await browser.goto(site, 140);
  await browser.eval(`(${recoverySlot})(${JSON.stringify(save)})`);
  await browser.send('Page.reload', { ignoreCache: true });
  await click('이어하기');
  await click('생활하기');
  await click('부업', '.evening-life-panel');
  await click(offer, '.evening-life-panel');
  await holdShiftClock(browser);
  await observeShift(browser, kind, sideJobReceipt(kind));
  await click(start, '.evening-life-detail');
  await waitFor(`(${recoverySlot})().then(saved => saved.play.activeSideJob?.kind === ${JSON.stringify(kind)})`, '근무 시작 저장');
  await browser.eval('document.fonts.ready.then(() => true)');
}

async function play(site, job, save) {
  const { kind } = job;
  const { day, minute: from } = save.play.clock.game;
  const scene = shiftScene(kind);
  const receipt = sideJobReceipt(kind);
  const ending = { day, minute: from + duration, kind, amount: 20_000, startMinute: from, elapsedMs: duration * msPerMinute };
  const options = { browser, waitFor, kind, from };
  const frames = [];

  async function captureFrame(minutes) {
    await setShiftElapsed(browser, minutes * msPerMinute);
    const frame = await waitForShiftFrame({ ...options, minutes });
    assert.match(frame.labelStyle.color, /^rgba?\(241, 231, 212(?:, [\d.]+)?\)$/, '큰 크림색 경과 표시');
    assert.ok(parseFloat(frame.labelStyle.fontSize) >= 22, '경과 표시 글자 크기');
    assert.equal(frame.labelStyle.fontVariantNumeric, 'tabular-nums');
    if (frames.length) {
      sameBox(frame.labelBox, frames[0].labelBox, '숫자가 바뀌어도 경과 표시 자리가 고정됨');
      sameBox(frame.buttonBox, frames[0].buttonBox, '숫자가 바뀌어도 퇴근하기 자리가 고정됨');
    }
    frames.push(frame);
    await browser.shot(resolve(shots, `${currentCase}-${String(minutes).padStart(3, '0')}.png`));
  }
  await enterShift(site, job, save);
  for (const minutes of [0, 1, 59, 60, duration]) await captureFrame(minutes);

  await setShiftElapsed(browser, 59 * msPerMinute);
  await waitForShiftFrame({ ...options, minutes: 59 });
  const live = await browser.eval(`(${sample})(${msPerMinute})`);
  const seen = [...new Set(live.map(frame => frame.minutes))];
  assert.ok(live.length >= 5 && seen[0] === 59 && seen[1] === 60 && seen.includes(61),
    '실제 시간으로 1시간 경계를 연속 재생 ' + JSON.stringify(seen));
  for (const frame of live) {
    assert.equal(frame.count, 1, '연속 재생 중 경과 시간이 한 번만 표시됨');
    assert.equal(frame.text, shiftElapsedText(frame.minutes), '연속 재생 중에도 채운 시간만 표시됨');
    assert.equal(frame.name, frame.text, '연속 재생 중에도 접근성 이름과 표시가 일치');
    sameBox(frame.labelBox, frames[0].labelBox, '연속 재생 중에도 경과 표시 자리가 고정됨');
    sameBox(frame.buttonBox, frames[0].buttonBox, '연속 재생 중에도 퇴근하기 자리가 고정됨');
  }

  await setShiftElapsed(browser, duration * msPerMinute);
  await waitForShiftFrame({ ...options, minutes: duration });
  await click('퇴근하기', scene);
  const timing = await verifyShiftCompletion(options);
  const saved = await waitFor(`(${recoverySlot})().then(saved => !saved.play.activeSideJob && saved)`, '퇴근 저장');
  assert.deepEqual(saved.account.ledger.filter(entry => entry.kind === kind), [ending], '1시간 30분 수입 한 번');
  assert.equal(saved.account.cash, save.account.cash + ending.amount);
  assert.deepEqual(saved.play.clock.game, { day, minute: ending.minute });
  await checkSideJobReceipt(browser, kind, ending, duration);
  await browser.shot(resolve(shots, `${currentCase}-receipt.png`));
  await click('확인', receipt);

  // A later checkpoint cannot be rewound to test an earlier clock-out.
  await enterShift(site, job, { ...save, runId: `${save.runId}-hour-boundary` });
  for (const minutes of [119, 120]) await captureFrame(minutes);
  return { frames, live, timing, ending };
}

function sample(msPerMinute) {
  return new Promise((done, fail) => {
    const frames = [];
    function record(now) {
      const label = document.querySelector('.shift-scene__elapsed');
      const button = document.querySelector('.shift-scene__clock-out');
      if (!label || !button) {
        fail(new Error('연속 재생 중 경과 시간 또는 퇴근하기가 사라짐'));
        return;
      }
      frames.push({
        now,
        count: document.querySelectorAll('.shift-scene__elapsed').length,
        minutes: Number(label.dataset.elapsedMs) / msPerMinute,
        text: label.innerText,
        name: label.getAttribute('aria-label'),
        labelBox: label.getBoundingClientRect().toJSON(),
        buttonBox: button.getBoundingClientRect().toJSON(),
      });
      if (frames.length === 1) window.shiftTestClock.run();
      if (now - frames[0].now >= 400) done(frames);
      else requestAnimationFrame(record);
    }
    requestAnimationFrame(record);
  });
}

function sameBox(box, reference, message) {
  for (const key of ['x', 'y', 'width', 'height']) {
    assert.ok(Math.abs(box[key] - reference[key]) <= 1, message + ' ' + key);
  }
}

async function waitFor(expression, label, timeout = 10_000) {
  const deadline = performance.now() + timeout;
  do {
    const value = await browser.eval(expression);
    if (value) return value;
    await sleep(35);
  } while (performance.now() < deadline);
  throw new Error(label + '\n' + (await browser.text()).slice(0, 1500) + '\n' + browser.logs.slice(-6).join('\n'));
}

async function click(label, scope = 'body') {
  const point = await waitFor(`(${buttonPoint})(${JSON.stringify(label)}, ${JSON.stringify(scope)})`, label);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

function buttonPoint(label, scope) {
  const buttons = document.querySelector(scope)?.querySelectorAll('button') ?? [];
  const button = [...buttons].find(element => {
    const name = element.getAttribute('aria-label') ??
      document.getElementById(element.getAttribute('aria-labelledby'))?.textContent ?? element.textContent;
    return !element.disabled && !element.closest('[inert]') && element.getClientRects().length && name.trim() === label;
  });
  if (!button) return null;
  button.scrollIntoView({ block: 'nearest' });
  const box = button.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}
