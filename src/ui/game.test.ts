import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE } from '../data/lifeCards.ts';
import { TIME } from '../data/time.ts';
import { buy, dailyRecord } from '../engine/player.ts';

// 브라우저 대신: 주소와 저장소만 흉내 낸다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
});
const G = await import('./game.ts');
const { backSummary, weekendAwayFor } = await import('./back.ts');
const { firstDayRumor } = await import('./firstDay.ts');
const { dayCalls } = await import('./calls.ts');

describe('게임 시계와 저장', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 14, 10, 0)); // 토요일 오전
  });
  afterAll(() => vi.useRealTimers());

  it('화면 확인용 시작은 세상의 첫 거래일(2026년 1월 2일) 07:00, 그 뒤로 현실과 같은 속도로 흐른다', () => {
    const g = G.start('물개');
    expect(g.firstDayPhase).toBeUndefined();
    expect(G.world.calendar.dateOf(g.clock.game.day)).toBe('2026-01-02');
    expect(g.clock.game.day).toBe(0);
    expect(g.guide.firstDay).toEqual({ done: [] });
    expect(G.now(g)).toEqual({ day: g.clock.game.day, minute: 7 * 60 });
    vi.advanceTimersByTime(90 * 60_000);
    expect(G.now(g).minute).toBeCloseTo(8 * 60 + 30);
  });

  it('창을 닫았다 열어도 시계와 계좌가 이어진다', () => {
    const g = G.load()!;
    expect(g.name).toBe('물개');
    G.tick(g);
    expect(g.account.ledger.some((e) => e.kind === 'living')).toBe(true);
    vi.advanceTimersByTime(60 * 60_000);
    expect(G.now(G.load()!).minute).toBeCloseTo(9 * 60 + 30);
  });

  it('2배속은 두 배로 흐르고, 바꾼 순간부터 적용된다', () => {
    const g = G.load()!;
    const before = G.now(g).minute;
    G.setSpeed(g, 2);
    vi.advanceTimersByTime(10 * 60_000);
    expect(G.now(G.load()!).minute).toBeCloseTo(before + 20);
  });

  it('잠자기는 다음 거래일 07:00으로, 그날 결산은 끝나 있다', () => {
    const g = G.load()!;
    const day = g.clock.game.day;
    vi.advanceTimersByTime(6 * 60 * 60_000); // 2배속 6시간 → 21시 넘음
    G.goToSleep(g);
    expect(G.now(g)).toEqual({ day: day + 1, minute: 7 * 60 });
    expect(g.account.days.some((d) => d.day === day)).toBe(true);
    expect(G.load()!.clock.game).toEqual({ day: day + 1, minute: 7 * 60 });
  });

  it('4배속은 네 배로 흐르고, 저장했다 다시 열어도 그 배속으로 (닫아 둔 동안에도)', () => {
    const g = G.load()!;
    G.setSpeed(g, 4);
    const before = G.now(g);
    vi.advanceTimersByTime(30 * 60_000);
    const back = G.load()!;
    expect(back.clock.speed).toBe(4);
    expect(G.now(back).minute - before.minute).toBeCloseTo(120);
    G.setSpeed(back, 2);
  });

  it('예전 세상(시작 날짜가 다른)의 저장은 새로 시작한다: 이름·본 안내는 남고 첫 거래일 07:00, 따라 하기 없이 알림 한 줄', () => {
    const old = JSON.parse(store.get('stuck-again-today')!) as Record<string, unknown> & { account: { cash: number }; guide: { seen: string[] } };
    delete old.world;
    old.account.cash = 99_999_999;
    old.guide.seen = ['first-icons'];
    old.clock = { game: { day: 200, minute: 600 }, real: Date.now(), speed: 2 };
    const keep = store.get('stuck-again-today')!;
    store.set('stuck-again-today', JSON.stringify(old));
    const g = G.load()!;
    expect(g.name).toBe('물개');
    expect(g.clock.game).toEqual({ day: 0, minute: 7 * 60 });
    expect(g.clock.speed).toBe(2);
    expect(g.account.cash).not.toBe(99_999_999);
    expect(g.guide.seen).toEqual(['first-icons']);
    expect(g.guide.firstDay).toBeUndefined();
    expect(g.guide.renewed).toBe(G.WORLD);
    // 새로 시작한 판이 바로 저장된다 (지금 세상의 이름표와 함께). 알림 한 줄은 볼 때까지 남는다
    expect(JSON.parse(store.get('stuck-again-today')!).world).toBe(G.WORLD);
    expect(G.load()!.guide.renewed).toBe(G.WORLD);
    store.set('stuck-again-today', keep);
  });

  it('시험용: 시간 넘기기와 바로 가기 (지난 시각이면 다음 날)', () => {
    const g = G.load()!;
    const d = G.now(g).day;
    G.skipTo(g, 20 * 60);
    expect(G.now(g)).toEqual({ day: d, minute: 20 * 60 });
    G.skipTo(g, 8 * 60);
    expect(G.now(g)).toEqual({ day: d + 1, minute: 8 * 60 });
    G.skipMinutes(g, 90);
    expect(G.now(g)).toEqual({ day: d + 1, minute: 9 * 60 + 30 });
    G.skipToMorning(g);
    expect(G.now(g)).toEqual({ day: d + 2, minute: 7 * 60 });
    G.setSpeed(g, 60);
    vi.advanceTimersByTime(60_000);
    expect(G.now(g).minute).toBeCloseTo(8 * 60);
  });
});

