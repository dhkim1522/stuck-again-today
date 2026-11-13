import { describe, expect, it } from 'vitest';
import { EVENTS } from '../data/events.ts';
import { STOCKS } from '../data/stocks.ts';
import { createEventSource, type NewsItem } from './events.ts';
import { World } from './world.ts';

function collect(seed: string, days: number) {
  const w = new World({ seed, events: createEventSource() });
  const news: NewsItem[] = [];
  for (let d = 0; d < days; d++) news.push(...w.day(d).news);
  return { w, news };
}

describe('이벤트 데이터', () => {
  it('단계 연결이 올바르다', () => {
    for (const e of EVENTS) {
      expect(e.stages[e.start], `${e.id} 시작`).toBeDefined();
      for (const [k, st] of Object.entries(e.stages)) {
        const sum = (st.next ?? []).reduce((a, n) => a + n.p, 0);
        expect(sum, `${e.id}.${k} 확률 합`).toBeLessThanOrEqual(1 + 1e-9);
        for (const n of st.next ?? []) expect(e.stages[n.to], `${e.id}.${k} → ${n.to}`).toBeDefined();
      }
    }
  });
});

describe('나중에 더한 종목·이벤트 (등장일)', () => {
  it('등장일 전의 주가와 뉴스는 그대로, 등장일부터 새 종목이 거래된다', () => {
    const base = new World({ seed: 'since', events: createEventSource() });
    const since = base.calendar.dateOf(20);
    const extra = { ...STOCKS[0]!, id: 'later-stock', name: '나중상장', character: 'theme' as const, since };
    const extraEvent = { ...EVENTS.find((e) => e.id === 'earnings')!, id: 'later-event', since };
    const updated = new World({ seed: 'since', stocks: [...STOCKS, extra], events: createEventSource([...EVENTS, extraEvent]) });
    for (let d = 0; d < 20; d++) {
      expect(updated.day(d).news.map((n) => n.id)).toEqual(base.day(d).news.map((n) => n.id));
      expect(Array.from(updated.day(d).stocks['saessak-bio']!.prices)).toEqual(Array.from(base.day(d).stocks['saessak-bio']!.prices));
      expect(updated.day(d).stocks['later-stock']).toBeUndefined();
    }
    expect(updated.day(20).stocks['later-stock']!.open).toBeGreaterThan(0);
  });
});

describe('이벤트 엔진', () => {
  const { news } = collect('ev', 120);

  it('같은 시드면 같은 뉴스', () => {
    const again = collect('ev', 120).news;
    expect(again.map((n) => n.id + n.date + n.minute)).toEqual(news.map((n) => n.id + n.date + n.minute));
  });

  it('층별 빈도가 기획서 범위 안', () => {
    const starts = (layer: string) => new Set(news.filter((n) => n.layer === layer).map((n) => n.story)).size;
    const weeks = 120 / 5;
    expect(starts('company') / 120).toBeGreaterThan(2.5); // 하루 3~5건
    expect(starts('company') / 120).toBeLessThan(5.5);
    expect(starts('industry') / weeks).toBeGreaterThan(0.8); // 주 1~2회
    expect(starts('industry') / weeks).toBeLessThan(2.5);
    expect(starts('macro')).toBeGreaterThanOrEqual(3); // 2~4주에 한 번
    expect(starts('macro')).toBeLessThanOrEqual(14);
  });

  it('이야기가 여러 날에 걸쳐 진행되고 헛소문도 있다', () => {
    const byStory = new Map<string, NewsItem[]>();
    for (const n of news) byStory.set(n.story, [...(byStory.get(n.story) ?? []), n]);
    const multi = [...byStory.values()].filter((l) => l.length >= 2);
    expect(multi.length).toBeGreaterThan(50);
    expect(multi.some((l) => new Set(l.map((n) => n.date)).size >= 2)).toBe(true);
    expect([...byStory.values()].some((l) => l[0]!.tag === '소문' && l.some((n) => n.tag === '해명'))).toBe(true);
  });

  it('주말에 생긴 뉴스는 주말 날짜로 남는다', () => {
    const weekend = news.filter((n) => {
      const wd = new Date(n.date + 'T00:00:00Z').getUTCDay();
      return wd === 0 || wd === 6;
    });
    expect(weekend.length).toBeGreaterThan(0);
  });

  it('한 종목에 개별 기업 이야기가 겹치지 않는다', () => {
    const active = new Map<string, string>();
    for (const n of news.filter((x) => x.layer === 'company')) {
      const cur = active.get(n.stock!);
      if (cur && cur !== n.story) {
        // 앞 이야기가 이미 끝났어야 한다: 앞 이야기의 마지막 뉴스가 이 뉴스보다 앞
        const lastOfPrev = news.filter((x) => x.story === cur).at(-1)!;
        expect(lastOfPrev.date <= n.date).toBe(true);
      }
      active.set(n.stock!, n.story);
    }
  });
});
