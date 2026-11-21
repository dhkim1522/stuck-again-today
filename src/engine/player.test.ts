import { describe, expect, it } from 'vitest';
import type { DailyFlag, DailyLineRule } from '../data/dailyLines.ts';
import { COWORKER_DINNER_FOLLOW_UP, COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES, LIFE_CARDS } from '../data/lifeCards.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { createEventSource } from './events.ts';
import {
  CHAPTER_TRADE_RULES,
  HISTORY,
  availableCash,
  buy,
  chooseCard,
  investProfit,
  lifeFollowUp,
  loadAccount,
  maxBuy,
  newAccount,
  nextFirstWeekCard,
  pendingCards,
  pickDailyLine,
  pickScreenLine,
  portfolio,
  realizedFromLedger,
  saveAccount,
  sell,
  sync,
  type Account,
  type GameWorld,
} from './player.ts';
import { World } from './world.ts';

const mkWorld = (seed = 'player'): GameWorld => new World({ seed, events: createEventSource() });
const world = mkWorld();
const cal = world.calendar;
const dayOf = (date: string) => cal.indexOf(date);

describe('계좌 만들기', () => {
  it('실제 오늘 날짜 아침에 시작금 500만 원으로', () => {
    const a = newAccount(world, '2026-11-16');
    expect(cal.dateOf(a.startDay)).toBe('2026-11-16');
    expect(a.cash).toBe(MONEY.startCash);
  });
});

describe('첫날 동기의 저녁 약속', () => {
  const dinnerWorld = mkWorld('first-dinner');
  const first = { day: 0, minute: COWORKER_DINNER_MINUTE };
  const next = { day: 1, minute: 8 * 60 };

  it.each([0, 1] as const)('선택 %i는 주말 뒤 첫 거래일로 이어지고 일기에 남는다', (choice) => {
    const a = newAccount(dinnerWorld, '2026-01-02');
    a.firstDayDinner = true;
    sync(a, dinnerWorld, { ...first, minute: first.minute - 1 });
    expect(pendingCards(a)).toHaveLength(0);
    sync(a, dinnerWorld, first);
    const card = pendingCards(a)[0]!;
    expect(card.card).toBe(COWORKER_DINNER_ID);
    const before = a.cash;
    expect(chooseCard(a, card.key, choice, first)).toBe(true);
    expect(a.cash).toBe(before - (choice === 0 ? 28_000 : 0));
    expect(chooseCard(a, card.key, choice, first)).toBe(false);

    const resumed = loadAccount(saveAccount(a));
    sync(resumed, dinnerWorld, next);
    expect(dinnerWorld.calendar.dateOf(next.day)).toBe('2026-01-05');
    expect(lifeFollowUp(resumed, next.day)).toBe(COWORKER_DINNER_FOLLOW_UP[choice]);
    expect(lifeFollowUp(resumed, first.day)).toBeUndefined();
    expect(lifeFollowUp(resumed, next.day + 1)).toBeUndefined();
    sync(resumed, dinnerWorld, { ...next, minute: 20 * 60 });
    expect(resumed.days.at(-1)?.lifeFollowUp).toBe(COWORKER_DINNER_FOLLOW_UP[choice]);
    expect(resumed.cards.filter((c) => c.card === COWORKER_DINNER_ID)).toHaveLength(1);
  });

  it('자동으로 지나간 약속과 기존 저장에는 후속을 만들지 않는다', () => {
    const a = newAccount(dinnerWorld, '2026-01-02');
    const old = loadAccount(saveAccount(a));
    sync(old, dinnerWorld, next);
    expect(old.cards.some((c) => c.card === COWORKER_DINNER_ID)).toBe(false);
    expect(lifeFollowUp(old, next.day)).toBeUndefined();

    a.firstDayDinner = true;
    sync(a, dinnerWorld, next);
    expect(a.cards.find((c) => c.card === COWORKER_DINNER_ID)?.missed).toBe(true);
    expect(lifeFollowUp(a, next.day)).toBeUndefined();
    sync(a, dinnerWorld, { ...next, minute: 20 * 60 });
    expect(a.days.at(-1)?.lifeFollowUp).toBeUndefined();
  });
});

