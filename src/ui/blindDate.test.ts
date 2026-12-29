import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BLIND_DATE_CARDS, BLIND_DATE_CLOSING_V3, BLIND_DATE_RELATIONSHIP_LATE_TEXT, BLIND_DATE_RELATIONSHIP_RECALL, BLIND_DATE_RETIREMENT_MEMORIES, BLIND_DATE_REUNION_V3 } from '../data/blindDateCards.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { blindDateFactId, blindDateMissedWindows, blindDateWindows, daysSinceReceived, RELATIONSHIP_REPLY_DAYS } from '../engine/blindDateWindows.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress } from '../engine/chapterProgress.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { backSummary, weekendAwayFor } = await import('./back.ts');
const { blindDateAppointments, blindDateCard, blindDateCardDetails, blindDateSkipWarning, blindDateWeekend, chooseBlindDateCard,
  chooseBlindDateWeekend, rescheduleBlindDateWeekend } = await import('./blindDate.ts');
const { firstMarket } = await import('./chapterMarketFiles.ts');
const { enterNextAge, playingSession } = await import('./chapterPlay.ts');
const { newGame, now, tick } = await import('./game.ts');
const { nearbyRent, rentAndPreviousChoice, teaResultAtClose } = await import('./lifeContinuity.ts');

beforeEach(() => { vi.spyOn(Date, 'now').mockReturnValue(1_850_000_000_000); });
afterEach(() => { vi.restoreAllMocks(); });

function start() {
  const game = newGame('봄', firstMarket.entryDate);
  const progress = createChapterProgress('match', { market: firstMarket, age: 29, target: 1_000_000 }, game.account);
  return playingSession(game, { ...progress, facts: [] }, vi.fn(),
    async (_expected, next) => ({ ok: true, progress: next }));
}

function at(game: ReturnType<typeof newGame>, offset: number, minute: number) {
  game.clock = { game: { day: game.account.startDay + offset, minute }, real: Date.now(), speed: 1 };
  return tick(game);
}

it('주말에 실제 만난 판에서만 평일 활동이 열린다', async () => {
  const { game } = start();
  expect(blindDateCard(game, at(game, 1, 12 * 60 + 30))).toBe('offer');
  expect(blindDateAppointments(game, now(game))).toEqual([]);
  expect(await chooseBlindDateCard(game, 'offer', true)).toMatchObject({ cash: 0 });
  expect(game.life!.facts.every(f => f.kind !== 'activity')).toBe(true);
  expect(blindDateAppointments(game, now(game))).toEqual([{ id: 'weekend', date: '2026-01-17', title: '소개팅 나가기' }]);

  expect(blindDateWeekend(game, at(game, 4, 20 * 60))).toMatchObject({ cost: 18_000, minutes: 120 });
  await Promise.all([chooseBlindDateWeekend(game, 'blind-date'), chooseBlindDateWeekend(game, 'blind-date')]);
  expect(game.life!.facts.filter(f => f.kind === 'activity')).toMatchObject([{ id: 'blind-date-weekend-yes', date: '2026-01-17' }]);
  expect(blindDateAppointments(game, now(game))).toEqual([]);
  expect(game.account.ledger.filter(e => e.card === 'blind-date')).toMatchObject([{ amount: -18_000 }]);
  const away = weekendAwayFor(game, now(game))!;
  expect(backSummary(game, away, now(game))).toMatchObject({ weekendPlace: 'blind-date', spent: -68_000 });

  expect(blindDateCard(game, at(game, 5, 8 * 60))).toBe('contact');
  await chooseBlindDateCard(game, 'contact', true);
  const tea = [{ id: 'tea', date: '2026-01-21', title: '같이 차 마시기', minute: 18 * 60 }];
  expect(blindDateAppointments(game, now(game))).toEqual(tea);
  expect(blindDateCard(game, at(game, 7, 18 * 60))).toBe('tea');
  expect(blindDateAppointments(game, now(game))).toEqual(tea);
  await expect(chooseBlindDateCard(game, 'tea', true)).resolves.toMatchObject({ cash: -12_000, minutes: 60 });
  expect(now(game).minute).toBe(19 * 60);
  expect(blindDateAppointments(game, now(game))).toEqual([]);
  const teaDay = now(game).day;
  expect(teaResultAtClose(game, teaDay)).toEqual({ date: '2026-01-21', title: '같이 차를 마셨어요', amount: -12_000, minutes: 60 });
  expect(nearbyRent(game, teaDay)).toEqual({ date: '2026-02-02', amount: 650_000 });
  expect(blindDateCard(game, at(game, 8, 8 * 60))).toBe('continue');
  await chooseBlindDateCard(game, 'continue', true);
  expect(blindDateAppointments(game, now(game))).toEqual([]);

  const rentDay = game.world.calendar.indexOf('2026-02-02');
  expect(rentAndPreviousChoice(game, now(game), '2026-02')).toBeUndefined();
  const rentMorning = at(game, rentDay - game.account.startDay, TIME.wakeMinute);
  expect(rentAndPreviousChoice(game, rentMorning, '2026-02')).toEqual({
    date: '2026-02-02', previous: teaResultAtClose(game, teaDay),
  });
  expect(game.account.ledger.filter(e => e.day >= teaDay && (e.kind === 'rent' || e.card === 'blind-date')))
    .toMatchObject([{ amount: -12_000 }, { amount: -650_000 }]);
});

