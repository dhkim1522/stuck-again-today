// 두 2.0 빌드를 로컬 미리보기로 띄운 뒤 실행한다.
// node tests/chapter-local-tools-check.mjs http://127.0.0.1:5180/ [Chrome 포트] [캡처 폴더]
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { launch, sleep } from './lib/chrome.mjs';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:5180/');
const shots = process.argv[4];
const menu = '.hud button[aria-label="메뉴"]';
const wrench = '.hud button[aria-label="테스트 도구"]';
const dialog = '[role=dialog][aria-label="테스트 도구"]';
const menuDialog = '[role=dialog][aria-label="메뉴"]';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const chrome = await launch({ width: 390, height: 844, port: Number(process.argv[3] ?? 9396) });

async function waitFor(expression) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await chrome.eval(expression);
    if (result) return result;
    await sleep(60);
  }
  throw new Error(`${expression}\n${(await chrome.text()).slice(0, 350)}`);
}

async function clickAt(x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

async function tap(selector, label) {
  const { x, y } = await waitFor(`(() => {
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el =>
      el.getClientRects().length && !el.disabled &&
      (${label === undefined ? 'true' : `el.textContent.trim() === ${JSON.stringify(label)}`}));
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest' });
    const r = element.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`);
  await clickAt(x, y);
}

async function key(key, modifiers = 0) {
  for (const type of ['keyDown', 'keyUp']) {
    await chrome.send('Input.dispatchKeyEvent', { type, key, code: key, modifiers, windowsVirtualKeyCode: key === 'Tab' ? 9 : 27 });
  }
}

async function start(name) {
  await tap('.lobby-start');
  await tap('#player-name');
  await chrome.send('Input.insertText', { text: name });
  await tap('.lobby-name button[type=submit]');
  await tap('.opening .skip');
  await tap('.character-setup-start');
  await waitFor(exists(menu));
}

async function checkMenu() {
  await waitFor(exists(menuDialog));
  assert.deepEqual(await chrome.eval(`[...${select(menuDialog)}.querySelectorAll('.chapter-more-tabs > [role=tab]')].map(el => el.textContent.trim())`),
    ['내 정보', '자산', '일정', '설정']);
}

const ready = () => waitFor(exists(`${dialog} select[aria-label="사건"]`));
const openTools = async () => { await tap(wrench); await ready(); };
const closeTools = async () => {
  await waitFor(`!${select(dialog)} && document.activeElement === ${select(wrench)}`);
  assert.equal(await chrome.eval(`${select(wrench)}.getAttribute('aria-expanded')`), 'false');
};

try {
  await chrome.goto(new URL('test', base).href, 100);
  assert.equal(await chrome.eval('location.pathname'), '/test/');
  assert.equal(await chrome.eval(exists(wrench)), false);
  await start('도구검수');
  const hud = await chrome.eval(`[${select(menu)}, ${select(wrench)}].map(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height, icon: el.querySelector('svg').getBoundingClientRect().width };
  })`);
  assert.equal(hud[0].x, hud[1].x);
  assert.equal(hud[1].y - hud[0].y - hud[0].height, 8);
  assert.deepEqual(hud.map(({ width, height, icon }) => [width, height, icon]), [[56, 56, 24], [56, 56, 24]]);
  if (shots) {
    await sleep(650);
    await chrome.shot(join(shots, 'local-hud.png'));
  }

  await tap(menu);
  await checkMenu();
  await openTools();
  assert.equal(await chrome.eval(exists(menuDialog)), false);
  assert.equal(await chrome.eval(`${select(wrench)}.getAttribute('aria-expanded')`), 'true');
  assert.equal(await chrome.eval('document.activeElement.getAttribute("aria-label")'), '테스트 도구 닫기');
  await key('Tab', 8);
  assert.equal(await chrome.eval('document.activeElement.textContent.trim()'), '다음 날 아침');
  await key('Tab');
  assert.equal(await chrome.eval('document.activeElement.getAttribute("aria-label")'), '테스트 도구 닫기');
  await sleep(300);
  if (shots) await chrome.shot(join(shots, 'local-tools.png'));
  await key('Escape');
  await closeTools();
  await openTools();
  await tap(`${dialog} button[aria-label="테스트 도구 닫기"]`);
  await closeTools();
  await openTools();
  await clickAt(4, 400);
  await closeTools();
  await openTools();
  await waitFor('history.state?.inGame');
  await chrome.eval('history.back()');
  await closeTools();
  await openTools();
  await tap(menu);
  await checkMenu();
  assert.equal(await chrome.eval(exists(dialog)), false);
  await openTools();
  await tap(wrench);
  await closeTools();

  await openTools();
  const time = () => chrome.eval(`${select(`${dialog} .tnow`)}.textContent.match(/(\\d+):(\\d+)/).slice(1).reduce((h, m) => h * 60 + +m, 0)`);
  const before = await time();
  await tap(`${dialog} button`, '+10분');
  assert.equal(await time(), before + 10);
  await tap(`${dialog} button[aria-label="10배속"]`);
  assert.equal(await chrome.eval(`${select(`${dialog} button[aria-label="10배속"]`)}.getAttribute('aria-pressed')`), 'true');
  await tap(`${dialog} button`, 'x1로 돌아가기');
  await tap(`${dialog} button`, '속보 미리 보기');
  await waitFor(exists('.event-layer.brk .news-article'));
  assert.equal(await chrome.eval(exists(dialog)), false);
  await key('Escape');
  await waitFor(`!${select('.event-layer.brk')}`);
  await openTools();
  await tap(`${dialog} button`, '생활 카드 미리 보기');
  await waitFor(exists('.event-layer.life .card-modal'));
  assert.equal(await chrome.eval(exists(dialog)), false);

  await chrome.goto(base.href, 100);
  await waitFor(exists('.lobby-start'));
  assert.equal(await chrome.eval(exists('.lobby-continue')), false);
  await start('일반검수');
  assert.equal(await chrome.eval(exists(wrench)), false);
  if (shots) {
    await sleep(650);
    await chrome.shot(join(shots, 'ordinary-hud.png'));
  }
  await tap(menu);
  await checkMenu();
  await key('Escape');
  await waitFor(`!${select(menuDialog)} && document.activeElement === ${select(menu)}`);

  await chrome.goto(new URL('test/', base).href, 100);
  assert.equal(await waitFor(`${select('.lobby-save strong')}?.textContent`), '도구검수');
  assert.deepEqual(chrome.logs.filter(line => line.startsWith('EXCEPTION:')), []);
  console.log('2.0 로컬 테스트 도구, 메뉴·초점·닫기, 시간·미리보기와 일반판·저장 분리 통과');
} finally {
  chrome.close();
}
