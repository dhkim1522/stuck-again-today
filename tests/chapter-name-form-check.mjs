// node tests/chapter-name-form-check.mjs http://127.0.0.1:5180/ [Chrome 포트]
import assert from 'node:assert/strict';
import { launch, sleep } from './lib/chrome.mjs';
import { checkNameForm } from './lib/name-form-layout.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:5180/';
const chrome = await launch({ width: 320, height: 568, port: Number(process.argv[3] ?? 9397) });

async function resize(width, height, mobile = true) {
  await chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await chrome.eval('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
}

async function visualViewport(height, offsetTop = 0, event = 'resize') {
  await chrome.eval(`(() => {
    const viewport = window.visualViewport;
    const height = ${JSON.stringify(height)};
    if (height === null) {
      delete viewport.height;
      delete viewport.offsetTop;
    } else {
      Object.defineProperties(viewport, {
        height: { value: height, configurable: true },
        offsetTop: { value: ${offsetTop}, configurable: true },
      });
    }
    viewport.dispatchEvent(new Event(${JSON.stringify(event)}));
  })()`);
}

function measure() {
  const stage = document.querySelector('#stage');
  const lobby = document.querySelector('.lobby');
  const input = document.querySelector('#player-name');
  const form = input.form;
  const { height, offsetTop } = window.visualViewport;
  const bounds = element => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left, top: top - offsetTop, width, height };
  };
  return {
    stage: bounds(stage),
    background: bounds(lobby),
    title: bounds(lobby.querySelector('.lobby-title')),
    form: bounds(form),
    controls: [input, ...form.querySelectorAll('button')].map(bounds),
    backgroundSize: getComputedStyle(lobby).backgroundSize,
    backgroundPosition: getComputedStyle(lobby).backgroundPosition,
    keyboard: stage.hasAttribute('data-name-keyboard'),
    availableHeight: height,
    fontPixels: parseFloat(getComputedStyle(input).fontSize) * bounds(stage).width / stage.offsetWidth,
    scrolls: form.scrollHeight > form.clientHeight,
  };
}

const geometry = () => chrome.eval(`(${measure})()`);
const focusName = () => chrome.eval('document.querySelector("#player-name").focus({ preventScroll: true })');
const formExists = () => chrome.eval('!!document.querySelector("#player-name")');

function staysInPlace(actual, before, label) {
  for (const key of ['stage', 'background', 'title']) {
    assert.deepEqual(actual[key], before[key], `${label}: ${key} 화면상 크기와 위치`);
  }
  assert.equal(actual.backgroundSize, before.backgroundSize);
  assert.equal(actual.backgroundPosition, before.backgroundPosition);
}

function checkKeyboard(actual, before, label) {
  staysInPlace(actual, before, label);
  assert.ok(actual.keyboard, `${label}: 이름 입력 키보드 열림 인식`);
  assert.equal(actual.form.width, before.form.width, `${label}: 입력 패널 너비 유지`);
  assert.ok(actual.form.top < before.form.top, `${label}: 입력 패널 이동`);
  for (const control of actual.controls) {
    assert.ok(control.top >= 0 && control.top + control.height <= actual.availableHeight, `${label}: 입력칸과 버튼 노출`);
    assert.ok(control.height >= 43.9, `${label}: 실제 터치 높이`);
  }
  assert.ok(actual.fontPixels >= 15.99, `${label}: 실제 입력 글자 크기`);
}

