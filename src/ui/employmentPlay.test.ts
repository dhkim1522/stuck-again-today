import { afterEach, expect, it, vi } from 'vitest';
import { EMPLOYMENT_RULES } from '../data/employment.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { EMPLOYMENT_COPY } from '../data/employmentCopy.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { isEmployed, monthlySalary } from '../engine/employment.ts';
import { sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { canChooseWeekend, goToSleep, newGame, markSeen, playState } = await import('./game.ts');
const { backSummary, weekendAwayFor } = await import('./back.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { canOpenEmployment, commitEmployment, employmentForGame, isRepeatInterviewContact } = await import('./employmentPlay.ts');
const { chooseLifeStoryCard, lifeStoryDismissedKey, isLifeStoryDismissed } = await import('./lifeStoryCards.ts');
const { scheduledLifeEvents } = await import('./scheduledLifeEvents.ts');
const { world: defaultWorld } = openChapterMarket(lifeMarkets[0]!);

afterEach(() => vi.restoreAllMocks());

function fixture(market: ChapterMarket = lifeMarkets[0]!, world = defaultWorld) {
  vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
  const game = newGame('검수', market.entryDate, world);
  const start = game.account.startDay;
  const initial = { ...createChapterProgress('employment-test', { age: 29, target: 0, market }, game.account), facts: [] };
  const accepted: (ChapterProgress & { play?: unknown })[] = [];
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_, progress) => {
    accepted.push(structuredClone(progress));
    return { ok: true, progress };
  });
  const session = playingSession(game, initial, vi.fn(), write);
  function go(at: GameTime) {
    sync(game.account, world, at);
    game.clock = { ...game.clock, game: at, real: Date.now() };
  }
  function reopen() {
    const last = accepted.at(-1)!;
    return playingSession({
      ...structuredClone(last.play as ReturnType<typeof playState>), account: structuredClone(last.account), world,
    }, last, vi.fn(), write).game;
  }
  return { game, go, start, reopen, session, write };
}

it('첫날이 지난 뒤만 열리고 같은 날 두 회사의 면접은 각각 닫고 다시 열어 답한다', async () => {
  const { game, go, start, reopen } = fixture();
  expect(canOpenEmployment(game, game.clock.game)).toBe(false);
  const applyAt = { day: start + 1, minute: TIME.preOpen };
  go(applyAt);
  const [first, second] = employmentForGame(game, applyAt)!.openings;
  expect(first).toBeTruthy();
  expect(second).toBeTruthy();
  await expect(commitEmployment(game, { kind: 'apply', id: first!.id })).resolves.toBeTruthy();
  await expect(commitEmployment(game, { kind: 'apply', id: second!.id })).resolves.toBeTruthy();

  const interviewAt = { day: start + 2, minute: TIME.wakeMinute };
  go(interviewAt);
  const contacts = scheduledLifeEvents(game, interviewAt)
    .filter(event => event.kind === 'story' && event.card.id.startsWith('employment:interview:'));
  expect(contacts).toHaveLength(2);
  const [one, two] = contacts;
  if (one?.kind !== 'story' || two?.kind !== 'story') throw new Error('Expected two interview cards');
  // 예전 판은 같은 날 온 두 연락이 같은 글을 쓴다.
  expect([one.card.text, two.card.text]).toEqual([EMPLOYMENT_COPY.interviewText, EMPLOYMENT_COPY.interviewText]);
  markSeen(game, lifeStoryDismissedKey(one.card));
  expect(isLifeStoryDismissed(game, one.card)).toBe(true);
  expect(isLifeStoryDismissed(game, two.card)).toBe(false);
  expect(scheduledLifeEvents(game, interviewAt).map(event => event.key)).toContain(one.key);

  const receipt = await chooseLifeStoryCard(game, two.card.id, 'employment-interview');
  expect(receipt).toMatchObject({ from: interviewAt, to: { ...interviewAt, minute: TIME.wakeMinute + EMPLOYMENT_RULES.interviewMinutes } });
  const continued = reopen();
  const now = continued.clock.game;
  expect(scheduledLifeEvents(continued, now).map(event => event.key)).toContain(one.key);
  expect(scheduledLifeEvents(continued, now).map(event => event.key)).not.toContain(two.key);

  await expect(chooseLifeStoryCard(continued, one.card.id, 'employment-decline')).resolves.toBeTruthy();
  const view = employmentForGame(reopen(), now)!;
  expect(view.applications.find(item => item.employer.id === first!.employer.id)?.status).toBe('declined');
  expect(view.applications.find(item => item.employer.id === second!.employer.id)?.status).toBe('waiting');
  expect(view.applications.some(item => item.status === 'waiting' && item.offerSalary !== undefined)).toBe(false);
});

