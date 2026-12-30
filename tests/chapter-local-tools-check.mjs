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
const ageJump = `${dialog} .tgrid:last-child > button:last-child`;
const interlude = '.chapter-interlude';
const arrival = `${interlude}-morning`;
const summary = `${arrival} .chapter-arrival`;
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

function readTestProgress(key) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters-test', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('progress', 'readonly');
      const record = tx.objectStore('progress').get(key);
      tx.oncomplete = () => { db.close(); resolve(record.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

const testProgress = (key = 'current') => chrome.eval(`(${readTestProgress})(${JSON.stringify(key)})`);

async function jumpToDeadline(label, shot) {
  await openTools();
  const date = await waitFor(`${select(ageJump)}?.textContent.trim()`);
  assert.ok(date.startsWith(`${label} · `), date);
  assert.match(date, /\d{4}\.\d{2}\.\d{2} 20:00$/);
  if (shots && shot) {
    await chrome.eval(`(() => {
      const pane = ${select(`${dialog} .chapter-more-test`)};
      pane.scrollTop = pane.scrollHeight;
    })()`);
    await sleep(300);
    await chrome.shot(join(shots, shot));
  }
  await tap(ageJump);
  await waitFor(`!${select(dialog)} && (${exists(interlude)} || ${exists('.life-ending-scene')})`);
  const progress = await testProgress();
  assert.equal(progress.phase, 'choice');
  assert.equal(progress.settlement.reason, 'deadline');
  assert.equal(progress.settlement.date.replaceAll('-', '.'), date.slice(-16, -6));
  assert.equal(progress.settlement.quote.at.minute, 20 * 60);
  assert.deepEqual(progress.play.clock.game, progress.settlement.quote.at);
  assert.deepEqual(progress.account.at, progress.settlement.quote.at);
  return progress;
}

try {
  // 거래가 일어나는 시각만 고정한다. 전환 컷과 초점 이동은 실제 타이머로 재생한다.
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${Date.now()}` });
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
  await tap(`${menuDialog} button[aria-label="메뉴 닫기"]`);
  await waitFor(`!${select(menuDialog)}`);
  await openTools();
  assert.equal(await chrome.eval(exists(menuDialog)), false);
  assert.equal(await chrome.eval(`${select(wrench)}.getAttribute('aria-expanded')`), 'true');
  assert.equal(await chrome.eval('document.activeElement.getAttribute("aria-label")'), '테스트 도구 닫기');
  await key('Tab', 8);
  assert.match(await chrome.eval('document.activeElement.textContent.trim()'), /^나이 전환점으로 · 2027\.01\.11 20:00$/);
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
  await tap(menu);
  await checkMenu();
  assert.equal(await chrome.eval(exists(dialog)), false);
  await tap(`${menuDialog} button[aria-label="메뉴 닫기"]`);
  await waitFor(`!${select(menuDialog)}`);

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
  await tap('.lobby-continue', '이어하기');
  await openTools();
  await tap(`${dialog} button`, '09:00');
  await key('Escape');
  await closeTools();
  await tap('.sheet .peek-row');
  await tap('.sheet.open .tabs button', '종목');
  await tap('.sheet.open button.stock-row');
  await tap('.stock-detail .act.buy');
  await tap('.trade-quantity input');
  await chrome.send('Input.insertText', { text: '1' });
  await tap('.trade-order .acts button', '1주 매수');
  await waitFor(`${select('.trade-done')}?.textContent.includes('1주를 매수했어요')`);
  await tap('.trade-done .acts button', '확인');
  await tap('.sheet.open button[aria-label="주식 닫기"]');
  const bought = (await testProgress()).account.ledger.find(entry => entry.kind === 'buy');
  assert.equal(bought.qty, 1);

  for (const nextAge of [35, 45, 55, 67]) {
    const settled = await jumpToDeadline('나이 전환점으로', nextAge === 35 ? 'local-age-jump.png' : undefined);
    if (nextAge === 35) {
      assert.deepEqual(settled.account.holdings, {});
      const sales = settled.account.ledger.filter(entry => entry.kind === 'sell');
      assert.equal(sales.length, 1);
      assert.equal(sales[0].stock, bought.stock);
      assert.equal(sales[0].qty, 1);
      assert.equal(sales[0].day, settled.settlement.quote.at.day);
      assert.equal(sales[0].minute, 20 * 60);
      assert.ok(settled.account.days.some(day => day.day === sales[0].day));
      assert.ok(settled.account.cards.some(card => card.missed));
      assert.ok(settled.account.ledger.some(entry => entry.kind === 'salary'));
      await chrome.goto(new URL('test/', base).href, 100);
      await waitFor(exists(`${interlude}:not(${arrival})`));
    }
    await tap(`${interlude} button`, '일시정지');
    const firstShot = await waitFor(`${select(`${interlude}-copy p`)}?.textContent`);
    await tap(`${interlude} button`, '다음 ›');
    const cutText = `${select(`${interlude}-copy p`)}?.textContent`;
    await waitFor(`${cutText} && ${cutText} !== ${JSON.stringify(firstShot)}`);
    await tap(`${interlude} button`, '다음 ›');
    await waitFor(`${select(`${arrival} .hud`)}?.textContent.includes('${nextAge}세')`);
    assert.equal(await chrome.eval(`${select(`${arrival} .hud .crow strong`)}.textContent`), '07:00');
    const arrived = await testProgress();
    assert.equal(arrived.phase, 'arrival');
    assert.equal(arrived.age, nextAge);
    assert.equal(arrived.history.at(-1).quote.cashAfter, settled.settlement.quote.cashAfter);
    if (shots && nextAge === 35) {
      await sleep(650);
      await chrome.shot(join(shots, 'local-age-morning.png'));
    }
    if (nextAge === 35) await chrome.goto(new URL('test/', base).href, 100);
    else await tap(`${arrival} button`, '다음 ›');
    assert.equal(await waitFor(`${select(`${summary} h1`)}?.textContent`), `${nextAge}세의 아침`);
    assert.equal(await chrome.eval(`${select(`${summary} h2`)}.textContent`), '지난 장 결산');
    if (shots && nextAge === 35) {
      await sleep(650);
      await chrome.shot(join(shots, 'local-age-summary.png'));
    }
    await tap(`${summary} button`, '닫기');
    await waitFor(exists(wrench));
  }

  const final = await jumpToDeadline('엔딩 전환점으로', 'local-ending-jump.png');
  assert.equal(final.age, 67);
  assert.match(await chrome.text(), /67세의 마지막 하루/);
  if (shots) {
    await waitFor(exists('.life-ending-scene[data-ready="true"]'));
    await chrome.shot(join(shots, 'local-ending.png'));
  }
  const record = await testProgress(['completed', final.runId]);
  assert.deepEqual(record.chapters.map(chapter => chapter.age), [29, 35, 45, 55, 67]);
  assert.equal(record.finalCash, final.settlement.quote.cashAfter);
  await tap('.life-ending button', '일대기 보기');
  assert.equal(await waitFor(`${select('.life-ending h1')}?.textContent`), '나의 일대기');
  await chrome.goto(new URL('test/', base).href, 100);
  await waitFor(exists('.lobby-start'));
  assert.deepEqual(await chrome.eval(`[...document.querySelectorAll('.lobby-actions button')].map(button => button.textContent.trim())`), ['게임 시작'], '완주 기록이 있어도 로비는 게임 시작만 보인다');
  assert.equal((await testProgress(['completed', final.runId])).runId, final.runId, '새로고침 뒤에도 완주 기록은 기기에 남는다');
  assert.deepEqual(chrome.logs.filter(line => line.startsWith('EXCEPTION:')), []);
  console.log('2.0 로컬 테스트 도구, 일반판·저장 분리, 29~67세 결산·도착·재개·완주 기록 저장 통과');
} finally {
  chrome.close();
}