it('현금 부족과 지나간 약속은 만남이나 추가 지출로 남지 않는다', async () => {
  const session = start();
  const { game } = session;
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  at(game, 4, 20 * 60);
  game.account.cash = 0;
  expect(await chooseBlindDateWeekend(game, 'blind-date')).toBeUndefined();
  expect(blindDateAppointments(game, at(game, 5, 7 * 60))).toEqual([]);
  at(game, 5, 8 * 60);
  expect(blindDateCard(game, now(game))).toBeUndefined();
  game.clock.game = game.life!.deadline;
  const result = await session.finishLife();
  if (!result.ok) throw Error(result.reason);
  expect(result.stage.progress.facts?.filter(f => f.storyId === 'blind-date').map(f => f.id)).toEqual([
    'blind-date-offer-yes', 'blind-date-weekend-missed',
  ]);
  expect(result.stage.progress.account.ledger.some(e => e.card === 'blind-date')).toBe(false);
});

it('첫 만남 뒤 이어지지 못한 약속은 35세의 새 연락을 연다', async () => {
  const session = start();
  const { game } = session;
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  at(game, 4, 20 * 60);
  await chooseBlindDateWeekend(game, 'blind-date');
  at(game, 5, 8 * 60);
  await chooseBlindDateCard(game, 'contact', true);
  expect(blindDateAppointments(game, at(game, 7, 20 * 60 - 1))).toHaveLength(1);
  expect(blindDateAppointments(game, at(game, 7, 20 * 60))).toEqual([]);
  expect(teaResultAtClose(game, now(game).day)).toMatchObject({ title: '약속 시간 안에 만나지 못했어요', amount: 0, minutes: 0 });
  expect(game.life!.facts.some(f => f.id === 'blind-date-tea-missed')).toBe(false);
  game.clock.game = game.life!.deadline;
  const settled = await session.finishLife();
  if (!settled.ok) throw Error(settled.reason);
  const arrived = await enterNextAge(settled.stage);
  if (!arrived.ok) throw Error(arrived.reason);
  const resumed = await arrived.stage.start();
  if (!resumed.ok) throw Error(resumed.reason);
  const next = resumed.session.game;
  expect(next.life?.age).toBe(35);
  expect(blindDateCard(next, at(next, 1, 8 * 60))).toBe('reconnect');
  expect(blindDateCardDetails(next, now(next))?.text).toContain('29세에 다시 만나기로 했지만 약속 시간이 지나 그날 만나지 못했다.');
  expect(blindDateAppointments(next, now(next))).toEqual([]);
  await chooseBlindDateCard(next, 'reconnect', true);
  expect(blindDateAppointments(next, now(next))).toEqual([{
    id: 'reunion', date: next.world.calendar.dateOf(next.account.startDay + 3), title: '오랜만에 차 한 잔', minute: 18 * 60,
  }]);
  expect(blindDateCard(next, at(next, 3, 18 * 60))).toBe('reunion');
  await chooseBlindDateCard(next, 'reunion', false);
  expect(blindDateAppointments(next, now(next))).toEqual([]);
});