it('새 판에서 두 번째 회사의 면접 연락은 다른 글을 쓰고 다시 열어도 같다 (3회차 재주행 19)', async () => {
  const market = seededLifeMarketsV3('0123456789abcdef0123456789abcdef')[0]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const { game, go, start, reopen } = fixture(market, world);
  const applyAt = { day: start + 1, minute: TIME.preOpen };
  go(applyAt);
  const [first, second] = employmentForGame(game, applyAt)!.openings;
  await expect(commitEmployment(game, { kind: 'apply', id: first!.id })).resolves.toBeTruthy();
  await expect(commitEmployment(game, { kind: 'apply', id: second!.id })).resolves.toBeTruthy();

  const contactOf = (target: typeof game, at: GameTime, employer: string) => scheduledLifeEvents(target, at)
    .flatMap(event => event.kind === 'story' && event.card.id.startsWith('employment:interview:') ? [event.card] : [])
    .find(card => card.id.includes(employer));
  let firstAt: GameTime | undefined;
  for (let day = applyAt.day + 1; day < applyAt.day + 10 && !firstAt; day += 1) {
    const at = { day, minute: TIME.wakeMinute };
    go(at);
    if (contactOf(game, at, first!.employer.id)) firstAt = at;
  }
  if (!firstAt) throw new Error('Expected first interview contact');
  expect(contactOf(game, firstAt, first!.employer.id)?.text).toBe(EMPLOYMENT_COPY.interviewText);
  expect(contactOf(game, firstAt, second!.employer.id)).toBeUndefined();
  const firstCard = contactOf(game, firstAt, first!.employer.id)!;
  await expect(chooseLifeStoryCard(game, firstCard.id, 'employment-interview')).resolves.toBeTruthy();

  let secondAt: GameTime | undefined;
  for (let day = firstAt.day + 1; day < firstAt.day + 10 && !secondAt; day += 1) {
    const at = { day, minute: TIME.wakeMinute };
    go(at);
    if (contactOf(game, at, second!.employer.id)) secondAt = at;
  }
  if (!secondAt) throw new Error('Expected second interview contact');
  expect(contactOf(game, secondAt, second!.employer.id)?.text).toBe(EMPLOYMENT_COPY.interviewTextV3Again);
  // 마지막 저장은 첫 회사 면접 직후다. 다시 열어 두 번째 연락 날로 가도 같은 글이 나온다.
  const continued = reopen();
  sync(continued.account, world, secondAt);
  continued.clock = { ...continued.clock, game: secondAt };
  expect(contactOf(continued, secondAt, second!.employer.id)?.text).toBe(EMPLOYMENT_COPY.interviewTextV3Again);
});

it('같은 장의 다른 회사 연락을 먼저 받았을 때만 다시 온 연락으로 본다 (3회차 재주행 19)', () => {
  const base = {
    source: 'direct' as const, age: 35, experience: 0, minSalary: 1, maxSalary: 2,
    appliedDate: '2035-03-02', deadline: { day: 30, minute: 0 }, deadlineDate: '2035-04-01',
  };
  const a = { ...base, id: 'a', employer: { id: 'ea', name: 'A' }, status: 'interview' as const,
    appliedAt: { day: 1, minute: 500 }, readyAt: { day: 3, minute: 420 } };
  const b = { ...base, id: 'b', employer: { id: 'eb', name: 'B' }, status: 'interview' as const,
    appliedAt: { day: 1, minute: 510 }, readyAt: { day: 6, minute: 420 } };
  expect(isRepeatInterviewContact([a, b], a)).toBe(false);
  expect(isRepeatInterviewContact([a, b], b)).toBe(true);
  // A가 면접을 보면 readyAt이 결과 날로 덮이지만 지원 순서로 판정이 유지된다.
  const seen = { ...a, status: 'waiting' as const, interviewAt: { day: 3, minute: 420 }, readyAt: { day: 9, minute: 420 } };
  expect(isRepeatInterviewContact([seen, b], b)).toBe(true);
  // 아직 연락이 오지 않은 지원은 세지 않는다.
  expect(isRepeatInterviewContact([{ ...a, status: 'applied' as const }, b], b)).toBe(false);
  // 다른 장의 지원은 세지 않는다.
  expect(isRepeatInterviewContact([{ ...a, age: 29 }, b], b)).toBe(false);
});

