// 로컬 테스트판(npm run build:chapters:local → npm run preview:chapters:local)을 띄운 뒤 실행한다.
// node tests/age-unlock-check.mjs http://127.0.0.1:5180/ [캡처 폴더]
// 가짜 스토어(/test/?store=fake)로 29세 다음 아침 결산을 닫으면 전체 버전 창이 열리는지,
// 나중에 → 이어하기 → 구매 → 35세 시작이 한 번만 일어나는지, 창의 상태(불러오는 중·가격 실패·승인 대기·복원할 구매 없음·취소),
// 처리 중 나가기·시간 초과·승인 대기 유지·늦게 끝난 구매, 환불처럼 구매가 사라진 판과 새로 시작을 390·320 폭에서 확인한다.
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
const card = '.full-version-card';
const buy = `${card} .full-version-buy`;
const notice = `${card} .full-version-notice`;
const restartDialog = '[role=dialog][aria-labelledby^="lobby-restart"]';
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const settled = `document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).every(animation => animation.playState === 'finished')`;
const chrome = await launch({ width: 390, height: 844 });

async function waitFor(expression, ms = 10_000) {
  const deadline = Date.now() + ms;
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

// 플레이 중 HUD는 나이 대신 날짜를 보인다. 날짜로 같은 아침인지 맞춘다.
// 도착 HUD는 「2032.01.12」, 플레이 HUD는 「1월 12일」로 쓴다. 월·일만 뽑아 맞춘다.
const dayOf = text => {
  const dotted = /\d{4}\.(\d{1,2})\.(\d{1,2})/.exec(text);
  const korean = /(\d{1,2})월 (\d{1,2})일/.exec(text);
  const found = dotted ?? korean;
  return found ? `${Number(found[1])}-${Number(found[2])}` : null;
};
let arrivalHud = '';
// 29세에서 35세 아침 결산까지 가서 「닫기」를 누른다.
async function closeArrival35() {
  await tap(wrench);
  await waitFor(exists(`${dialog} select[aria-label="사건"]`));
  const date = await waitFor(`${select(ageJump)}?.textContent.trim()`);
  assert.ok(date.startsWith('나이 전환점으로 · '), date);
  await tap(ageJump);
  await waitFor(`!${select(dialog)} && ${exists(interlude)}`);
  await tap(`${interlude} button`, '일시정지');
  const firstShot = await waitFor(`${select(`${interlude}-copy p`)}?.textContent`);
  await tap(`${interlude} button`, '다음 ›');
  const cutText = `${select(`${interlude}-copy p`)}?.textContent`;
  await waitFor(`${cutText} && ${cutText} !== ${JSON.stringify(firstShot)}`);
  await tap(`${interlude} button`, '다음 ›');
  arrivalHud = await waitFor(`${select(`${arrival} .hud`)}?.textContent.includes('35세') && ${select(`${arrival} .hud`)}.textContent`);
  await tap(`${arrival} button`, '다음 ›');
  assert.equal(await waitFor(`${select(`${summary} h1`)}?.textContent`), '35세의 아침');
  await tap(`${summary} button`, '닫기');
}

const lobby = () => chrome.eval(`(() => ({
  start: ${exists('.lobby-start')},
  continue: ${exists('.lobby-continue')},
  restart: ${exists('.lobby-restart')},
}))()`);
const open = async query => {
  await chrome.goto(new URL(`test/?store=fake${query}`, base).href, 100);
  await waitFor(`${exists('.lobby-start')} || ${exists('.lobby-continue')} || ${exists(summary)}`);
  await sleep(150);
};
// 다시 연 판으로 돌아간다. 로비면 이어하기, 35세 아침 결산이 다시 나오면 닫기를 누른다.
const resumed = [];
const resume = async () => {
  if (await chrome.eval(exists('.lobby-continue'))) {
    resumed.push('로비');
    await tap('.lobby-continue');
  } else {
    resumed.push('결산');
    await tap(`${summary} button`, '닫기');
  }
};
const shot = async name => {
  await waitFor(settled);
  if (shots) await chrome.shot(join(shots, name));
};
const size = async (width, height) => {
  await chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await chrome.eval(`window.dispatchEvent(new Event('resize'))`);
  await sleep(300);
};
const price = `${select(buy)}?.getAttribute('aria-label')`;
const noticeText = `${select(notice)}?.textContent.trim()`;

// 창이 화면 전체를 덮고, 접근성 이름과 초점이 창 안에 있는지 본다.
async function checkCard(cell) {
  const seen = await waitFor(`(() => {
    const card = ${select(card)};
    if (!card) return null;
    const layer = card.closest('.full-version-layer');
    const corners = [[1, 1], [innerWidth - 2, 1], [1, innerHeight - 2], [innerWidth - 2, innerHeight - 2]]
      .every(([x, y]) => layer.contains(document.elementFromPoint(x, y)));
    const title = document.getElementById(card.getAttribute('aria-labelledby'))?.textContent;
    const note = document.getElementById(card.getAttribute('aria-describedby'));
    const range = document.createRange();
    range.selectNodeContents(note);
    const lines = new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
    return {
      role: card.getAttribute('role'), modal: card.getAttribute('aria-modal'), title,
      body: card.querySelector('.full-version-body')?.textContent, note: note.textContent, lines,
      focus: card.contains(document.activeElement), corners,
      buttons: [...card.querySelectorAll('button')].map(el => el.getAttribute('aria-label') ?? el.textContent.trim()),
      small: [...card.querySelectorAll('button, a')].filter(el => el.getBoundingClientRect().height < 44).length,
    };
  })()`);
  assert.equal(seen.role, 'dialog', cell);
  assert.equal(seen.modal, 'true', cell);
  assert.equal(seen.title.replace(/✦/g, '').trim(), '전체 버전', cell);
  assert.equal(seen.body, '내 주식 인생은 계속된다', cell);
  assert.equal(seen.note, '한 번 구매하면 게임 전체가 열려요', cell);
  assert.equal(seen.focus, true, `${cell} 초점이 창 안에 있다`);
  assert.equal(seen.corners, true, `${cell} 창이 화면 전체를 덮는다`);
  assert.equal(seen.small, 0, `${cell} 누르는 곳은 44px 이상`);
  return seen;
}

const outside = [];
const log = [];
try {
  await chrome.send('Network.enable');
  chrome.on('Network.requestWillBeSent', ({ request }) => {
    const { protocol, origin } = new URL(request.url);
    if (!['data:', 'blob:'].includes(protocol) && origin !== base.origin) outside.push(request.url);
  });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${Date.now()}` });

  // 390: 29세 다음 아침 결산을 닫으면 방 위에 창이 열린다.
  await open('');
  await tap('.lobby-start');
  await enterName('전체버전');
  await waitFor(exists(menu));
  const startDay = dayOf(await chrome.eval(`${select('.hud')}?.textContent ?? ''`));
  assert.ok(startDay, '29세 시작 날짜');
  await closeArrival35();
  const day35 = dayOf(arrivalHud);
  assert.ok(day35, `35세 아침 날짜 ${arrivalHud}`);
  await waitFor(`${price} === '구매 ₩2,900'`);
  const first = await checkCard('390 기본');
  assert.deepEqual(first.buttons, ['구매 ₩2,900', '구매 복원', '나중에']);
  assert.equal(first.lines, 1, '390 설명 한 줄');
  assert.equal(await chrome.eval(exists(`${interlude}[data-locked]`)), true, '방 장면 위에 연다');
  assert.equal(await chrome.eval(exists(`${interlude} .hud`)), false, '창이 열리면 상단 표시를 숨긴다');
  await shot('age-unlock-390-default.png');

  // Tab은 창 안을 돈다.
  for (let i = 0; i < 4; i += 1) {
    await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.equal(await chrome.eval(`${select(card)}.contains(document.activeElement)`), true, 'Tab 가두기');
  }

  // 나중에 → 로비, 판은 남는다. 이어하기는 바로 창으로 간다.
  await tap(`${card} button`, '나중에');
  await waitFor(exists('.lobby-continue'));
  assert.deepEqual(await lobby(), { start: false, continue: true, restart: true }, '나중에 뒤 로비');
  await tap('.lobby-continue');
  await waitFor(exists(card));
  log.push(`이어하기 뒤 결산 ${await chrome.eval(exists(summary)) ? '보임' : '없음'}, 창 열림`);

  // Escape는 나중에와 같다.
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor(exists('.lobby-continue'));

  // 새로고침(재시작) 뒤에도 이어하기는 창으로 간다.
  await open('');
  await resume();
  await waitFor(exists(card));

  // 상태별 창: 두 폭에서 찍는다. 판은 35세 아침에 멈춰 있어 이어하기마다 같은 창이 열린다.
  for (const [width, height] of [[390, 844], [320, 568]]) {
    await size(width, height);
    const cell = String(width);

    await open('');
    await resume();
    await waitFor(`${price} === '구매 ₩2,900'`);
    const seen = await checkCard(`${cell} 기본`);
    assert.equal(seen.lines, 1, `${cell} 설명 한 줄`);
    if (width === 320) await shot('age-unlock-320-default.png');

    await open('&price=slow');
    await resume();
    await waitFor(`${price} === '불러오는 중'`);
    await sleep(900);
    assert.equal(await chrome.eval(`${select(buy)}.disabled`), true, `${cell} 불러오는 중에는 못 누른다`);
    await checkCard(`${cell} 불러오는 중`);
    await shot(`age-unlock-${cell}-loading.png`);

    await open('&price=fail');
    await resume();
    await waitFor(`${noticeText} === '가격을 불러오지 못했어요'`);
    assert.equal(await chrome.eval(`${select(buy)}.textContent.trim()`), '다시 시도');
    await checkCard(`${cell} 가격 실패`);
    await shot(`age-unlock-${cell}-price-failed.png`);
    await tap(buy, '다시 시도');
    await waitFor(`${noticeText} === '가격을 불러오지 못했어요' && ${select(buy)}?.textContent.trim() === '다시 시도'`);

    await open('&buy=pending');
    await resume();
    await waitFor(`${price} === '구매 ₩2,900'`);
    await tap(buy);
    await waitFor(`${select(card)}.getAttribute('aria-busy') === 'true'`, 2000).catch(() => null);
    await waitFor(`${noticeText} === '결제 승인을 기다리고 있어요'`);
    await checkCard(`${cell} 승인 대기`);
    await shot(`age-unlock-${cell}-pending.png`);

    await open('&restore=none');
    await resume();
    await waitFor(`${price} === '구매 ₩2,900'`);
    await tap(`${card} button`, '구매 복원');
    await waitFor(`${noticeText} === '복원할 구매가 없어요'`);
    await checkCard(`${cell} 복원 없음`);
    await shot(`age-unlock-${cell}-no-purchase.png`);

    await open('&buy=cancel');
    await resume();
    await waitFor(`${price} === '구매 ₩2,900'`);
    await tap(buy);
    await waitFor(`${select(card)}.getAttribute('aria-busy') !== 'true' && !${select(buy)}.disabled`);
    await sleep(600);
    assert.equal(await chrome.eval(noticeText), '', `${cell} 취소는 조용히 돌아온다`);

    await open('&buy=fail');
    await resume();
    await waitFor(`${price} === '구매 ₩2,900'`);
    await tap(buy);
    await waitFor(`${noticeText} === '구매하지 못했어요. 잠시 뒤 다시 시도해 주세요'`);
    if (width === 320) await shot('age-unlock-320-failed.png');
  }

  // 390: 구매 응답이 없어도 「나중에」·Escape로 나갈 수 있고, 다시 들어오면 결제를 또 열지 않고 처리 중으로 보인다.
  await size(390, 844);
  const later = `[...${select(card)}.querySelectorAll('button')].find(el => el.textContent.trim() === '나중에')`;
  const busyCard = `${select(card)}?.getAttribute('aria-busy') === 'true'`;
  await open('&buy=hang');
  await resume();
  await waitFor(`${price} === '구매 ₩2,900'`);
  await tap(buy);
  await waitFor(busyCard);
  assert.equal(await chrome.eval(`${later}.disabled`), false, '처리 중에도 나중에를 누를 수 있다');
  await tap(`${card} button`, '나중에');
  await waitFor(exists('.lobby-continue'));
  await tap('.lobby-continue');
  await waitFor(busyCard);
  assert.equal(await chrome.eval(`${select(buy)}.disabled`), true, '다시 들어와도 처리 중이면 구매를 막는다');
  await shot('age-unlock-390-busy.png');
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor(exists('.lobby-continue'));

  // 구매 응답이 기다림 한도를 넘으면 처리 중을 풀고 다시 시도하라고 알린다.
  await open('&buy=hang&wait=1500');
  await resume();
  await waitFor(`${price} === '구매 ₩2,900'`);
  await tap(buy);
  await waitFor(busyCard);
  await waitFor(`${noticeText} === '구매를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요' && !${select(buy)}.disabled`, 5000);
  await shot('age-unlock-390-timeout.png');

  // 이미 승인 대기 중인 구매가 있으면 창을 열 때부터 알린다.
  await open('&owned=pending');
  await resume();
  await waitFor(`${noticeText} === '결제 승인을 기다리고 있어요'`);
  await waitFor(`${price} === '구매 ₩2,900' && ${noticeText} === '결제 승인을 기다리고 있어요'`);
  await checkCard('390 열 때부터 승인 대기');
  await shot('age-unlock-390-pending-open.png');

  // iOS처럼 조회로 알 수 없는 대기도 이번 실행에서 받았으면 창을 닫았다 열어도 남는다.
  await open('&buy=ask');
  await resume();
  await waitFor(`${price} === '구매 ₩2,900'`);
  await tap(buy);
  await waitFor(`${noticeText} === '결제 승인을 기다리고 있어요'`);
  await tap(`${card} button`, '나중에');
  await waitFor(exists('.lobby-continue'));
  await tap('.lobby-continue');
  await waitFor(`${noticeText} === '결제 승인을 기다리고 있어요'`);

  // 나간 뒤 구매가 늦게 끝나면 로비에 그대로 두고, 다음 이어하기에서 바로 이어진다.
  await open('&buy=slow');
  await resume();
  await waitFor(`${price} === '구매 ₩2,900'`);
  await tap(buy);
  await waitFor(busyCard);
  await tap(`${card} button`, '나중에');
  await waitFor(exists('.lobby-continue'));
  await sleep(3_800);
  assert.deepEqual(await lobby(), { start: false, continue: true, restart: true }, '늦은 구매는 로비의 플레이어를 옮기지 않는다');
  await tap('.lobby-continue');
  // 멈춘 곳이 35세 아침 결산이라 결산이 다시 나온다. 닫으면 창 없이 플레이로 간다.
  await waitFor(`${exists(menu)} || ${exists(summary)}`);
  if (await chrome.eval(exists(summary))) await tap(`${summary} button`, '닫기');
  await waitFor(exists(menu));
  await sleep(900);
  assert.equal(await chrome.eval(exists(card)), false, '늦게 산 판은 이어하기에서 바로 이어진다');
  log.push('처리 중 나가기·다시 들어오기·시간 초과·열 때 대기·대기 유지·늦은 구매 통과');

  // 390: 구매하면 같은 판의 35세 아침이 한 번만 시작된다.
  await open('');
  await resume();
  await waitFor(`${price} === '구매 ₩2,900'`);
  await tap(buy);
  await waitFor(`!${select(card)} && ${exists(menu)}`);
  await sleep(1200);
  const started = await chrome.eval(`(() => ({
    card: ${exists(card)}, summary: ${exists(summary)}, interlude: ${exists(interlude)},
    hud: ${select('.hud')}?.textContent ?? '',
  }))()`);
  assert.equal(started.card, false, '구매 뒤 창이 다시 열리지 않는다');
  assert.equal(started.summary, false, '구매 뒤 결산이 다시 나오지 않는다');
  assert.equal(started.interlude, false, '구매 뒤 바로 플레이');
  assert.equal(dayOf(started.hud), day35, `구매 뒤 35세 아침에서 시작 ${started.hud}`);
  await shot('age-unlock-390-bought.png');

  // 같은 판을 산 기록 없이 다시 열면(환불과 같다) 플레이 중인 35세 판도 이어하기에서 막힌다.
  await open('');
  await resume();
  await waitFor(`${price} === '구매 ₩2,900'`);
  await checkCard('390 환불');
  await shot('age-unlock-390-refund.png');

  // 산 기록이 있으면 그대로 이어진다.
  await open('&owned=1');
  await resume();
  await waitFor(exists(menu));
  await sleep(900);
  assert.equal(await chrome.eval(exists(card)), false, '산 기록이 있으면 창이 없다');

  // 새로 시작은 기존 확인 창을 거쳐 29세로 간다.
  await open('');
  if (!(await chrome.eval(exists('.lobby-restart')))) {
    await resume();
    await waitFor(exists(card));
    await tap(`${card} button`, '나중에');
    await waitFor(exists('.lobby-restart'));
  }
  await tap('.lobby-restart');
  await waitFor(exists(restartDialog));
  await tap(`${restartDialog} button`, '새로 시작');
  await enterName('새판');
  await sleep(600);
  assert.equal(await chrome.eval(exists(card)), false, '새 판 29세는 막히지 않는다');
  await waitFor(exists(menu));
  assert.equal(dayOf(await chrome.eval(`${select('.hud')}?.textContent ?? ''`)), startDay, '새 판은 29세 첫날');

  assert.deepEqual(outside, [], '외부 요청이 없다');
  const errors = chrome.logs.filter(line => line.startsWith('EXCEPTION'));
  assert.deepEqual(errors, []);
  for (const line of log) console.log(line);
  console.log(`다시 연 판의 진입: ${[...new Set(resumed)].join(', ')}`);
  console.log('전체 버전 창 확인 통과: 390·320 기본·불러오는 중·가격 실패·승인 대기·복원 없음·취소·실패, 나중에·이어하기·처리 중 나가기·시간 초과·대기 유지·늦은 구매·구매·환불·새로 시작');
} finally {
  await chrome.close();
}
