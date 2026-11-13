import { describe, expect, it } from 'vitest';
import { Calendar } from './calendar.ts';
import { advance, gameStart, playerStart, sessionAt, sleep } from './clock.ts';
import { hashKey, Rng } from './rng.ts';
import { priceLimits, roundToTick, tickSize } from './ticks.ts';
import { World } from './world.ts';
import { STOCKS } from '../data/stocks.ts';
import type { EventSource } from './world.ts';
import type { ScheduledImpulse } from './market.ts';

describe('시드 난수', () => {
  it('같은 이름표면 같은 수열', () => {
    const a = Rng.of('seed', 'x', 3);
    const b = Rng.of('seed', 'x', 3);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('이름표가 다르면 다른 수열', () => {
    expect(hashKey('seed', 1)).not.toBe(hashKey('seed', 2));
    expect(hashKey('a', 'bc')).not.toBe(hashKey('ab', 'c'));
  });
  it('정규분포 평균 0, 표준편차 1 근처', () => {
    const r = Rng.of('n');
    let s = 0;
    let s2 = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const z = r.normal();
      s += z;
      s2 += z * z;
    }
    expect(Math.abs(s / n)).toBeLessThan(0.03);
    expect(Math.abs(Math.sqrt(s2 / n) - 1)).toBeLessThan(0.03);
  });
});

describe('달력', () => {
  const cal = new Calendar('2027-01-04', [
    { date: '2027-02-08', name: '설날 연휴' },
    { date: '2027-02-09', name: '설날 대체공휴일' },
  ]);
  it('주말과 공휴일을 건너뛴다', () => {
    expect(cal.dateOf(0)).toBe('2027-01-04'); // 월
    expect(cal.dateOf(4)).toBe('2027-01-08'); // 금
    expect(cal.dateOf(5)).toBe('2027-01-11'); // 다음 월
    const i = cal.indexOf('2027-02-05'); // 금
    expect(cal.dateOf(i + 1)).toBe('2027-02-10'); // 설 연휴 지나 수요일
    expect(cal.closedDaysBefore(i + 1)).toHaveLength(4); // 토 일 월 화
  });
  it('주말에 시작하면 다음 월요일부터', () => {
    expect(new Calendar('2027-01-02', []).dateOf(0)).toBe('2027-01-04');
  });
  it('거래일이 아니면 -1', () => {
    expect(cal.indexOf('2027-01-09')).toBe(-1);
  });
});

describe('게임 시계', () => {
  it('장 구분', () => {
    expect(sessionAt(7 * 60 + 59)).toBe('beforeOpen');
    expect(sessionAt(8 * 60)).toBe('pre');
    expect(sessionAt(9 * 60)).toBe('regular');
    expect(sessionAt(15 * 60 + 30)).toBe('after');
    expect(sessionAt(20 * 60)).toBe('closed');
  });
  it('02:00이 되면 다음 날 07:00', () => {
    const t = advance(gameStart(), 19 * 60); // 07:00 + 19시간 = 02:00
    expect(t).toEqual({ day: 1, minute: 7 * 60 });
  });
  it('남은 시간은 다음 날 아침부터 이어서', () => {
    const t = advance({ day: 0, minute: 25 * 60 }, 90); // 01:00 + 90분
    expect(t).toEqual({ day: 1, minute: 7 * 60 + 30 });
  });
  it('여러 날을 한 번에 건너뛴다', () => {
    const t = advance(gameStart(), 19 * 60 * 10 + 5);
    expect(t).toEqual({ day: 10, minute: 7 * 60 + 5 });
  });
  it('플레이어는 실제 오늘 날짜의 아침에 시작한다 (쉬는 날이면 다음 거래일)', () => {
    const c = new Calendar('2026-11-13', []);
    expect(c.dateOf(playerStart(c, '2026-11-13').day)).toBe('2026-11-13'); // 금
    expect(c.dateOf(playerStart(c, '2026-11-14').day)).toBe('2026-11-16'); // 토 → 월
    expect(c.dateOf(playerStart(c, '2026-12-01').day)).toBe('2026-12-01');
    expect(playerStart(c, '2026-01-01').day).toBe(0); // 세계 첫날 전이면 첫날
    expect(playerStart(c, '2026-12-01').minute).toBe(7 * 60);
  });
  it('잠자기', () => {
    expect(sleep({ day: 3, minute: 21 * 60 })).toEqual({ day: 4, minute: 7 * 60 });
  });
});

describe('호가와 상·하한가', () => {
  it('호가 단위', () => {
    expect(tickSize(1999)).toBe(1);
    expect(tickSize(18400)).toBe(10);
    expect(tickSize(72000)).toBe(100);
    expect(roundToTick(72049)).toBe(72000);
    expect(roundToTick(72051)).toBe(72100);
  });
  it('±30%를 호가에 맞춰 자른다', () => {
    const { upper, lower } = priceLimits(6820, 0.3);
    expect(upper).toBe(8860); // 8866 → 10원 단위 내림
    expect(lower).toBe(4775); // 4774 → 5원 단위 올림
  });
});

describe('세계', () => {
  it('같은 시드면 같은 주가 (따로 만든 두 세계)', () => {
    const a = new World({ seed: 'same' });
    const b = new World({ seed: 'same' });
    for (const d of [0, 1, 7, 30]) {
      for (const s of STOCKS) {
        expect(Array.from(a.day(d).stocks[s.id]!.prices)).toEqual(Array.from(b.day(d).stocks[s.id]!.prices));
      }
    }
  });
  it('순서와 상관없이 같다 (30일째를 먼저 봐도, 차례로 봐도)', () => {
    const a = new World({ seed: 'order' });
    const b = new World({ seed: 'order' });
    const jump = a.day(30);
    for (let d = 0; d < 30; d++) b.day(d);
    expect(Array.from(b.day(30).stocks['saessak-bio']!.prices)).toEqual(Array.from(jump.stocks['saessak-bio']!.prices));
  });
  it('시드가 다르면 다른 주가', () => {
    const a = new World({ seed: 'one' }).day(5).stocks['hanbit-semi']!.close;
    const b = new World({ seed: 'two' }).day(5).stocks['hanbit-semi']!.close;
    expect(a).not.toBe(b);
  });
  it('종목을 하나 더해도 다른 종목 주가는 그대로', () => {
    const extra = { ...STOCKS[0]!, id: 'new-one', name: '새종목', sector: 'oil' as const };
    const a = new World({ seed: 's' });
    const b = new World({ seed: 's', stocks: [...STOCKS, extra] });
    // 업종이 새로 생기면 그 업종 분위기만 더해지고 기존 업종은 그대로
    expect(Array.from(b.day(20).stocks['hanbit-semi']!.prices)).toEqual(Array.from(a.day(20).stocks['hanbit-semi']!.prices));
  });
  it('상·하한가를 넘지 않는다', () => {
    const w = new World({ seed: 'limits' });
    for (let d = 0; d < 120; d++) {
      for (const s of STOCKS) {
        const day = w.day(d).stocks[s.id]!;
        expect(day.high).toBeLessThanOrEqual(day.upper);
        expect(day.low).toBeGreaterThanOrEqual(day.lower);
        expect(day.upper).toBeLessThanOrEqual(day.base * 1.3);
      }
    }
  });
  it('다음 날 기준가는 전날 정규장 종가', () => {
    const w = new World({ seed: 'base' });
    expect(w.day(3).stocks['blue-sky-air']!.base).toBe(w.day(2).stocks['blue-sky-air']!.regularClose);
  });
});

describe('선반영 (소문에 오르고 발표에 빠진다)', () => {
  // 3일째 아침 소문(+20% 기대), 6일째 10시 발표(가치는 +12%를 열흘에 걸쳐)
  const scripted: EventSource<null, never> = {
    initial: () => null,
    planDay: (_s, ctx) => {
      const imp: ScheduledImpulse[] = [];
      if (ctx.day === 3) imp.push({ kind: 'anticipate', stock: 'byeolbit-ent', key: 'k', level: 0.2, minute: 420 });
      if (ctx.day === 6) {
        imp.push({ kind: 'anticipate', stock: 'byeolbit-ent', key: 'k', level: 0, minute: 600 });
        imp.push({ kind: 'value', stock: 'byeolbit-ent', size: 0.12, days: 10, minute: 600 });
      }
      return { impulses: imp, news: [] };
    },
  };
  it('발표 날 선반영이 빠지고 가치는 서서히 오른다', () => {
    const w = new World({ seed: 'antic', events: scripted });
    const before = w.day(5).stocks['byeolbit-ent']!.layers;
    const after = w.day(6).stocks['byeolbit-ent']!.layers;
    expect(before.anticipation).toBeGreaterThan(0.15);
    expect(after.anticipation).toBeLessThan(0.05);
  });
});
