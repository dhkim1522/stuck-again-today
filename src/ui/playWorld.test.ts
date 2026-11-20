import { expect, it, vi } from 'vitest';
import { MONEY } from '../data/money.ts';
import { Calendar } from '../engine/calendar.ts';
import { createEventSource } from '../engine/events.ts';
import { newAccount } from '../engine/player.ts';
import { World } from '../engine/world.ts';
import type { Game } from './game.ts';

vi.stubGlobal('location', { hash: '' });
const { goToSleep, tick, world: original } = await import('./game.ts');
const { quote, prevClose, series } = await import('./market.ts');
const { recentNews } = await import('./news.ts');

const chapter = new World({ seed: 'chapter-test', calendar: new Calendar('2029-01-12', []), events: createEventSource() });

it('같은 거래일 번호에서 두 시장을 번갈아 봐도 종가·차트의 과거 구간·소식이 해당 시장과 일치한다', () => {
  const t = { day: 4, minute: 20 * 60 };
  const id = 'hanbit-semi';
  expect(chapter.price(id, t)).not.toBe(original.price(id, t));
  for (const world of [original, chapter, original]) {
    expect(quote(id, t, world).price).toBe(world.price(id, t));
    expect(prevClose(id, t.day, world)).toBe(world.day(t.day - 1).stocks[id]!.close);
    expect(series(id, 'w', t, world).s[0]).toBe(world.day(0).stocks[id]!.prices[14]);
    const items = recentNews(t, 1, world).flatMap(group => group.items.map(entry => entry.item));
    const visible = world.day(t.day).news.filter(item => item.date < world.calendar.dateOf(t.day) || item.minute <= t.minute);
    expect(visible.length).toBeGreaterThan(0);
    expect(items.map(item => item.id).sort()).toEqual(visible.map(item => item.id).sort());
  }
});

it('새 시장의 금요일 결산 뒤 잠들면 그 시장의 월요일 생활비를 내고 기존 저장을 보존한다', () => {
  const setItem = vi.fn();
  vi.stubGlobal('localStorage', { setItem });
  const account = newAccount(chapter, chapter.calendar.dateOf(0));
  const game: Game = {
    world: chapter, account, name: '검수', seen: [], guide: { seen: [], opens: 0, usedFull: false },
    clock: { game: { day: 0, minute: 20 * 60 }, real: Date.now(), speed: 1 },
  };
  tick(game);
  expect(account.days[0]?.date).toBe('2029-01-12');
  const before = account.cash;
  goToSleep(game);
  expect(game.clock.game).toEqual({ day: 1, minute: 7 * 60 });
  expect(account.livingPaidThrough).toBe(chapter.calendar.epochDayOf(1));
  expect(account.cash).toBe(before - MONEY.livingPerDay * 3);
  expect(setItem).not.toHaveBeenCalled();
});
