import { describe, expect, it, vi } from 'vitest';
import { CHAPTER_TRADE_RULES, newAccount, portfolio, sell } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { world } = await import('./game.ts');
const M = await import('./market.ts');

// 2026-11-20(금)은 5번째 거래일, 다음 거래일은 월요일
const fri = world.calendar.indexOf('2026-11-20');
const id = 'hanbit-semi';

it('같은 날 같은 종목을 두 방식으로 팔아도 반대매매 결과는 직접 매도와 따로 집계한다', () => {
  const a = newAccount(world, world.calendar.dateOf(fri));
  a.ledger = [
    { kind: 'sell', day: fri, minute: 480, stock: id, qty: 3, amount: 300, pnl: -150, forced: true },
    { kind: 'sell', day: fri, minute: 480, stock: id, qty: 1, amount: 100, pnl: -50, forced: true },
    { kind: 'sell', day: fri, minute: 600, stock: id, qty: 2, amount: 340, pnl: 40 },
  ];
  expect(M.daySells(a, fri, true)).toEqual([{ stock: id, qty: 4, pnl: -200, rate: -1 / 3 }]);
  expect(M.daySells(a, fri, false)).toEqual([{ stock: id, qty: 2, pnl: 40, rate: 40 / 300 }]);
  expect(M.daySells(a, fri)).toEqual([{ stock: id, qty: 6, pnl: -160, rate: -160 / 900 }]);
});

describe('증권 앱이 보여 주는 값', () => {
  it('평가 손익은 남은 종목의 손익 합과 매수원가를 기준으로 계산한다', () => {
    const t = { day: fri, minute: 10 * 60 };
    const other = 'geongangjeup-nara';
    const winningAverage = world.price(id, t) - 20;
    const losingAverage = world.price(other, t) + 100;
    const a = newAccount(world, world.calendar.dateOf(fri));
    a.at = t;
    a.holdings = { [id]: { avg: winningAverage, qty: 10 }, [other]: { avg: losingAverage, qty: 20 } };
    a.realized = 3_000;
    a.credit = { debt: 50_000, paidThrough: 0, interest: 500 };

    expect(M.holdingEvaluation(portfolio(a, world, t))).toEqual({
      pnl: -1_800,
      rate: -1_800 / (winningAverage * 10 + losingAverage * 20),
    });

    expect(sell(a, world, t, other, 20, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, pnl: -2_000 });
    expect(M.holdingEvaluation(portfolio(a, world, t))).toEqual({ pnl: 200, rate: 200 / (winningAverage * 10) });

    expect(sell(a, world, t, id, 10, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, pnl: 200 });
    expect(a.realized).toBe(1_200);
    expect(M.holdingEvaluation(portfolio(a, world, t))).toEqual({ pnl: 0, rate: 0 });
  });

  it('장중 값과 오늘 등락은 전날 정규장 종가(15:30)에서 잰다', () => {
    const t = { day: fri, minute: 10 * 60 };
    const q = M.quote(id, t);
    const d = world.day(fri).stocks[id]!;
    expect(q.price).toBe(d.prices[119]);
    expect(q.shown).toBe(q.price);
    expect(q.base).toBe(world.day(fri - 1).stocks[id]!.regularClose);
    expect(q.base).toBe(d.base);
    expect(q.change).toBeCloseTo(q.price / q.base - 1);
    expect(q.after).toBeUndefined();
  });
  it('정규장이 끝나면 큰 값은 종가에 멈추고, 저녁 움직임은 애프터 줄로', () => {
    const d = world.day(fri).stocks[id]!;
    const q = M.quote(id, { day: fri, minute: 18 * 60 });
    expect(q.shown).toBe(d.regularClose);
    expect(q.change).toBeCloseTo(d.regularClose / d.base - 1);
    expect(q.price).toBe(d.prices[18 * 60 - 8 * 60 - 1]);
    expect(q.after!.price).toBe(q.price);
    expect(q.after!.change).toBeCloseTo(q.price / d.regularClose - 1);
    // 15:30 정각은 애프터 0%
    expect(M.quote(id, { day: fri, minute: 15 * 60 + 30 }).after!.change).toBe(0);
  });
  it('장 열기 전에는 어제 하루를 보여 준다 (큰 값은 어제 정규장 종가, 지금 값은 어제 20:00)', () => {
    const t = { day: fri, minute: 7 * 60 + 30 };
    const prev = world.day(fri - 1).stocks[id]!;
    const q = M.quote(id, t);
    expect(q.price).toBe(prev.close);
    expect(q.shown).toBe(prev.regularClose);
    expect(q.base).toBe(prev.base);
    expect(q.after!.price).toBe(prev.close);
    expect(M.series(id, 'd', t).label).toBe('어제');
    expect(M.series(id, 'd', t).s.length).toBe(720);
  });
  it('장 열기 전 "어제 종가"가 장이 열린 뒤 오늘 등락의 기준이다 (평가관이 짚은 어긋남이 없게)', () => {
    for (let n = fri - 3; n <= fri + 3; n++) {
      const before = M.quote(id, { day: n, minute: 7 * 60 + 59 });
      const after = M.quote(id, { day: n, minute: 8 * 60 + 1 });
      expect(after.base).toBe(before.shown);
    }
  });
  it('상한가 종목의 등락은 딱 +30%에 가깝다 (호가 단위로 내린 값)', () => {
    let seen = 0;
    for (let n = 1; n < 60 && seen < 5; n++) {
      for (const [sid, s] of Object.entries(world.day(n).stocks)) {
        if (s.regularClose < s.upper) continue;
        const q = M.quote(sid, { day: n, minute: 16 * 60 });
        expect(q.limit).toBe('upper');
        expect(q.change).toBeGreaterThan(0.29);
        expect(q.change).toBeLessThanOrEqual(0.3 + 1e-9);
        expect(Math.round(q.change * 1000) / 10).toBeGreaterThanOrEqual(29.5);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('계좌 쪽 기준(prevClose)은 전날 20:00 값', () => {
    expect(M.prevClose(id, fri)).toBe(world.day(fri - 1).stocks[id]!.close);
  });
  it('1일 차트는 지금까지 지난 분만큼, 1주 차트는 지난 거래일부터', () => {
    const t = { day: fri, minute: 9 * 60 };
    expect(M.series(id, 'd', t).s.length).toBe(60); // 08:01 ~ 09:00
    const w = M.series(id, 'w', t);
    expect(w.base).toBe(world.day(fri - 4).stocks[id]!.base);
    expect(w.s[w.s.length - 1]).toBe(M.quote(id, t).price);
  });
  it('많이 움직인 순', () => {
    const list = M.movers({ day: fri, minute: 14 * 60 });
    for (let i = 1; i < list.length; i++) expect(Math.abs(list[i - 1]!.change)).toBeGreaterThanOrEqual(Math.abs(list[i]!.change));
  });
  it('장이 닫힌 때의 한 줄', () => {
    expect(M.closedText({ day: fri, minute: 21 * 60 })).toBe('장 마감 · 월요일 08:00에 열려요');
    expect(M.closedText({ day: fri - 1, minute: 21 * 60 })).toBe('장 마감 · 내일 08:00에 열려요');
    expect(M.closedText({ day: fri, minute: 7 * 60 })).toBe('장 열기 전 · 08:00에 열려요');
  });
});