describe('새 게임 첫날', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 19, 9));
  });
  afterAll(() => vi.useRealTimers());

  it('첫날의 소식, 실제 주문과 생활 선택, 결산이 같은 저장에 이어진다', () => {
    const g = G.startFirstDay('첫 출근');
    expect(G.WORLD).toBe('2026-01-02');
    expect(g.world.calendar.dateOf(g.account.startDay)).toBe('2026-01-12');
    expect(G.tick(g)).toEqual({ day: g.account.startDay, minute: 7 * 60 });
    expect(g.account.cash).toBe(4_975_000);
    expect(g.guide.firstDay).toBeUndefined();
    expect(G.load()!.firstDayPhase).toBe('work');
    expect(G.load()!.account.firstWeekStories).toBe(true);
    G.goToWork(g);
    const { item, day } = firstDayRumor(g)!;
    expect(item).toMatchObject({ stock: 'mirae-chips', template: 'memory-supply', stage: 'rumor', minute: 8 * 60 + 21 });
    const at = G.setFirstDayPhase(g, 'rumor', item.minute);
    expect(G.load()!.firstDayPhase).toBe('rumor');
    G.setFirstDayPhase(g, 'trade');
    expect(buy(g.account, g.world, at, 'mirae-chips', 1).ok).toBe(true);
    G.save(g);
    const resumed = G.load()!;
    expect(resumed.firstDayPhase).toBe('trade');
    expect(resumed.account.holdings['mirae-chips']).toEqual({ avg: g.world.price('mirae-chips', at), qty: 1 });
    const evening = G.setFirstDayPhase(resumed, 'dinner', COWORKER_DINNER_MINUTE);
    const dinner = resumed.account.cards.find((c) => c.card === COWORKER_DINNER_ID)!;
    expect(dinner.pending).toBe(true);
    const decision = { kind: 'card', key: dinner.key, pick: 0 } as const;
    G.touch(resumed, evening);
    const cash = resumed.account.cash;
    expect(G.commitLifeDecision(resumed, decision)).toEqual({
      from: evening, to: { day, minute: TIME.afterClose }, cash: -28_000, minutes: 90,
    });
    expect(G.commitLifeDecision(resumed, decision)).toBeUndefined();
    const afterDinner = G.load()!;
    expect(afterDinner.firstDayPhase).toBe('settle');
    expect(afterDinner.lastSeen?.at).toEqual(evening);
    expect(G.now(afterDinner)).toEqual({ day, minute: TIME.afterClose });
    expect(afterDinner.account.cash).toEqual(cash - 28_000);
    expect(afterDinner.account.cards.find((c) => c.key === dinner.key)?.choice).toBe(0);
    expect(G.setFirstDayPhase(afterDinner, 'settle', TIME.afterClose)).toEqual({ day, minute: TIME.afterClose });
    expect(dailyRecord(afterDinner.account, day)?.holdings).toEqual(expect.arrayContaining([expect.objectContaining({ stock: 'mirae-chips' })]));
    G.setFirstDayPhase(afterDinner, undefined);
    G.goToSleep(afterDinner);
    expect(G.load()!.firstDayPhase).toBeUndefined();
    expect(G.now(afterDinner)).toEqual({ day: day + 1, minute: TIME.wakeMinute });
    G.goToWork(afterDinner);
    expect(g.world.calendar.dateOf(day + 1)).toBe('2026-01-13');
    expect(afterDinner.account.cards).toContainEqual(expect.objectContaining({ card: 'tip', day: day + 1, minute: TIME.preOpen }));
    expect(g.world.day(day + 1).news).toEqual(expect.arrayContaining([
      expect.objectContaining({ stock: 'makgeolli-myeongga', minute: 9 * 60 }),
      expect.objectContaining({ stock: 'gwanggo-genius', minute: 10 * 60 + 32 }),
    ]));
  });

  it('첫날 귀가는 시간을 더하지 않고 결산 단계로 이어진다', () => {
    const g = G.startFirstDay('귀가');
    const from = G.setFirstDayPhase(g, 'dinner', COWORKER_DINNER_MINUTE);
    const dinner = g.account.cards.find((card) => card.card === COWORKER_DINNER_ID)!;
    expect(G.commitLifeDecision(g, { kind: 'card', key: dinner.key, pick: 1 })).toEqual({
      from, to: from, minutes: 0, cash: 0,
    });
    expect(G.load()!.firstDayPhase).toBe('settle');
  });

  it('늦은 금요일 이사는 강제 취침과 주말을 건너 다음 월요일에 한 번만 도착한다', () => {
    const g = G.startFirstDay('이사');
    const friday = g.account.startDay + 4;
    g.clock.game = { day: friday, minute: 25 * 60 };
    G.tick(g);
    g.account.forks = [{ id: 'move-tworoom', day: friday, pending: true }];
    const result = G.commitLifeDecision(g, { kind: 'fork', id: 'move-tworoom', pick: 'yes' });
    expect(result).toMatchObject({ to: { day: friday + 1, minute: 8 * 60 }, minutes: 120, cash: -1_500_000 });
    const back = G.load()!;
    expect(back.world.calendar.dateOf(G.now(back).day)).toBe('2026-01-19');
    expect(back.account.ledger.filter((e) => e.kind === 'fork')).toHaveLength(1);
    expect(dailyRecord(back.account, friday)).toBeDefined();
  });

  it('1월 2일의 저장은 같은 계좌로 소문과 주문을 다시 열고 그 종목으로 결산한다', () => {
    const old = G.start('기존 플레이어', false);
    old.account.firstDayDinner = true;
    old.account.firstWeekStories = true;
    const at = G.setFirstDayPhase(old, 'rumor', 9 * 60 + 43);
    const resumed = G.load()!;
    expect(resumed.clock).toEqual(old.clock);
    expect(resumed.account).toEqual(old.account);
    expect(resumed.firstDayPhase).toBe('rumor');
    const { item, day } = firstDayRumor(resumed)!;
    expect(item).toMatchObject({ stock: 'black-gold', template: 'earnings', minute: at.minute });
    G.markSeen(resumed, item.id);
    expect(dayCalls(resumed, day)).toMatchObject([{ stock: 'black-gold', label: '소문 후' }]);
    G.setFirstDayPhase(resumed, 'trade');
    const order = G.load()!;
    expect(order.firstDayPhase).toBe('trade');
    expect(firstDayRumor(order)?.item.id).toBe(item.id);
    expect(buy(order.account, order.world, at, 'black-gold', 1).ok).toBe(true);
    G.setFirstDayPhase(order, 'settle', TIME.afterClose);
    expect(dayCalls(G.load()!, day)).toMatchObject([{ stock: 'black-gold', label: '매수 후' }]);
  });

  it('장면을 건너뛰어도 시간을 되돌리거나 다음 거래일을 앞당기지 않는다', () => {
    const g = G.startFirstDay('늦은 출근');
    G.skipMinutes(g, 6 * 60);
    const late = G.now(g);
    expect(G.setFirstDayPhase(g, 'rumor', firstDayRumor(g)!.item.minute)).toEqual(late);
    G.goToSleep(g);
    const next = G.now(g);
    expect(G.setFirstDayPhase(g, 'settle', TIME.afterClose)).toEqual(next);
    expect(G.load()!.firstDayPhase).toBeUndefined();
  });
});

