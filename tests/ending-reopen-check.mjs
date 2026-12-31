// 2.0 로컬 미리보기를 띄운 뒤 실행한다. 67세 엔딩을 「완료」 전에 닫았다가 로비의 「이어하기」로 다시 여는 흐름을 확인한다.
// node tests/ending-reopen-check.mjs http://127.0.0.1:5180/ [캡처 폴더]
// 390·320 폭에서 엔딩 마지막 장면·일대기·주식 성적마다 새로고침하고, 390은 카드 공유와 「완료」, 320은 「새로 시작」의 취소와 확정을 본다.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/chrome.mjs';
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:5180/');
const shots = process.argv[3] ?? null;
if (shots) mkdirSync(shots, { recursive: true });
const menu = '.hud button[aria-label="메뉴"]';
const wrench = '.hud button[aria-label="테스트 도구"]';
const dialog = '[role=dialog][aria-label="테스트 도구"]';
const ageJump = `${dialog} .tgrid:last-child > button:last-child`;
const interlude = '.chapter-interlude';
const arrival = `${interlude}-morning`;
const summary = `${arrival} .chapter-arrival`;
const scene = '.life-ending-scene[data-ready="true"]';
const card = '.life-ending-action';
const cardButton = `${card} button`;
const restartDialog = '[role=dialog][aria-labelledby^="lobby-restart"]';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const chrome = await launch({ width: 390, height: 844 });

// 공유 창은 브라우저 밖이라 가짜로 받아 둔다(tests/ending-share-card-check.mjs와 같은 방식).
const stub = `(() => {
  const c = window.__card = { open: 0, shares: [] };
  const media = window.matchMedia.bind(window);
  window.matchMedia = q => q.includes('pointer: coarse')
    ? { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } }
    : media(q);
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => !!data?.files?.length });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async data => {
    c.shares.push(data);
    c.open += 1;
    try { await new Promise(done => setTimeout(done, 200)); } finally { c.open -= 1; }
  } });
})()`;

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

async function enterName(name) {
  await tap('#player-name');
  await chrome.send('Input.insertText', { text: name });
  await tap('.lobby-name button[type=submit]');
  await tap('.opening .skip');
  await tap('.character-setup-start');
  await waitFor(exists(menu));
}

async function jumpToDeadline(label) {
  await tap(wrench);
  await waitFor(exists(`${dialog} select[aria-label="사건"]`));
  const date = await waitFor(`${select(ageJump)}?.textContent.trim()`);
  assert.ok(date.startsWith(`${label} · `), date);
  await tap(ageJump);
  await waitFor(`!${select(dialog)} && (${exists(interlude)} || ${exists('.life-ending-scene')})`);
}

async function toEnding() {
  for (const age of [35, 45, 55, 67]) {
    await jumpToDeadline('나이 전환점으로');
    await tap(`${interlude} button`, '일시정지');
    const firstShot = await waitFor(`${select(`${interlude}-copy p`)}?.textContent`);
    await tap(`${interlude} button`, '다음 ›');
    const cutText = `${select(`${interlude}-copy p`)}?.textContent`;
    await waitFor(`${cutText} && ${cutText} !== ${JSON.stringify(firstShot)}`);
    await tap(`${interlude} button`, '다음 ›');
    await waitFor(`${select(`${arrival} .hud`)}?.textContent.includes('${age}세')`);
    await tap(`${arrival} button`, '다음 ›');
    assert.equal(await waitFor(`${select(`${summary} h1`)}?.textContent`), `${age}세의 아침`);
    await tap(`${summary} button`, '닫기');
    await waitFor(exists(wrench));
  }
  await jumpToDeadline('엔딩 전환점으로');
  await waitFor(exists(scene));
}

