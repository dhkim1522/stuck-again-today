import { describe, expect, it, vi } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import type { NewsItem } from '../engine/events.ts';
import { fingerprintRunSeed } from '../tools/market-fingerprint.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { newsAt, newsInTimeOrder, settlementNews } = await import('./settlementNews.ts');

describe('결산 「오늘 있었던 일」의 밤사이 기사', () => {
  const { world, entryDay } = openChapterMarket(seededLifeMarketsV3(fingerprintRunSeed(1))[0]!);
  const settleAt = (day: number) => ({ day, minute: TIME.afterClose });
  const news = (day: number) => world.day(day).news as readonly NewsItem[];
  const date = (day: number) => world.calendar.dateOf(day);
  const at = (day: number, held: string[], afterLast = true) =>
    settlementNews(world, settleAt(day), date(day), new Set(held), afterLast).map(item => item.id);
  const days = Array.from({ length: 60 }, (_, i) => entryDay + 1 + i);

  it('직전 거래일 20시 뒤에 나온 가진 종목 기사를 다음 결산에 넣고, 그 결산에서 본 기사는 다시 넣지 않는다', () => {
    const day = days.find(d => news(d - 1).some(x => x.stock && x.date === date(d - 1) && x.minute > TIME.afterClose && x.minute < 1440))!;
    const night = news(day - 1).find(x => x.stock && x.date === date(day - 1) && x.minute > TIME.afterClose && x.minute < 1440)!;
    expect(at(day - 1, [night.stock!])).not.toContain(night.id);
    expect(at(day, [night.stock!])).toContain(night.id);
    // 지금 가진 종목이 아니면 넣지 않는다. 장 첫날처럼 직전 결산이 없으면 그 전 밤도 넣지 않는다
    expect(at(day, [])).not.toContain(night.id);
    expect(at(day, [night.stock!], false)).not.toContain(night.id);

    const seen = days.flatMap(d => news(d - 1)
      .filter(x => x.stock && x.date === date(d - 1) && x.minute <= TIME.afterClose)
      .map(x => ({ d, x })))[0]!;
    expect(at(seen.d - 1, [seen.x.stock!])).toContain(seen.x.id);
    expect(at(seen.d, [seen.x.stock!])).not.toContain(seen.x.id);
  });

  it('자정 넘어 나온 기사와 주말·연휴 기사도 다음 거래일 결산에 넣는다', () => {
    const lateDay = days.find(d => news(d - 1).some(x => x.stock && x.minute >= 1440))!;
    const late = news(lateDay - 1).find(x => x.stock && x.minute >= 1440)!;
    expect(at(lateDay, [late.stock!])).toContain(late.id);

    const monday = days.find(d => news(d).some(x => x.stock && x.date < date(d)))!;
    const weekend = news(monday).filter(x => x.stock && x.date < date(monday));
    expect(at(monday, weekend.map(x => x.stock!))).toEqual(expect.arrayContaining(weekend.map(x => x.id)));
    // 시장 전체 기사는 지금처럼 그날 것만
    for (const id of at(monday, [])) expect(news(monday).find(x => x.id === id)?.date ?? date(monday)).toBe(date(monday));
  });

  // 검수 때 사례(드라마하우스 01-15 23:40)는 드라마 첫 화가 정해진 일정(LIFE_V3_SCHEDULED)이 되며 사라져 같은 날의 다른 판으로 본다
  it('01-15 21:54 전기차 예약 뒤 매도 기사가 01-16 결산에 나온다', () => {
    const { world: w } = openChapterMarket(seededLifeMarketsV3(fingerprintRunSeed(0))[0]!);
    const d15 = w.calendar.indexOf('2026-01-15');
    const sale = (w.day(d15).news as readonly NewsItem[]).find(x => x.template === 'ev-preorder' && x.minute === 21 * 60 + 54)!;
    expect(sale.stage).toBe('v3-fade');
    const held = new Set([sale.stock!]);
    expect(settlementNews(w, settleAt(d15), '2026-01-15', held, true)).not.toContain(sale);
    expect(settlementNews(w, settleAt(d15 + 1), '2026-01-16', held, true).map(x => x.title)).toContain(sale.title);
  });

  it('가진 종목 기사가 시장 전체·머리기사보다 앞에 와서 줄이 모자라도 남는다', () => {
    let mixed = 0;
    for (const day of days) {
      const held = [...new Set([...news(day - 1), ...news(day)].flatMap(x => x.stock ? [x.stock] : []))];
      const items = settlementNews(world, settleAt(day), date(day), new Set(held), true);
      const own = items.map(x => (!!x.stock && held.includes(x.stock)) || held.some(id => Object.hasOwn(x.impact?.stocks ?? {}, id)));
      if (own.includes(true) && own.includes(false)) mixed++;
      expect(own.indexOf(false) === -1 || !own.slice(own.indexOf(false)).includes(true)).toBe(true);
    }
    expect(mixed).toBeGreaterThan(0);
  });
});

describe('결산 「오늘 있었던 일」의 순서', () => {
  it('보이는 기사는 나온 순서대로 놓고, 기사가 아닌 줄은 제자리에 둔다', () => {
    type Row = { id: string; at?: number };
    const monday: Row = { id: 'deny', at: newsAt({ date: '2026-01-19', minute: 600 }) };
    const saturday = { id: 'first-episode', at: newsAt({ date: '2026-01-17', minute: 1260 }) };
    const sunday = { id: 'sunday', at: newsAt({ date: '2026-01-18', minute: 300 }) };
    const card: Row = { id: 'card' };
    expect(newsInTimeOrder([monday, card, saturday, sunday]).map(row => row.id)).toEqual(['first-episode', 'card', 'sunday', 'deny']);
    expect(newsAt({ date: '2026-01-19', minute: 0 })).toBeGreaterThan(newsAt({ date: '2026-01-18', minute: 1439 }));
  });
});
