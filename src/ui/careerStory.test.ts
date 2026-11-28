import { afterEach, expect, it, vi } from 'vitest';
import {
  CAREER_CONTACT_MESSAGES, CAREER_CONTACT_RESULTS, CAREER_CURRENT_OWNER_CARDS, CAREER_CURRENT_OWNER_TITLE,
  CAREER_CURRENT_OWNER_WARNING, CAREER_ENDING_MEMORIES, CAREER_HANDOVER_RESULTS, CAREER_HANDOVER_TITLE,
  CAREER_INTERLUDE, CAREER_SHARED_CHECKS_MEMORY,
} from '../data/careerStory.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { CAREER_CURRENT_OWNER_ID, CAREER_HANDOVER_ACCEPTED, CAREER_PERSON_ID, careerWindow } from '../engine/careerStory.ts';
import { chapterDeadline, LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, now, playState } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { careerAppointment, careerCardDetails, chooseCareerCard } = await import('./careerStory.ts');
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { lifeStoryEnding } = await import('./lifeStoryEnding.ts');

const worlds = new Map(LIFE_AGES.map((age, index) => [age, openChapterMarket(lifeMarkets[index]!, HOLIDAYS)]));
const nowMs = 1_000_000;
afterEach(() => vi.restoreAllMocks());

function fact(id: string, age: number, date: string, text = id, storyId = 'career', kind: LifeFact['kind'] = 'choice'): LifeFact {
  return { id, storyId, age, chapter: 1, kind, date, text };
}

function fixture(age: typeof LIFE_AGES[number], facts: LifeFact[] = []) {
  vi.spyOn(Date, 'now').mockReturnValue(nowMs);
  const market = lifeMarkets[LIFE_AGES.indexOf(age)]!;
  const { world } = worlds.get(age)!;
  const game = newGame('검수', market.entryDate, world);
  game.account.retired = age === 67;
  const initial = { ...createChapterProgress('career-test', { age, target: 0, market }, game.account), facts };
  const deadline = chapterDeadline(world.calendar, game.account.startDay);
  const onProblem = vi.fn();
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_cursor, progress) => ({ ok: true, progress }));
  const session = playingSession(game, initial, onProblem, write);

  function setTime(at: GameTime) {
    if (game.account.at.day < at.day) {
      game.account.at = { day: at.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(at.day) - 1;
    }
    sync(game.account, world, at);
    game.clock = { ...game.clock, real: nowMs, game: at };
  }

  function reopen(saved: ChapterProgress & { play?: unknown }) {
    const play = saved.play as ReturnType<typeof playState>;
    const reopened = { ...structuredClone(play), account: structuredClone(saved.account), world };
    return playingSession(reopened, saved, onProblem, write);
  }

  function arriveAtCard() {
    const window = careerWindow(age, game.account.startDay, deadline, game.life!.facts.map(fact => fact.id), game.world.calendar)!;
    expect(careerCardDetails(game, { ...window.from, minute: window.from.minute - 1 })).toBeUndefined();
    expect(careerCardDetails(game, window.until)).toBeUndefined();
    setTime(window.from);
    return window;
  }

  return { game, deadline, session, setTime, onProblem, write, reopen, arriveAtCard };
}

