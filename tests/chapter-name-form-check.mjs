// node tests/chapter-name-form-check.mjs http://127.0.0.1:5180/ [Chrome 포트]
import assert from 'node:assert/strict';
import { launch, sleep } from './lib/chrome.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:5180/';
const width = 320;
const height = 568;
const chrome = await launch({ width, height, port: Number(process.argv[3] ?? 9397) });

function measureNameForm() {
  const input = document.querySelector('#player-name');
  const form = input.form;
  const buttons = [...form.querySelectorAll('.lobby-form-buttons button')];
  const bounds = element => {
    const { left, right } = element.getBoundingClientRect();
    return { left, right };
  };
  return {
    form: bounds(form),
    clientWidth: form.clientWidth,
    scrollWidth: form.scrollWidth,
    input: bounds(input),
    buttons: buttons.map(bounds),
  };
}

async function assertNameForm(label) {
  const { form, clientWidth, scrollWidth, input, buttons } =
    await chrome.eval(`(${measureNameForm})()`);
  assert.equal(buttons.length, 2, label);
  assert.equal(scrollWidth, clientWidth, `${label}: 이름 입력 패널의 가로 넘침`);
  for (const { left, right } of [input, ...buttons]) {
    assert.ok(form.left <= left && left < right && right <= form.right, `${label}: 패널 안의 입력칸과 버튼`);
  }
  assert.ok(Math.abs(buttons[1].right - input.right) < 0.5, `${label}: 시작하기와 이름 입력칸의 오른쪽 정렬`);
  console.log(`통과: 320×568 ${label}`);
}

try {
  await chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await chrome.goto(url, 100);
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline && !await chrome.eval('!!document.querySelector(".lobby-start")')) {
    await sleep(100);
  }
  assert.ok(await chrome.clickExact('게임 시작'), '새 게임 로비');
  assert.ok(await chrome.eval('!!document.querySelector("#player-name")'), '이름 입력 화면');
  assert.equal(await chrome.eval('document.documentElement.clientWidth'), width);
  await chrome.eval('document.fonts.ready.then(() => true)');

  await assertNameForm('기본 글꼴');
  await chrome.eval(`(() => {
    const input = document.querySelector('#player-name');
    input.style.fontFamily = 'monospace';
    input.style.fontSize = '28px';
    // 시스템 글꼴이 작아도 입력칸의 기본 너비가 패널보다 커지게 한다.
    input.size = 30;
  })()`);
  await assertNameForm('이름 입력칸의 기본 너비 확대');
} finally {
  chrome.close();
}
