import { describe, expect, it } from 'vitest';
import { lifeMarkets, previousAiLifeMarkets, previousSeriesLifeMarkets } from '../../src/data/lifeMarkets.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { TIME } from '../../src/data/time.ts';
import { blindDateWindows, type BlindDateChoice, type BlindDateStep } from '../../src/engine/blindDateWindows.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import type { GameTime } from '../../src/engine/clock.ts';
import type { LifeInput } from '../../src/engine/lifeVerification.ts';
import { bundleWindows, leaseMoveTerms } from '../../src/engine/lifeStoryBundle.ts';
import { livingCosts, sceneVariants } from '../../src/engine/player.ts';
import { RecordedWorld } from '../src/lifeMarket.ts';
import { applyLifeInput, checkClock, freshLife, validInput, verifiedLifeDeadline, type VerifiedLife } from '../src/verifiedLife.ts';

describe('verified life inputs', () => {
  const { world, entryDay } = openChapterMarket(lifeMarkets[0]!, HOLIDAYS);
  const at = { day: entryDay, minute: 420 };
  const now = 1_000_000;
  function start() { return applyLifeInput(freshLife(), { kind: 'start', speed: 2 }, world, now); }

  it('accepts strictly typed cash orders, rejects client-supplied balances, prices and histories', () => {
    expect(validInput({ kind: 'buy', at, stock: world.stocks[0]!.id, qty: 2 })).toBe(true);
    for (const extra of [{ price: 0 }, { cash: 30 }, { history: [] }])
      expect(validInput({ kind: 'buy', at, stock: world.stocks[0]!.id, qty: 2, ...extra })).toBe(false);
    expect(validInput({ kind: 'settle', at, expectedCash: Infinity })).toBe(false);
    expect(validInput({ kind: 'dailyStop', at, watch: [], storySet: 2 })).toBe(true);
    expect(validInput({ kind: 'dailyStop', at, watch: [], storySet: 3 })).toBe(true);
    expect(validInput({ kind: 'dailyStop', at, watch: [], storySet: 4 })).toBe(true);
    expect(validInput({ kind: 'dailyStop', at, watch: [], storySet: 5 })).toBe(true);
    expect(validInput({ kind: 'dailyStop', at, watch: [], storySet: 6 })).toBe(false);
  });

  it('locks young and later-age wardrobes during server replay and carries only paid ownership', () => {
    const premature = { kind: 'wardrobePurchase', at, item: 'sage-sweatshirt' } as const;
    const first = start();
    delete first.account.lifeEventAge;
    expect(validInput(premature)).toBe(true);
    expect(validInput({ ...premature, item: 'unknown' })).toBe(false);
    expect(() => applyLifeInput(first, premature, world, now)).toThrow();
    expect(first.ownedWardrobe).toBeUndefined();

    const run = freshLife(2);
    const laterWorld = openChapterMarket(lifeMarkets[1]!, HOLIDAYS).world;
    applyLifeInput(run, { kind: 'start', speed: 1 }, laterWorld, now);
    const input = { ...premature, at: run.clock };
    expect(() => applyLifeInput(run, { ...input, item: 'khaki-wide-pants' }, laterWorld, now)).toThrow();
    const before = run.account.cash;
    const purchased = applyLifeInput(run, input, laterWorld, now);
    expect(purchased.account.cash).toBe(before - 25_000);
    const third = freshLife(3, purchased);
    expect(third.account.cash).toBe(before - 25_000);
    expect(third.ownedWardrobe).toEqual([input.item]);
    const followingWorld = openChapterMarket(lifeMarkets[2]!, HOLIDAYS).world;
    applyLifeInput(third, { kind: 'start', speed: 1 }, followingWorld, now);
    expect(() => applyLifeInput(third, { ...input, at: third.clock }, followingWorld, now)).toThrow();
    expect(freshLife().ownedWardrobe).toBeUndefined();
  });

  it('carries a wardrobe after the three-days outfit sale into the next chapter without the listing', () => {
    const run = freshLife(2);
    run.ownedWardrobe = ['burgundy-coach'];
    run.account.outfitSale = { item: 'sage-sweatshirt', value: 12_000, day: run.account.startDay };
    const next = freshLife(3, run);
    expect(next.ownedWardrobe).toEqual(['burgundy-coach']);
    expect(next.account.outfitSale).toBeUndefined();
  });

  it('verifies weekend house viewing and a single affordable lease, keeping the new rent in the next chapter', { timeout: 20_000 }, () => {
    const run = freshLife(2);
    const laterWorld = openChapterMarket(lifeMarkets[1]!, HOLIDAYS).world;
    applyLifeInput(run, { kind: 'start', speed: 1 }, laterWorld, now);
    const deadline = chapterDeadline(laterWorld.calendar, run.account.startDay);
    const window = (step: string) => bundleWindows(35, run.account, deadline, run.stories, laterWorld.calendar)
      .find(item => item.step === step)!;
    function atMorning(gameTime: GameTime) {
      run.account.at = { day: gameTime.day, minute: TIME.wakeMinute };
      run.account.livingPaidThrough = laterWorld.calendar.epochDayOf(gameTime.day);
    }
    const renewal = window('household-renewal');
    atMorning(renewal.from);
    applyLifeInput(run, { kind: 'bundle', at: renewal.from, step: 'household-renewal', choice: 'view' }, laterWorld, now);
    const weekend = window('lease-visit');
    atMorning(weekend.from);
    applyLifeInput(run, { kind: 'bundle', at: weekend.from, step: 'lease-visit', choice: 'visit' }, laterWorld, now);
    expect(run.clock).toEqual(weekend.until);
    const rent = livingCosts(run.account).rent;
    const contract = window('lease-contract');
    const move = { kind: 'bundle', at: contract.from, step: 'lease-contract', choice: 'move' } as const;
    run.account.at = contract.from;
    run.account.cash = leaseMoveTerms.cost - 1;
    expect(validInput(move)).toBe(true);
    expect(() => applyLifeInput(run, move, laterWorld, now)).toThrow();
    expect(run.account.cash).toBe(leaseMoveTerms.cost - 1);
    expect(livingCosts(run.account).rent).toBe(rent);
    run.account.cash = leaseMoveTerms.cost * 2;
    applyLifeInput(run, move, laterWorld, now);
    expect(run.account.cash).toBe(leaseMoveTerms.cost);
    expect(livingCosts(run.account).rent).toBe(rent + leaseMoveTerms.rentIncrease);
    expect(sceneVariants(freshLife(3, run).account).home).toBe('tworoom');
    expect(() => applyLifeInput(run, move, laterWorld, now)).toThrow();
    expect(run.account.ledger.filter(entry => entry.card === 'lease-contract')).toHaveLength(1);
  });

  it('derives daily arrivals from public market data, preferences and unresolved choices', () => {
    const run = start();
    const open = { ...at, minute: TIME.preOpen };
    applyLifeInput(run, { kind: 'work', at }, world, now);
    const item = world.day(at.day).news.find(n => n.stock && n.date === world.calendar.dateOf(at.day) &&
      n.minute > open.minute && n.minute < 1110)!;
    const input = { kind: 'dailyStop' as const, at: open, watch: [item.stock!] };
    expect(validInput(input)).toBe(true);
    for (const bad of [{ watch: ['undefined-stock'] }, { watch: [item.stock, item.stock] }, { to: at }, { cash: 1 }])
      expect(validInput({ ...input, ...bad })).toBe(false);
    checkClock(run, input, now);
    applyLifeInput(run, input, world, now);
    expect(run.clock).toEqual({ ...at, minute: item.minute });
    const cash = run.account.cash;
    applyLifeInput(run, { ...input, at: run.clock, watch: [] }, world, now);
    const card = run.account.cards.find(c => c.pending)!;
    expect(run.clock).toEqual({ ...at, minute: 1110 });
    applyLifeInput(run, { ...input, at: run.clock, watch: [] }, world, now);
    expect(run.clock.minute).toBe(1110);
    applyLifeInput(run, { kind: 'card', at: run.clock, key: card.key, pick: 1 }, world, now);
    applyLifeInput(run, { ...input, at: run.clock, watch: [] }, world, now);
    expect(run.clock.minute).toBe(TIME.afterClose);
    expect(run.account.cash).toBe(cash);
    expect(run.account.days.filter(d => d.day === at.day)).toHaveLength(1);
    expect(() => applyLifeInput(run, { ...input, at: run.clock }, world, now)).toThrow();
  });

  it('enforces server time and prevents transport tolerance accumulating across changes of speed', () => {
    const run = start();
    const first = { kind: 'speed', speed: 3, at: { ...at, minute: 420.3 } } as const;
    checkClock(run, first, now);
    applyLifeInput(run, first, world, now);
    expect(() => checkClock(run, { kind: 'speed', speed: 2, at: { ...at, minute: 420.6 } }, now)).toThrow();
    expect(() => checkClock(run, { kind: 'settle', at: chapterDeadline(world.calendar, entryDay), expectedCash: 0 }, now)).toThrow();
    expect(() => checkClock(run, { kind: 'settle', at, expectedCash: 0 }, now)).toThrow();
    const end = chapterDeadline(world.calendar, entryDay);
    expect(() => checkClock(run, { kind: 'sell', stock: world.stocks[0]!.id, qty: 1,
      at: { ...end, minute: end.minute - 0.1 } }, now + 400 * 86400000)).toThrow();
  });

  it('changes an existing clock exactly once using its old anchor and keeps the ten-second transport window', () => {
    const run = start();
    const upgradedAt = now + 30 * 60_000;
    const upgrade = { kind: 'clockUpgrade', at: { ...at, minute: 480 } } as const;
    expect(validInput(upgrade)).toBe(true);
    expect(() => checkClock(run, upgrade, now)).toThrow();
    checkClock(run, upgrade, upgradedAt + 7 * 86_400_000);
    checkClock(run, upgrade, upgradedAt + 8_000);
    applyLifeInput(run, upgrade, world, upgradedAt + 8_000);
    expect(run.real).toBeCloseTo(upgradedAt);
    expect(() => checkClock(run, upgrade, upgradedAt)).toThrow();
    const change = { kind: 'speed', speed: 5, at: { ...at, minute: 484 } } as const;
    checkClock(run, change, upgradedAt + 12_000);
    expect(() => checkClock(run, change, upgradedAt + 13_000)).toThrow();
    applyLifeInput(run, change, world, upgradedAt + 12_000);
    expect(run.real).toBe(upgradedAt + 2_000);
    checkClock(run, { ...change, at: { ...at, minute: 489 } }, upgradedAt + 3_000);
    expect(() => checkClock(run, { ...change, at: { ...at, minute: 550 } }, upgradedAt + 3_000)).toThrow();
  });

  it('defaults to 1x and carries the chosen speed to the next chapter', () => {
    expect(freshLife().speed).toBe(1);
    expect(freshLife(2, start()).speed).toBe(2);
  });

  it.each([3, 4, 5])('replays a legacy %ix run moving to 2x after offline clock migration', legacy => {
    const run = freshLife();
    applyLifeInput(run, { kind: 'start', speed: legacy }, world, now);
    const change = { ...at, minute: TIME.regularOpen };
    const changeReal = now + (change.minute - at.minute) * TIME.realMsPerGameMinuteAt1x / legacy;
    const received = changeReal + 86_400_000;
    const upgrade = { kind: 'clockUpgrade', at: change } as const;
    checkClock(run, upgrade, received);
    applyLifeInput(run, upgrade, world, received);

    const migration = { kind: 'speed', at: change, speed: 2, migration: true } as const;
    expect(validInput(migration)).toBe(true);
    expect(validInput({ ...migration, speed: 3 })).toBe(false);
    expect(validInput({ ...migration, migration: false })).toBe(false);
    expect(() => checkClock(run, { ...migration, at: { ...change, minute: change.minute - 1 } }, received)).toThrow();
    expect(() => checkClock(run, { ...migration, at: { ...change, minute: change.minute + 60 } }, changeReal)).toThrow();
    expect(() => checkClock(run, { ...migration, at: verifiedLifeDeadline(run) }, received)).toThrow();
    expect(() => checkClock(run, { kind: 'speed', at: change, speed: 2 }, received)).toThrow();
    checkClock(run, migration, received);
    applyLifeInput(run, migration, world, received);
    expect(run).toMatchObject({ speed: 2, clock: change, account: { at: change } });
    expect(run.real).toBeCloseTo(changeReal);
    expect(() => checkClock(run, migration, received)).toThrow();
    const trade = { kind: 'buy', at: { ...change, minute: change.minute + 4 }, stock: world.stocks[0]!.id, qty: 1 } as const;
    checkClock(run, trade, changeReal + 2_000);
    expect(() => checkClock(run, trade, received)).toThrow();
  });

  it.each([1, 2, 3, 4, 5])('starts new clocks at %i game minutes per second', speed => {
    const begin = { kind: 'start', speed, msPerMinute: TIME.chapterMsPerGameMinuteAt1x } as const;
    expect(validInput(begin)).toBe(true);
    expect(validInput({ ...begin, msPerMinute: 1 })).toBe(false);
    const run = applyLifeInput(freshLife(), begin, world, now);
    const action = { kind: 'speed', speed: 1, at: { ...at, minute: at.minute + 30 * speed } } as const;
    checkClock(run, action, now + 30_000);
    expect(() => checkClock(run, action, now + 5_000)).toThrow();
  });

  it('rechecks stock, cash, card eligibility and story order', () => {
    const run = start();
    const open = { ...at, minute: 480 };
    applyLifeInput(run, { kind: 'work', at }, world, now);
    const stock = world.stocks[0]!.id;
    const price = world.price(stock, open);
    const cash = run.account.cash;
    applyLifeInput(run, { kind: 'buy', at: open, stock, qty: 1 }, world, now);
    expect(run.account.cash).toBe(cash - price);
    for (const invalid of [
      { kind: 'buy', at: open, stock, qty: Number.MAX_SAFE_INTEGER },
      { kind: 'card', at: open, key: 'missing', pick: 1 },
      { kind: 'story', at: open, step: 'reunion', accept: true },
    ] as const) expect(() => applyLifeInput(run, invalid, world, now)).toThrow();
  });

  it('accepts both story input formats without accepting cash, dates or extra fields', () => {
    expect(validInput({ kind: 'story', at, step: 'tea', accept: true })).toBe(true);
    expect(validInput({ kind: 'story', at, step: 'tea', option: 'walk' })).toBe(true);
    for (const invalid of [
      { step: 'tea', accept: true, option: 'walk' },
      { step: 'unknown', option: 'walk' },
      { step: 'tea', option: 'unknown' },
      { step: 'tea', option: 'walk', cost: 0 },
      { step: 'tea', option: 'reschedule', day: at.day + 1 },
    ]) expect(validInput({ kind: 'story', at, ...invalid })).toBe(false);
  });

  function timedStory() {
    const run = start();
    const deadline = chapterDeadline(world.calendar, entryDay);
    const window = (step: BlindDateStep) => blindDateWindows(29, entryDay, deadline, run.stories, world.calendar)
      .find(w => w.step === step);
    const choose = (step: BlindDateStep, choice: BlindDateChoice, at: GameTime = window(step)!.from) => {
      const input: LifeInput = typeof choice === 'boolean' ? { kind: 'story', step, accept: choice, at }
        : { kind: 'story', step, option: choice, at };
      const length = TIME.forcedSleepMinute - TIME.wakeMinute;
      const minutes = (at.day - run.clock.day) * length + at.minute - run.clock.minute;
      const received = run.real + minutes * TIME.realMsPerGameMinuteAt1x / run.speed;
      checkClock(run, input, received);
      return applyLifeInput(run, input, world, received);
    };
    choose('offer', true);
    choose('weekend', true);
    return { run, window, choose };
  }

  it('replays legacy paid decisions, retaining their original fact ids and settlement timestamps', () => {
    const { run, window, choose } = timedStory();
    expect(world.calendar.dateOf(run.clock.day)).toBe('2026-01-19');
    expect(run.clock.minute).toBe(TIME.wakeMinute);
    choose('contact', true);
    const tea = window('tea')!.from;
    choose('tea', true);
    expect(run.clock).toEqual({ ...tea, minute: tea.minute + 60 });
    choose('continue', true, { day: entryDay + 28, minute: TIME.preOpen });
    expect(run.stories).toEqual([
      'blind-date-offer-yes', 'blind-date-weekend-yes', 'blind-date-contact-yes', 'blind-date-tea-yes',
      'blind-date-continue-yes',
    ]);
    expect(run.account.ledger.filter(e => e.card === 'blind-date').map(e => e.amount)).toEqual([-18_000, -12_000]);
    expect(window('weekend-walk')).toBeUndefined();
  });

  it('checks real time and money on a rebooked activity and records a negative-cash walk exactly once', () => {
    const { run, window, choose } = timedStory();
    choose('contact', true);
    const first = window('tea')!;
    expect(() => choose('tea', 'reschedule', { ...first.from, minute: first.from.minute - 1 })).toThrow();
    choose('tea', 'reschedule', { ...first.until, minute: first.until.minute - 0.1 });
    expect(() => choose('tea', 'reschedule', first.until)).toThrow();
    const retry = window('tea')!.from;
    expect(retry.day).toBe(first.from.day + 1);
    expect(() => choose('tea', 'reschedule', retry)).toThrow();
    run.account.cash = -8_000;
    expect(() => choose('tea', true, retry)).toThrow();
    choose('tea', 'walk', retry);
    expect(run.account.cash).toBe(-8_000);
    expect(run.clock).toEqual({ ...retry, minute: retry.minute + 60 });
    expect(() => choose('tea', 'walk', run.clock)).toThrow();
    expect(run.stories.filter(id => id.startsWith('blind-date-tea-'))).toEqual(['blind-date-tea-reschedule', 'blind-date-tea-walk']);
    expect(run.account.ledger.filter(e => e.card === 'blind-date').map(e => e.amount)).toEqual([-18_000]);
  });
});