it.each(['check-together', 'work-separately'] as const)('29세 공유와 35세 %s를 선택한 같은 후배가 45·55·67세에 이어진다', async choice => {
  const first = fixture(29);
  first.arriveAtCard();
  const firstAccount = structuredClone(first.game.account);
  await expect(chooseCareerCard(first.game, 'career-month-end', 'document-checks')).resolves.toMatchObject({ minutes: 0, cash: 0 });
  expect(first.game.account).toEqual(firstAccount);
  expect(first.game.life!.facts).toMatchObject([{ id: 'career-month-end-documented' }]);
  expect(first.game.life!.facts[0]!.personId).toBeUndefined();

  const next = fixture(35, [...first.game.life!.facts]);
  next.arriveAtCard();
  expect(careerCardDetails(next.game, now(next.game))).toMatchObject({
    id: 'career-coworker', text: expect.stringContaining(CAREER_SHARED_CHECKS_MEMORY),
  });
  const result = await chooseCareerCard(next.game, 'career-coworker', choice);
  expect(result?.after).toContain(CAREER_SHARED_CHECKS_MEMORY);
  expect(next.game.life!.facts.at(-1)?.personId).toBe(CAREER_PERSON_ID);
  await expect(chooseCareerCard(next.game, 'career-coworker', 'work-separately')).resolves.toBeUndefined();

  const later = fixture(45, [...next.game.life!.facts]);
  later.arriveAtCard();
  expect(careerCardDetails(later.game, now(later.game))?.text).toContain('함께 일했던 후배');
  await expect(chooseCareerCard(later.game, 'career-revise', 'revise-checks')).resolves.toMatchObject({ minutes: 0, cash: 0 });
  expect(later.game.life!.facts.at(-1)).toMatchObject({ id: 'career-revise-together', personId: CAREER_PERSON_ID });

  const retirement = fixture(55, [...later.game.life!.facts]);
  const offer = retirement.arriveAtCard();
  expect(offer.from.day).toBe(retirement.deadline.day - 15);
  expect(careerCardDetails(retirement.game, now(retirement.game))?.text).toContain('예전에 함께 월말 업무를 맡았던 후배');
  await chooseCareerCard(retirement.game, 'career-offer', 'schedule-handover');
  expect(careerAppointment(retirement.game, now(retirement.game))?.title).toBe(CAREER_HANDOVER_TITLE);
  retirement.setTime({ day: retirement.deadline.day, minute: 17 * 60 });
  await chooseCareerCard(retirement.game, 'career-handover', 'share');

  const after = fixture(67, [...retirement.game.life!.facts]);
  after.arriveAtCard();
  expect(careerCardDetails(after.game, now(after.game))?.text).toContain('후배가 작업표 사진을 보냈다');
  await chooseCareerCard(after.game, 'career-contact', 'reply');
  expect(after.game.life!.facts.at(-1)).toMatchObject({ id: 'career-contact-reply', personId: CAREER_PERSON_ID });
});

it('35세를 건너뛴 판은 혼자 작업표를 고치고 55세 현재 담당자에게 처음 인계한다', async () => {
  const first = fixture(29);
  first.arriveAtCard();
  await chooseCareerCard(first.game, 'career-month-end', 'finish-work');
  const earlyFacts = [...first.game.life!.facts];
  expect(earlyFacts).toMatchObject([{ id: 'career-month-end-finished' }]);

  const next = fixture(35, earlyFacts);
  next.arriveAtCard();
  const coworkerCard = careerCardDetails(next.game, now(next.game));
  expect(coworkerCard).toMatchObject({ id: 'career-coworker', text: expect.not.stringContaining(CAREER_SHARED_CHECKS_MEMORY) });
  expect(coworkerCard?.actions.every(action => !action.fact.includes(CAREER_SHARED_CHECKS_MEMORY))).toBe(true);

  const later = fixture(45, earlyFacts);
  later.arriveAtCard();
  expect(careerCardDetails(later.game, now(later.game))?.text).not.toContain('후배');
  await chooseCareerCard(later.game, 'career-revise', 'revise-checks');
  expect(later.game.life!.facts.at(-1)).toMatchObject({ id: 'career-revise-alone', text: '팀 작업표의 월말 검산 순서를 고쳤다.' });
  expect(later.game.life!.facts.at(-1)?.personId).toBeUndefined();

  const retirement = fixture(55, [...later.game.life!.facts]);
  retirement.arriveAtCard();
  expect(careerCardDetails(retirement.game, now(retirement.game))?.text).toContain('월말 검산을 이어받을 담당자');
  await chooseCareerCard(retirement.game, 'career-offer', 'schedule-handover');
  expect(retirement.game.life!.facts.at(-1)?.personId).toBe(CAREER_CURRENT_OWNER_ID);
});