it.each([false, 'reschedule'] as const)('결산에서 직접 고른 차 약속 처리와 시간 경과를 구분한다 (%s)', async choice => {
  const { game } = start();
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  at(game, 4, TIME.afterClose);
  await chooseBlindDateWeekend(game, 'blind-date');
  at(game, 5, TIME.preOpen);
  await chooseBlindDateCard(game, 'contact', true);
  const appointment = at(game, 7, 18 * 60);
  expect(teaResultAtClose(game, appointment.day - 1)).toBeUndefined();
  await chooseBlindDateCard(game, 'tea', choice);
  expect(teaResultAtClose(game, appointment.day)).toMatchObject({
    title: choice ? '약속 날짜를 바꿨어요' : '오늘은 못 간다고 답했어요', amount: 0, minutes: 0,
  });
  if (choice) {
    expect(teaResultAtClose(game, appointment.day + 1)).toMatchObject({ title: '약속 시간 안에 만나지 못했어요' });
  } else {
    expect(teaResultAtClose(game, appointment.day + 1)).toBeUndefined();
  }
  expect(game.account.ledger.filter(e => e.card === 'blind-date').map(e => e.amount)).toEqual([-18_000]);
});
it('오늘 넘기기를 확정하면 지난 평일 약속이 일정에서 빠진다', async () => {
  const { game } = start();
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  at(game, 4, TIME.afterClose);
  await chooseBlindDateWeekend(game, 'blind-date');
  at(game, 5, TIME.preOpen);
  await chooseBlindDateCard(game, 'contact', true);
  const morning = at(game, 7, TIME.wakeMinute);
  const appointment = [{ id: 'tea', title: '같이 차 마시기', minute: 18 * 60 }];
  expect(blindDateAppointments(game, morning)).toMatchObject(appointment);

  const before = { day: morning.day - 1, minute: TIME.wakeMinute };
  const end = { day: morning.day, minute: TIME.afterClose };
  expect(blindDateSkipWarning(game, before, { ...end, minute: end.minute - 1 })).toBeUndefined();
  expect(blindDateSkipWarning(game, before, end)).toBe('1월 21일(수) 18:00 · 같이 차 마시기');
  expect(blindDateSkipWarning(game, end, { day: end.day + 1, minute: TIME.wakeMinute })).toBeUndefined();

  await expect(game.commands!.skipToday(morning.day, false))
    .resolves.toEqual({ ok: false, warning: '오늘 18:00 · 같이 차 마시기' });
  expect(now(game)).toEqual(morning);
  expect(blindDateAppointments(game, now(game))).toMatchObject(appointment);

  await expect(game.commands!.skipToday(morning.day, true))
    .resolves.toMatchObject({ ok: true, at: { day: morning.day + 1, minute: TIME.wakeMinute } });
  expect(blindDateAppointments(game, now(game))).toEqual([]);
});

it('다른 주말 활동을 고른 판에는 지나간 일정이나 새 만남이 보이지 않는다', async () => {
  const { game } = start();
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  expect(blindDateAppointments(game, now(game))).toHaveLength(1);
  at(game, 4, 20 * 60);
  await chooseBlindDateWeekend(game, 'park');
  expect(blindDateAppointments(game, now(game))).toEqual([]);
  expect(blindDateAppointments(game, at(game, 5, 8 * 60))).toEqual([]);
});