it.each([
  { markets: lifeMarkets, closed: '2064-08-28', reopen: '2064-08-29', otherClosure: '2064-07-08' },
  { markets: previousSeriesLifeMarkets, closed: '2064-07-08', reopen: '2064-07-09', otherClosure: '2064-08-28' },
])('uses the saved market calendar for orders and settlement after $closed', { timeout: 30_000 }, ({
  markets, closed, reopen, otherClosure,
}) => {
  const market = markets[4]!;
  const previousMarket = previousAiLifeMarkets[4]!;
  const live = openChapterMarket(market);
  const recorded = new RecordedWorld(market);
  const previous = new RecordedWorld(previousMarket);
  expect(recorded.calendar.indexOf(closed)).toBe(live.world.calendar.indexOf(closed));
  expect(recorded.calendar.indexOf(closed)).toBe(-1);
  expect(recorded.calendar.indexOf(otherClosure)).toBeGreaterThanOrEqual(0);
  expect(previous.calendar.indexOf(closed)).toBeGreaterThanOrEqual(0);

  const now = 1_000_000;
  function advanceFrom55(markets: typeof lifeMarkets) {
    const market = markets[3]!;
    const run = freshLife(4, undefined, market);
    run.phase = 'playing';
    const at = verifiedLifeDeadline(run);
    run.account.at = at;
    run.account.watch = ['mirae-chips'];
    const settled = applyLifeInput(run, { kind: 'settle', at, expectedCash: run.account.cash }, new RecordedWorld(market), now, markets);
    expect(settled).toMatchObject({ chapter: 5, phase: 'ready', account: { retired: true, watch: ['mirae-chips'] } });
    return JSON.parse(JSON.stringify(settled)) as VerifiedLife;
  }
  const run = advanceFrom55(markets);
  const legacyRun = advanceFrom55(previousAiLifeMarkets);
  const deadline = verifiedLifeDeadline(run);
  const legacyDeadline = verifiedLifeDeadline(legacyRun);
  expect(deadline).toEqual(chapterDeadline(live.world.calendar, live.entryDay));
  expect(legacyDeadline.day).toBe(deadline.day + 1);
  expect(recorded.calendar.dateOf(deadline.day)).toBe(previous.calendar.dateOf(legacyDeadline.day));

  const day = recorded.calendar.indexOf(reopen);
  const at = { day, minute: TIME.preOpen + 1 };
  const stock = 'jebi-air';
  const order = { kind: 'buy', at, stock, qty: 1 } as const;
  recorded.use([{ day: live.world.day(day), story: live.world.storyAt(day) }]);
  const reopened = structuredClone(run);
  reopened.phase = 'playing';
  reopened.clock = at;
  reopened.real = now;
  reopened.account.at = at;
  checkClock(reopened, order, now);
  const bought = applyLifeInput(reopened, order, recorded, now, markets);
  expect(bought.account.ledger.at(-1)).toMatchObject({ kind: 'buy', stock, price: live.world.price(stock, at), qty: 1 });

  for (const [current, cutoff, world] of [[run, deadline, recorded], [legacyRun, legacyDeadline, previous]] as const) {
    current.phase = 'playing';
    current.clock = cutoff;
    current.account.at = cutoff;
    current.real = now;
    const settle = { kind: 'settle', at: cutoff, expectedCash: current.account.cash } as const;
    checkClock(current, settle, current.real);
    expect(() => checkClock(current, {
      ...settle, at: { ...cutoff, day: cutoff.day + 1 },
    }, current.real)).toThrow();
    expect(applyLifeInput(current, settle, world, now).phase).toBe('complete');
  }
});