async function tapButton(label) {
  const point = await chrome.eval(`(() => {
    const button = [...document.querySelectorAll('.lobby-form-buttons button')]
      .find(element => element.textContent.trim() === ${JSON.stringify(label)});
    const { x, y, width, height } = button.getBoundingClientRect();
    const center = { x: x + width / 2, y: y + height / 2 };
    return button.contains(document.elementFromPoint(center.x, center.y)) ? center : null;
  })()`);
  assert.ok(point, `${label}: 버튼 터치 가능`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

try {
  await resize(320, 568);
  await chrome.goto(url, 100);
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline && !await chrome.eval('!!document.querySelector(".lobby-start")')) {
    await sleep(100);
  }
  assert.ok(await chrome.clickExact('게임 시작'), '새 게임 로비');
  assert.ok(await formExists(), '이름 입력 화면');
  assert.equal(await chrome.eval('document.documentElement.clientWidth'), 320);
  await chrome.eval('document.fonts.ready.then(() => true)');

  for (const enlarge of [false, true]) {
    const label = enlarge ? '이름 입력칸의 기본 너비 확대' : '기본 글꼴';
    await checkNameForm(chrome, label, { enlarge });
    console.log(`통과: 320×568 ${label}`);
  }

  await focusName();
  await visualViewport(108);
  const compact = await geometry();
  assert.ok(compact.keyboard && compact.scrolls && compact.form.top >= 0, '세로가 부족하면 이름 패널 내부 스크롤');
  await chrome.eval('(() => { const form = document.querySelector("form.lobby-name"); form.scrollTop = form.scrollHeight; })()');
  await tapButton('뒤로');
  await visualViewport(null);
  assert.ok(!await formExists(), '작은 화면에서 키보드가 열린 상태로 뒤로');
  assert.equal(await chrome.eval('document.activeElement.classList.contains("lobby-start")'), true, '뒤로 뒤 시작 버튼에 초점 복귀');
  console.log('통과: 320×568 키보드에서 패널 스크롤과 뒤로');

  await resize(390, 844);
  assert.ok(await chrome.clickExact('게임 시작'));
  await visualViewport(800); // 주소창이 열린 상태에서도 키보드로 판단하지 않는다.
  const withToolbar = await geometry();
  assert.equal(withToolbar.stage.height, 800);
  assert.equal(withToolbar.keyboard, false);
  await visualViewport(null);
  const before = await geometry();
  await focusName();
  await resize(390, 352);
  checkKeyboard(await geometry(), before, '레이아웃과 시각 viewport 축소');
  await resize(390, 844);
  const dismissed = await geometry();
  staysInPlace(dismissed, before, '키보드 닫힘');
  assert.equal(dismissed.keyboard, false);
  assert.deepEqual(dismissed.form, before.form);

  await visualViewport(352);
  checkKeyboard(await geometry(), before, '시각 viewport만 축소');
  await visualViewport(352, 84, 'scroll');
  checkKeyboard(await geometry(), before, '시각 viewport 위쪽 오프셋');
  await visualViewport(null);
  assert.deepEqual((await geometry()).form, before.form);
  console.log('통과: 390×844 이름 입력, 두 종류 viewport 축소, 오프셋과 키보드 닫기');

  await resize(844, 390);
  const rotated = await geometry();
  await visualViewport(240);
  checkKeyboard(await geometry(), rotated, '가로 화면');
  await visualViewport(null);
  await resize(390, 844);
  staysInPlace(await geometry(), before, '세로로 복귀');
  await chrome.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.5 });
  assert.equal(await chrome.eval('window.visualViewport.scale'), 1.5, '브라우저 확대 허용');
  staysInPlace(await geometry(), before, '브라우저 확대에서 레이아웃 유지');
  await chrome.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  console.log('통과: 가로 화면에서 키보드, 세로 복귀, 브라우저 확대');

  await resize(1024, 900, false);
  const desktop = await geometry();
  await resize(1024, 700, false);
  const resizedDesktop = await geometry();
  assert.equal(resizedDesktop.keyboard, false, '데스크톱 창 높이 변경은 키보드가 아님');
  assert.ok(resizedDesktop.stage.width < desktop.stage.width, '데스크톱 창 크기에 맞춰 게임 화면 조정');
  await resize(390, 844);
  console.log('통과: 입력 초점이 있어도 데스크톱 창 크기에 맞춰 배치');

  await focusName();
  await visualViewport(352);
  await chrome.send('Input.insertText', { text: '테스트' });
  await tapButton('시작하기');
  await visualViewport(null);
  const openingDeadline = Date.now() + 10_000;
  while (Date.now() < openingDeadline && !await chrome.eval('!!document.querySelector(".opening")')) await sleep(100);
  assert.ok(await chrome.eval('!!document.querySelector(".opening")'), '키보드에서 제출 후 오프닝 진입');
  console.log('통과: 한글 이름을 입력하고 키보드 위 시작하기로 오프닝 진입');
} finally {
  chrome.close();
}
