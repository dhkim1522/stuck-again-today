// node tests/chapter-name-form-check.mjs http://127.0.0.1:5180/ [Chrome 포트]
import assert from 'node:assert/strict';
import { launch, sleep } from './lib/chrome.mjs';
import { checkNameForm } from './lib/name-form-layout.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:5180/';
const width = 320;
const height = 568;
const chrome = await launch({ width, height, port: Number(process.argv[3] ?? 9397) });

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

  for (const enlarge of [false, true]) {
    const label = enlarge ? '이름 입력칸의 기본 너비 확대' : '기본 글꼴';
    await checkNameForm(chrome, label, { enlarge });
    console.log(`통과: 320×568 ${label}`);
  }
} finally {
  chrome.close();
}
