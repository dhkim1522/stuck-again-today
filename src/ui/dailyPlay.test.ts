import { describe, expect, it, vi } from 'vitest';
import { MONEY } from '../data/money.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { blindDateFactId } from '../engine/blindDateWindows.ts';
import { chapterDeadline } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import { nextDailyStop } from '../engine/dailyStop.ts';
import { applyEmploymentAction } from '../engine/employment.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { conditionsFor, sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { dailyAttention } = await import('./DailyAttention.tsx');
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, now } = await import('./game.ts');

describe('saved daily play', () => {
  const market = lifeMarkets[0]!;
  const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  function setup(offset = 0, ids: string[] = []) {
    const game = newGame('봄', market.entryDate, world);
    const account = game.account;
    account.firstDayDinner = true;
    game.clock.game = { day: entryDay + offset, minute: TIME.preOpen };
    game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
    const initial = createChapterProgress('daily-play', { market, age: 29, target: 0 }, account);
    const facts = ids.map(id => ({ id, storyId: 'blind-date', chapter: 1, age: 29, kind: 'choice' as const,
      text: id, date: market.entryDate }));
    const writes: { next: ChapterProgress; input?: LifeInput }[] = [];
    const problems = vi.fn();
    playingSession(game, { ...initial, facts }, problems, async (_expected, next, _switch, input) => {
      writes.push({ next, input });
      return { ok: true, progress: next };
    });
    sync(account, world, game.clock.game);
    return { game, writes, problems };
  }

  it('commits market arrival and account together, with the natural quote and no unpublished headline', async () => {
    const { game, writes, problems } = setup();
    const before = now(game);
    const date = world.calendar.dateOf(before.day);
    const news = world.day(before.day).news.find(item => item.stock && item.date === date && item.minute > before.minute && item.minute < 1110)!;
    game.account.watch = [news.stock!];
    const natural = structuredClone(game.account);
    const info = dailyAttention(game, before, conditionsFor(natural, world, before).events.ongoing);
    expect(JSON.stringify(info)).not.toContain(news.title);
    const result = await game.commands!.dailyStop(before.day);
    expect(result?.stop).toMatchObject({ kind: 'news', id: news.id });
    sync(natural, world, result!.stop.at);
    expect(game.account).toEqual(natural);
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({ next: { account: natural, play: { clock: { game: result!.stop.at }, dailyArrival: result!.stop } },
      input: { kind: 'dailyStop', at: result!.from, watch: [news.stock!], storySet: 5 } });
    expect(problems).not.toHaveBeenCalled();
    expect(await game.commands!.dailyStop(before.day + 1)).toBeUndefined();
    expect(writes).toHaveLength(1);
  });

  it('retains both headlines when followed stocks announce news at the same minute as a choice', async () => {
    const { game } = setup();
    const day = world.day(entryDay);
    const sample = day.news.find(n => n.stock)!;
    const articles = ['same-minute-A', 'same-minute-B'].map(id => ({ ...sample, id, minute: 1110, date: day.date }));
    const original = world.day.bind(world);
    const source = vi.spyOn(world, 'day').mockImplementation(n => n === entryDay ? { ...day, news: articles } : original(n));
    try {
      game.account.watch = [sample.stock!];
      const result = await game.commands!.dailyStop(entryDay);
      expect(result?.stop.kind).toBe('card');
      expect(game.dailyArrival?.articles).toEqual(articles.map(item => item.id));
      expect(game.account.cards.some(card => card.pending && card.minute === 1110)).toBe(true);
    } finally { source.mockRestore(); }
  });

  it('shows only a booked appointment and stops at its actionable minute', () => {
    const ids = ['offer', 'weekend', 'contact'].map(step => 'blind-date-' + step + '-yes');
    const { game } = setup(7, ids);
    const morning = { day: entryDay + 7, minute: 480 };
    const booked = dailyAttention(game, morning, []);
    expect(booked.appointments).toEqual(expect.arrayContaining([expect.objectContaining({
      id: 'tea', minute: 1080, action: expect.objectContaining({ cost: 12000, minutes: 60 }),
    })]));
    expect(booked.upcomingAppointments.some(item => item.id === 'tea')).toBe(false);
    const previous = dailyAttention(game, { ...morning, day: morning.day - 1 }, []);
    expect(previous.appointments.some(item => item.id === 'tea')).toBe(false);
    expect(previous.upcomingAppointments.filter(item => item.id === 'tea')).toHaveLength(1);
    const late = { day: morning.day, minute: 1079 };
    sync(game.account, world, late);
    expect(nextDailyStop(game.account, world, late, deadline, ids)).toMatchObject({
      kind: 'story', id: 'tea', at: { day: late.day, minute: 1080 },
    });
    const after = { day: late.day, minute: 1081 };
    expect(nextDailyStop(game.account, world, after, deadline, ids)?.at).toEqual(after);
    expect(nextDailyStop(game.account, world, after, deadline, [...ids, blindDateFactId('tea', 'no')])).not.toMatchObject({ id: 'tea' });
    expect(dailyAttention(setup(7).game, morning, []).appointments).toEqual([]);
  });

  it('uses the adjusted payroll and rent dates in the schedule', () => {
    const { game } = setup();
    const at = { day: world.calendar.indexOf('2026-01-23'), minute: TIME.preOpen };
    expect(dailyAttention(game, at, []).bills).toMatchObject([
      { date: '2026-01-23', title: '월급', amount: '2,500,000원' },
    ]);
    const endOfMonth = { ...at, day: world.calendar.indexOf('2026-01-30') };
    expect(dailyAttention(game, endOfMonth, []).bills).toContainEqual({
      date: '2026-02-02', minute: 420, title: '월세', amount: '650,000원',
    });
  });

  it('keeps earned partial pay on the schedule and removes the following salary after resignation', () => {
    const { game } = setup(6);
    const at = game.account.at;
    expect(applyEmploymentAction(game.account, world, at, deadline, { kind: 'resign' })).toBeDefined();
    const payDay = world.calendar.indexOf('2026-01-23');
    const projected = dailyAttention(game, at, []).bills.find(bill => bill.title === '월급');
    expect(projected?.date).toBe('2026-01-23');
    sync(game.account, world, { day: payDay, minute: MONEY.morningMinute });
    const entry = game.account.ledger.find(item => item.kind === 'salary' && item.day === payDay);
    expect(entry?.amount).toBeGreaterThan(0);
    expect(entry?.amount).toBeLessThan(MONEY.salary);
    expect(dailyAttention(game, game.account.at, []).bills).toContainEqual(projected);

    const february = { day: world.calendar.indexOf('2026-02-23'), minute: TIME.preOpen };
    sync(game.account, world, february);
    expect(dailyAttention(game, february, []).bills.some(bill => bill.title === '월급')).toBe(false);
  });

  it('stops at the last settlement and refuses another jump across the chapter', () => {
    const { game } = setup();
    const late = { ...deadline, minute: deadline.minute - 1 };
    sync(game.account, world, late);
    // Pending choices with a past deadline expire through the regular sync.
    expect(nextDailyStop(game.account, world, late, deadline, [])).toEqual({ kind: 'settlement', at: deadline });
    expect(nextDailyStop(game.account, world, deadline, deadline, [])).toBeUndefined();
  });
});
