import { expect, it, vi } from 'vitest';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { chapterDeadline, type LifeFact } from '../engine/chapterLife.ts';
import { createChapterProgress } from '../engine/chapterProgress.ts';
import { sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { backSummary } = await import('./back.ts');
const { blindDateAppointments } = await import('./blindDate.ts');

function morning(date: string = FIRST_CHAPTER.entryDate, facts: LifeFact[] = [], fail = false) {
  const { seed, startDate, entryDate, age, target } = FIRST_CHAPTER;
  const game = newGame('검수', entryDate);
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.lifeEventAge = age;
  const day = game.world.calendar.indexOf(date);
  const at = { day, minute: TIME.wakeMinute };
  sync(game.account, game.world, at);
  game.clock = { ...game.clock, game: at, real: Date.now() };
  const initial = createChapterProgress('skip-today-test', {
    age, target, market: { seed, startDate, entryDate, dataVersion: 'v1' },
  }, game.account);
  const onProblem = vi.fn();
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_cursor, progress) =>
    fail ? { ok: false, reason: 'storageFailure' } : { ok: true, progress });
  const session = playingSession(game, { ...initial, facts }, onProblem, write);
  return { game, day, write, onProblem, session };
}

it('첫날 약속은 확인하고, 경고만 닫으면 날짜와 장부가 그대로다', async () => {
  const { game, day, write } = morning();
  const original = structuredClone(game.account);
  await expect(game.commands!.skipToday(day, false)).resolves.toEqual({ ok: false, warning: '오늘 저녁에 동기와 약속이 있어요.' });
  expect(game.account).toEqual(original);
  expect(write).not.toHaveBeenCalled();
  await expect(game.commands!.skipToday(day, true)).resolves.toMatchObject({ ok: true, at: { day: day + 1, minute: TIME.wakeMinute } });
  expect(write).toHaveBeenCalledTimes(1);
});

it('주말 소개팅을 알리고 오늘 넘기기를 확정하면 지난 약속은 일정에서 빠진다', async () => {
  const { game, day, write } = morning('2026-01-16', [{ id: 'blind-date-offer-yes', storyId: 'blind-date',
    kind: 'choice', chapter: 1, age: 29, date: '2026-01-13', text: '주말에 만나기로 했다.' }]);
  const appointment = [{ id: 'weekend', date: '2026-01-17', title: '소개팅 나가기' }];
  expect(blindDateAppointments(game, game.clock.game)).toMatchObject(appointment);
  await expect(game.commands!.skipToday(day, false)).resolves.toEqual({ ok: false, warning: '주말 · 소개팅 나가기' });
  expect(write).not.toHaveBeenCalled();
  expect(blindDateAppointments(game, game.clock.game)).toMatchObject(appointment);
  await expect(game.commands!.skipToday(day, true))
    .resolves.toMatchObject({ ok: true, at: { day: day + 1, minute: TIME.wakeMinute } });
  expect(blindDateAppointments(game, game.clock.game)).toEqual([]);
});

it('약속 확정 전에는 일반 선택 경고를 표시한다', async () => {
  const { game, day, write } = morning('2026-01-13');
  await expect(game.commands!.skipToday(day, false)).resolves.toEqual({
    ok: false, warning: '소개팅 이야기에서 고를 수 있는 선택이 있어요.',
  });
  expect(blindDateAppointments(game, game.clock.game)).toEqual([]);
  expect(write).not.toHaveBeenCalled();
});

it('중요한 새 결정이 없으면 확인 없이 다음 거래일 아침으로 이동한다', async () => {
  const { game, day, write } = morning('2026-01-14');
  await expect(game.commands!.skipToday(day, false)).resolves.toMatchObject({ ok: true, at: { day: day + 1, minute: TIME.wakeMinute } });
  expect(write).toHaveBeenCalledTimes(1);
});