describe('첫 주 생활 이야기', () => {
  const storyWorld = mkWorld('first-week');

  it.each([0, 1] as const)('선택 %i는 다음 거래일 일기에 남고 효과를 한 번 적용한다', (choice) => {
    let a = newAccount(storyWorld, '2026-01-02');
    a.firstWeekStories = true;
    for (const story of FIRST_WEEK_STORIES) {
      const at = { day: a.startDay + story.offset, minute: story.minute };
      sync(a, storyWorld, { ...at, minute: at.minute - 1 });
      expect(a.cards.some((c) => c.day === at.day)).toBe(false);
      sync(a, storyWorld, at);
      const today = a.cards.filter((c) => c.day === at.day);
      expect(today).toHaveLength(1);
      const card = today[0]!;
      expect(card).toMatchObject({ card: story.card, pending: true });
      const before = a.cash;
      expect(chooseCard(a, card.key, choice, at)).toBe(true);
      expect(chooseCard(a, card.key, choice, at)).toBe(false);
      if (story.card === 'tip') {
        expect(card.stock).toBeTruthy();
        expect(a.watch.includes(card.stock!)).toBe(choice === 0);
      }
      expect(a.cash - before).toBe(story.card === 'secondhand-monitor' && choice === 0 ? -25_000 : 0);

      a = loadAccount(saveAccount(a));
      const nextDay = at.day + 1;
      expect(lifeFollowUp(a, at.day)).toBeUndefined();
      expect(lifeFollowUp(a, nextDay)).toBe(story.followUp[choice]);
      expect(lifeFollowUp(a, nextDay + 1)).toBeUndefined();
      sync(a, storyWorld, { day: nextDay, minute: 20 * 60 });
      expect(a.days.at(-1)?.lifeFollowUp).toBe(story.followUp[choice]);
    }
  });

  it('놓친 두 이야기는 하루에 한 편씩 선택하고 실제로 고른 다음 거래일에 이어진다', () => {
    const [tip, monitor] = FIRST_WEEK_STORIES;
    let a = newAccount(storyWorld, '2026-01-02');
    a.firstWeekStories = true;
    const thursday = { day: a.startDay + 4, minute: TIME.preOpen };
    sync(a, storyWorld, thursday);
    a = loadAccount(saveAccount(a));
    const dueTip = a.cards.find((c) => c.card === tip.card && c.day === a.startDay + tip.offset)!;
    const dueMonitor = a.cards.find((c) => c.card === monitor.card)!;
    expect(dueTip).toMatchObject({ pending: true });
    expect(dueMonitor).toMatchObject({ pending: true });
    expect(a.watch).toHaveLength(0);
    expect(a.ledger.some((e) => e.card === monitor.card)).toBe(false);
    expect(nextFirstWeekCard(a, { ...thursday, minute: TIME.preOpen - 1 })).toBeUndefined();
    expect(nextFirstWeekCard(a, thursday)).toBe(dueTip);
    expect(chooseCard(a, dueTip.key, 0, thursday)).toBe(true);
    expect(chooseCard(a, dueMonitor.key, 0, thursday)).toBe(false);
    expect(nextFirstWeekCard(a, thursday)).toBeUndefined();
    expect(lifeFollowUp(a, thursday.day)).toBeUndefined();
    expect(a.watch).toContain(dueTip.stock);

    const friday = { day: thursday.day + 1, minute: TIME.preOpen };
    sync(a, storyWorld, friday);
    expect(lifeFollowUp(a, friday.day)).toBe(tip.followUp[0]);
    expect(nextFirstWeekCard(a, friday)).toBe(dueMonitor);
    expect(chooseCard(a, dueMonitor.key, 0, friday)).toBe(true);
    expect(a.ledger.filter((e) => e.card === monitor.card)).toEqual([
      expect.objectContaining({ day: friday.day, amount: -25_000 }),
    ]);
    a = loadAccount(saveAccount(a));

    const monday = { day: friday.day + 1, minute: TIME.afterClose };
    expect(storyWorld.calendar.dateOf(monday.day)).toBe('2026-01-12');
    sync(a, storyWorld, monday);
    expect(lifeFollowUp(a, monday.day)).toBe(monitor.followUp[0]);
    expect(a.days.find((d) => d.day === friday.day)?.lifeFollowUp).toBe(tip.followUp[0]);
    expect(a.days.at(-1)?.lifeFollowUp).toBe(monitor.followUp[0]);
    expect(nextFirstWeekCard(a, monday)).toBeUndefined();
  });

  it('기존 저장의 아직 나오지 않은 카드만 새 시각에 맞춰 준비한다', () => {
    const tip = FIRST_WEEK_STORIES[0];
    const at = { day: tip.offset, minute: 12 * 60 };
    const a = newAccount(storyWorld, '2026-01-02');
    a.firstWeekStories = true;
    // 이전 빌드는 이 시각에 18:20 카드를 아직 만들지 않았다.
    a.at = at;
    sync(a, storyWorld, at);
    sync(a, storyWorld, at);
    const card = nextFirstWeekCard(a, at)!;
    expect(card).toMatchObject({ card: tip.card, day: at.day, minute: TIME.preOpen, pending: true });
    expect(a.cards.filter((c) => c.card === tip.card)).toHaveLength(1);

    for (const missed of [true, false]) {
      const old = loadAccount(saveAccount(a));
      Object.assign(old.cards[0]!, { minute: 18 * 60 + 20, pending: false, choice: 1, missed });
      const next = { day: at.day + 1, minute: TIME.afterClose };
      sync(old, storyWorld, next);
      expect(nextFirstWeekCard(old, next)).toBeUndefined();
      expect(old.cards.filter((c) => c.card === tip.card && c.day === at.day)).toHaveLength(1);
      expect(old.days.at(-1)?.lifeFollowUp).toBe(missed ? undefined : tip.followUp[1]);
    }
  });

  it('기존 계좌에는 첫 주 이야기와 후속을 넣지 않는다', () => {
    const old = newAccount(storyWorld, '2026-01-02');
    for (const story of FIRST_WEEK_STORIES) {
      const day = old.startDay + story.offset;
      const at = { day: day + 1, minute: TIME.afterClose };
      sync(old, storyWorld, at);
      expect(nextFirstWeekCard(old, at)).toBeUndefined();
      expect(old.cards.some((c) => c.card === 'secondhand-monitor')).toBe(false);
      expect(old.days.at(-1)?.lifeFollowUp).toBeUndefined();
    }
  });
});