it.each(['demonstrate', 'share'] as const)('%s 인계를 예약하고 다시 들어온 판에서 한 시간, 0원으로 한 번만 기록한다', async outcome => {
  const { game, deadline, setTime, write, reopen } = fixture(55);
  const offer = { day: deadline.day - 15, minute: TIME.preOpen };
  const start = { day: deadline.day, minute: 17 * 60 };
  expect(careerCardDetails(game, { ...offer, minute: offer.minute - 1 })).toBeUndefined();
  setTime(offer);
  expect(careerAppointment(game, offer)).toBeUndefined();
  expect(careerCardDetails(game, offer)).toMatchObject({ id: 'career-offer', title: '마지막 날의 인계' });
  await expect(chooseCareerCard(game, 'career-offer', 'schedule-handover')).resolves.toMatchObject({ cash: 0, minutes: 0 });

  const resumed = reopen(write.mock.calls[0]![1]);
  const { game: reopened } = resumed;
  expect(careerAppointment(reopened, offer)).toEqual({ id: 'career-handover',
    date: reopened.world.calendar.dateOf(start.day), title: CAREER_CURRENT_OWNER_TITLE, minute: start.minute });
  expect(careerCardDetails(reopened, { ...start, minute: start.minute - 1 })).toBeUndefined();
  expect(careerCardDetails(reopened, { ...start, minute: 18 * 60 })).toBeUndefined();
  reopened.account.at = { ...start, minute: TIME.wakeMinute };
  reopened.account.livingPaidThrough = reopened.world.calendar.epochDayOf(start.day);
  reopened.clock.game = start;
  const expectedAccount = structuredClone(reopened.account);
  sync(expectedAccount, reopened.world, { ...start, minute: 18 * 60 });
  expect(careerCardDetails(reopened, start)?.actions).toMatchObject([
    { choice: 'demonstrate', minutes: 60, cost: 0 },
    { choice: 'share', minutes: 60, cost: 0 },
  ]);
  const first = chooseCareerCard(reopened, 'career-handover', outcome);
  await expect(chooseCareerCard(reopened, 'career-handover', outcome)).resolves.toBeUndefined();
  await expect(first).resolves.toMatchObject({ cash: 0, minutes: 60, to: { ...start, minute: 18 * 60 } });
  expect(reopened.account).toEqual(expectedAccount);
  expect(write.mock.calls[1]![3]).toEqual({ kind: 'career', at: start, choice: outcome });

  const secondSession = reopen(write.mock.calls[1]![1]);
  expect(now(secondSession.game)).toEqual({ ...start, minute: 18 * 60 });
  expect(careerAppointment(secondSession.game, now(secondSession.game))).toBeUndefined();
  const byStory = secondSession.game.life!.facts.filter(f => f.storyId === 'career');
  expect(byStory.map(f => f.id)).toEqual([CAREER_HANDOVER_ACCEPTED, 'career-handover-' + outcome]);
  expect(byStory[1]!.text).toBe(CAREER_CURRENT_OWNER_CARDS['career-handover'].actions.find(action => action.choice === outcome)?.fact);
  expect(chapterInterludeShots(55, byStory)[1].text).toBe(CAREER_INTERLUDE[outcome]);
  expect(lifeStoryEnding(byStory)).toBe(CAREER_ENDING_MEMORIES[outcome]);
}, 20_000);

const accepted = { ...fact(CAREER_HANDOVER_ACCEPTED, 55, '2053-01-02'), personId: CAREER_PERSON_ID };

it.each(['18시 정상 경과', '20시까지 오늘 넘기기', '20시 결산으로 복귀'])('%s 뒤 미이행과 은퇴를 한 번만 기록한다', async path => {
  const { game, deadline, session, setTime, write, reopen } = fixture(55, [accepted]);
  const morning = { ...deadline, minute: TIME.wakeMinute };
  setTime(morning);
  const before = structuredClone(game.account);
  await expect(game.commands!.skipToday(morning.day, false)).resolves.toEqual({ ok: false, warning: CAREER_CURRENT_OWNER_WARNING });
  expect(game.account).toEqual(before);
  expect(write).not.toHaveBeenCalled();

  if (path === '18시 정상 경과') {
    setTime({ ...deadline, minute: 18 * 60 });
    expect(await game.persist!()).toBe(true);
    expect(game.life!.facts.find(f => f.id === 'career-handover-missed')).toMatchObject({
      text: CAREER_HANDOVER_RESULTS.missed, personId: accepted.personId,
    });
    expect(careerAppointment(game, now(game))).toBeUndefined();
    const resumed = reopen(write.mock.calls[0]![1]);
    expect(await resumed.game.persist!()).toBe(true);
    expect(resumed.game.life!.facts.filter(f => f.id === 'career-handover-missed')).toHaveLength(1);
  } else if (path === '20시까지 오늘 넘기기') {
    await expect(game.commands!.skipToday(morning.day, true)).resolves.toMatchObject({ ok: true, at: deadline });
  }

  setTime(deadline);
  const result = await session.finishLife();
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  const { progress } = result.stage;
  expect(progress.phase).toBe('choice');
  expect(progress.account.at).toEqual(deadline);
  const facts = progress.facts!;
  expect(facts.filter(f => f.storyId === 'career').map(f => f.id)).toEqual([
    CAREER_HANDOVER_ACCEPTED, 'career-handover-missed', 'career.retired',
  ]);
  expect(chapterInterludeShots(55, facts)[1].text).toBe(CAREER_INTERLUDE.missed);
  await expect(session.finishLife()).resolves.toEqual({ ok: false, reason: 'wrongPhase' });
});