it('퇴사와 전업 결정은 다음 거래일에 각각 발효되어 저장 후에도 월급과 실제 근무를 구분한다', async () => {
  const { game, go, start, reopen } = fixture();
  const at = { day: start + 1, minute: TIME.preOpen };
  go(at);
  const priorSalary = monthlySalary(game.account);
  expect(priorSalary).toBeGreaterThan(0);
  await expect(commitEmployment(game, { kind: 'resign' })).resolves.toBeTruthy();
  expect(reopen().account.employment?.pending?.mode).toBe('unemployed');
  expect(isEmployed(game.account)).toBe(true);
  expect(monthlySalary(game.account)).toBe(priorSalary);
  await expect(commitEmployment(game, { kind: 'investor' })).resolves.toBeUndefined();

  go({ day: at.day + 1, minute: TIME.wakeMinute });
  expect(monthlySalary(game.account)).toBe(0);
  expect(employmentForGame(game, game.clock.game)?.mode).toBe('unemployed');
  await expect(commitEmployment(game, { kind: 'investor' })).resolves.toBeTruthy();
  expect(reopen().account.employment?.pending?.mode).toBe('investor');
  go({ day: at.day + 2, minute: TIME.wakeMinute });
  expect(employmentForGame(game, game.clock.game)?.mode).toBe('investor');
  expect(monthlySalary(game.account)).toBe(0);
});

it('야근은 60분을 쓰고 주말 출근을 선택한 거래일은 일정과 함께 다음 거래일로 넘어간다', async () => {
  const { game, go, start, reopen } = fixture();
  const friday = start + 4;
  const at = { day: friday, minute: TIME.afterClose };
  go(at);

  const overtime = await commitEmployment(game, { kind: 'overtime' });
  expect(overtime).toMatchObject({ minutes: 60, to: { day: friday, minute: TIME.afterClose + 60 } });
  expect(employmentForGame(game, game.clock.game)?.canOvertime).toBe(false);
  await expect(commitEmployment(game, { kind: 'overtime' })).resolves.toBeUndefined();
  const work = await commitEmployment(game, { kind: 'weekendWork' });
  expect(work).toMatchObject({ minutes: 60, to: { day: friday + 1, minute: TIME.wakeMinute } });
  const continued = reopen();
  expect(continued.clock.game).toEqual(work?.to);
  expect(continued.weekendVisit?.weekendPlace).toBe('weekend-work');
  expect(continued.life?.facts.at(-1)).toMatchObject({ kind: 'activity', text: '조용한 사무실에서 밀린 일을 끝냈다.' });
});

it.each(['home', 'park'] as const)('금요일 휴장 전 주말 출근 대신 %s을 고르면 선택과 월요일 복귀 요약이 저장된다', async place => {
  const { game, go, reopen, session, write } = fixture();
  const day = defaultWorld.calendar.indexOf('2026-04-30');
  const from = { day, minute: TIME.afterClose };
  go(from);

  expect(canChooseWeekend(game, from)).toBe(false);
  expect(employmentForGame(game, from)?.canWorkWeekend).toBe(true);
  expect(goToSleep(game, { day, weekendPlace: place })).toEqual(from);
  await session.status();

  const continued = reopen();
  const to = continued.clock.game;
  expect(defaultWorld.calendar.dateOf(to.day)).toBe('2026-05-04');
  expect(to.minute).toBe(TIME.wakeMinute);
  expect(write.mock.lastCall?.[3]).toEqual({ kind: 'sleep', at: from, weekendAlternative: true });
  const away = weekendAwayFor(continued, to)!;
  expect(away).toMatchObject({ from, weekend: true, weekendPlace: place });
  expect(backSummary(continued, away, to).weekendPlace).toBe(place);
  expect(continued.account.employment?.workedWeekend).toBeUndefined();
});