describe('출근하기 (사용자 결정 2026-11-16)', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 17, 9, 0));
  });
  afterAll(() => vi.useRealTimers());

  it('07:00~08:00에만, 누르면 같은 날 08:00으로 (지난 뒤에는 그대로 흐른다)', () => {
    const g = G.start('출근');
    const day = g.clock.game.day;
    vi.advanceTimersByTime(12 * 60_000);
    expect(G.canGoToWork(G.now(g))).toBe(true);
    const from = G.goToWork(g);
    expect(from).toEqual({ day, minute: 7 * 60 + 12 });
    expect(G.now(g)).toEqual({ day, minute: 8 * 60 });
    expect(G.load()!.clock.game).toEqual({ day, minute: 8 * 60 });
    expect(G.canGoToWork(G.now(g))).toBe(false);
    vi.advanceTimersByTime(5 * 60_000);
    G.goToWork(g);
    expect(G.now(g)).toEqual({ day, minute: 8 * 60 + 5 });
  });
});

describe('주말 장소', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 16, 21, 30));
  });
  afterAll(() => vi.useRealTimers());

  function evening(date: string) {
    const game = G.start('주말', false);
    const day = game.world.calendar.indexOf(date);
    game.clock.game = { day, minute: 21 * 60 + 30 };
    return { game, day, at: G.tick(game) };
  }

  it('금요일 마감 뒤에만 장소를 고르고, 월요일이 휴장이면 화요일에 도착한다', () => {
    const { game, day, at } = evening('2026-02-27');
    expect(G.canChooseWeekend(game, at)).toBe(true);
    expect(G.canChooseWeekend(game, { day, minute: TIME.afterClose - 1 })).toBe(false);
    expect(G.canChooseWeekend(game, { day: day - 1, minute: at.minute })).toBe(false);
    expect(G.goToSleep(game, { day, weekendPlace: 'home' })).toEqual(at);
    const to = G.now(game);
    expect(game.world.calendar.dateOf(to.day)).toBe('2026-03-03');
    expect(game.weekendVisit?.weekendPlace).toBe('home');
    expect(backSummary(game, weekendAwayFor(game, to)!, to).ok).toBe('화요일 시작하기');
  });

  it('장소 결과와 도착 시각이 같이 저장되고 같은 잠자기는 한 번만 처리한다', () => {
    const { game, day, at } = evening('2026-01-16');
    const before = G.saveData(game);
    expect(G.goToSleep(game, { day, weekendPlace: 'park' })).toEqual(at);
    const resumed = G.load()!;
    const to = G.now(resumed);
    const away = weekendAwayFor(resumed, to)!;
    expect(away).toMatchObject({ from: at, weekend: true, weekendPlace: 'park' });
    expect(to).toEqual({ day: day + 1, minute: TIME.wakeMinute });
    const ledger = resumed.account.ledger.slice();
    expect(G.goToSleep(resumed, { day, weekendPlace: 'home' })).toBeUndefined();
    expect(resumed.account.ledger).toEqual(ledger);
    expect(backSummary(resumed, away, to).weekendPlace).toBe('park');
    expect(weekendAwayFor(resumed, { ...to, day: to.day + 1 })).toBeUndefined();

    const skipped = G.restoreSave(before)!;
    G.goToSleep(skipped, { day });
    expect(G.load()!.weekendVisit).toBeUndefined();
    expect(skipped.account.ledger).toEqual(ledger);
    expect(skipped.account.cash).toBe(resumed.account.cash);
  });
});
