import assert from 'node:assert/strict';
import { checkActionHeights } from './ui-layout.mjs';

const incomeCue = { kind: 'effect', rate: 1047 };
const startControl = '.evening-life-start';
const msPerMinute = 125;

export function shiftScene(kind) {
  return `.shift-scene[data-side-job="${kind}"]`;
}

export const shiftClockOut = kind => shiftScene(kind) + ' .shift-scene__clock-out';

// The game calendar uses Date.now() while new shifts use foreground performance.now().
// Hold only the latter for exact wage boundaries, leaving RAF, Web Audio and CSS running.
export async function holdShiftClock(browser) {
  await browser.eval(`(() => {
    if (!window.shiftTestClock) {
      const nativeNow = performance.now.bind(performance);
      let origin;
      let heldAt;
      let resumedAt;
      performance.now = () => heldAt + (resumedAt === undefined ? 0 : nativeNow() - resumedAt);
      window.shiftTestClock = {
        hold() {
          origin = nativeNow();
          heldAt = origin;
          resumedAt = undefined;
        },
        set(elapsed) {
          heldAt = origin + elapsed;
          resumedAt = undefined;
        },
        run() { resumedAt = nativeNow(); },
        reset() { origin = heldAt = resumedAt = nativeNow(); },
      };
    }
    window.shiftTestClock.hold();
  })()`);
}

export const setShiftElapsed = (browser, elapsed) => browser.eval(`window.shiftTestClock.set(${elapsed})`);
export const runShiftClock = browser => browser.eval('window.shiftTestClock.run()');
export const resetShiftClock = browser => browser.eval('window.shiftTestClock?.reset()');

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
  const isInViewport = bounds => bounds.width > 0 && bounds.height > 0 && bounds.left >= -1 &&
    bounds.top >= -1 && bounds.right <= innerWidth + 1 && bounds.bottom <= innerHeight + 1;
  const elapsedLabel = layer.querySelector('.shift-scene__elapsed');
  const labelBox = elapsedLabel?.getBoundingClientRect();
  const labelStyle = elapsedLabel && getComputedStyle(elapsedLabel);
  const stageBox = layer.getBoundingClientRect();
  const actions = layer.querySelector('.shift-scene__actions');
  const clockOut = actions?.querySelector('.shift-scene__clock-out');
  const buttonBox = clockOut?.getBoundingClientRect();
  return {
    elapsed: performance.now() - window.shiftObservation.state.startedAt,
    clock: clock.innerText,
    art: new URL(image.currentSrc).pathname,
    frame: (hash >>> 0).toString(16),
    painted,
    buttons: [...layer.querySelectorAll('button, [role=button], a[href]')].map(control => control.innerText),
    label: elapsedLabel?.innerText,
    labelName: elapsedLabel?.getAttribute('aria-label'),
    labelRole: elapsedLabel?.getAttribute('role'),
    elapsedMs: Number(elapsedLabel?.dataset.elapsedMs),
    actions: actions?.innerText.trim().split(/\n+/),
    labelCount: document.querySelectorAll('.shift-scene__elapsed').length,
    labelOutsideActions: elapsedLabel && !actions?.contains(elapsedLabel),
    labelCenter: labelBox && {
      x: (labelBox.x + labelBox.width / 2 - stageBox.x) / stageBox.width,
      y: (labelBox.y + labelBox.height / 2 - stageBox.y) / stageBox.height,
    },
    labelBox: labelBox?.toJSON(),
    labelStyle: labelStyle && {
      color: labelStyle.color,
      fontSize: labelStyle.fontSize,
      backgroundColor: labelStyle.backgroundColor,
      backgroundImage: labelStyle.backgroundImage,
      borderWidth: labelStyle.borderWidth,
      padding: labelStyle.padding,
      pointerEvents: labelStyle.pointerEvents,
      fontVariantNumeric: labelStyle.fontVariantNumeric,
    },
    labelPassesClicks: labelBox && !elapsedLabel.contains(document.elementFromPoint(
      labelBox.x + labelBox.width / 2, labelBox.y + labelBox.height / 2,
    )),
    buttonBox: buttonBox?.toJSON(),
    focused: layer.contains(document.activeElement),
    foreground: layer.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)),
    clockVisible: isInViewport(clock.getBoundingClientRect()),
    labelVisible: elapsedLabel && isInViewport(elapsedLabel.getBoundingClientRect()),
    buttonAccessible: buttonBox && isInViewport(buttonBox) && Math.min(buttonBox.width, buttonBox.height) >= 44 - 0.001 &&
      clockOut.contains(document.elementFromPoint(buttonBox.x + buttonBox.width / 2, buttonBox.y + buttonBox.height / 2)),
  };
}