it('직장 선택 저장 실패는 시계·계좌·직장 결과를 마지막 확정 상태로 복구한다', async () => {
  const { game, deadline, setTime, write, onProblem } = fixture(55, [accepted]);
  const start = { ...deadline, minute: 17 * 60 };
  setTime(start);
  expect(await game.persist!()).toBe(true);
  write.mockResolvedValueOnce({ ok: false, reason: 'storageFailure' });
  const before = structuredClone(game.account);
  await expect(chooseCareerCard(game, 'career-handover', 'share')).resolves.toBeUndefined();
  expect(game.clock.game).toEqual(start);
  expect(game.account).toEqual(before);
  expect(game.life!.facts).toEqual([accepted]);
  expect(onProblem).toHaveBeenCalledExactlyOnceWith('storageFailure');
});

it.each([
  ['demonstrate', 'reply'], ['share', 'read'], ['missed', 'reply'],
] as const)('%s 결과를 67세 연락과 회고에 이어 남기고 카페 실제 활동만 그 뒤에 반영한다', async (outcome, choice) => {
  const handover = fact('career-handover-' + outcome, 55, '2053-01-07', CAREER_HANDOVER_RESULTS[outcome]);
  const cafeMissed = fact('blind-date-closing-visit-missed', 67, '2064-11-17', '카페 약속을 놓쳤다.', 'blind-date', 'result');
  const { game, deadline, setTime, write, reopen } = fixture(67, [handover, cafeMissed]);
  const window = careerWindow(67, game.account.startDay, deadline, [handover.id], game.world.calendar)!;
  expect(game.world.calendar.dateOf(window.from.day)).toMatch(/^2064-06-/);
  expect(careerCardDetails(game, { day: window.from.day - 1, minute: TIME.afterClose })).toBeUndefined();
  expect(careerCardDetails(game, window.until)).toBeUndefined();
  setTime(window.from);
  expect(careerCardDetails(game, now(game))?.text).toBe(CAREER_CONTACT_MESSAGES[outcome]);
  await expect(chooseCareerCard(game, 'career-contact', choice)).resolves.toMatchObject({ cash: 0, minutes: 0 });
  const { game: resumed } = reopen(write.mock.calls[0]![1]);
  expect(careerCardDetails(resumed, now(resumed))).toBeUndefined();
  const facts = resumed.life!.facts;
  const contact = CAREER_CONTACT_MESSAGES[outcome] + ' ' + CAREER_CONTACT_RESULTS[choice];
  expect(facts).toContainEqual(expect.objectContaining({ id: 'career-contact-' + choice, text: contact }));
  expect(lifeStoryEnding(facts)).toBe(contact);
  const visit = fact('blind-date-closing-visit-alone', 67, '2064-11-17', '카페에 갔다.', 'blind-date', 'activity');
  expect(lifeStoryEnding([...facts, visit])).toBe('문 닫기 전, 혼자 차를 마시며 첫날을 떠올렸다.');
});

it('인계를 확정한 사실이 없는 55세, 이미 은퇴했던 67세 저장은 기존 흐름을 따른다', async () => {
  const { game, deadline, setTime, session } = fixture(55);
  setTime(deadline);
  const result = await session.finishLife();
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.stage.progress.facts?.filter(f => f.storyId === 'career').map(f => f.id)).toEqual(['career.retired']);
  const age67 = fixture(67, result.stage.progress.facts);
  const june = { day: age67.game.world.calendar.indexOf('2064-06-09'), minute: TIME.wakeMinute };
  expect(careerCardDetails(age67.game, june)).toBeUndefined();
  expect(lifeStoryEnding(age67.game.life!.facts)).toBeUndefined();
  const cafeMissed = fact('blind-date-closing-visit-missed', 67, '2064-11-17', '카페 약속을 놓쳤다.', 'blind-date', 'result');
  expect(lifeStoryEnding([...age67.game.life!.facts, cafeMissed])).toBe('그 카페의 마지막 날은 평소처럼 지나갔다.');
  expect(careerAppointment(game, deadline)).toBeUndefined();
});
