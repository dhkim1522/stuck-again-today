import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import {
  REUNION_DATING, REUNION_FOLLOW_UP_DATING, REUNION_FOLLOW_UP, REUNION_FRIEND, REUNION_RELATIONSHIP_MISSED, REUNION_STORY,
  RUNNING_DATING, RUNNING_ENDED, RUNNING_FOLLOW_UP, RUNNING_FOLLOW_UP_DATING, RUNNING_FOLLOW_UP_FRIEND, RUNNING_STORY,
} from '../data/romanceStoryCopy.ts';
import { TIME } from '../data/time.ts';
import type { WeekendPlace } from '../data/weekend.ts';
import { blindDateWindows } from '../engine/blindDateWindows.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { backSummary, weekendAwayFor } = await import('./back.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { dailyAttention } = await import('./DailyAttention.tsx');
const { goToSleep, newGame, playState } = await import('./game.ts');
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { bundleAppointments, bundleCardDetails, bundleWeekendOptions, chooseBundleCard, chooseBundleWeekend } = await import('./lifeStoryBundle.ts');
const { lifeStoryEnding, lifeStoryTimeline } = await import('./lifeStoryEnding.ts');
const { canRaceWeekend, chooseRaceWeekend } = await import('./weekendRace.ts');

afterEach(() => vi.restoreAllMocks());

const worlds = LIFE_AGES.map((_, index) => openChapterMarket(lifeMarkets[index]!, HOLIDAYS));

