import assert from 'node:assert/strict';

const shiftDuration = 30_000;
const incomeCue = { kind: 'effect', rate: 1047 };
const startControl = '.evening-life-start';

export function shiftScene(kind) {
  return `.shift-scene[data-side-job="${kind}"]`;
}

// Install before confirming the offer so even a transient overlay or early receipt is recorded.
export async function observeShift(browser, kind, receipt) {
  const selectors = { scene: shiftScene(kind), receipt, startControl };
  await browser.eval(`(${observeShiftInPage})(${JSON.stringify(selectors)})`);
}

function observeShiftInPage({ scene, receipt, startControl }) {
  window.shiftObservation?.disconnect();
  const state = { confirmedAt: null, startedAt: null, completedAt: null, mounts: 0, overlappingDialogs: [] };
  let lastScene = null;
  function track() {
    const now = performance.now();
    const active = document.querySelector(scene);
    if (active && active !== lastScene) {
      state.startedAt ??= now;
      state.mounts++;
    }
    if (document.querySelector(receipt)) state.completedAt ??= now;
    if (active) {
      const overlaps = [...document.querySelectorAll('[role=dialog][aria-modal=true]')]
        .filter(dialog => dialog !== active && dialog.getClientRects().length)
        .map(dialog => dialog.getAttribute('aria-label') ?? dialog.className);
      for (const dialog of overlaps) {
        if (!state.overlappingDialogs.includes(dialog)) state.overlappingDialogs.push(dialog);
      }
    }
    lastScene = active;
  }
  function confirm(event) {
    if (event.target.closest(startControl)) state.confirmedAt ??= performance.now();
  }
  const observer = new MutationObserver(track);
  observer.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', confirm, true);
  window.shiftObservation = {
    state,
    disconnect() {
      observer.disconnect();
      document.removeEventListener('click', confirm, true);
    },
  };
  track();
}

function shiftFrame(selector) {
  const layer = document.querySelector(selector);
  if (!layer) return null;
  const canvas = layer.querySelector('.shift-scene__art > canvas');
  const image = layer.querySelector('.shift-scene__art > img');
  const clock = layer.querySelector('.clock .crow .t14');
  if (!canvas || !image?.naturalWidth || !clock) return null;
  const { width, height } = canvas;
  const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  let hash = 2166136261;
  let painted = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const value = pixels[offset] | pixels[offset + 1] << 8 | pixels[offset + 2] << 16 | pixels[offset + 3] << 24;
    hash = Math.imul(hash ^ value, 16777619);
    if (pixels[offset + 3]) painted++;
  }
  const bounds = clock.getBoundingClientRect();
  return {
    elapsed: performance.now() - window.shiftObservation.state.startedAt,
    clock: clock.innerText,
    art: new URL(image.currentSrc).pathname,
    frame: (hash >>> 0).toString(16),
    painted,
    buttons: [...layer.querySelectorAll('button, [role=button], a[href]')].map(control => control.innerText),
    focused: layer.contains(document.activeElement),
    foreground: layer.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)),
    clockVisible: bounds.width > 0 && bounds.height > 0 && bounds.left >= -1 && bounds.top >= -1 &&
      bounds.right <= innerWidth + 1 && bounds.bottom <= innerHeight + 1,
    viewport: { width: innerWidth, height: innerHeight },
  };
}

async function escape(browser) {
  const params = { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 };
  await browser.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...params });
  await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
}

const observed = 'window.shiftObservation.state';
const hhmm = minute => [Math.floor(minute / 60), minute % 60].map(n => String(n).padStart(2, '0')).join(':');

