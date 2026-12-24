import assert from 'node:assert/strict';
import { checkActionHeights } from './ui-layout.mjs';
import { readFile } from 'node:fs/promises';

const jobs = {
  designatedDrive: { icon: 'driver.svg', title: '대리운전 완료' },
  shopShift: { icon: 'shop.svg', title: '가게 마감 완료' },
};

export const sideJobReceipt = kind => `.side-job-completion[role="dialog"][data-side-job="${kind}"]`;

function formatClock(minute) {
  minute = Math.floor(minute) % 1440;
  return [Math.floor(minute / 60), minute % 60].map(value => String(value).padStart(2, '0')).join(':');
}

export async function checkSideJobIcon(browser, selector, kind) {
  const approved = await readFile(new URL(`../../src/assets/evening/${jobs[kind].icon}`, import.meta.url));
  const reference = 'data:image/svg+xml;base64,' + approved.toString('base64');
  const result = await browser.eval(`(${inspectIcon})(${JSON.stringify(selector)}, ${JSON.stringify(reference)})`);
  assert.ok(result, `아이콘이 없음 ${selector}`);
  assert.deepEqual(result.size, [32, 32], selector + ' 원본 도트 아이콘 크기');
  assert.equal(result.samePixels, true, selector + ' 승인한 SVG가 실제 디코딩되어 표시됨');
  assert.equal(result.rendering, 'pixelated', selector + ' 도트 이미지 보간');
  assert.ok(result.visible, selector + ' 화면에 보이는 아이콘');
  assert.ok(result.framed, selector + ' 아이콘 주위에 테두리 여백');
  const [red, green, blue] = result.background.match(/\d+/g).map(Number);
  assert.ok(blue > green && green > red && blue < 128, selector + ' 아이콘 상자의 남색 배경');
}

async function inspectIcon(selector, reference) {
  const frame = document.querySelector(selector);
  const image = frame?.querySelector('img');
  if (!image) return null;
  const approved = new Image();
  approved.src = reference;
  await Promise.all([image.decode(), approved.decode()]);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d');
  const pixels = item => {
    context.clearRect(0, 0, 32, 32);
    context.drawImage(item, 0, 0, 32, 32);
    return canvas.toDataURL();
  };
  const box = frame.getBoundingClientRect();
  const art = image.getBoundingClientRect();
  return {
    size: [image.naturalWidth, image.naturalHeight],
    samePixels: pixels(image) === pixels(approved),
    rendering: getComputedStyle(image).imageRendering,
    background: getComputedStyle(frame).backgroundColor,
    visible: art.width > 0 && art.height > 0 && art.left >= 0 && art.right <= innerWidth &&
      art.top >= 0 && art.bottom <= innerHeight,
    framed: art.left > box.left && art.top > box.top && art.right < box.right && art.bottom < box.bottom,
  };
}

export async function checkSideJobReceipt(browser, kind, { amount, minute }, minutes) {
  const selector = sideJobReceipt(kind);
  const { title } = jobs[kind];
  const duration = [Math.floor(minutes / 60), minutes % 60]
    .map((value, index) => value ? value + (index === 0 ? '시간' : '분') : '')
    .filter(Boolean).join(' ') || '0분';
  const receipt = await browser.eval(`(${inspectReceipt})(${JSON.stringify(selector)})`);
  assert.ok(receipt, '완료 창이 없음 ' + kind);
  assert.equal(receipt.modal, 'true', kind + ' 모달 속성');
  assert.equal(receipt.label, title, kind + ' 접근성 이름');
  assert.equal(receipt.title, title);
  assert.equal(receipt.pay, (amount > 0 ? '+' : '') + amount.toLocaleString('ko-KR') + '원');
  assert.equal(receipt.time, `${duration} · ${formatClock(minute)} 종료`);
  assert.deepEqual(receipt.controls, ['확인']);
  assert.ok(receipt.focus && receipt.hit && receipt.touchSize, kind + ' 확인에 초점과 44px 조작 영역');
  assert.ok(receipt.fits, kind + ' 화면과 완료 창의 내용이 모두 보임');
  assert.ok(receipt.oneLine, kind + ' 일한 시간과 종료 시각이 한 줄에 보임');
  await checkSideJobIcon(browser, selector + ' .side-job-icon', kind);
  await checkActionHeights(browser, kind + ' 정산 확인', selector + ' > button');
}

function inspectReceipt(selector) {
  const panel = document.querySelector(selector);
  if (!panel) return null;
  const title = panel.querySelector('h2');
  const pay = panel.querySelector('.side-job-completion-pay');
  const time = panel.querySelector('.side-job-completion-time');
  const controls = [...panel.querySelectorAll('button, [role="button"], a[href], input, select, textarea')];
  const [button] = controls;
  if (!title || !pay || !time || !button) return null;
  const box = panel.getBoundingClientRect();
  const touch = button.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(time);
  const lineParts = [...range.getClientRects()];
  const layout = [title, pay, time, button].map(element => element.getBoundingClientRect());
  return {
    modal: panel.getAttribute('aria-modal'),
    label: document.getElementById(panel.getAttribute('aria-labelledby'))?.textContent?.trim(),
    title: title.innerText.trim(),
    pay: pay.innerText.trim(),
    time: time.innerText.trim(),
    controls: controls.map(control => control.getAttribute('aria-label') ?? control.innerText.trim()),
    focus: document.activeElement === button,
    hit: button.contains(document.elementFromPoint(touch.x + touch.width / 2, touch.y + touch.height / 2)),
    touchSize: Math.min(touch.width, touch.height) >= 44 - 0.001,
    fits: box.left >= 0 && box.top >= 0 && box.bottom <= innerHeight && box.right <= innerWidth &&
      panel.scrollHeight <= panel.clientHeight + 1 && panel.scrollWidth <= panel.clientWidth + 1 &&
      [...layout, ...lineParts].every(part => part.left >= box.left && part.top >= box.top &&
        part.right <= box.right && part.bottom <= box.bottom),
    oneLine: lineParts.length > 0 && lineParts.every(part => Math.abs(part.top - lineParts[0].top) <= 1),
  };
}