async function escape(browser) {
  const params = { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 };
  await browser.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...params });
  await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
}

const observed = 'window.shiftObservation.state';
const clockMinute = text => text.split(':').reduce((hours, minutes) => hours * 60 + Number(minutes), 0);
export const shiftElapsedText = minutes => `${Math.floor(minutes / 60)}시간 경과`;

export async function waitForShiftFrame({ browser, waitFor, kind, from, minutes, art }) {
  const readFrame = `(${shiftFrame})(${JSON.stringify(shiftScene(kind))})`;
  const frame = await waitFor(`(() => {
    const frame = ${readFrame};
    return frame?.painted > 0 && ${minutes === undefined ? 'frame' : `(frame.elapsedMs === ${minutes * msPerMinute} && frame)`};
  })()`, kind + ' 그림과 근무 시계');
  assert.equal(await browser.eval(`${observed}.completedAt`), null, kind + ' 근무 중 조기 정산');
  assert.deepEqual(frame.buttons, ['퇴근하기']);
  assert.deepEqual(frame.actions, ['퇴근하기'], kind + ' 하단에는 퇴근하기만 표시');
  assert.equal(frame.labelCount, 1, kind + ' 경과 시간은 한 번만 표시');
  assert.equal(frame.labelRole, 'timer', kind + ' 경과 시간에 타이머 역할 부여');
  assert.equal(frame.labelName, frame.label, kind + ' 경과 시간의 접근성 이름과 표시가 일치');
  assert.ok(frame.labelOutsideActions, kind + ' 경과 시간은 하단 동작 영역 밖에 표시');
  assert.ok(Math.abs(frame.labelCenter.x - 0.5) <= 0.01 && Math.abs(frame.labelCenter.y - 0.44) <= 0.02,
    kind + ' 경과 시간을 장면 중앙보다 위에 표시 ' + JSON.stringify(frame.labelCenter));
  const { backgroundColor, backgroundImage, borderWidth, padding, pointerEvents } = frame.labelStyle;
  assert.equal(backgroundColor, 'rgba(0, 0, 0, 0)', kind + ' 경과 시간 배경 투명');
  assert.equal(backgroundImage, 'none', kind + ' 경과 시간 배경 이미지 없음');
  assert.equal(borderWidth, '0px', kind + ' 경과 시간 테두리 없음');
  assert.equal(padding, '0px', kind + ' 경과 시간 내부 여백 없음');
  assert.equal(pointerEvents, 'none', kind + ' 경과 시간은 터치 대상에서 제외');
  assert.ok(frame.labelPassesClicks, kind + ' 경과 시간이 중앙 클릭을 가로채지 않음');
  assert.ok(frame.foreground && frame.focused, kind + ' 다른 창에 가리지 않고 장면에 초점 유지');
  assert.ok(frame.clockVisible && frame.labelVisible && frame.buttonAccessible, kind + ' 시계·경과 시간·퇴근하기가 화면 안에 표시');
  if (art) assert.match(frame.art, art);
  // 퇴근하기는 근무 장면 위에 홀로 놓인 버튼이라 장면 버튼 높이 56을 쓴다.
  await checkActionHeights(browser, kind + ' 퇴근하기', shiftClockOut(kind));
  const elapsedMinutes = clockMinute(frame.clock) - from;
  assert.equal(frame.elapsedMs, elapsedMinutes * msPerMinute, kind + ' 상단 시계와 근무 경과 분이 일치');
  assert.equal(frame.label, shiftElapsedText(elapsedMinutes), kind + ' 중앙에 근무로 채운 시간 표시');
  return frame;
}

