import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { Calendar } from './calendar.ts';
import { accountMood, placeAt, seasonOf, specialDaysOf, timeOfDayAt, todayConditions, WeatherBook } from './conditions.ts';
import { createEventSource } from './events.ts';
import { World } from './world.ts';

const cal = new Calendar('2027-01-04', HOLIDAYS);
const dayOf = (date: string) => {
  const i = cal.indexOf(date);
  if (i < 0) throw new Error(`거래일 아님: ${date}`);
  return i;
};

describe('장소·시간대·계절', () => {
  it('시간표대로 장소가 바뀐다', () => {
    expect(placeAt(7 * 60).id).toBe('home');
    expect(placeAt(7 * 60 + 45).id).toBe('commute');
    expect(placeAt(10 * 60).id).toBe('office');
    expect(placeAt(18 * 60 + 30).id).toBe('commuteHome');
    expect(placeAt(23 * 60).id).toBe('home');
    expect(placeAt(23 * 60, true).id).toBe('bedroom');
  });
  it('시간대', () => {
    expect(timeOfDayAt(8 * 60)).toBe('morning');
    expect(timeOfDayAt(13 * 60)).toBe('day');
    expect(timeOfDayAt(18 * 60)).toBe('evening');
    expect(timeOfDayAt(25 * 60)).toBe('night');
  });
  it('계절', () => {
    expect(seasonOf('2027-01-04')).toBe('winter');
    expect(seasonOf('2027-04-10')).toBe('spring');
    expect(seasonOf('2027-07-10')).toBe('summer');
    expect(seasonOf('2027-10-10')).toBe('autumn');
  });
});

describe('날씨', () => {
  it('같은 시드·날짜면 같은 날씨, 묻는 순서와 상관없음', () => {
    const a = new WeatherBook('w', cal);
    const b = new WeatherBook('w', cal);
    const later = a.on('2027-08-01');
    for (let d = 0; d < 150; d++) b.on(cal.dateOf(d));
    expect(b.on('2027-08-01')).toBe(later);
  });
  it('여름에는 눈이 오지 않고, 겨울에는 가끔 온다. 장마철엔 비가 잦다', () => {
    const w = new WeatherBook('w', cal);
    const count = (from: string, to: string, kind: string) => {
      let n = 0;
      for (let d = 0; d < 260; d++) {
        const date = cal.dateOf(d);
        if (date >= from && date <= to && w.on(date) === kind) n++;
      }
      return n;
    };
    expect(count('2027-06-01', '2027-08-31', 'snow')).toBe(0);
    expect(count('2027-01-04', '2027-02-28', 'snow')).toBeGreaterThan(0);
    expect(count('2027-06-20', '2027-07-25', 'rain')).toBeGreaterThan(count('2027-04-01', '2027-05-06', 'rain'));
  });
});

describe('특별한 날', () => {
  it('월급날은 25일, 쉬는 날이면 앞당긴다', () => {
    expect(specialDaysOf(cal, dayOf('2027-01-25'))).toContain('payday'); // 월요일
    // 2027-09-25는 토요일 → 금요일 9월 24일
    expect(specialDaysOf(cal, dayOf('2027-09-24'))).toContain('payday');
    expect(specialDaysOf(cal, dayOf('2027-09-27'))).not.toContain('payday');
  });
  it('명절 전날과 명절 끝', () => {
    expect(specialDaysOf(cal, dayOf('2027-02-05'))).toContain('beforeFestival'); // 설 연휴 전 금요일
    expect(specialDaysOf(cal, dayOf('2027-02-10'))).toContain('afterFestival');
    expect(specialDaysOf(cal, dayOf('2027-09-13'))).toContain('beforeFestival'); // 추석 연휴 전 월요일
  });
  it('연휴 전날, 연말, 폐장일, 게임 첫날', () => {
    expect(specialDaysOf(cal, dayOf('2027-02-05'))).toContain('beforeLongBreak');
    expect(specialDaysOf(cal, dayOf('2027-12-24'))).toEqual(expect.arrayContaining(['christmasEve', 'yearEnd']));
    expect(specialDaysOf(cal, dayOf('2027-12-30'))).toContain('lastTradingDay');
    expect(specialDaysOf(cal, 0)).toContain('gameFirstDay');
    expect(specialDaysOf(cal, dayOf('2027-01-06'))).not.toContain('gameFirstDay');
    // 늦게 시작한 플레이어는 자기 첫날이 게임 첫날
    expect(specialDaysOf(cal, dayOf('2027-03-02'), dayOf('2027-03-02'))).toContain('gameFirstDay');
    expect(specialDaysOf(cal, 0, dayOf('2027-03-02'))).not.toContain('gameFirstDay');
  });
});

describe('계좌 상태', () => {
  it('평범 / 물림 / 대박', () => {
    expect(accountMood(undefined)).toBe('normal');
    expect(accountMood({ today: 0.01, recent: 0.02 })).toBe('normal');
    expect(accountMood({ today: -0.04, recent: 0 })).toBe('stuck');
    expect(accountMood({ today: 0, recent: -0.1 })).toBe('stuck');
    expect(accountMood({ today: 0.05, recent: 0 })).toBe('jackpot');
  });
});

describe('오늘의 조건 한 번에', () => {
  const world = new World({ seed: 'cond', events: createEventSource() });
  it('같은 시각이면 계좌 상태 말고는 모두 같다', () => {
    const t = { day: 15, minute: 13 * 60 };
    const a = todayConditions(world, t, { account: { today: -0.05, recent: 0 } });
    const b = todayConditions(new World({ seed: 'cond', events: createEventSource() }), t, { account: { today: 0.05, recent: 0 } });
    expect(a.account).toBe('stuck');
    expect(b.account).toBe('jackpot');
    expect({ ...a, account: null }).toEqual({ ...b, account: null });
  });
  it('진행 중인 이야기와 오늘 뉴스가 나온다', () => {
    let sawOngoing = false;
    for (let d = 5; d < 30; d++) {
      const c = todayConditions(world, { day: d, minute: 20 * 60 });
      for (const n of c.events.today) expect(n.date <= c.date).toBe(true);
      if (c.events.ongoing.length) sawOngoing = true;
    }
    expect(sawOngoing).toBe(true);
  });
  it('아침에는 아직 안 나온 오늘 뉴스가 보이지 않는다', () => {
    const morning = todayConditions(world, { day: 12, minute: 7 * 60 });
    const night = todayConditions(world, { day: 12, minute: 25 * 60 });
    expect(morning.events.today.length).toBeLessThanOrEqual(night.events.today.length);
    for (const n of morning.events.today) expect(n.date < morning.date || n.minute <= 7 * 60).toBe(true);
  });
});
