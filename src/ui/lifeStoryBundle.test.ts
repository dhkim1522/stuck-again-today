import { afterEach, expect, it, vi } from 'vitest';
import { CAREER_ENDING_MEMORIES } from '../data/careerStory.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE } from '../data/lifeCards.ts';
import { lifeMarkets, previousBalancedLifeMarkets, previousSeriesLifeMarkets } from '../data/lifeMarkets.ts';
import { HOUSEHOLD_FINAL, NEIGHBOR_BOOKED } from '../data/lifeStoryBundle.ts';
import { SHAREHOLDER_ATTENDED, SHAREHOLDER_BOOKED, SHAREHOLDER_COMPARED, SHAREHOLDER_READ, SHAREHOLDER_STOCK,
  SHAREHOLDER_STORY, SHAREHOLDER_TEMPLATE, shareholderDates } from '../data/shareholderStory.ts';
import { shareholderStoryCopy as shareholderCopy } from '../data/shareholderStoryCopy.ts';
import { TIME } from '../data/time.ts';
import { chapterDeadline, LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { chapterMarketCalendar, openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, leaseMoveTerms, type BundleStep } from '../engine/lifeStoryBundle.ts';
import { dailyRecord, livingCosts, sceneVariants, sync } from '../engine/player.ts';
import { Calendar } from '../engine/calendar.ts';

vi.stubGlobal('location', { hash: '' });
const { goToSleep, newGame, playState } = await import('./game.ts');
const { backSummary, totalNow } = await import('./back.ts');
const { blindDateAppointments, chooseBlindDateCard } = await import('./blindDate.ts');
const { endingFor, playingSession, resumeChapterStage } = await import('./chapterPlay.ts');
const chapterStore = await import('./chapterStore.ts');
const { bundleAppointments, bundleCardDetails, bundleWeekendOptions, chooseBundleCard, chooseBundleWeekend, finalHouseholdFact } = await import('./lifeStoryBundle.ts');
const { dailyAttention } = await import('./DailyAttention.tsx');
const { latestNews } = await import('./market.ts');
const { newsBetween, recentNews } = await import('./news.ts');
const { lifeStoryCardCandidates } = await import('./lifeStoryCards.ts');
const { lifeStoryEnding, lifeStoryTimeline } = await import('./lifeStoryEnding.ts');

afterEach(() => vi.restoreAllMocks());
const worlds = new Map(LIFE_AGES.map((age, index) => [age, openChapterMarket(lifeMarkets[index]!, HOLIDAYS)]));

function fixture(age: (typeof LIFE_AGES)[number], facts: LifeFact[] = [], marketSequence?: readonly ChapterMarket[]) {
  vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
  const index = LIFE_AGES.indexOf(age);
  const market = (marketSequence ?? lifeMarkets)[index]!;
  const { world } = market === lifeMarkets[index] ? worlds.get(age)! : openChapterMarket(market);
  const game = newGame('검수', market.entryDate, world);
  game.account.retired = age === 67;
  game.account.firstDayDinner = age === 29;
  const initial = { ...createChapterProgress('bundle-test', { age, target: 0, market }, game.account), facts };
  if (marketSequence) {
    // 앞선 장을 완료한 이력을 가진 저장으로 현재 나이를 연다.
    const cash = initial.startCash;
    initial.history = marketSequence.slice(0, index).map((market, index) => {
      const calendar = chapterMarketCalendar(market);
      const at = chapterDeadline(calendar, calendar.indexOf(market.entryDate));
      return {
        chapter: index + 1, age: LIFE_AGES[index]!, market, target: 0, startCash: cash, date: calendar.dateOf(at.day),
        choice: { id: 'continue', cost: 0 },
        quote: { at, target: 0, cashBefore: cash, cashAfter: cash, sales: [], proceeds: 0, repaid: 0, realized: 0 },
      };
    });
    initial.chapter = index + 1;
    initial.revision = index * 3;
    game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  }
  const writes: ChapterProgress[] = [];
  const write = async (_: unknown, progress: ChapterProgress) => {
    writes.push(progress);
    return { ok: true, progress } as const;
  };
  const session = playingSession(game, initial, vi.fn(), write);
  function go(at: GameTime) {
    if (game.account.at.day < at.day) {
      game.account.at = { day: at.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(at.day) - 1;
    }
    sync(game.account, world, at);
    game.clock = { ...game.clock, real: Date.now(), game: at };
  }
  function window(step: BundleStep) {
    return bundleWindows(age, game.account, game.life!.deadline, bundleFactIds(game.life!.facts), world.calendar)
      .find(window => window.step === step);
  }
  function reopen(saved: ChapterProgress & { play?: unknown }) {
    const play = saved.play as ReturnType<typeof playState>;
    return playingSession({ ...structuredClone(play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  return { game, session, go, window, writes, reopen };
}

it('사진 예약은 토요일에 찍은 사진으로 저장하고 쉬는 판은 다시 찍을 기회만 연다', async () => {
  const { game, go, window, writes, reopen } = fixture(29);
  const invite = window('photo-invitation')!;
  go(invite.from);
  await chooseBundleCard(game, invite.step, 'plan');
  const outing = window('photo-outing')!;
  expect(outing.weekendDate).toBe('2026-03-07');
  expect(bundleAppointments(game, invite.from)).toContainEqual({ id: 'photo-outing', date: '2026-03-07', title: outing.card.title });
  go(outing.from);
  expect(bundleCardDetails(game, outing.from).some(card => card.id === outing.step)).toBe(false);
  expect(bundleWeekendOptions(game, outing.from).map(option => option.place)).toEqual(['photo-solo', 'photo-group']);
  await expect(chooseBundleWeekend(game, 'photo-solo')).resolves.toEqual(outing.from);
  expect(game.life!.facts.at(-1)).toMatchObject({ id: 'photo-outing:solo', date: '2026-03-07', kind: 'activity' });
  expect(reopen(writes.at(-1)!).weekendVisit?.weekendPlace).toBe('photo-solo');
  const continued = fixture(35, [...game.life!.facts]);
  expect(continued.window('photo-return')).toBeTruthy();
  const rested = fixture(35, game.life!.facts.filter(fact => fact.id === 'photo-invitation:plan'));
  expect(rested.window('photo-return')).toBeTruthy();
  expect(fixture(45, [...rested.game.life!.facts]).window('photo-closing')).toBeUndefined();
});

it('월 첫날이 토요일이고 직전 금요일이 휴장해도 실제 첫 토요일을 예약한다', () => {
  const calendar = new Calendar('2031-01-01', [{ date: '2031-02-28', name: '검수 휴장' }]);
  const windows = bundleWindows(29, { startDay: 0, cards: [], holdings: {}, ledger: [] }, { day: 200, minute: 1200 }, ['photo-invitation:plan'], calendar);
  const outing = windows.find(window => window.step === 'photo-outing')!;
  expect(outing.weekendDate).toBe('2031-03-01');
  expect(calendar.dateOf(outing.from.day)).toBe('2031-02-27');
  expect(calendar.dateOf(outing.until.day)).toBe('2031-03-03');
});

it('집을 살펴본 뒤 실제 계약에서만 이사비와 월세가 확정되고 구 투룸 저장에는 중복 표시되지 않는다', async () => {
  const { game, go, window, writes, reopen } = fixture(35);
  const rent = livingCosts(game.account).rent;
  const renewal = window('household-renewal')!;
  go(renewal.from);
  await chooseBundleCard(game, renewal.step, 'view');
  const visit = window('lease-visit')!;
  go(visit.from);
  await chooseBundleWeekend(game, 'lease-visit');
  expect(livingCosts(game.account).rent).toBe(rent);
  expect(sceneVariants(game.account).home).toBeUndefined();
  const contract = window('lease-contract')!;
  go(contract.from);
  game.account.cash = leaseMoveTerms.cost - 1;
  const cash = game.account.cash;
  await expect(chooseBundleCard(game, contract.step, 'move')).resolves.toBeUndefined();
  expect(game.account.cash).toBe(cash);
  game.account.cash = leaseMoveTerms.cost * 2;
  await expect(chooseBundleCard(game, contract.step, 'move')).resolves.toMatchObject({ cash: -leaseMoveTerms.cost });
  expect(livingCosts(game.account).rent).toBe(rent + leaseMoveTerms.rentIncrease);
  expect(sceneVariants(reopen(writes.at(-1)!).account).home).toBe('tworoom');
  expect(game.account.ledger.filter(entry => entry.card === 'lease-contract')).toHaveLength(1);
  await expect(chooseBundleCard(game, contract.step, 'move')).resolves.toBeUndefined();
  const older = fixture(35);
  older.go(renewal.from);
  older.game.account.forks = [{ id: 'move-tworoom', day: older.game.account.startDay, choice: 'yes', pending: false }];
  expect(bundleCardDetails(older.game, renewal.from).find(card => card.id === renewal.step)?.actions.map(a => a.choice))
    .toEqual(['inspect', 'keep']);
});

it.each([0, 1] as const)('첫날 동기와 실제 저녁을 먹은 이력만 35세의 오랜 연락을 연다 (%s)', async pick => {
  const first = fixture(29);
  const dinnerAt = { day: first.game.account.startDay, minute: COWORKER_DINNER_MINUTE };
  first.go(dinnerAt);
  const dinner = first.game.account.cards.find(card => card.card === COWORKER_DINNER_ID)!;
  await first.game.commands!.decide({ kind: 'card', key: dinner.key, pick });
  const older = fixture(35, [...first.game.life!.facts]);
  expect(!!older.window('dinner-reconnect')).toBe(pick === 0);
});

it('동기와 실제로 다시 저녁을 먹으면 비용이 한 번 남고 다른 새 사건과 일대기에 함께 이어진다', async () => {
  const contacts: LifeFact[] = [
    { id: 'dinner-retirement:message', storyId: 'coworker-dinner', kind: 'choice', age: 55, chapter: 1, date: '2052-11-11', text: '은퇴 소식을 전했다.' },
    { id: 'career-handover-demonstrate', storyId: 'career', kind: 'activity', age: 55, chapter: 1, date: '2053-01-07', text: '일을 인계했다.' },
    { id: 'lease-contract:stay', storyId: 'home-lease', kind: 'choice', age: 35, chapter: 1, date: '2032-04-24', text: '집에 남기로 했다.' },
    { id: 'photo-outing:solo', storyId: 'photo-walk', kind: 'activity', age: 29, chapter: 1, date: '2026-03-07', text: '골목을 찍었다.' },
  ];
  const last = fixture(67, contacts);
  const dinner = last.window('dinner-later')!;
  last.go(dinner.from);
  last.game.account.cash = 17_999;
  await expect(chooseBundleCard(last.game, dinner.step, 'meet')).resolves.toBeUndefined();
  expect(last.game.account.cash).toBe(17_999);
  last.game.account.cash = 50_000;
  await expect(chooseBundleCard(last.game, dinner.step, 'meet')).resolves.toMatchObject({ cash: -18_000, minutes: 60 });
  expect(last.game.account.cash).toBe(32_000);
  expect(last.game.account.ledger.filter(entry => entry.card === 'dinner-later')).toHaveLength(1);
  const lease = last.window('lease-morning')!;
  last.go(lease.from);
  await chooseBundleCard(last.game, lease.step, 'tea');
  const trip = last.window('photo-old-place')!;
  last.go(trip.from);
  await chooseBundleCard(last.game, trip.step, 'revisit');
  expect(lifeStoryEnding(last.game.life!.facts)).toContain('두 사진을 나란히');
  expect(lifeStoryTimeline(last.game.life!.facts).filter(fact => fact.age === 67).map(fact => fact.id))
    .toEqual(['dinner-later:meet', 'lease-morning:tea', 'photo-old-place:revisit']);
});

it.each([0, 1, undefined] as const)('실제 첫 저녁 참석 선택(%s)만 다음 동기 연락을 열고 두 번째 식사 비용은 없다', async pick => {
  const { game, go, window } = fixture(29);
  go({ day: game.account.startDay, minute: COWORKER_DINNER_MINUTE });
  const dinner = game.account.cards.find(card => card.card === COWORKER_DINNER_ID)!;
  if (pick !== undefined) await game.commands!.decide({ kind: 'card', key: dinner.key, pick });
  else go({ day: game.account.startDay + 1, minute: TIME.wakeMinute });

  const followUp = window('coworker-dinner-message');
  expect(!!followUp).toBe(pick === 0);
  if (!followUp) return;
  go(followUp.from);
  const before = structuredClone(game.account);
  await expect(chooseBundleCard(game, followUp.step, 'reply')).resolves.toMatchObject({ minutes: 0, cash: 0 });
  expect(game.account).toEqual(before);
  expect(game.life!.facts.at(-1)?.id).toBe('coworker-dinner-message:reply');
});

it.each([['accompany', 120, '함께 병원에 다녀왔던'], ['share', 30, '통화로 정했던']] as const)(
  '45세 돌봄 %s 선택과 실제 활동은 한 트랜잭션으로 저장되고 노년엔 자기 진료만 다룬다', async (answer, minutes, memory) => {
    const first = fixture(45);
    const hospital = first.window('family-hospital-visit')!;
    const morning = { ...hospital.from, minute: TIME.wakeMinute };
    first.go(morning);
    await expect(first.game.commands!.skipToday(morning.day, false)).resolves.toEqual({
      ok: false, warning: '오늘 가족의 병원 일정에 시간을 낼 수 있어요.',
    });
    expect(first.writes).toHaveLength(0);
    first.go(hospital.from);
    const before = structuredClone(first.game.account);
    await expect(chooseBundleCard(first.game, hospital.step, answer)).resolves.toMatchObject({ minutes, cash: 0 });
    expect(first.writes).toHaveLength(1);
    expect(first.game.account.cash).toEqual(before.cash);
    expect(first.game.account.ledger).toEqual(before.ledger);
    expect(first.game.life!.facts.map(fact => [fact.id, fact.kind])).toEqual([
      [`family-hospital-visit-selection:${answer}`, 'choice'], [`family-hospital-visit:${answer}`, 'activity'],
    ]);
    expect(first.reopen(first.writes[0]!).life!.facts).toEqual(first.game.life!.facts);
    await expect(chooseBundleCard(first.game, hospital.step, answer)).resolves.toBeUndefined();

    const next = fixture(55, [...first.game.life!.facts]);
    const checkIn = next.window('family-check-in')!;
    next.go(checkIn.from);
    expect(bundleCardDetails(next.game, checkIn.from).find(card => card.id === checkIn.step)?.text).toContain(memory);
    await chooseBundleCard(next.game, checkIn.step, 'reply');
    expect(next.game.life!.facts.at(-1)).toMatchObject({ id: 'family-check-in:reply', kind: 'activity' });

    const oldAge = fixture(67, [...next.game.life!.facts]);
    const own = oldAge.window('family-own-appointment')!;
    oldAge.go(own.from);
    await chooseBundleCard(oldAge.game, own.step, answer === 'share' ? 'note' : 'ask');
    const ownFact = oldAge.game.life!.facts.at(-1)!;
    expect(ownFact.kind).toBe('choice');
    expect(ownFact.text).not.toContain('다녀왔다');
    expect(bundleAppointments(oldAge.game, own.from)).toEqual([]);
  },
);

it.each(['meet', 'skip', 'decline', 'greet'] as const)('67세 이웃의 %s 경로에서 예약과 실제 방문을 구분한다', async route => {
  const earlier = fixture(55);
  const intro = earlier.window('neighbor-introduction')!;
  earlier.go(intro.from);
  if (route !== 'greet') await chooseBundleCard(earlier.game, intro.step, 'exchange');
  const { game, go, window, reopen, writes } = fixture(67, [...earlier.game.life!.facts]);

  const invitation = window(route === 'greet' ? 'neighbor-greeting' : 'neighbor-contact')!;
  go(invitation.from);
  expect(bundleAppointments(game, invitation.from)).toEqual([]);
  if (route === 'greet' || route === 'decline') {
    await chooseBundleCard(game, invitation.step, route === 'greet' ? 'greet' : 'pass');
    expect(window('neighbor-meeting')).toBeUndefined();
    return;
  }
  expect(bundleCardDetails(game, invitation.from).find(card => card.id === invitation.step)?.text).toMatch(/11월 \d+일/);
  await chooseBundleCard(game, invitation.step, 'schedule');
  expect(game.life!.facts.at(-1)).toMatchObject({ id: NEIGHBOR_BOOKED, kind: 'choice' });
  const appointment = window('neighbor-meeting')!;
  const scheduled = [{ id: 'neighbor-meeting', title: '이웃과 만나기', minute: 16 * 60 + 30 }];
  expect(bundleAppointments(reopen(writes.at(-1)!), invitation.from)).toMatchObject(scheduled);
  const morning = { ...appointment.from, minute: TIME.wakeMinute };
  go(morning);
  if (route === 'skip') {
    const commands = game.commands!;
    const scheduledWriteCount = writes.length;
    await expect(commands.skipToday(morning.day, false)).resolves.toEqual({ ok: false, warning: '오늘 16:30 · 이웃과 만나기' });
    expect(game.clock.game).toEqual(morning);
    expect(writes).toHaveLength(scheduledWriteCount);
    expect(bundleAppointments(game, morning)).toMatchObject(scheduled);
    await expect(commands.skipToday(morning.day, true)).resolves.toMatchObject({ ok: true });
    expect(bundleAppointments(game, game.clock.game)).toEqual([]);
    expect(game.life!.facts.at(-1)).toMatchObject({ id: 'neighbor-meeting:missed', kind: 'result' });
    await game.persist!();
    expect(game.life!.facts.filter(fact => fact.id === 'neighbor-meeting:missed')).toHaveLength(1);
    return;
  }
  go(appointment.from);
  expect(lifeStoryCardCandidates(game, appointment.from)[0]?.id).toBe(appointment.step);
  const before = game.account.cash;
  await chooseBundleCard(game, appointment.step, 'meet');
  expect(game.account.cash).toBe(before);
  expect(game.life!.facts.at(-1)).toMatchObject({ id: 'neighbor-meeting:meet', kind: 'activity' });
  expect(bundleAppointments(game, appointment.from)).toEqual([]);
});

it('살림 카드가 실제 월세·현금·손익을 읽고 마지막 주 주문과 결과는 실제 장부를 읽는다', async () => {
  const { game, go, window } = fixture(45);
  const budgeting = window('household-book-and-account')!;
  go(budgeting.from);
  game.account.forks = [{ id: 'move-tworoom', choice: 'yes', day: game.account.startDay, pending: false }];
  game.account.cash = -123_000;
  const card = () => bundleCardDetails(game, budgeting.from).find(item => item.id === budgeting.step)?.text;
  expect(card()).toMatch(/850,000원.*−123,000원.*매매한 기록/);
  game.account.everBought = true;
  game.account.realized = -23_000;
  expect(card()).toContain('이번 장에서 투자로 23,000원을 잃었다.');
  game.account.realized = 14_500;
  expect(card()).toContain('이번 장에서 투자로 14,500원을 벌었다.');
  game.account.realized = 0;
  expect(card()).toContain('투자 손익은 0원');

  const last = fixture(67);
  const finalWeek = last.window('household-final-week')!;
  expect(finalWeek.from.day).toBe(last.game.life!.deadline.day - 4);
  last.go(finalWeek.from);
  const account = structuredClone(last.game.account);
  await expect(chooseBundleCard(last.game, finalWeek.step, 'check')).resolves.toMatchObject({ cash: 0, openInvestment: true });
  expect(last.game.account).toEqual(account);
  expect(last.game.life!.facts.at(-1)?.id).toBe('household-final-week:check');

  const deadline = last.game.life!.deadline;
  const result = finalHouseholdFact(last.game, account, { ...account, cash: -22_000 }, deadline.day)!;
  expect(result.text).toContain('직접 체결한 주문은 없었다.');
  expect(result.text).toContain('매매 없이');
  expect(result.text).toContain('−22,000원');

  const receipt = { ...finalWeek.from, kind: 'buy' as const, amount: -100, stock: 'mirae-chips', qty: 1 };
  account.ledger.push(receipt);
  const after = finalHouseholdFact(last.game, account, { ...account, everBought: true, realized: 120, cash: 115_000 }, deadline.day)!;
  expect(after.text).toContain('마지막 주에 주문 1건이 체결됐다.');
  expect(after.text).toContain('투자 손익 120원, 정산 후 순자산 115,000원');
  expect(lifeStoryEnding([after])).toBe('오늘은 천천히 하루를 시작해도 된다.');
  const handover: LifeFact = { ...after, id: 'career-handover-share', storyId: 'career',
    chapter: 4, age: 55, date: '2053-01-07' };
  expect(lifeStoryEnding([handover, after])).toBe(CAREER_ENDING_MEMORIES.share);
  expect(lifeStoryTimeline([handover, after])).toContain(after);
  const visit: LifeFact = { ...result, id: 'neighbor-meeting:meet', storyId: 'neighbor', kind: 'activity', date: '2064-11-25', text: '이웃을 만났다.' };
  expect(lifeStoryEnding([handover, ...last.game.life!.facts, visit, after])).toBe(CAREER_ENDING_MEMORIES.share);
  expect(lifeStoryTimeline([...last.game.life!.facts, visit, after]).map(fact => fact.id)).toEqual([
    visit.id, 'household-final-week:check', HOUSEHOLD_FINAL,
  ]);
});

it.each([true, false])('67세에 이웃 만남이 %s일 때 장과 날짜 순서 및 같은 날짜의 입력 순서를 지킨다', met => {
  const oldAge = { chapter: 5, age: 67, text: '기록' };
  const early: LifeFact = { ...oldAge, id: 'life-card-early', storyId: 'life-card', kind: 'choice', date: '2064-02-02' };
  const family: LifeFact = { ...oldAge, id: 'family-own-appointment:ask', storyId: 'family-care', kind: 'choice', date: '2064-05-12' };
  const book: LifeFact = { ...oldAge, id: NEIGHBOR_BOOKED, storyId: 'neighbor', kind: 'choice', date: '2064-11-03' };
  const sameDay: LifeFact = { ...book, id: 'life-card-1', storyId: 'life-card' };
  const visit: LifeFact = { ...book, id: 'neighbor-meeting:meet', kind: 'activity', date: '2064-11-25' };
  const last: LifeFact = { ...oldAge, id: HOUSEHOLD_FINAL, storyId: 'household', kind: 'result', date: '2065-01-13' };
  const handover: LifeFact = { ...oldAge, chapter: 4, age: 55, id: 'career-handover-share', storyId: 'career', kind: 'activity', date: '2053-01-07' };
  const earlier: LifeFact = { ...handover, id: 'family-check-in:reply', storyId: 'family-care', date: '2052-09-09' };
  const facts = [last, sameDay, earlier, family, book, handover, early, ...(met ? [visit] : [])];
  const oldAgeTimeline = [early, family, sameDay, book, ...(met ? [visit] : []), last];
  expect(lifeStoryTimeline(facts)).toEqual([earlier, handover, ...oldAgeTimeline]);
});

it.each([
  { markets: lifeMarkets, eve: '2064-08-27', next: '2064-08-29', closure: '2064-08-28', deadlineDay: 265, cafe: 'visit' },
  { markets: previousSeriesLifeMarkets, eve: '2064-07-07', next: '2064-07-09', closure: '2064-07-08', deadlineDay: 265, cafe: 'miss' },
  { markets: previousBalancedLifeMarkets, eve: '2064-08-27', next: '2064-08-28', closure: undefined, deadlineDay: 266, cafe: 'decline' },
] as const)('67세 $eve → $next 뒤에도 약속과 마지막 20시 정산을 그 저장의 시장 달력으로 잇는다', async ({
  markets, eve, next, closure, deadlineDay, cafe,
}) => {
  const { game, session, go, writes, reopen } = fixture(67, [
    { id: 'blind-date-weekend-yes', storyId: 'blind-date', kind: 'activity', chapter: 1, age: 29, date: '2026-01-17', text: '서로 만났다.' },
    { id: 'neighbor-introduction:exchange', storyId: 'neighbor', kind: 'choice', chapter: 4, age: 55, date: '2052-10-14', text: '연락처를 받았다.' },
  ], markets);
  const { calendar } = game.world;
  const dateAt = (date: string, minute: number) => ({ day: calendar.indexOf(date), minute });
  const beforeClose = dateAt(eve, TIME.afterClose - 1);
  const close = { ...beforeClose, minute: TIME.afterClose };
  go(beforeClose);
  expect(dailyRecord(game.account, close.day)).toBeUndefined();
  await expect(game.commands!.dailyStop(close.day)).resolves.toMatchObject({ stop: { kind: 'settlement', at: close } });
  expect(dailyRecord(game.account, close.day)?.date).toBe(eve);
  const fromTotal = totalNow(game, close);
  expect(goToSleep(game, { day: close.day })).toEqual(close);
  await game.persist!();
  const wake = dateAt(next, TIME.wakeMinute);
  vi.spyOn(chapterStore, 'loadChapter').mockResolvedValue({ ok: true, progress: writes.at(-1)! });
  const reopened = await resumeChapterStage(vi.fn(), undefined, true);
  if (!reopened.ok || reopened.stage?.phase !== 'playing') throw new Error('67세 저장 복귀 실패');
  expect(reopened.stage.game.clock.game).toEqual(wake);
  expect(reopened.stage.game.world.calendar.dateOf(wake.day)).toBe(next);
  expect(game.account.days.filter(day => day.date === eve)).toHaveLength(1);
  if (closure) {
    expect(calendar.indexOf(closure)).toBe(-1);
    expect(backSummary(game, { from: close, fromTotal, weekend: true }, wake)).toMatchObject({
      weekdayClosure: true, when: expect.stringContaining('거래소 임시 휴장'),
    });
  }

  const invitations = dateAt('2064-11-03', 9 * 60);
  go(invitations);
  expect(await chooseBlindDateCard(game, 'closing', 'alone')).toBeTruthy();
  expect(await chooseBundleCard(game, 'neighbor-contact', 'schedule')).toBeTruthy();
  const resumed = reopen(writes.at(-1)!);
  expect(blindDateAppointments(resumed, invitations)).toEqual([expect.objectContaining({ id: 'closing-visit', date: '2064-11-17', minute: 1080 })]);
  expect(bundleAppointments(resumed, invitations)).toEqual([expect.objectContaining({ id: 'neighbor-meeting', date: '2064-11-25', minute: 990 })]);

  const visit = dateAt('2064-11-17', 1080);
  if (cafe !== 'miss') {
    go(visit);
    if (cafe === 'visit') {
      expect(await chooseBlindDateCard(game, 'closing-visit', 'reschedule')).toMatchObject({ cash: 0 });
      expect(blindDateAppointments(reopen(writes.at(-1)!), visit)).toEqual([
        expect.objectContaining({ id: 'closing-visit', date: '2064-11-18', minute: 1080 }),
      ]);
      go(dateAt('2064-11-18', 1080));
    }
    expect(await chooseBlindDateCard(game, 'closing-visit', cafe === 'visit')).toMatchObject({ cash: cafe === 'visit' ? -12_000 : 0 });
  }
  const neighbor = dateAt('2064-11-25', TIME.wakeMinute);
  go(neighbor);
  expect(blindDateAppointments(game, neighbor)).toEqual([]);
  await expect(game.commands!.skipToday(neighbor.day, false)).resolves.toEqual({ ok: false, warning: '오늘 16:30 · 이웃과 만나기' });
  await expect(game.commands!.skipToday(neighbor.day, true)).resolves.toMatchObject({ ok: true, at: dateAt('2064-11-26', TIME.wakeMinute) });
  expect(reopen(writes.at(-1)!).life!.facts.at(-1)).toMatchObject({ id: 'neighbor-meeting:missed', kind: 'result', date: '2064-11-25' });

  const deadline = dateAt('2065-01-13', TIME.afterClose);
  expect(game.life!.deadline).toEqual({ day: deadlineDay, minute: TIME.afterClose });
  go({ ...deadline, minute: TIME.afterClose - 1 });
  await expect(session.finishLife()).resolves.toEqual({ ok: false, reason: 'beforeDeadline' });
  go(deadline);
  expect(dailyRecord(game.account, deadline.day)?.date).toBe('2065-01-13');
  const result = await session.finishLife();
  if (!result.ok) throw new Error(result.reason);
  const { progress } = result.stage;
  expect(isChapterProgress(progress)).toBe(true);
  expect(progress).toMatchObject({ settlement: { date: '2065-01-13', quote: { at: deadline } } });
  const ending = endingFor(result.stage)!;
  expect(ending.chapters.map(chapter => chapter.age)).toEqual(LIFE_AGES);
  expect(ending.chapters.at(-1)?.date).toBe('2065-01-13');
  const cafeId = { visit: 'alone', miss: 'missed', decline: 'no' }[cafe];
  const timeline = lifeStoryTimeline(ending.facts);
  expect(timeline.slice(-3)).toMatchObject([
    { id: `blind-date-closing-visit-${cafeId}`, date: cafe === 'visit' ? '2064-11-18' : '2064-11-17' },
    { id: 'neighbor-meeting:missed', date: '2064-11-25' },
    { id: HOUSEHOLD_FINAL, date: '2065-01-13' },
  ]);
  expect(lifeStoryEnding(ending.facts)).toContain({ visit: '혼자 차를 마시며', miss: '끝내 가지 못했다', decline: '가지 않기로 했다' }[cafe]);
}, 60_000);

it('공개일 직전 1주로 예약하고 90분을 써서 참석한 결과를 복귀 후에도 보존한다', async () => {
  const { game, go, window, writes, reopen } = fixture(35);
  const offer = window('shareholder-reservation')!;
  const tradeAt = { ...offer.from, minute: offer.from.minute - 1 };
  go(tradeAt);
  await expect(game.commands!.trade({ at: tradeAt, stock: SHAREHOLDER_STOCK, qty: 1, side: 'buy', pay: 'cash' }))
    .resolves.toMatchObject({ ok: true });
  expect(game.life!.facts).toEqual([]);

  const result = await game.commands!.dailyStop(offer.from.day);
  expect(result?.stop).toMatchObject({ kind: 'news', at: offer.from, id: `${SHAREHOLDER_TEMPLATE}:announcement` });
  const arrived = reopen(writes.at(-1)!);
  expect(arrived.dailyArrival).toMatchObject({ at: offer.from, articles: [`${SHAREHOLDER_TEMPLATE}:announcement`] });
  expect(recentNews(offer.from, 1, game.world).flatMap(group => group.items)
    .filter(entry => entry.item.template === SHAREHOLDER_TEMPLATE)).toMatchObject([{
    item: {
      body: '영화공장은 잠정 집계에서 할인 상영 관객이 늘었다고 밝혔다. 주주총회 일정도 공개했다.',
    },
  }]);
  const choices = bundleCardDetails(game, offer.from).find(card => card.id === offer.step)!;
  expect(choices.actions.map(action => action.choice)).toEqual(['reserve', 'read', 'skip']);
  expect(choices.actions[0]).toMatchObject({ label: '주총 참석 예약' });
  expect(choices.text).toBe(shareholderCopy.reservation.text);
  expect(choices.details).toEqual([
    { label: '주총 일시', value: '4월 12일(월) 10:00', emphasis: true },
    { label: '참석 조건', value: '4월 5일(월) 10:00 직전에 영화공장 1주 이상 보유' },
  ]);
  expect(choices.status).toBeUndefined();
  expect(bundleAppointments(game, offer.from)).toEqual([]);
  await chooseBundleCard(game, offer.step, 'reserve');
  expect(game.life!.facts).toMatchObject([{
    id: SHAREHOLDER_BOOKED, kind: 'choice', text: expect.stringContaining('주총 참석을 예약했다. 주총 일시 4월 12일(월) 10:00'),
  }]);
  const meeting = window('shareholder-meeting')!;
  const booked = reopen(writes.at(-1)!);
  expect(bundleAppointments(booked, offer.from)).toContainEqual({
    id: meeting.step, date: shareholderDates.meeting.date, title: shareholderCopy.meeting.appointmentTitle, minute: 600,
  });
  const morning = { ...meeting.from, minute: TIME.wakeMinute };
  go(morning);
  expect(dailyAttention(game, morning, []).appointments).toMatchObject([
    { id: meeting.step, action: { cost: 0, minutes: 90 } },
  ]);
  const leap = await game.commands!.dailyStop(morning.day);
  expect(leap?.stop).toMatchObject({ id: meeting.step, at: meeting.from });
  const cash = game.account.cash;
  await expect(chooseBundleCard(game, meeting.step, 'attend')).resolves.toMatchObject({
    to: { ...meeting.from, minute: 690 }, minutes: 90, cash: 0, after: expect.stringContaining(shareholderCopy.meeting.answer),
  });
  expect(game.account.cash).toBe(cash);
  expect(game.account.ledger.some(entry => entry.card === meeting.step)).toBe(false);
  expect(bundleAppointments(reopen(writes.at(-1)!), meeting.from)).toEqual([]);
  await expect(chooseBundleCard(game, meeting.step, 'attend')).resolves.toBeUndefined();

  const earnings = window('shareholder-earnings')!;
  go(earnings.from);
  const card = bundleCardDetails(game, earnings.from).find(item => item.id === earnings.step);
  expect(card?.text).toContain(shareholderCopy.earningsNews.questioned);
  expect(card?.text).not.toContain(shareholderCopy.earningsNews.read);
  await chooseBundleCard(game, earnings.step, 'acknowledge');
  const older = fixture(45, [...game.life!.facts]);
  const compare = older.window('shareholder-comparison')!;
  older.go(compare.from);
  expect(bundleCardDetails(older.game, compare.from).find(item => item.id === compare.step)?.text)
    .toContain(shareholderCopy.earningsNews.questioned);
  await chooseBundleCard(older.game, compare.step, 'compare');
  expect(lifeStoryTimeline(older.game.life!.facts).map(fact => fact.id)).toEqual([SHAREHOLDER_ATTENDED, SHAREHOLDER_COMPARED]);
});

it.each(['skip', 'missed', 'declined'] as const)('주총 안내나 약속을 %s한 판도 공개 자료를 읽을 수 있다', async outcome => {
  const { game, go, window, writes, reopen } = fixture(35);
  const offer = window('shareholder-reservation')!;
  if (outcome !== 'skip') {
    const before = { ...offer.from, minute: 599 };
    go(before);
    await game.commands!.trade({ at: before, stock: SHAREHOLDER_STOCK, qty: 1, side: 'buy', pay: 'cash' });
  }
  go(offer.from);
  await chooseBundleCard(game, offer.step, outcome === 'skip' ? 'skip' : 'reserve');
  const meeting = window('shareholder-meeting');
  if (outcome === 'declined') {
    go(meeting!.from);
    await chooseBundleCard(game, meeting!.step, 'skip');
  }
  if (outcome === 'skip') expect(meeting).toBeUndefined();

  const reading = window('shareholder-reading')!;
  const lastStart = { ...reading.until, minute: reading.until.minute - 1 };
  go(lastStart);
  await game.persist!();
  expect(window('shareholder-earnings')).toBeUndefined();
  expect(game.life!.facts.some(fact => fact.id === 'shareholder-meeting:missed')).toBe(outcome === 'missed');
  const cash = game.account.cash;
  await expect(chooseBundleCard(game, reading.step, 'read')).resolves.toMatchObject({
    minutes: 15, cash: 0, to: { ...lastStart, minute: lastStart.minute + 15 },
  });
  expect(game.account.cash).toBe(cash);
  const resumed = reopen(writes.at(-1)!);
  expect(resumed.life!.facts.some(fact => fact.id === SHAREHOLDER_READ[1])).toBe(true);
  expect(resumed.account.days.some(day => day.day === lastStart.day)).toBe(true);
  const earnings = window('shareholder-earnings')!;
  expect(bundleCardDetails(game, game.account.at).find(card => card.id === earnings.step)?.text).toContain(shareholderCopy.earningsNews.read);
  expect(fixture(45, [...game.life!.facts]).window('shareholder-comparison')).toBeDefined();
  expect(lifeStoryTimeline(game.life!.facts).map(fact => fact.id)).toEqual([SHAREHOLDER_READ[1]]);
});

it('자격 기준 시각의 주문은 예약을 열지 않으며 선택 없이 넘긴 판은 후속과 일대기가 비어 있다', async () => {
  const { game, go, window } = fixture(35);
  const offer = window('shareholder-reservation')!;
  go(offer.from);
  const choices = bundleCardDetails(game, offer.from).find(card => card.id === offer.step)!;
  expect(choices.actions.map(action => action.choice)).toEqual(['read', 'skip']);
  expect(choices.text).toBe(shareholderCopy.reservation.text);
  expect(choices.status).toBe(shareholderCopy.reservation.ineligible);
  await expect(game.commands!.trade({ at: offer.from, stock: SHAREHOLDER_STOCK, qty: 1, side: 'buy', pay: 'cash' }))
    .resolves.toMatchObject({ ok: true });
  expect(bundleCardDetails(game, offer.from).find(card => card.id === offer.step)?.actions.some(a => a.choice === 'reserve')).toBe(false);
  await expect(chooseBundleCard(game, offer.step, 'reserve')).resolves.toBeUndefined();

  const reading = window('shareholder-reading')!;
  go(reading.until);
  await game.persist!();
  expect(game.life!.facts.map(fact => fact.id)).toEqual(['shareholder:trade:35:buy']);
  expect(lifeStoryTimeline(game.life!.facts).map(fact => fact.text)).toEqual([shareholderCopy.retrospect.trade('영화공장', 1, 'buy')]);
  expect(fixture(45, [...game.life!.facts]).window('shareholder-comparison')).toBeUndefined();
  expect(lifeStoryTimeline([])).toEqual([]);
});

it('같은 날 공개되는 실적은 거래·활동이나 시장 시세와 독립적이며 오후 일반 공시 순서도 지킨다', () => {
  const { game } = fixture(35);
  const day = game.world.calendar.indexOf(shareholderDates.earnings.date);
  const at = { day, minute: shareholderDates.earnings.minute };
  const before = { ...at, minute: at.minute - 1 };
  const original = game.world.day(day);
  const afternoon = { ...original.news[0]!, stock: SHAREHOLDER_STOCK, id: 'market-afternoon', date: original.date, minute: 900 };
  const realDay = game.world.day.bind(game.world);
  const priced = game.world.price(SHAREHOLDER_STOCK, at);
  vi.spyOn(game.world, 'day').mockImplementation(n => n === day ? { ...original, news: [afternoon] } : realDay(n));
  expect(recentNews(before, 1, game.world).flatMap(group => group.items)).toEqual([]);
  expect(newsBetween(before, at, game.world).map(entry => entry.item)).toMatchObject([
    { id: `${SHAREHOLDER_TEMPLATE}:earnings`, title: shareholderCopy.earningsNews.title, body: shareholderCopy.earningsNews.text },
  ]);
  expect(latestNews(SHAREHOLDER_STOCK, { day, minute: 899 }, game.world)?.item.id).toBe(`${SHAREHOLDER_TEMPLATE}:earnings`);
  expect(latestNews(SHAREHOLDER_STOCK, { day, minute: 900 }, game.world)?.item).toEqual(afternoon);
  expect(game.world.day(day).news).toEqual([afternoon]);
  expect(game.world.price(SHAREHOLDER_STOCK, at)).toBe(priced);
  expect(game.life!.facts.filter(fact => fact.storyId === SHAREHOLDER_STORY)).toEqual([]);
});