export async function verifyShiftProgress(options, { reduced = false, checkBack = false } = {}) {
  const { browser, waitFor, kind } = options;
  const first = await waitForShiftFrame(options);
  // Sample a naturally running monotonic clock before making any jumps to the wage boundaries.
  await waitFor(`performance.now() - ${observed}.startedAt >= ${first.elapsed + 1_500}`, kind + ' 시간이 흐르는 근무');
  const next = await waitForShiftFrame(options);
  const shown = clockMinute(next.clock) - clockMinute(first.clock);
  const expected = (next.elapsed - first.elapsed) / msPerMinute;
  assert.ok(Math.abs(shown - expected) <= 2, kind + ' 실제 1초에 게임 8분 ' + JSON.stringify({ first, next }));
  if (reduced) assert.equal(first.frame, next.frame, kind + ' 움직임 줄이기에서 근무 그림 고정');
  else assert.notEqual(first.frame, next.frame, kind + ' 근무 중 그림이 움직임');
  if (checkBack) {
    const activeScene = `Boolean(document.querySelector(${JSON.stringify(shiftScene(kind))}))`;
    await escape(browser);
    assert.equal(await browser.eval(activeScene), true, kind + ' Escape 뒤에도 근무 계속');
    await waitFor('history.state?.inGame', kind + ' 근무 화면의 뒤로 가기 단계');
    await browser.eval(`(() => {
      window.addEventListener('popstate', () => { ${observed}.wentBack = true; }, { once: true });
      history.back();
    })()`);
    await waitFor(`${observed}.wentBack`, kind + ' 브라우저 뒤로 가기', 3_000);
    assert.equal(await browser.eval(activeScene), true, kind + ' 브라우저 뒤로 가기 후에도 근무 계속');
  }
  return [first, next];
}

export async function verifyShiftCompletion({
  browser, waitFor, kind, audio, mark, completionCue, income = true, timeout = 4_000,
}) {
  await waitFor(`${observed}.completedAt !== null`, kind + ' 퇴근 뒤 완료', timeout);
  const timing = await browser.eval(observed);
  assert.equal(timing.mounts, 1, kind + ' 장면이 한 번만 열림');
  assert.deepEqual(timing.overlappingDialogs, [], kind + ' 근무 중 다른 모달 없음');
  assert.equal(await browser.eval(`Boolean(document.querySelector(${JSON.stringify(shiftScene(kind))}))`), false,
    kind + ' 정산이 열릴 때 근무 화면 닫힘');
  if (audio) {
    await verifyCompletionAudio(audio, mark, completionCue, timing, income);
    if (!income) await audio.count(incomeCue, mark, 0, kind + ' 0원인 정산의 입금음 없음');
  }
  await browser.eval('window.shiftObservation.disconnect()');
  return { ...timing, elapsed: timing.completedAt - timing.startedAt };
}

async function verifyCompletionAudio(audio, mark, completionCue, timing, income) {
  for (const cue of [income && incomeCue, completionCue].filter(Boolean)) {
    const notes = await audio.hear(cue, mark, '정산 완료 효과음 실제 재생');
    assert.equal(notes.length, 1, '정산 완료 효과음 한 번');
    // Web Audio can start in the same rendering turn just before the observer sees the receipt.
    assert.ok(notes[0].at >= timing.completedAt - 50, '정산보다 이른 효과음 ' + JSON.stringify(notes[0]));
  }
}