export async function verifyShiftLoop({
  browser, waitFor, kind, art, from, minutes, audio, mark, completionCue, capture, onScene,
}) {
  await waitFor(`${observed}.startedAt !== null`, kind + ' 장면 시작');
  await onScene?.();
  const frames = [];
  const selector = JSON.stringify(shiftScene(kind));
  const activeScene = `Boolean(document.querySelector(${selector}))`;
  const readFrame = `(${shiftFrame})(${selector})`;
  for (const target of [2_000, 9_500, 17_000, 27_000]) {
    await waitFor(`performance.now() - ${observed}.startedAt >= ${target}`, kind + ' 장면 시각', shiftDuration + 5_000);
    const frame = await waitFor(readFrame, kind + ' 그림 렌더링');
    assert.equal(await browser.eval(`${observed}.completedAt`), null, kind + ' 장면 중 조기 영수증');
    assert.deepEqual(frame.buttons, [], kind + ' 연출 중 별도 이동 조작 없음');
    assert.ok(frame.foreground && frame.focused, kind + ' 다른 창에 가리지 않고 연출에 초점 유지');
    assert.equal(frame.clockVisible, true, kind + ' 장면 시계가 화면 안에 보임');
    assert.ok(frame.painted > 0, kind + ' 동작 캔버스가 실제로 그려짐');
    assert.match(frame.art, art);
    const expectedElapsed = Math.floor(frame.elapsed * minutes / shiftDuration);
    const clockTolerance = Math.max(1, Math.ceil(300 * minutes / shiftDuration));
    const start = from + Math.max(0, expectedElapsed - clockTolerance);
    const end = from + Math.min(minutes - 1, expectedElapsed + clockTolerance);
    assert.ok(frame.clock >= hhmm(start) && frame.clock <= hhmm(end), JSON.stringify(frame));
    frames.push(frame);

    if (target === 2_000) {
      await capture('start');
      await escape(browser);
      assert.equal(await browser.eval(activeScene), true, kind + ' Escape 뒤에도 장면 계속');
      await waitFor('history.state?.inGame', kind + ' 뒤로 가기 시 활동 화면 단계');
      await browser.eval(`(() => {
        window.addEventListener('popstate', () => { ${observed}.wentBack = true; }, { once: true });
        history.back();
      })()`);
      await waitFor(`${observed}.wentBack`, kind + ' 브라우저 뒤로 가기', 3_000);
      assert.equal(await browser.eval(activeScene), true, kind + ' 브라우저 뒤로 가기 후에도 장면 계속');
    }
    if (target === 17_000) await capture('middle');
    if (target === 27_000) await capture('near-end');
    await audio.count(incomeCue, mark, 0, kind + ' 장면 중 입금음 없음');
    if (completionCue) await audio.count(completionCue, mark, 0, kind + ' 장면 중 마감음 없음');
  }
  assert.notEqual(frames[0].frame, frames[1].frame, kind + ' 첫 구간에 장면이 움직임');
  assert.notEqual(frames[2].frame, frames[3].frame, kind + ' 15초 이후에도 장면이 움직임');

  await waitFor(`${observed}.completedAt !== null`, kind + ' 30초 뒤 영수증', 9_000);
  const timing = await browser.eval(observed);
  const elapsed = timing.completedAt - timing.startedAt;
  assert.equal(timing.mounts, 1, kind + ' 장면이 한 번만 열림');
  assert.deepEqual(timing.overlappingDialogs, [], kind + ' 연출 중에 다른 팝업 없음');
  assert.ok(elapsed >= shiftDuration - 100 && elapsed <= shiftDuration + 2_500, kind + ' 실제 연출 시간 ' + elapsed);
  assert.equal(await browser.eval(activeScene), false, kind + ' 정산을 여는 동시에 연출을 마침');
  await verifyCompletionAudio(audio, mark, completionCue, timing);
  await browser.eval('window.shiftObservation.disconnect()');
  return { ...timing, elapsed, frames };
}

export async function verifyReducedShift({ browser, waitFor, kind, audio, mark, completionCue }) {
  await waitFor(`${observed}.completedAt !== null`, kind + ' 움직임 줄이기 영수증', 4_000);
  const timing = await browser.eval(observed);
  assert.equal(timing.mounts, 0, kind + ' 움직임 줄이기에서 중간 장면 생략');
  assert.ok(timing.confirmedAt !== null && timing.completedAt - timing.confirmedAt < 4_000,
    kind + ' 움직임 줄이기에서 바로 정산');
  if (audio) await verifyCompletionAudio(audio, mark, completionCue, timing);
  await browser.eval('window.shiftObservation.disconnect()');
  return timing;
}

async function verifyCompletionAudio(audio, mark, completionCue, timing) {
  for (const cue of [incomeCue, completionCue].filter(Boolean)) {
    const notes = await audio.hear(cue, mark, '정산 완료 효과음 실제 재생');
    assert.equal(notes.length, 1, '정산 완료 효과음 한 번');
    // Web Audio can start in the same rendering turn just before the observer sees the receipt.
    assert.ok(notes[0].at >= timing.completedAt - 50, '정산보다 이른 효과음 ' + JSON.stringify(notes[0]));
  }
}