describe('매수·매도', () => {
  it('장중에 지금 가격으로 바로 체결되고 현금이 맞게 움직인다', () => {
    const a = newAccount(world, '2026-11-16');
    const t = { day: a.startDay, minute: 10 * 60 };
    const r = buy(a, world, t, 'hanbit-semi', 10);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const cashAfterBuy = a.cash;
    expect(a.holdings['hanbit-semi']).toEqual({ qty: 10, avg: r.price });
    const s = sell(a, world, { day: a.startDay, minute: 14 * 60 }, 'hanbit-semi', 4);
    expect(s.ok).toBe(true);
    if (!s.ok) return;
    expect(a.cash).toBe(cashAfterBuy + s.amount);
    expect(a.holdings['hanbit-semi']!.qty).toBe(6);
  });
  it('장이 닫힌 시간, 모자란 현금, 가진 것보다 많은 매도는 안 된다', () => {
    const a = newAccount(world, '2026-11-16');
    expect(buy(a, world, { day: a.startDay, minute: 7 * 60 + 30 }, 'hanbit-semi', 1)).toEqual({ ok: false, reason: 'closed' });
    expect(buy(a, world, { day: a.startDay, minute: 21 * 60 }, 'hanbit-semi', 1)).toEqual({ ok: false, reason: 'closed' });
    expect(buy(a, world, { day: a.startDay, minute: 10 * 60 }, 'hanbit-semi', 100000)).toEqual({ ok: false, reason: 'noCash' });
    expect(sell(a, world, { day: a.startDay, minute: 10 * 60 }, 'hanbit-semi', 1)).toEqual({ ok: false, reason: 'notEnough' });
    expect(buy(a, world, { day: a.startDay, minute: 10 * 60 }, 'hanbit-semi', 1.5)).toEqual({ ok: false, reason: 'badQty' });
  });
  it('최대 매수 수량만큼은 살 수 있다', () => {
    const a = newAccount(world, '2026-11-16');
    const t = { day: a.startDay, minute: 11 * 60 };
    const n = maxBuy(a, world, t, 'saessak-bio');
    expect(buy(a, world, t, 'saessak-bio', n).ok).toBe(true);
    expect(buy(a, world, t, 'saessak-bio', 1)).toEqual({ ok: false, reason: 'noCash' });
  });
  it('상한가에서는 매수 못 하고, 하한가에서는 매도 못 한다', () => {
    // 상한가·하한가에 붙은 순간을 찾는다
    let up: { day: number; minute: number; stock: string } | null = null;
    let down: { day: number; minute: number; stock: string } | null = null;
    for (let d = 0; d < 200 && (!up || !down); d++) {
      for (const [id, s] of Object.entries(world.day(d).stocks)) {
        for (let i = 0; i < s.prices.length; i += 15) {
          if (!up && s.prices[i]! >= s.upper) up = { day: d, minute: 8 * 60 + i + 1, stock: id };
          if (!down && s.prices[i]! <= s.lower) down = { day: d, minute: 8 * 60 + i + 1, stock: id };
        }
      }
    }
    expect(up && down).toBeTruthy();
    const a = newAccount(world, cal.dateOf(0));
    expect(buy(a, world, up!, up!.stock, 1)).toEqual({ ok: false, reason: 'upperLimit' });
    expect(maxBuy(a, world, up!, up!.stock)).toBe(0);
    // 하한가 종목을 미리 사 둔 계좌
    const b = newAccount(world, cal.dateOf(0));
    const early = { day: down!.day, minute: 8 * 60 };
    const pre = buy(b, world, early, down!.stock, 1);
    if (pre.ok) expect(sell(b, world, down!, down!.stock, 1)).toEqual({ ok: false, reason: 'lowerLimit' });
  });
});