it('급여날 아침으로 한 번만 이동하고 재개한 계좌에도 급여가 중복되지 않는다', async () => {
  const { game, day, write } = morning('2026-01-22');
  const skip = game.commands!.skipToday(day, true);
  await expect(game.commands!.skipToday(day, true)).resolves.toBeUndefined();
  const result = await skip;
  expect(result).toMatchObject({ ok: true, at: { day: day + 1, minute: TIME.wakeMinute } });
  if (!result?.ok) throw new Error('아침 넘기기 실패');
  expect(write).toHaveBeenCalledTimes(1);
  const saved = write.mock.calls[0]![1];
  const reopened = structuredClone(saved.account);
  sync(reopened, game.world, { ...result.at, minute: TIME.wakeMinute + 1 });
  expect(reopened.ledger).toEqual(saved.account.ledger);
  expect(reopened.ledger.filter(entry => entry.kind === 'salary')).toMatchObject([{ day: day + 1, amount: MONEY.salary }]);
  expect(saved).toMatchObject({ play: { lastSeen: { at: result.from, total: result.fromTotal } } });
  expect(backSummary(game, result, result.at).happened[0]).toMatchObject({ text: '월급 +2,500,000원' });
});

it('금요일을 넘기면 월요일 아침까지의 생활비와 보유 종목 손익을 요약한다', async () => {
  const { game, day } = morning('2026-01-23');
  const stock = 'hanbit-semi';
  game.account.holdings[stock] = { qty: 12, avg: 4_000 };
  const result = await game.commands!.skipToday(day, true);
  if (!result?.ok) throw new Error('아침 넘기기 실패');
  expect(game.world.calendar.dateOf(result.at.day)).toBe('2026-01-26');
  expect(game.account.ledger.filter(entry => entry.kind === 'living' && entry.day === result.at.day))
    .toMatchObject([{ day: result.at.day, minute: TIME.wakeMinute, amount: -3 * MONEY.livingPerDay }]);
  const summary = backSummary(game, result, result.at);
  expect(summary.happened).toContainEqual({ kind: 'life', tag: '생활', text: '생활비 -75,000원' });
  expect(summary.movers[0]).toMatchObject({ stock, pnl: 12 * (game.world.price(stock, result.at) - game.world.price(stock, result.from)) });
});

it('월세가 밀린 휴일 뒤 첫 장의 월세를 한 번만 지출한다', async () => {
  const { game, day } = morning('2026-01-30');
  const result = await game.commands!.skipToday(day, true);
  if (!result?.ok) throw new Error('아침 넘기기 실패');
  expect(game.world.calendar.dateOf(result.at.day)).toBe('2026-02-02');
  expect(game.account.ledger.filter(entry => entry.kind === 'rent')).toMatchObject([{ day: result.at.day, amount: -MONEY.rent }]);
  expect(backSummary(game, result, result.at).happened[0]).toMatchObject({ text: '월세 -650,000원' });
});

it('연간 마지막 거래일 아침은 같은 날 20시에서 멈추고 한 번만 결산한다', async () => {
  const start = morning().game;
  const deadline = chapterDeadline(start.world.calendar, start.account.startDay);
  const { game, day, write, session } = morning(start.world.calendar.dateOf(deadline.day));
  const result = await game.commands!.skipToday(day, true);
  expect(result).toMatchObject({ ok: true, at: deadline, deadline: true });
  expect(await game.commands!.skipToday(day, true)).toBeUndefined();
  expect(game.account.days.filter(entry => entry.day === day)).toHaveLength(1);
  expect(game.lastSeen?.at).toEqual(deadline);
  expect(await session.finishLife()).toMatchObject({ ok: true, stage: { phase: 'choice' } });
  expect(write.mock.calls.map(([, next]) => next.phase)).toEqual(['playing', 'choice']);
});

it('잘못된 날짜 또는 장 시작 이후에는 진행하지 않고, 쓰기 실패에도 아침을 되돌린다', async () => {
  const { game, day, write, onProblem } = morning(FIRST_CHAPTER.entryDate, [], true);
  const original = structuredClone(game.account);
  await expect(game.commands!.skipToday(day - 1, true)).resolves.toBeUndefined();
  game.clock.game = { day, minute: TIME.preOpen };
  await expect(game.commands!.skipToday(day, true)).resolves.toBeUndefined();
  expect(write).not.toHaveBeenCalled();
  game.clock.game = { day, minute: TIME.wakeMinute };
  await expect(game.commands!.skipToday(day, true)).resolves.toBeUndefined();
  expect(game.account).toEqual(original);
  expect(game.clock.game).toEqual({ day, minute: TIME.wakeMinute });
  expect(onProblem).toHaveBeenCalledExactlyOnceWith('storageFailure');
});
