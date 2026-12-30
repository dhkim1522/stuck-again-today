import assert from 'node:assert/strict';
import { rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { checkSideJobIcon, checkSideJobReceipt, sideJobReceipt } from './side-job-receipt.mjs';
import { checkLayout } from './ui-layout.mjs';
import {
  holdShiftClock, observeShift, resetShiftClock, runShiftClock, setShiftElapsed,
  verifyShiftCompletion, verifyShiftProgress, waitForShiftFrame,
} from './shift-play.mjs';

const ages = [29, 35, 45, 55, 67];
const evening = '.evening-life-panel[role="dialog"]';
const lifeButton = 'button[aria-label="생활하기"]';
const shiftSelector = evening + ' button[data-evening-action=shopShift]';
const formatAmount = new Intl.NumberFormat('ko-KR');
const compactWon = amount => amount !== 0 && amount % 10_000 === 0
  ? formatAmount.format(amount / 10_000) + '만 원'
  : formatAmount.format(amount) + '원';

export async function checkRecoveryArrival({ chrome, shots, arrived }) {
  const selector = '.chapter-arrival .nb-retirement-plan';
  const budget = await chrome.eval(`(() => {
    const panel = document.querySelector(${JSON.stringify(selector)});
    panel?.scrollIntoView({ block: 'nearest' });
    return { title: panel?.querySelector('h2')?.textContent,
      rows: [...(panel?.querySelectorAll('dt,dd') ?? [])].map(row => row.textContent) };
  })()`);
  assert.equal(budget.title, '이월금으로 본 생활비');
  assert.deepEqual(budget.rows.slice(2, 4), ['실제 이월금', compactWon(arrived.living.cash)]);
  await chrome.shot(resolve(shots, '67-arrival-budget.png'));
}

export async function playRecoveryLifetime({
  chrome, url, shots, progress, poll, press, tap, jump, transition, chooseStory, dismissIntervening, checkEndingPanel,
}) {
  const exists = selector => chrome.eval(`!!document.querySelector(${JSON.stringify(selector)})`);
  const visibleText = selector => chrome.eval(`document.querySelector(${JSON.stringify(selector)})?.innerText`);
  const shot = name => chrome.shot(resolve(shots, name + '.png'));
  const buttonPoint = (selector, onBlocked) => poll(async () => {
    const target = await chrome.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el || el.disabled) return null;
      el.scrollIntoView({ block: 'nearest' });
      const { x, y, width, height } = el.getBoundingClientRect();
      const point = { x: x + width / 2, y: y + height / 2 };
      return el.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
    })()`);
    if (!target) await onBlocked?.();
    return target;
  }, selector);
  const click = async (selector, onBlocked) => {
    await press(await buttonPoint(selector, onBlocked));
  };

  await Promise.all(['failure.png', 'summary.json'].map(file => rm(resolve(shots, file), { force: true })));
  await chrome.send('Network.enable');
  await chrome.send('Network.setBlockedURLs', { urls: ['*/api/life-runs*', '*/api/life-rankings*'] });
  await chrome.goto(url, 500);
  const build = await chrome.eval(`({
    entry: document.querySelector('script[type=module][src]')?.getAttribute('src'),
    viewport: { width: innerWidth, height: innerHeight },
  })`);
  await click('.lobby-start');
  await click('#player-name');
  await chrome.send('Input.insertText', { text: '생애검수' });
  await tap('시작하기', '.lobby-form-buttons');
  await click('.opening .skip');
  await poll(() => exists('.character-setup-start'), '29세 인물 설정');
  await shot('29-character-setup');
  await click('.character-setup-start');
  await click('.daily-work');
  await poll(() => chrome.eval(`document.querySelector('.hud .clock .crow .t14')?.textContent.startsWith('08:')`), '29세 첫 출근');
  await shot('29-first-work');

  const first = await progress();
  const seed = /^life-v3:([0-9a-f]{32}):1$/.exec(first.market.seed)?.[1];
  assert.ok(seed, '새 판의 저장에 생성 시장 시드가 들어 있다.');
  const markets = await chrome.eval(`(async () => (await import('/src/data/lifeMarkets.ts')).seededLifeMarketsV3(${JSON.stringify(seed)}))()`);
  assert.equal(first.phase, 'playing');
  assert.equal(first.age, 29);
  assert.deepEqual(first.market, markets[0]);
  assert.ok(first.runId);
  console.log('  started new 29-year-old seeded recovery life', first.market.dataVersion);

  const transitions = [];
  const nextAge = async (from, next) => {
    const before = await progress();
    await transition('recovery', from, next);
    const after = await progress();
    const chapter = ages.indexOf(next);
    assert.equal(after.runId, first.runId);
    assert.equal(after.age, next);
    assert.deepEqual(after.market, markets[chapter]);
    assert.deepEqual(after.history.map(settlement => settlement.market), markets.slice(0, chapter));
    assert.deepEqual(after.ids.slice(0, before.ids.length), before.ids, '기존 선택을 유지하며 건너뛴 약속의 결과를 추가할 수 있다.');
    transitions.push({ from, next, skippedFrom: before.date, closing: before.deadlineDate, arrival: after.entryDate,
      settlementCash: after.history.at(-1).quote.cashAfter, facts: after.ids });
  };

  await chooseStory('career-month-end', '월말 표의 마지막 줄', '순서를 적어 공유한다', 'career-month-end-documented');
  await nextAge(29, 35);
  await chooseStory('career-coworker', '후배와 월말 표', '함께 검산한다', 'career-coworker-checked');
  await nextAge(35, 45);
  await chooseStory('family-hospital-visit', '병원에 가는 날', '역할을 나눈다', 'family-hospital-visit:share');
  await nextAge(45, 55);
  await click('.chapter-more-button');
  await tap('자산', '.chapter-more');
  await poll(() => exists('.chapter-more .nb-retirement-plan'), '55세 자산 메뉴 은퇴 계획');
  const plan = await visibleText('.chapter-more .nb-retirement-plan');
  for (const label of ['은퇴 후 생활 준비', '67세 한 해 기본 지출', '현재 정리 예상액', '지금 기준 예상']) assert.ok(plan.includes(label), plan);
  await chrome.eval("document.querySelector('.chapter-more .nb-retirement-plan').scrollIntoView({ block: 'nearest' })");
  await shot('55-assets-budget');
  await tap('메뉴 닫기', '.chapter-more');
  await chooseStory('career-offer', '마지막 날의 인계', '17시에 인계하기로 한다', 'career-handover-accepted');
  await chooseStory('career-handover', '마지막으로 넘기는 월말 표', '직접 보여 준다', 'career-handover-demonstrate');
  await nextAge(55, 67);

  const retirement = await progress();
  const eveningDay = retirement.clock.day + 1;
  await jump(eveningDay, 20 * 60 + 4, true);
  await click(lifeButton, () => dismissIntervening(true));
  const offer = await visibleText(shiftSelector);
  assert.match(offer, /가게 마감 돕기[\s\S]*자정까지 · 시급 20,000원/);
  await checkSideJobIcon(chrome, shiftSelector + ' .evening-life-icon', 'shopShift');
  await shot('67-evening-choice');
  await tap('부업', evening);
  await click(shiftSelector);
  await poll(() => exists(evening + ' .evening-life-detail'), '67세 가게 마감 상세');
  assert.match(await visibleText(evening + ' .evening-life-detail'), /20:04\s*→\s*자정[\s\S]*20,000원/);
  await checkSideJobIcon(chrome, evening + ' .evening-life-detail .evening-life-icon', 'shopShift');
  await shot('67-shift-detail');
  const shiftReceipt = sideJobReceipt('shopShift');
  await holdShiftClock(chrome);
  await observeShift(chrome, 'shopShift', shiftReceipt);
  await click(evening + ' .evening-life-start');
  const options = {
    browser: chrome,
    waitFor: (expression, label) => poll(() => chrome.eval(expression), label),
    kind: 'shopShift', from: 20 * 60 + 4,
  };
  const minutes = 236;
  await waitForShiftFrame({ ...options, minutes: 0 });
  await runShiftClock(chrome);
  await verifyShiftProgress(options, { reduced: true });
  await setShiftElapsed(chrome, (minutes - 1) * 125);
  await waitForShiftFrame({ ...options, minutes: minutes - 1 });
  await shot('67-shift-midnight');
  await setShiftElapsed(chrome, minutes * 125);
  const shiftTiming = await verifyShiftCompletion(options);
  await resetShiftClock(chrome);
  const worked = await progress();
  const shifts = worked.recovery.events.filter(event => event.kind === 'shopShift');
  assert.equal(shifts.length, 1);
  assert.deepEqual({ age: shifts[0].age, amount: shifts[0].amount, date: shifts[0].date, minute: shifts[0].minute },
    { age: 67, amount: 60_000, date: worked.date, minute: 24 * 60 });
  assert.equal(worked.shiftPayments.length, 1);
  assert.equal(worked.shiftPayments[0].amount, 60_000);
  assert.equal(worked.shiftPayments[0].startMinute, 20 * 60 + 4);
  assert.equal(worked.shiftPayments[0].elapsedMs, minutes * 125);
  assert.equal(worked.runId, first.runId);
  assert.ok(!await exists(shiftSelector), '같은 저녁에 근무를 다시 고를 수 없다.');
  await checkSideJobReceipt(chrome, 'shopShift', shifts[0], minutes);
  await shot('67-shift-result');
  await tap('확인', shiftReceipt);
  console.log('  completed one recorded 67-year-old shift', shifts[0]);

  await jump(worked.deadline.day, worked.deadline.minute + 1);
  await poll(() => chrome.eval("document.querySelector('.life-ending-scene')?.dataset.ready === 'true'"), '67세 엔딩 장면');
  await shot('67-ending');
  await tap('일대기 보기', '.life-ending-scene');
  await poll(() => exists('.life-ending-recovery-status'), '일대기 마지막 재정 상태');
  await checkEndingPanel('재기 일대기');
  const memoir = await chrome.eval(`[...document.querySelectorAll('.life-ending-chapter')].map(chapter => ({
    age: chapter.querySelector('h2').textContent, lines: [...chapter.querySelectorAll('li')].map(row => ({
      text: row.querySelector('p').textContent, date: row.querySelector('time')?.dateTime,
    })), status: chapter.querySelector('.life-ending-recovery-status')?.textContent,
  }))`);
  assert.deepEqual(memoir.map(entry => entry.age), ages.map(age => age + '세'));
  const retired = memoir.at(-1);
  assert.deepEqual(retired.lines.filter(row => row.text.includes('가게 마감')),
    [{ text: '동네 가게 마감을 1번 마치고 60,000원을 받았다.', date: shifts[0].date }]);
  assert.ok(retired.status?.trim());
  await chrome.eval("document.querySelector('.life-ending-recovery-status').scrollIntoView({ block: 'end' })");
  await shot('67-memoir');
  await tap('주식 성적 보기', '.life-ending-nav');
  const record = await poll(() => chrome.eval(`(async () => (await (await import('/src/ui/chapterStore.ts')).loadCompletedLives())
    .find(record => record.runId === ${JSON.stringify(first.runId)}))()`), '동일 생애 완주 기록 저장');
  assert.equal(await exists('.life-ending-saved'), false, '완주 기록 저장 안내 문장이 없다');
  assert.ok(Number.isSafeInteger(record?.completedAt));
  assert.deepEqual(record.chapters.map(chapter => chapter.age), ages);
  assert.equal(record.recovery.phase, 'normal');
  assert.deepEqual(record.recovery.events.filter(event => event.kind === 'shopShift'), shifts);
  assert.deepEqual(record.facts.map(fact => fact.id).filter(id => worked.ids.includes(id)), worked.ids);
  assert.equal(retired.status, '생활비를 살피며 하루를 이어 갔다.');
  await writeFile(resolve(shots, 'summary.json'), JSON.stringify({
    build, runId: first.runId, markets, transitions, retirementPlan: plan, eveningOffer: offer, shift: shifts[0], shiftTiming,
    skippedToEnding: { from: worked.date, to: worked.deadlineDate }, memoir, finalCash: record.finalCash,
  }, null, 2));
  console.log('PASS recovery lifetime', { ages, shift: shifts[0], ending: retired.status, shots });
}