it('새로 잡은 주말 산책은 한 번만 옮기고 현금이 마이너스여도 실제로 나갈 수 있다', async () => {
  const { game } = start();
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', 'first');
  at(game, 4, TIME.afterClose);
  await chooseBlindDateWeekend(game, 'blind-date');
  at(game, 5, TIME.preOpen);
  await chooseBlindDateCard(game, 'contact', 'walk');
  at(game, 7, 18 * 60);
  await chooseBlindDateCard(game, 'tea', 'walk');
  at(game, 8, TIME.preOpen);
  await chooseBlindDateCard(game, 'continue', 'weekend');
  expect(blindDateAppointments(game, now(game))).toEqual([{ id: 'weekend-walk', date: '2026-01-24', title: '같이 걷는다' }]);
  const morning = at(game, 9, TIME.wakeMinute);
  await expect(game.commands!.skipToday(morning.day, false)).resolves.toEqual({ ok: false, warning: '주말 · 같이 걷는다' });
  at(game, 9, TIME.afterClose);
  await expect(rescheduleBlindDateWeekend(game)).resolves.toBe(true);
  expect(blindDateAppointments(game, now(game))).toMatchObject([{ id: 'weekend-walk', date: '2026-01-31' }]);

  const saturday = '2026-01-31';
  at(game, 14, TIME.afterClose);
  game.account.cash = -1000;
  expect(blindDateWeekend(game, now(game))).toMatchObject({ place: 'blind-date-walk', cost: 0, affordable: true, canReschedule: false });
  await Promise.all([chooseBlindDateWeekend(game, 'blind-date-walk'), chooseBlindDateWeekend(game, 'blind-date-walk')]);
  expect(game.life!.facts.filter(fact => fact.id === 'blind-date-weekend-walk-walk')).toMatchObject([
    { kind: 'activity', date: saturday },
  ]);
  expect(game.account.ledger.filter(entry => entry.card === 'blind-date')).toMatchObject([{ amount: -18_000 }]);
  expect(backSummary(game, weekendAwayFor(game, now(game))!, now(game))).toMatchObject({ weekendPlace: 'blind-date-walk' });
  expect(blindDateAppointments(game, now(game))).toEqual([]);
});