describe('2.0 현금 매매', () => {
  const market = mkWorld(TIME.worldSeed);
  const date = '2026-01-22';
  const day = market.calendar.indexOf(date);
  const upper = { stock: 'manbyeong-bio', minute: 13 * 60 + 36, limit: 'upper' } as const;
  const lower = { stock: 'geongangjeup-nara', minute: 10 * 60, limit: 'lower' } as const;

  it.each([upper, lower])('$stock 가격이 한도에 닿아도 그 가격으로 매수와 매도를 체결한다', ({ stock, minute, limit }) => {
    const a = newAccount(market, date);
    const at = { day, minute };
    const price = market.day(day).stocks[stock]![limit];
    expect(market.price(stock, at)).toBe(price);
    const qty = maxBuy(a, market, at, stock, 'cash', CHAPTER_TRADE_RULES);
    expect(qty).toBe(Math.floor(a.cash / price));
    const cash = a.cash;
    expect(buy(a, market, at, stock, qty, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: true, qty, price, amount: qty * price });
    expect(a.cash).toBe(cash - qty * price);
    expect(sell(a, market, at, stock, qty, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, qty, price, pnl: 0 });
    expect(a.cash).toBe(cash);
    expect(a.holdings).toEqual({});
  });

  it('생활비로 잔액이 마이너스여도 주식을 매도하고 남은 현금으로 다시 매수할 수 있다', () => {
    const a = newAccount(market, date);
    const { stock, minute } = lower;
    const at = { day, minute };
    const price = market.price(stock, at);
    a.cash = MONEY.livingPerDay - 500;
    a.holdings[stock] = { qty: 2, avg: price };
    expect(maxBuy(a, market, at, stock, 'cash', CHAPTER_TRADE_RULES)).toBe(0);
    expect(a.cash).toBe(-500);
    expect(availableCash(a)).toBe(0);
    expect(a.ledger).toContainEqual(expect.objectContaining({ kind: 'living', amount: -MONEY.livingPerDay }));
    expect(buy(a, market, at, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'noCash' });
    expect(sell(a, market, at, stock, 2, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, price });
    expect(a.cash).toBe(2 * price - 500);
    expect(maxBuy(a, market, at, stock, 'cash', CHAPTER_TRADE_RULES)).toBe(1);
    expect(buy(a, market, at, stock, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
  });

  it('신용 주문, 장외 주문, 잘못된 종목·수량, 현금이나 보유를 넘긴 주문은 막는다', () => {
    const a = newAccount(market, date);
    const spot = { day, minute: upper.minute };
    const { stock } = upper;
    const closed = { day, minute: TIME.afterClose };
    const qty = maxBuy(a, market, spot, stock, 'cash', CHAPTER_TRADE_RULES);
    const original = structuredClone(a);
    expect(maxBuy(a, market, spot, stock, 'credit', CHAPTER_TRADE_RULES)).toBe(0);
    expect(buy(a, market, spot, stock, qty + 1, 'credit', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'noCredit' });
    expect(buy(a, market, spot, stock, qty + 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'noCash' });
    expect(buy(a, market, spot, 'not-a-stock', 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'notListed' });
    expect(buy(a, market, spot, stock, 1.5, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'badQty' });
    expect(sell(a, market, spot, stock, 1, CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'notEnough' });
    expect(a).toEqual(original);
    expect(buy(a, market, closed, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'closed' });
    expect(sell(a, market, closed, stock, 1, CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'closed' });
  });
});

describe('누적 수익 (투자로 번 돈만)', () => {
  it('지금 보유의 평가 손익 + 판 손익. 월급·생활비는 섞이지 않는다', () => {
    const a = newAccount(world, '2026-11-16');
    const t1 = { day: a.startDay, minute: 10 * 60 };
    const b = buy(a, world, t1, 'hanbit-semi', 10);
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    const t2 = { day: a.startDay, minute: 14 * 60 };
    const s = sell(a, world, t2, 'hanbit-semi', 4);
    expect(s.ok).toBe(true);
    if (!s.ok) return;
    expect(a.realized).toBeCloseTo((s.price - b.price) * 4, 6);
    const now = investProfit(a, world, t2);
    expect(now.held).toBeCloseTo((s.price - b.price) * 6, 6);
    expect(now.amount).toBeCloseTo((s.price - b.price) * 10, 6);
    expect(now.rate).toBeCloseTo(now.amount / MONEY.startCash, 9);

    // 한 달 지나 월급·월세·생활비가 드나들어도, 다 판 뒤의 누적 수익은 판 손익 그대로
    const later = { day: a.startDay + 25, minute: 10 * 60 };
    const s2 = sell(a, world, later, 'hanbit-semi', 6);
    expect(s2.ok).toBe(true);
    if (!s2.ok) return;
    const p = investProfit(a, world, later);
    expect(p.held).toBe(0);
    expect(p.amount).toBeCloseTo((s.price - b.price) * 4 + (s2.price - b.price) * 6, 6);
    // 총자산 − 500만은 월급·생활비가 섞여 다르다
    expect(Math.abs(portfolio(a, world, later).total - MONEY.startCash - p.amount)).toBeGreaterThan(100_000);
  });
  it('예전 저장은 장부에서 판 손익을 다시 센다', () => {
    const a = newAccount(world, '2026-11-16');
    const t = { day: a.startDay, minute: 10 * 60 };
    buy(a, world, t, 'hanbit-semi', 10);
    sell(a, world, { day: a.startDay, minute: 14 * 60 }, 'hanbit-semi', 3);
    const want = a.realized!;
    const old = JSON.parse(saveAccount(a)) as Account;
    delete old.realized;
    expect(loadAccount(JSON.stringify(old)).realized).toBeCloseTo(want, 6);
    expect(realizedFromLedger(a)).toBeCloseTo(want, 6);
  });
});

describe('월급·월세·생활비', () => {
  it('한 달을 그냥 지나면: 생활비는 매일(주말 포함), 월급·월세는 한 번씩', () => {
    const a = newAccount(world, '2026-12-01'); // 화요일
    const end = dayOf('2026-12-31') >= 0 ? dayOf('2026-12-30') : dayOf('2026-12-30');
    sync(a, world, { day: end, minute: 21 * 60 });
    const sum = (k: string) => a.ledger.filter((e) => e.kind === k).reduce((s, e) => s + e.amount, 0);
    expect(sum('living')).toBe(-MONEY.livingPerDay * 30); // 12/1 ~ 12/30
    expect(sum('salary')).toBe(MONEY.salary); // 12/24 (25일 성탄절 → 앞당김)
    expect(a.ledger.find((e) => e.kind === 'salary')!.day).toBe(dayOf('2026-12-24'));
    expect(sum('rent')).toBe(-MONEY.rent); // 12/1
    expect(a.cash).toBe(MONEY.startCash + sum('living') + sum('salary') + sum('rent') + sum('card'));
  });
  it('여러 번 나눠 정산해도 한 번에 한 것과 같다', () => {
    const a = newAccount(world, '2026-11-16');
    const b = newAccount(world, '2026-11-16');
    const end = { day: a.startDay + 25, minute: 22 * 60 };
    sync(a, world, end);
    for (let d = b.startDay; d <= end.day; d++) {
      sync(b, world, { day: d, minute: 9 * 60 });
      sync(b, world, { day: d, minute: 20 * 60 + 5 });
    }
    sync(b, world, end);
    expect(b).toEqual(a);
  });
});

describe('20시 결산', () => {
  it('날마다 기록이 남고, 월급은 손익에 들어가지 않는다', () => {
    const a = newAccount(world, '2026-12-21');
    sync(a, world, { day: dayOf('2026-12-24'), minute: 21 * 60 });
    const payday = a.days.find((d) => d.date === '2026-12-24')!;
    expect(payday.cashFlow).toBeGreaterThan(MONEY.salary - 100000);
    expect(payday.pnl).toBe(0); // 주식이 없으니 손익 0
    expect(payday.flags).toContain('noHoldings');
    expect(payday.line.length).toBeGreaterThan(0);
  });
  it('처음 매수한 날은 firstBuy, 오늘의 한 줄도 그에 맞게', () => {
    const a = newAccount(world, '2026-11-17');
    buy(a, world, { day: a.startDay, minute: 10 * 60 }, 'dundeun-bank', 5);
    sync(a, world, { day: a.startDay, minute: 21 * 60 });
    const rec = a.days.at(-1)!;
    expect(rec.flags).toContain('firstBuy');
    expect(rec.lineRule === 'first-buy' || ['lower-held', 'upper-held'].includes(rec.lineRule)).toBe(true);
  });
  it('오늘의 한 줄: 같은 상황·같은 날짜면 같은 문구, 최근 문구는 피한다', () => {
    const s = { pnl: -2, lossStreak: 1, winStreak: 0, flags: [], special: [], weather: 'clear' };
    const x = pickDailyLine('seed', '2027-01-05', s, []);
    expect(pickDailyLine('seed', '2027-01-05', s, [])).toEqual(x);
    const y = pickDailyLine('seed', '2027-01-05', s, [x.line]);
    expect(y.line).not.toBe(x.line);
  });
  it('오늘의 한 줄: ±5% 넘는 날은 큰 날 묶음이 먼저, 매매 묶음은 결과와 맞을 때만 가끔 (사용자 결정 2026-11-16)', () => {
    const base = { lossStreak: 0, winStreak: 0, special: [], weather: 'clear', traded: true };
    const dates = Array.from({ length: 60 }, (_, i) => `2027-0${1 + Math.floor(i / 28)}-${String(1 + (i % 28)).padStart(2, '0')}`);
    const rules = (s: Parameters<typeof pickDailyLine>[2]) => dates.map((d) => pickDailyLine('seed', d, s, []).rule);
    // -15% 날 팔자마자 올랐어도 큰 날 줄
    expect(new Set(rules({ ...base, pnl: -15, flags: ['soldThenRose'] }))).toEqual(new Set(['pnl-big-down']));
    expect(new Set(rules({ ...base, pnl: 6, flags: ['boughtThenFell', 'firstBuy'] }))).toEqual(new Set(['pnl-big-up']));
    // 번 날에는 "사자마자 내렸다"가 나오지 않는다
    expect(rules({ ...base, pnl: 2.5, flags: ['boughtThenFell'] })).not.toContain('bought-then-fell');
    expect(rules({ ...base, pnl: 3, flags: ['soldThenRose'] })).not.toContain('sold-then-rose');
    // 결과와 맞는 날에도 가끔만 (60일 중 절반 아래)
    const sold = rules({ ...base, pnl: -2, flags: ['soldThenRose'] }).filter((r) => r === 'sold-then-rose').length;
    expect(sold).toBeGreaterThan(5);
    expect(sold).toBeLessThan(30);
    // 크게 잃은 날 가진 종목 하나가 상한가여도 큰 날 줄
    expect(new Set(rules({ ...base, pnl: -9, flags: ['upperHeld'] }))).toEqual(new Set(['pnl-big-down']));
    expect(new Set(rules({ ...base, pnl: 9, flags: ['upperHeld'] }))).toEqual(new Set(['upper-held']));
  });

  it('오늘의 한 줄: 매매하지 않은 날을 전제한 묶음은 매매한 날 빠진다', () => {
    const s = { pnl: -0.5, lossStreak: 0, winStreak: 0, flags: ['noHoldings'] as DailyFlag[], special: [], weather: 'clear' };
    const dates = Array.from({ length: 20 }, (_, i) => `2027-01-${String(1 + i).padStart(2, '0')}`);
    expect(dates.map((d) => pickDailyLine('seed', d, s, []).rule)).toContain('no-holdings');
    expect(dates.map((d) => pickDailyLine('seed', d, { ...s, traded: true }, []).rule)).not.toContain('no-holdings');
  });

  it('요약 화면용 묶음(on)은 결산에 쓰지 않고, 그 화면에서는 그 묶음끼리만 고른다', () => {
    const s = { pnl: -2, lossStreak: 1, winStreak: 0, flags: [], special: [], weather: 'clear' };
    const rules: DailyLineRule[] = [
      { id: 'settle', note: '', priority: 1, chance: 1, when: {}, lines: ['결산'] },
      { id: 'wk', note: '', priority: 99, chance: 1, on: 'weekend', when: {}, lines: ['주말'] },
      { id: 'back-down', note: '', priority: 50, chance: 1, on: 'back', when: { pnlMax: -1 }, lines: ['돌아옴 내림'] },
      { id: 'back-up', note: '', priority: 50, chance: 1, on: 'back', when: { pnlMin: 1 }, lines: ['돌아옴 오름'] },
    ];
    for (let i = 0; i < 20; i++) expect(pickDailyLine('seed', `2027-01-${10 + i}`, s, [], rules).rule).toBe('settle');
    expect(pickScreenLine('weekend', 'seed', '2027-01-05', s, [], rules)?.line).toBe('주말');
    expect(pickScreenLine('back', 'seed', '2027-01-05', s, [], rules)?.line).toBe('돌아옴 내림');
    expect(pickScreenLine('back', 'seed', '2027-01-05', { ...s, pnl: 4 }, [], rules)?.line).toBe('돌아옴 오름');
    // 맞는 묶음이 없거나 그 화면의 묶음이 없으면 한 줄도 없다
    expect(pickScreenLine('back', 'seed', '2027-01-05', { ...s, pnl: 0 }, [], rules)).toBeNull();
    expect(pickScreenLine('weekend', 'seed', '2027-01-05', s, [], rules.slice(0, 1))).toBeNull();
  });
});

describe('생활 카드', () => {
  it('주 1~2회 정도 뜨고, 고르는 카드는 고를 때까지 기다린다', () => {
    const a = newAccount(world, '2026-11-16');
    const end = { day: a.startDay + 100, minute: 23 * 60 };
    sync(a, world, end);
    const perWeek = a.cards.length / (100 / 5);
    expect(perWeek).toBeGreaterThan(0.8);
    expect(perWeek).toBeLessThan(2.5);
    const pend = pendingCards(a);
    if (pend.length) {
      const before = a.cash;
      const card = LIFE_CARDS.find((c) => c.id === pend[0]!.card)!;
      expect(chooseCard(a, pend[0]!.key, 1, end)).toBe(true);
      expect(a.cash).toBe(before + card.choices![1].cash);
      expect(chooseCard(a, pend[0]!.key, 0, end)).toBe(false); // 두 번 못 고른다
    }
  });
  it('고르지 못한 카드는 다음 날 아침 돈이 덜 드는 쪽으로 저절로 정해지고, 지난 날의 카드는 기다리지 않는다', () => {
    const a = newAccount(world, '2026-11-16');
    let missed = 0;
    for (let d = a.startDay; d < a.startDay + 80; d++) {
      sync(a, world, { day: d, minute: 23 * 60 });
      for (const p of pendingCards(a)) expect(p.day).toBe(d);
    }
    for (const c of a.cards.filter((x) => x.missed)) {
      const card = LIFE_CARDS.find((x) => x.id === c.card)!;
      const ch = card.choices![c.choice!]!;
      const other = card.choices![1 - c.choice!]!;
      expect(ch.cash).toBeGreaterThanOrEqual(other.cash);
      if (ch.cash === other.cash) expect(ch.effect).toBeUndefined();
      if (ch.cash) expect(a.ledger.some((e) => e.kind === 'card' && e.card === c.card && e.day === c.day + 1 && e.amount === ch.cash)).toBe(true);
      missed++;
    }
    expect(missed).toBeGreaterThan(0);
  });
  it('명절 전날에는 명절 카드가 반드시 뜬다', () => {
    const a = newAccount(world, '2027-02-01');
    sync(a, world, { day: dayOf('2027-02-05'), minute: 23 * 60 });
    expect(a.cards.some((c) => c.card === 'festival' && c.day === dayOf('2027-02-05'))).toBe(true);
  });
  it('요일 조건이 있는 카드는 그 요일에만 뜬다 (대학 친구 모임은 금요일)', () => {
    const a = newAccount(world, '2026-11-16');
    for (let d = a.startDay; d < a.startDay + 250; d++) {
      sync(a, world, { day: d, minute: 23 * 60 });
      for (const p of pendingCards(a)) chooseCard(a, p.key, 1, { day: d, minute: 23 * 60 });
    }
    const meetups = a.cards.filter((c) => c.card === 'meetup');
    expect(meetups.length).toBeGreaterThan(0);
    for (const c of meetups) expect(new Date(`${cal.dateOf(c.day)}T00:00:00Z`).getUTCDay()).toBe(5);
  });
  it('같은 날 같은 상황의 두 플레이어는 같은 카드를 본다', () => {
    const a = newAccount(world, '2026-11-16');
    const b = newAccount(mkWorld(), '2026-11-16');
    sync(a, world, { day: a.startDay + 60, minute: 23 * 60 });
    sync(b, mkWorld(), { day: b.startDay + 60, minute: 23 * 60 });
    expect(b.cards.map((c) => c.key)).toEqual(a.cards.map((c) => c.key));
  });
});

describe('저장', () => {
  it('옛 장부의 reset 이전 손익은 합치지 않고 저장된 계좌를 그대로 유지한다', () => {
    const old = newAccount(world, '2026-11-16');
    const day = old.startDay;
    const stock = 'hanbit-semi';
    delete old.realized;
    old.resets = 1;
    old.cash = MONEY.startCash + 50;
    old.watch = [stock];
    old.ledger = [
      { day, minute: 600, kind: 'buy', amount: -100, stock, qty: 1, price: 100 },
      { day, minute: 601, kind: 'sell', amount: 200, stock, qty: 1, price: 200 },
      { day, minute: 602, kind: 'reset', amount: -100 },
      { day, minute: 603, kind: 'buy', amount: -200, stock, qty: 1, price: 200 },
      { day, minute: 604, kind: 'sell', amount: 250, stock, qty: 1, price: 250 },
    ];
    const loaded = loadAccount(saveAccount(old));
    expect(loaded).toEqual({ ...old, firstBuyDay: day, realized: 50 });
    expect(loadAccount(saveAccount(loaded))).toEqual(loaded);
  });
  it('저장했다 불러와도 같다', () => {
    const a = newAccount(world, '2026-11-16');
    buy(a, world, { day: a.startDay, minute: 10 * 60 }, 'hanbit-semi', 3);
    sync(a, world, { day: a.startDay + 10, minute: 21 * 60 });
    expect(loadAccount(saveAccount(a))).toEqual(a);
  });
});

describe('지난 기록 덜어 내기', () => {
  it('오래된 장부·결산·카드를 덜어 낸 계좌도 덜어 내지 않은 계좌와 똑같이 움직인다', () => {
    // 첫날 한 번 사고 100거래일을 들고만 있다가(그사이 첫 매수 장부가 덜려 나간다), 그 뒤로는 매일 사고판다.
    // 생활 카드의 가장 긴 쉬는 기간보다 길게 돌려 카드도 덜려 나가게 한다.
    const maxCooldown = Math.max(...LIFE_CARDS.map((c) => c.cooldown));
    const n = maxCooldown + 60;
    const a = newAccount(world, '2026-11-16');
    const ref = newAccount(world, '2026-11-16');
    const untrimmed = (run: () => void) => {
      const keep = HISTORY.keepDays;
      HISTORY.keepDays = Infinity;
      try {
        run();
      } finally {
        HISTORY.keepDays = keep;
      }
    };
    const day = (acc: Account, d: number) => {
      const t = { day: d, minute: 10 * 60 };
      const listed = world.listedOn(cal.dateOf(d));
      if (d === acc.startDay || d >= acc.startDay + 100) {
        const stock = listed[(d * 7) % listed.length]!.id;
        const qty = Math.floor(maxBuy(acc, world, t, stock) * 0.3);
        if (qty > 0) buy(acc, world, t, stock, qty);
      }
      const held = Object.keys(acc.holdings);
      if (d >= acc.startDay + 100 && held.length > 5) sell(acc, world, { day: d, minute: 14 * 60 }, held[0]!, acc.holdings[held[0]!]!.qty);
      const night = { day: d, minute: 23 * 60 };
      sync(acc, world, night);
      for (const p of pendingCards(acc)) chooseCard(acc, p.key, (d % 2) as 0 | 1, night);
    };
    for (let d = a.startDay; d < a.startDay + n; d++) {
      day(a, d);
      untrimmed(() => day(ref, d));
      expect(a.days.at(-1)).toEqual(ref.days.at(-1));
    }
    // 덜어 냈다
    expect(ref.days.length).toBe(n); // 날마다 결산이 남는다 (생활 카드가 20:00 정각에 뜬 2027-05-17도)
    expect(a.days.length).toBeLessThanOrEqual(HISTORY.keepDays + HISTORY.trimEvery);
    expect(a.ledger.length).toBeLessThan(ref.ledger.length);
    expect(a.cards.length).toBeLessThan(ref.cards.length);
    expect(saveAccount(a).length).toBeLessThan(saveAccount(ref).length / 2);
    // 남은 것은 같고, 계좌는 똑같다
    const from = a.days[0]!.day;
    expect(a.days).toEqual(ref.days.slice(-a.days.length));
    expect(a.ledger).toEqual(ref.ledger.filter((e) => e.day >= from));
    expect(a.cards).toEqual(ref.cards.slice(-a.cards.length));
    const { days: _d, ledger: _l, cards: _c, ...rest } = a;
    const { days: _rd, ledger: _rl, cards: _rc, ...refRest } = ref;
    expect(rest).toEqual(refRest);
    // 첫 매수 장부가 덜려 나간 뒤 다시 사도 firstBuy가 아니다
    expect(ref.days.filter((r) => r.flags.includes('firstBuy')).map((r) => r.day)).toEqual([a.startDay]);
  });
  it('첫 매수일이 없던 예전 저장은 장부에서 찾아 넣는다', () => {
    const a = newAccount(world, '2026-11-16');
    buy(a, world, { day: a.startDay + 2, minute: 10 * 60 }, 'hanbit-semi', 3);
    buy(a, world, { day: a.startDay + 3, minute: 10 * 60 }, 'hanbit-semi', 3);
    expect(a.firstBuyDay).toBe(a.startDay + 2);
    const old = JSON.parse(saveAccount(a)) as Account;
    delete old.firstBuyDay;
    expect(loadAccount(JSON.stringify(old))).toEqual(a);
  });
});