const lobby = () => chrome.eval(`(() => ({
  start: ${exists('.lobby-start')},
  continue: ${exists('.lobby-continue')},
  restart: ${exists('.lobby-restart')},
  name: ${select('.lobby-save strong')}?.textContent.trim() ?? null,
}))()`);
const reload = async () => {
  await chrome.send('Page.reload', { ignoreCache: true });
  await waitFor(`${exists('.lobby-start')} || ${exists('.lobby-continue')}`);
  await sleep(150);
  return lobby();
};
const shot = name => shots ? chrome.shot(join(shots, name)) : null;
const toStory = async () => {
  await tap('.life-ending button', '일대기 보기');
  assert.equal(await waitFor(`${select('.life-ending h1')}?.textContent`), '나의 일대기');
};
const toResult = async () => {
  await tap('.life-ending-nav button', '주식 성적 보기');
  await waitFor(`window.__card.open === 0 && ${select(card)}?.dataset.endingCard !== 'busy' && ${select(cardButton)}?.textContent.trim() === '카드 공유'`);
};
// 엔딩 각 단계에서 새로고침하면 로비에 같은 사람의 「이어하기」가 남고, 누르면 엔딩 첫 장면부터 다시 열린다.
async function reloadEachStage(cell, name) {
  const steps = [['scene', async () => {}], ['story', toStory], ['result', async () => { await toStory(); await toResult(); }]];
  for (const [stage, go] of steps) {
    await go();
    const seen = await reload();
    assert.deepEqual(seen, { start: false, continue: true, restart: true, name }, `${cell} ${stage} 새로고침`);
    await shot(`reopen-${cell}-${stage}-lobby.png`);
    await tap('.lobby-continue');
    await waitFor(exists(scene));
  }
}

const outside = [];
try {
  await chrome.send('Network.enable');
  chrome.on('Network.requestWillBeSent', ({ request }) => {
    const { protocol, origin } = new URL(request.url);
    if (!['data:', 'blob:'].includes(protocol) && origin !== base.origin) outside.push(request.url);
  });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${Date.now()}` });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: stub });
  await chrome.goto(new URL('test', base).href, 100);

  // 390: 다시 연 엔딩에서 카드를 공유하고 「완료」하면 그 판은 끝난다.
  await tap('.lobby-start');
  await enterName('다시보기');
  await toEnding();
  await reloadEachStage('390', '다시보기');
  await toStory();
  await toResult();
  await shot('reopen-390-result.png');
  await tap(cardButton, '카드 공유');
  await waitFor('window.__card.shares.length === 1');
  await waitFor(`window.__card.open === 0 && ${select(cardButton)}?.textContent.trim() === '카드 공유'`);
  const files = await chrome.eval('window.__card.shares[0].files.map(file => file.name)');
  assert.deepEqual(files, ['내 주식 인생.png']);
  await tap('.life-ending-nav button', '완료');
  await waitFor(exists('.lobby-start'));
  assert.deepEqual(await lobby(), { start: true, continue: false, restart: false, name: null }, '완료 뒤 로비');
  assert.deepEqual(await reload(), { start: true, continue: false, restart: false, name: null }, '완료 뒤 새로고침');
  await shot('reopen-390-done-lobby.png');

  // 320: 「새로 시작」을 취소하면 엔딩이 남고, 확정하면 새 판이 시작돼 엔딩이 되살아나지 않는다.
  await chrome.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: false });
  await chrome.eval(`window.dispatchEvent(new Event('resize'))`);
  await sleep(300);
  await tap('.lobby-start');
  await enterName('둘째판');
  await toEnding();
  await reloadEachStage('320', '둘째판');
  await reload();
  await tap('.lobby-restart');
  await waitFor(exists(restartDialog));
  await waitFor(`document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).every(animation => animation.playState === 'finished')`);
  await shot('reopen-320-restart-confirm.png');
  await tap(`${restartDialog} button`, '취소');
  await waitFor(`!${select(restartDialog)}`);
  assert.deepEqual(await lobby(), { start: false, continue: true, restart: true, name: '둘째판' }, '새로 시작 취소');
  await tap('.lobby-restart');
  await tap(`${restartDialog} button`, '새로 시작');
  await enterName('셋째판');
  assert.equal(await chrome.eval(exists('.life-ending')), false, '새 판은 엔딩이 아니다');
  assert.deepEqual(await reload(), { start: false, continue: true, restart: true, name: '셋째판' }, '새 판 새로고침');
  await shot('reopen-320-new-life-lobby.png');
  await tap('.lobby-continue');
  await waitFor(exists(menu));
  assert.equal(await chrome.eval(exists('.life-ending')), false, '이어하기는 새 판을 연다');

  assert.deepEqual(outside, [], '외부 요청이 없다');
  const errors = chrome.logs.filter(line => line.startsWith('EXCEPTION'));
  assert.deepEqual(errors, []);
  console.log('엔딩 다시 열기 확인 통과: 390·320 장면·일대기·성적 새로고침, 카드 공유, 완료, 새로 시작 취소·확정');
} finally {
  await chrome.close();
}