function retirementCard(ids: string[]) {
  const market = lifeMarkets[3]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('봄', market.entryDate, world);
  const facts: LifeFact[] = ids.map(id => ({ id, kind: 'choice', chapter: 1, age: 45, date: '2042-04-07', storyId: 'blind-date', text: id }));
  const progress = createChapterProgress('match-retirement', { age: 55, target: 0, market }, game.account);
  playingSession(game, { ...progress, facts }, vi.fn(), async (_expected, next) => ({ ok: true, progress: next }));
  const window = blindDateWindows(55, game.account.startDay, game.life!.deadline, ids, world.calendar)
    .find(window => window.step === 'retirement' || window.step === 'retirement-reflection')!;
  game.account.at = { day: window.from.day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(window.from.day) - 1;
  sync(game.account, world, window.from);
  game.clock = { ...game.clock, game: window.from, real: Date.now() };
  return game;
}

it.each([
  ['quote', 'blind-date-housing-follow-up-quote'],
  ['defer', 'blind-date-housing-follow-up-defer'],
  ['apart', 'blind-date-housing-apart'],
] as const)('45세의 %s 실제 결과가 55세의 기존 산책 제안에 이어진다', (memory, id) => {
  const game = retirementCard(['blind-date-weekend-yes', 'blind-date-relationship-dating', 'blind-date-april-yes', id]);
  const details = blindDateCardDetails(game, now(game));
  expect(details).toMatchObject({ id: 'retirement', text: expect.stringContaining(BLIND_DATE_RETIREMENT_MEMORIES[memory].contact) });
  expect(details?.actions.map(action => action.choice)).toEqual(['walk', 'message', false]);
  expect(blindDateAppointments(game, now(game))).toEqual([]);
});

it.each([true, false])('45세 종료 뒤 실제 견적 기록이 %s이면 55세에 그 기록만 혼자 돌아본다', async quoted => {
  const ids = ['blind-date-weekend-yes', 'blind-date-relationship-dating', 'blind-date-april-end'];
  if (quoted) ids.push('blind-date-housing-follow-up-quote');
  const game = retirementCard(ids);
  const details = blindDateCardDetails(game, now(game));
  expect(details).toMatchObject({ id: 'retirement-reflection', title: '그때의 집 이야기', actions: [{ choice: true, label: '잠시 돌아본다' }] });
  expect(details?.text.includes('견적')).toBe(quoted);
  expect(await chooseBlindDateCard(game, 'retirement-reflection', 'message')).toBeUndefined();
  const account = structuredClone(game.account);
  await expect(chooseBlindDateCard(game, 'retirement-reflection', true)).resolves.toMatchObject({ cash: 0, minutes: 0 });
  expect(game.account).toEqual(account);
  expect(game.life!.facts.at(-1)).toMatchObject({ id: 'blind-date-retirement-reflection-yes', kind: 'choice' });
  expect(game.life!.facts.at(-1)?.personId).toBeUndefined();
  expect(game.life!.facts.at(-1)?.text.includes('견적')).toBe(quoted);
  expect(blindDateAppointments(game, now(game))).toEqual([]);
  await expect(chooseBlindDateCard(game, 'retirement-reflection', true)).resolves.toBeUndefined();
});

const RELATIONSHIP_IDS = ['blind-date-weekend-yes', 'blind-date-reconnect-walk', 'blind-date-reunion-walk',
  'blind-date-reunion-follow-up-weekend', 'blind-date-reunion-weekend-walk'];

function relationshipCard(market: (typeof lifeMarkets)[number], month?: string, afterDays?: number) {
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('봄', market.entryDate, world);
  const ids = ['blind-date-weekend-yes', 'blind-date-reconnect-walk', 'blind-date-reunion-walk',
    'blind-date-reunion-follow-up-weekend', 'blind-date-reunion-weekend-walk'];
  const facts: LifeFact[] = ids.map(id => ({ id, kind: 'choice', chapter: 2, age: 35, date: '2032-01-31', storyId: 'blind-date', text: id }));
  const progress = createChapterProgress('match-relationship', { age: 35, target: 0, market }, game.account);
  playingSession(game, { ...progress, chapter: 2, facts }, vi.fn(), async (_expected, next) => ({ ok: true, progress: next }));
  const window = blindDateWindows(35, game.account.startDay, game.life!.deadline, ids, world.calendar)
    .find(window => window.step === 'relationship');
  if (!window) return;
  let day = window.from.day;
  while (month && !world.calendar.dateOf(day).startsWith(month)) day++;
  while (afterDays !== undefined && daysSinceReceived(world.calendar, window.from.day, day) < afterDays) day++;
  if (afterDays !== undefined && day >= window.until.day) return { game, window, day, date: world.calendar.dateOf(day), open: false };
  expect(day).toBeLessThan(window.until.day);
  const t = { day, minute: window.from.minute };
  game.account.at = { day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  sync(game.account, world, t);
  game.clock = { ...game.clock, game: t, real: Date.now() };
  return { game, window, day, date: world.calendar.dateOf(day), open: true };
}

// 새 판은 35세 재회 만남이 열 판에 한 판쯤 빠지므로 산책까지 이어지는 첫 시드를 쓴다
function newStoryRelationshipMarket() {
  for (let i = 1; ; i++) {
    const market = seededLifeMarketsV3(i.toString(16).padStart(32, 'a'))[1]!;
    if (relationshipCard(market)) return market;
  }
}

it.each([
  ['예전 판', lifeMarkets[1]!, BLIND_DATE_CARDS.relationship.text, '2032-04'],
  // 새 판은 42일이 지나면 닫히므로 받은 지 15일 넘은 3월의 카드로 본다(답장을 미룬 문장)
  ['새 판', newStoryRelationshipMarket(), BLIND_DATE_RELATIONSHIP_LATE_TEXT, '2032-03'],
] as const)('35세 「앞으로도 만날까요」는 %s에서 월요일 아침에 온 메시지로 읽히고 겨울에만 눈 내린 산책길을 보인다', (_, market, laterText, laterMonth) => {
  const text = BLIND_DATE_CARDS.relationship.text;
  const winter = relationshipCard(market)!;
  expect(winter.date).toMatch(/^2032-0[12]-/);
  expect(blindDateCardDetails(winter.game, now(winter.game))).toMatchObject({ id: 'relationship', text, art: BLIND_DATE_RELATIONSHIP_RECALL.art });
  const spring = relationshipCard(market, laterMonth, RELATIONSHIP_REPLY_DAYS.late)!;
  expect(spring.open).toBe(true);
  expect(blindDateCardDetails(spring.game, now(spring.game))).toMatchObject({ id: 'relationship', text: laterText, art: BLIND_DATE_CARDS.relationship.art });
  expect(blindDateCardDetails(spring.game, now(spring.game))?.actions.map(action => action.fact))
    .toEqual(BLIND_DATE_CARDS.relationship.actions.map(action => action.fact));
});

// 함께 걸은 주말 다음 월요일 아침 사무실에서 여는 두 카드는 그 자리 장면이 아니라 그 뒤에 온 메시지로 쓴다
it.each([
  [29, 'connection', ['blind-date-offer-yes', 'blind-date-weekend-yes', 'blind-date-contact-yes', 'blind-date-tea-yes',
    'blind-date-continue-weekend', 'blind-date-weekend-walk-walk']],
  [35, 'relationship', ['blind-date-weekend-yes', 'blind-date-reconnect-walk', 'blind-date-reunion-walk',
    'blind-date-reunion-follow-up-weekend', 'blind-date-reunion-weekend-walk']],
] as const)('%i세 %s 카드는 걸은 주말 다음 월요일 08:05에 메시지로 열린다', (age, step, ids) => {
  const market = lifeMarkets[age === 29 ? 0 : 1]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('월요일', market.entryDate, world);
  const deadline = { day: game.account.startDay + 400, minute: TIME.afterClose };
  const card = blindDateWindows(age, game.account.startDay, deadline, ids, world.calendar).find(window => window.step === step);
  expect(card?.from.minute).toBe(TIME.preOpen);
  expect(new Date(`${world.calendar.dateOf(card!.from.day)}T00:00:00Z`).getUTCDay()).toBe(1);
  expect(BLIND_DATE_CARDS[step].text).toMatch(/^주말에 같이 걸은 사람(에게 메시지가 왔다|의 메시지다)\. “[^”]+요[.?]”$/);
});

it('새 판의 「앞으로도 만날까요」는 받은 지 14일까지 처음 문장, 15~42일에 답장을 미룬 문장을 보이고 그 뒤 닫혀 장 끝의 미응답과 같이 남는다', () => {
  const market = newStoryRelationshipMarket();
  const at = (days: number) => relationshipCard(market, undefined, days)!;
  const text = (days: number) => { const card = at(days); return card.open ? blindDateCardDetails(card.game, now(card.game))?.text : undefined; };
  const daysOf = (days: number) => { const card = at(days); return daysSinceReceived(card.game.world.calendar, card.window.from.day, card.day); };
  // 각 날수 이상인 첫 거래일에서 본다. 주말·휴장일이면 그다음 거래일이다.
  expect(text(0)).toBe(BLIND_DATE_CARDS.relationship.text);
  const lastEarly = (() => { let d = RELATIONSHIP_REPLY_DAYS.late - 1; while (daysOf(d) >= RELATIONSHIP_REPLY_DAYS.late) d--; return d; })();
  expect(text(lastEarly)).toBe(BLIND_DATE_CARDS.relationship.text);
  expect(text(RELATIONSHIP_REPLY_DAYS.late)).toBe(BLIND_DATE_RELATIONSHIP_LATE_TEXT);
  const lastLate = (() => { let d = RELATIONSHIP_REPLY_DAYS.last; while (daysOf(d) > RELATIONSHIP_REPLY_DAYS.last) d--; return d; })();
  expect(text(lastLate)).toBe(BLIND_DATE_RELATIONSHIP_LATE_TEXT);
  const closed = at(RELATIONSHIP_REPLY_DAYS.last + 1);
  expect(closed.open).toBe(false);
  expect(blindDateCardDetails(closed.game, { day: closed.day, minute: TIME.preOpen })?.id).not.toBe('relationship');
  // 닫힌 창은 장을 마칠 때 답하지 않은 판과 같은 기록(missed)으로 남는다. 서버도 같은 창 함수를 쓴다.
  const { calendar } = closed.game.world;
  const deadline = closed.game.life!.deadline;
  const windows = blindDateWindows(35, closed.game.account.startDay, deadline, RELATIONSHIP_IDS, calendar, closed.game.account);
  expect(blindDateMissedWindows(windows, deadline).map(w => blindDateFactId(w.step, 'missed'))).toContain('blind-date-relationship-missed');
  expect(closed.window.until.minute).toBe(TIME.wakeMinute);
});

it('예전 판의 「앞으로도 만날까요」는 그대로 판 끝까지 남는다', () => {
  const market = lifeMarkets[1]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('예전 판', market.entryDate, world);
  const deadline = { day: game.account.startDay + 400, minute: TIME.afterClose };
  const window = blindDateWindows(35, game.account.startDay, deadline, RELATIONSHIP_IDS, world.calendar).find(w => w.step === 'relationship');
  expect(window?.until).toEqual(deadline);
});

function closingCard(market: ReturnType<typeof seededLifeMarketsV3>[number], ids: string[], step: 'closing' | 'closing-visit') {
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('봄', market.entryDate, world);
  const facts: LifeFact[] = ids.map(id => ({ id, kind: 'choice', chapter: 1, age: 55, date: '2052-04-07', storyId: 'blind-date', text: id }));
  const progress = createChapterProgress('closing-check', { age: 67, target: 0, market }, game.account);
  playingSession(game, { ...progress, facts }, vi.fn(), async (_expected, next) => ({ ok: true, progress: next }));
  const window = blindDateWindows(67, game.account.startDay, game.life!.deadline, ids, world.calendar).find(window => window.step === step)!;
  game.account.at = { day: window.from.day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(window.from.day) - 1;
  sync(game.account, world, window.from);
  game.clock = { ...game.clock, game: window.from, real: Date.now() };
  return game;
}

it.each([
  ['예전 판', lifeMarkets[4]!, '처음 만났던 카페의 폐점 안내 사진이 왔다. 문을 닫기 전에 함께 들를까.', BLIND_DATE_CARDS['closing-visit'].text],
  ['새 판', seededLifeMarketsV3('a'.repeat(32))[4]!, BLIND_DATE_CLOSING_V3.invite, BLIND_DATE_CLOSING_V3.together],
] as const)('67세 폐점 카페는 %s에서 만나는 중인 사람의 연락과 함께 가는 약속으로 읽힌다', (_, market, invite, together) => {
  const dating = ['blind-date-weekend-yes', 'blind-date-relationship-dating'];
  expect(blindDateCardDetails(closingCard(market, dating, 'closing'), now(closingCard(market, dating, 'closing')))?.text).toBe(invite);
  const visit = closingCard(market, [...dating, 'blind-date-closing-together'], 'closing-visit');
  expect(blindDateCardDetails(visit, now(visit))).toMatchObject({ id: 'closing-visit', text: together });
  const alone = closingCard(market, [...dating, 'blind-date-closing-alone'], 'closing-visit');
  expect(blindDateCardDetails(alone, now(alone))?.text).not.toBe(BLIND_DATE_CLOSING_V3.together);
  const single = closingCard(market, ['blind-date-weekend-yes', 'blind-date-relationship-end'], 'closing');
  expect(blindDateCardDetails(single, now(single))?.text).toBe('동네를 지나다가 처음 소개팅했던 카페의 폐점 안내를 봤다.');
});

type StoryFact = readonly [age: 29 | 35, id: string];

function storyStepCard(market: (typeof lifeMarkets)[number], age: 29 | 35, entries: readonly StoryFact[], step: string) {
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('봄', market.entryDate, world);
  const ids = entries.map(([, id]) => id);
  const facts: LifeFact[] = entries.map(([factAge, id]) => ({
    id, kind: 'choice', chapter: factAge === 29 ? 1 : 2, age: factAge, date: factAge === 29 ? '2026-04-07' : '2032-01-31', storyId: 'blind-date', text: id,
  }));
  const progress = createChapterProgress('reunion-copy', { age, target: 0, market }, game.account);
  playingSession(game, { ...progress, chapter: age === 29 ? 1 : 2, facts }, vi.fn(), async (_expected, next) => ({ ok: true, progress: next }));
  const window = blindDateWindows(age, game.account.startDay, game.life!.deadline, ids, world.calendar).find(window => window.step === step);
  if (!window) return;
  game.account.at = { day: window.from.day, minute: TIME.wakeMinute - 1 };
  game.account.livingPaidThrough = world.calendar.epochDayOf(window.from.day) - 1;
  sync(game.account, world, window.from);
  game.clock = { ...game.clock, game: window.from, real: Date.now() };
  return blindDateCardDetails(game, now(game));
}

const CONNECTION_FACTS: StoryFact[] = ['offer-yes', 'weekend-yes', 'contact-yes', 'tea-yes', 'continue-weekend', 'weekend-walk-walk']
  .map(id => [29, `blind-date-${id}`] as const);
const RECONNECT_BRANCHES = [
  ['introduced', ['weekend-yes']],
  ['booked', ['weekend-yes', 'contact-yes']],
  ['yes', ['weekend-yes', 'contact-yes', 'tea-yes']],
  ['walk', ['weekend-yes', 'contact-walk', 'tea-walk']],
  ['no', ['weekend-yes', 'contact-yes', 'tea-no']],
  ['missed', ['weekend-yes', 'contact-yes', 'tea-missed']],
  ['reschedule', ['weekend-yes', 'contact-yes', 'tea-reschedule']],
] as const;
const firstChapter = (ids: readonly string[]): StoryFact[] => ids.map(id => [29, `blind-date-${id}`] as const);

// 새 판은 29·35세 만남이 시드에 따라 빠질 수 있으므로 해당 카드가 열리는 첫 시드를 쓴다
function newStoryMarketWith(index: 0 | 1, age: 29 | 35, entries: readonly StoryFact[], step: string) {
  for (let i = 1; i < 200; i++) {
    const market = seededLifeMarketsV3(i.toString(16).padStart(32, 'b'))[index]!;
    if (storyStepCard(market, age, entries, step)) return market;
  }
  throw new Error(`${step} 카드가 열리는 새 판 시드를 찾지 못했다`);
}

it('29세 「주말 뒤의 메시지」는 새 판에서 바빠서 가끔 보자는 말로 읽히고 예전 판은 그대로다', () => {
  const market = newStoryMarketWith(0, 29, CONNECTION_FACTS, 'connection');
  expect(storyStepCard(market, 29, CONNECTION_FACTS, 'connection')).toMatchObject({ id: 'connection', text: BLIND_DATE_REUNION_V3.connection });
  expect(storyStepCard(lifeMarkets[0]!, 29, CONNECTION_FACTS, 'connection')).toMatchObject({ id: 'connection', text: BLIND_DATE_CARDS.connection.text });
});

it.each(RECONNECT_BRANCHES)('35세 다시 온 연락은 새 판의 29세 %s 갈래에서 그 갈래의 첫 문장과 같은 메시지로 읽힌다', (key, ids) => {
  const entries = firstChapter(ids);
  const market = newStoryMarketWith(1, 35, entries, 'reconnect');
  const card = storyStepCard(market, 35, entries, 'reconnect');
  expect(card).toMatchObject({ id: 'reconnect', text: `${BLIND_DATE_REUNION_V3.reconnectFrom[key]} ${BLIND_DATE_REUNION_V3.reconnectMessage}` });
  expect(card?.actions.map(action => action.fact)).toEqual(BLIND_DATE_CARDS.reconnect.actions.map(action => action.fact));
  const old = storyStepCard(lifeMarkets[1]!, 35, entries, 'reconnect');
  expect(old?.text).toContain(BLIND_DATE_CARDS.reconnect.text);
  expect(old?.text).not.toContain(BLIND_DATE_REUNION_V3.reconnectFrom[key]);
});

it('35세 다시 만난 뒤의 연락은 새 판에서 이번 주말을 묻는 짧은 연락으로 읽히고 예전 판은 그대로다', () => {
  const entries: StoryFact[] = [...firstChapter(['weekend-yes', 'contact-yes', 'tea-yes']),
    [35, 'blind-date-reconnect-yes'], [35, 'blind-date-reunion-yes']];
  const market = newStoryMarketWith(1, 35, entries, 'reunion-follow-up');
  expect(storyStepCard(market, 35, entries, 'reunion-follow-up')).toMatchObject({ id: 'reunion-follow-up', text: BLIND_DATE_REUNION_V3.reunionFollowUp });
  expect(storyStepCard(lifeMarkets[1]!, 35, entries, 'reunion-follow-up')).toMatchObject({ id: 'reunion-follow-up', text: BLIND_DATE_CARDS['reunion-follow-up'].text });
});