function scenario(age: (typeof LIFE_AGES)[number], facts: readonly LifeFact[] = [], markets = lifeMarkets) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index]!;
  const { world } = markets === lifeMarkets ? worlds[index]! : openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  game.account.retired = age === 67;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const initial = { ...createChapterProgress('romance-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [...facts] };
  expect(isChapterProgress(initial)).toBe(true);
  const writes: { progress: ChapterProgress; input?: LifeInput }[] = [];
  const write = async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
    writes.push({ progress, input });
    return { ok: true, progress } as const;
  };
  const session = playingSession(game, initial, vi.fn(), write);
  function at(time: GameTime) {
    if (game.account.at.day < time.day) {
      game.account.at = { day: time.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(time.day) - 1;
    }
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  function window(step: BundleStep) {
    return bundleWindows(age, game.account, game.life!.deadline, bundleFactIds(game.life!.facts), world.calendar)
      .find(window => window.step === step);
  }
  function reopen() {
    const saved = writes.at(-1)!.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    return playingSession({ ...structuredClone(saved.play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  async function choose(step: BundleStep, choice: BundleChoice) {
    const from = window(step)!.from;
    at(from);
    return chooseBundleCard(game, step, choice);
  }
  async function weekend(step: BundleStep, place: WeekendPlace) {
    const from = window(step)!.from;
    at(from);
    expect(await chooseBundleWeekend(game, place)).toEqual(from);
  }
  return { at, choose, game, reopen, session, weekend, window, writes };
}

function lifeFact(id: string, storyId: string, age: (typeof LIFE_AGES)[number], date: string, kind: LifeFact['kind'] = 'choice'): LifeFact {
  return { id, storyId, kind, age, date, chapter: LIFE_AGES.indexOf(age) + 1, text: id };
}

it('29세 지안과 두 번 달리고 산책한 실제 기록에만 교제와 친구 선택이 열린다', async () => {
  const run = scenario(29);
  const { game } = run;
  expect(run.window('running-first-run')).toBeUndefined();
  expect(run.window('running-relationship')).toBeUndefined();
  const offer = run.window('running-offer')!;
  expect(game.world.calendar.dateOf(offer.from.day)).toBe('2026-07-13');
  run.at(offer.from);
  expect(bundleCardDetails(game, offer.from).find(card => card.id === offer.step)?.text).toContain('7월 18일(토)');
  expect(await run.choose('running-offer', 'yes')).toMatchObject({ cash: 0, minutes: 0 });
  const meeting = run.window('running-first-run')!;
  expect(run.window('running-second-offer')).toBeUndefined();
  expect(bundleAppointments(run.reopen(), offer.from)).toContainEqual({
    id: 'running-first-run', date: '2026-07-18', title: '동네에서 함께 달리기', availableDate: '2026-07-17',
  });
  const morning = { ...meeting.from, minute: TIME.wakeMinute };
  expect(dailyAttention(game, morning, []).appointments.map(item => item.id)).toContain('running-first-run');
  expect(dailyAttention(game, offer.from, []).appointments.map(item => item.id)).not.toContain('running-first-run');
  run.at(meeting.from);
  game.account.cash = -200;
  expect(bundleWeekendOptions(game, meeting.from)).toMatchObject([{ place: 'running-first-run', cost: 0, affordable: true }]);
  await expect(chooseBundleWeekend(game, 'running-first-run')).resolves.toEqual(meeting.from);
  const after = run.reopen();
  expect(after.life!.facts).toContainEqual(expect.objectContaining({
    id: 'running-first-run:yes', age: 29, kind: 'activity', date: '2026-07-18', personId: 'jian', storyId: RUNNING_STORY,
  }));
  expect(weekendAwayFor(after, after.clock.game)?.weekendPlace).toBe('running-first-run');
  expect(after.account.ledger.some(entry => entry.card === 'running-first-run')).toBe(false);
  expect(await chooseBundleWeekend(game, 'running-first-run')).toBeUndefined();

  expect(await run.choose('running-second-offer', 'yes')).toMatchObject({ cash: 0 });
  expect(run.window('running-schedule')).toBeUndefined();
  await run.weekend('running-second-run', 'running-second-run');
  expect(await run.choose('running-schedule', 'yes')).toMatchObject({ cash: 0 });
  expect(run.window('running-relationship')).toBeUndefined();
  await run.weekend('running-walk', 'running-walk');
  expect(run.window('running-relationship')?.choices).toEqual(['dating', 'friend', 'defer']);
  expect(await run.choose('running-relationship', 'dating')).toMatchObject({ cash: 0 });
  expect(run.reopen().life!.facts.find(fact => fact.id === RUNNING_DATING)?.text).toContain('교제를 시작했다');
  expect(chapterInterludeShots(29, game.life!.facts).some(shot => shot.text.includes('지안과 서로의 마음'))).toBe(true);
});

it.each(['park', undefined] as const)('예약일에 %s를 선택한 판은 다른 활동과 놓침을 구분하며 실제 만남이 생기지 않는다', async place => {
  const run = scenario(29);
  await run.choose('running-offer', 'yes');
  const { game } = run;
  const { from, until, step } = run.window('running-first-run')!;
  run.at(from);
  const fromTotal = game.account.cash;
  expect(goToSleep(game, { day: from.day, weekendPlace: place })).toEqual(from);
  await game.persist!();
  const reopened = run.reopen();
  const outcome = `${step}:${place ? 'no' : 'missed'}`;
  expect(reopened.life!.facts.find(fact => fact.id === outcome)).toMatchObject({
    kind: place ? 'choice' : 'result', date: '2026-07-18', personId: 'jian',
  });
  expect(reopened.life!.facts.filter(fact => fact.id === outcome)).toHaveLength(1);
  expect(reopened.account.ledger.some(entry => entry.card === step)).toBe(false);
  expect(run.window('running-second-offer')).toBeUndefined();
  expect(bundleAppointments(reopened, until)).toEqual([]);
  expect(backSummary(reopened, { from, fromTotal, weekend: true, weekendPlace: place }, until).happened)
    .toContainEqual(expect.objectContaining({ text: expect.stringContaining(place ? '다른 주말 활동' : '첫 주말은 지나갔다') }));
  expect(scenario(35, reopened.life!.facts).window('running-reconnect')).toBeUndefined();
});

it.each([
  [29, 'running-offer', 'running-first-run', 'running-second-offer'],
  [35, 'reunion-offer', 'reunion-wedding', 'reunion-contact'],
] as const)('%s세 예약 주말에는 경마가 함께 열리며 확정한 경주만 다른 활동으로 저장된다',
  async (age, offered, appointment, followUp) => {
    const run = scenario(age);
    await run.choose(offered, 'yes');
    const { game } = run;
    const { from, until } = run.window(appointment)!;
    run.at(from);
    game.account.cash = 3_000;
    const cashBefore = game.account.cash;
    const writesBefore = run.writes.length;
    expect(bundleWeekendOptions(game, from)).toMatchObject([{ place: appointment, romanceAppointment: true }]);
    expect(canRaceWeekend(game, from)).toBe(true);
    expect(await chooseRaceWeekend(game, from.day, { horse: 3, stake: 5_000 })).toBeUndefined();
    expect(run.writes).toHaveLength(writesBefore);
    expect(game.account.cash).toBe(cashBefore);
    expect(bundleAppointments(game, from).some(entry => entry.id === appointment)).toBe(true);
    expect(game.account.ledger.some(entry => entry.kind === 'race')).toBe(false);

    const choice = { horse: null, stake: 0 } as const;
    const result = await chooseRaceWeekend(game, from.day, choice);
    expect(result).toMatchObject({ net: 0 });
    expect(run.writes.at(-1)?.input).toEqual({ kind: 'race', at: from, choice });
    expect(await chooseRaceWeekend(game, from.day, choice)).toBeUndefined();
    const after = run.reopen();
    expect(after.weekendVisit).toMatchObject({ weekendPlace: 'racecourse', race: result });
    expect(after.clock.game).toEqual(until);
    expect(after.life!.facts.filter(fact => fact.id.startsWith(`${appointment}:`)).map(fact => fact.id))
      .toEqual([`${appointment}:no`]);
    expect(bundleAppointments(after, until).some(entry => entry.id === appointment)).toBe(false);
    expect(run.window(followUp)).toBeUndefined();
    expect(after.account.ledger.filter(entry => entry.kind === 'race')).toEqual([{ ...until, kind: 'race', amount: 0 }]);
    const summary = backSummary(after, weekendAwayFor(after, until)!, until);
    expect(summary.race).toEqual(result);
    expect(summary.happened).toContainEqual(expect.objectContaining({ text: expect.stringContaining('다른 주말 활동을 골랐다') }));
  });

it('새 판에서 해원과 주말 산책을 약속하면 공원을 걷는 해원이 보인다', async () => {
  const run = scenario(35, [], seededLifeMarketsV3('0123456789abcdef0123456789abcdef'));
  await run.choose('reunion-offer', 'yes');
  await run.weekend('reunion-wedding', 'reunion-wedding');
  await run.choose('reunion-contact', 'yes');
  const from = run.window('reunion-walk')!.from;
  run.at(from);
  expect(bundleWeekendOptions(run.game, from).find(plan => plan.place === 'reunion-walk')?.art).toContain('reunionWalkPark.webp');
});

it('35세 해원과 실제 결혼식과 산책 뒤에만 거리 조율로 이어지고 지안과 사귀어도 친구가 될 수 있다', async () => {
  const dated = lifeFact(RUNNING_DATING, RUNNING_STORY, 29, '2026-08-10');
  const secondRun = lifeFact('running-second-run:yes', RUNNING_STORY, 29, '2026-07-25', 'activity');
  const run = scenario(35, [secondRun, dated]);
  expect(run.window('running-reconnect')?.choices).toContain('end');
  await run.choose('running-reconnect', 'reply');
  expect(run.window('reunion-offer')).toBeTruthy();
  expect(run.window('reunion-contact')).toBeUndefined();
  await run.choose('reunion-offer', 'yes');
  expect(run.window('reunion-wedding')?.weekendDate).toBe('2032-09-11');
  expect(run.window('reunion-contact')).toBeUndefined();
  await run.weekend('reunion-wedding', 'reunion-wedding');
  await run.choose('reunion-contact', 'yes');
  expect(run.window('reunion-distance')).toBeUndefined();
  expect(bundleWeekendOptions(run.game, run.window('reunion-walk')!.from)[0]?.art).toContain('park.png');
  await run.weekend('reunion-walk', 'reunion-walk');
  expect(run.window('reunion-relationship')).toBeUndefined();
  const distance = run.window('reunion-distance')!;
  const lateDistanceReply = { ...distance.until, minute: distance.until.minute - 1 };
  run.at(lateDistanceReply);
  expect(await chooseBundleCard(run.game, distance.step, 'yes')).toMatchObject({ from: lateDistanceReply, to: lateDistanceReply });
  const window = run.window('reunion-relationship')!;
  expect(run.game.world.calendar.dateOf(distance.until.day)).toBe('2032-09-24');
  expect(run.game.world.calendar.dateOf(window.from.day)).toBe('2032-10-01');
  expect(run.game.world.calendar.dateOf(window.until.day)).toBe('2032-10-13');
  expect(window.from.minute).toBe(1080);
  expect(window.until.minute).toBe(TIME.afterClose);
  expect(bundleCardDetails(run.reopen(), lateDistanceReply).some(card => card.id === window.step)).toBe(false);
  expect(bundleCardDetails(run.game, { ...window.from, minute: 1079 }).some(card => card.id === window.step)).toBe(false);
  expect(bundleCardDetails(run.game, window.from).find(card => card.id === window.step)?.actions.map(action => action.choice))
    .toEqual(['friend', 'defer']);
  expect(await run.choose(window.step, 'dating')).toBeUndefined();
  expect(await run.choose(window.step, 'friend')).toMatchObject({ cash: 0 });
  expect(run.writes.at(-1)?.input).toMatchObject({ kind: 'bundle', step: window.step, choice: 'friend', storySet: 5 });
  expect(run.window(REUNION_FOLLOW_UP)).toBeUndefined();
  expect(run.game.account.ledger.some(entry => entry.card?.startsWith('reunion-'))).toBe(false);

  const facts = run.game.life!.facts;
  expect(lifeStoryTimeline(facts).filter(fact => [RUNNING_DATING, REUNION_FRIEND].includes(fact.id)).map(fact => fact.id))
    .toEqual([RUNNING_DATING, REUNION_FRIEND]);
  const middle = scenario(45, facts);
  await middle.choose('running-midlife', 'send');
  await middle.choose('reunion-midlife', 'defer');
  expect(middle.game.life!.facts.find(fact => fact.id === 'running-midlife:send')?.kind).toBe('activity');
  expect(middle.game.life!.facts.find(fact => fact.id === 'reunion-midlife:defer')?.kind).toBe('choice');
  const retirement = scenario(55, middle.game.life!.facts);
  await retirement.choose('running-retirement', 'send');
  await retirement.choose('reunion-retirement', 'send');
  const oldAge = scenario(67, retirement.game.life!.facts);
  expect(lifeStoryEnding(oldAge.game.life!.facts)).not.toMatch(/다시 걸은|오래된 사진/);
  await oldAge.choose('running-old-offer', 'yes');
  await oldAge.weekend('running-old-walk', 'running-old-walk');
  await oldAge.choose('reunion-old-offer', 'yes');
  expect(lifeStoryEnding(oldAge.game.life!.facts)).toContain('지안과 다시 걸은');
  expect(lifeStoryEnding(oldAge.game.life!.facts)).not.toContain('해원과 오래된 사진을 들여다봤다');
  await oldAge.weekend('reunion-old-photos', 'reunion-old-photos');
  expect(lifeStoryEnding(oldAge.reopen().life!.facts)).toMatch(/지안과 다시 걸은.*해원과 오래된 사진/);
});

it('35세 교제를 명시적으로 정리하면 해원과 교제할 수 있고 지안의 친구·연인 후속이 열리지 않는다', async () => {
  const run = scenario(35, [
    lifeFact(RUNNING_FOLLOW_UP_DATING, RUNNING_STORY, 29, '2026-08-24'),
    lifeFact('running-second-run:yes', RUNNING_STORY, 29, '2026-07-25', 'activity'),
  ]);
  await run.choose('running-reconnect', 'end');
  expect(run.window('running-reconnect')).toBeUndefined();
  expect(run.game.life!.facts.some(fact => fact.id === RUNNING_ENDED)).toBe(true);
  const continued = scenario(35, [
    ...run.game.life!.facts, lifeFact('reunion-distance:yes', REUNION_STORY, 35, '2032-09-20'),
  ]);
  expect(await continued.choose('reunion-relationship', 'dating')).toMatchObject({ cash: 0 });
  expect(continued.game.life!.facts.some(fact => fact.id === REUNION_DATING)).toBe(true);
  for (const [age, runningStep, reunionStep] of [
    [45, 'running-midlife', 'reunion-midlife'],
    [55, 'running-retirement', 'reunion-retirement'],
    [67, 'running-old-offer', 'reunion-old-offer'],
  ] as const) {
    const later = scenario(age, continued.game.life!.facts);
    expect(later.window(runningStep)).toBeUndefined();
    expect(later.window(reunionStep)).toBeTruthy();
    expect(later.window('running-walk')).toBeUndefined();
  }
});

it('소개팅의 기존 교제 결과는 닫힌 채 남고, 새 교제 결정에서만 한 사람 규칙을 검사한다', () => {
  const blind = [
    'blind-date-weekend-yes', 'blind-date-reconnect-walk', 'blind-date-reunion-walk',
    'blind-date-reunion-follow-up-weekend', 'blind-date-reunion-weekend-walk',
  ];
  const early = scenario(35);
  const { game } = early;
  function relationship(facts: string[]) {
    return blindDateWindows(35, game.account.startDay, game.life!.deadline, facts, game.world.calendar)
      .find(window => window.step === 'relationship');
  }
  expect(relationship(blind)?.options).toContain('dating');
  expect(relationship([...blind, RUNNING_DATING])?.options).toEqual(['occasional', 'end']);
  expect(relationship([...blind, RUNNING_FOLLOW_UP_DATING])?.options).toEqual(['occasional', 'end']);
  expect(relationship([...blind, REUNION_FOLLOW_UP_DATING])?.options).toEqual(['occasional', 'end']);
  expect(relationship([...blind, RUNNING_DATING, RUNNING_ENDED])?.options).toContain('dating');
  expect(relationship([...blind, RUNNING_DATING, 'blind-date-relationship-dating'])).toBeUndefined();

  const facts = [
    ...blind.map(id => lifeFact(id, 'blind-date', 35, '2032-01-31')),
    lifeFact('blind-date-relationship-dating', 'blind-date', 35, '2032-01-31'),
    lifeFact('reunion-distance:yes', REUNION_STORY, 35, '2032-09-20'),
  ];
  expect(scenario(35, facts).window('reunion-relationship')?.choices).toEqual(['friend', 'defer']);
});
it('두 번 미룬 뒤 각 재대화에서 실제 확정한 선택만 나이 전환과 일대기에 이어진다', async () => {
  const runner = scenario(29, [
    lifeFact('running-second-run:yes', RUNNING_STORY, 29, '2026-07-25', 'activity'),
    lifeFact('running-walk:yes', RUNNING_STORY, 29, '2026-08-08', 'activity'),
  ]);
  expect(runner.window(RUNNING_FOLLOW_UP)).toBeUndefined();
  const first = runner.window('running-relationship')!;
  const late = { ...first.until, minute: first.until.minute - 1 };
  runner.at(late);
  expect(await chooseBundleCard(runner.game, first.step, 'defer')).toMatchObject({ from: late, to: late, cash: 0 });
  const runAgain = runner.window(RUNNING_FOLLOW_UP)!;
  expect(runner.game.world.calendar.dateOf(runAgain.from.day)).toBe('2026-08-24');
  expect(runner.game.world.calendar.dateOf(runAgain.until.day)).toBe('2026-09-03');
  expect(bundleCardDetails(runner.reopen(), late).some(card => card.id === runAgain.step)).toBe(false);
  expect(runner.game.life!.facts.map(fact => fact.id)).not.toContain(RUNNING_FOLLOW_UP_FRIEND);
  const before = { ...runAgain.from, minute: 1079 };
  runner.at(before);
  expect(await runner.game.commands!.dailyStop(before.day)).toMatchObject({
    stop: { kind: 'story', id: runAgain.step, at: runAgain.from },
  });
  runner.game.account.cash = -1;
  expect(await chooseBundleCard(runner.game, runAgain.step, 'friend')).toMatchObject({
    from: runAgain.from, to: runAgain.from, cash: 0, minutes: 0,
  });
  expect(runner.game.account.cash).toBe(-1);
  expect(runner.window(RUNNING_FOLLOW_UP)).toBeUndefined();

  const reunion = scenario(35, [
    ...runner.reopen().life!.facts, lifeFact('reunion-distance:yes', REUNION_STORY, 35, '2032-09-24'),
  ]);
  expect(reunion.window('running-reconnect')?.choices).toEqual(['reply', 'pass']);
  expect(reunion.window(REUNION_FOLLOW_UP)).toBeUndefined();
  const firstReunion = reunion.window('reunion-relationship')!;
  const lateReunion = { ...firstReunion.until, minute: firstReunion.until.minute - 1 };
  reunion.at(lateReunion);
  expect(await chooseBundleCard(reunion.game, firstReunion.step, 'defer')).toMatchObject({ from: lateReunion, to: lateReunion });
  expect(reunion.reopen().life!.facts.map(fact => fact.id)).not.toContain(REUNION_FOLLOW_UP_DATING);
  const reunionAgain = reunion.window(REUNION_FOLLOW_UP)!;
  expect(reunion.game.world.calendar.dateOf(reunionAgain.from.day)).toBe('2032-10-25');
  expect(reunion.game.world.calendar.dateOf(reunionAgain.until.day)).toBe('2032-11-04');
  expect(bundleCardDetails(reunion.game, { ...reunionAgain.from, minute: 1079 }).some(card => card.id === reunionAgain.step)).toBe(false);
  expect(await reunion.choose(reunionAgain.step, 'dating')).toMatchObject({ cash: 0, minutes: 0 });
  const facts = reunion.reopen().life!.facts;
  expect(chapterInterludeShots(29, facts)[0].text).toMatch(/지안.*미뤄 둔.*친구/);
  expect(chapterInterludeShots(35, facts)[0].text).toMatch(/해원.*미뤄 둔.*교제/);
  expect(lifeStoryTimeline(facts).filter(fact => fact.id.includes('relationship')).map(({ id, date }) => [id, date])).toEqual([
    ['running-relationship:defer', '2026-08-14'], [RUNNING_FOLLOW_UP_FRIEND, '2026-08-24'],
    ['reunion-relationship:defer', '2032-10-13'], [REUNION_FOLLOW_UP_DATING, '2032-10-25'],
  ]);
  for (const [age, runningStep, reunionStep] of [
    [45, 'running-midlife', 'reunion-midlife'],
    [55, 'running-retirement', 'reunion-retirement'],
    [67, 'running-old-offer', 'reunion-old-offer'],
  ] as const) {
    const later = scenario(age, facts);
    expect(later.window(runningStep)).toBeTruthy();
    expect(later.window(reunionStep)).toBeTruthy();
  }
});

it.each(['end', 'missed'] as const)('다시 온 지안의 연락 %s는 관계를 확정하지 않으며 명시적인 종료에만 35세 안부가 닫힌다', async outcome => {
  const run = scenario(29, [
    lifeFact('running-second-run:yes', RUNNING_STORY, 29, '2026-07-25', 'activity'),
    lifeFact('running-relationship:defer', RUNNING_STORY, 29, '2026-08-10'),
  ]);
  const second = run.window(RUNNING_FOLLOW_UP)!;
  const at = outcome === 'end' ? { ...second.until, minute: second.until.minute - 1 } : second.until;
  run.at(at);
  expect(await chooseBundleCard(run.game, second.step, 'end', second.until)).toBeUndefined();
  if (outcome === 'end') {
    expect(await chooseBundleCard(run.game, second.step, 'end')).toMatchObject({ cash: 0, minutes: 0 });
  } else {
    await run.game.persist!();
    await run.game.persist!();
  }
  const facts = run.reopen().life!.facts;
  expect(facts.filter(fact => fact.id.startsWith(second.step))).toMatchObject([
    { id: `${second.step}:${outcome}`, kind: outcome === 'end' ? 'choice' : 'result', date: '2026-09-03' },
  ]);
  expect(scenario(35, facts).window('running-reconnect')?.choices).toEqual(outcome === 'end' ? undefined : ['reply', 'pass']);
  expect(scenario(45, facts).window('running-midlife')).toBeUndefined();
});

it('기존 해원 카드의 놓침은 보존되고 같은 날 새 다음 할 일에도 다시 열리지 않는다', async () => {
  const run = scenario(35, [
    lifeFact('reunion-distance:yes', REUNION_STORY, 35, '2032-09-20'),
    lifeFact(REUNION_RELATIONSHIP_MISSED, REUNION_STORY, 35, '2032-09-30', 'result'),
  ]);
  expect(run.window('reunion-relationship')).toBeUndefined();
  expect(run.window(REUNION_FOLLOW_UP)).toBeUndefined();
  const at = { day: run.game.world.calendar.indexOf('2032-10-01'), minute: 1079 };
  run.at(at);
  const advance = await run.game.commands!.dailyStop(at.day);
  expect(advance?.stop).toEqual({ at: { ...at, minute: TIME.afterClose }, kind: 'settlement' });
  expect(run.writes.at(-1)?.input).toMatchObject({ kind: 'dailyStop', storySet: 5, legacyReunionMissed: true });
  expect(run.reopen().life!.facts.map(fact => fact.id)).toContain(REUNION_RELATIONSHIP_MISSED);
});
