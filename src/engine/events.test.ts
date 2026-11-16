import { describe, expect, it } from 'vitest';
import { EVENTS } from '../data/events.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { createEventSource, type NewsItem } from './events.ts';
import { World } from './world.ts';

function collect(seed: string, days: number) {
  const w = new World({ seed, events: createEventSource() });
  const news: NewsItem[] = [];
  for (let d = 0; d < days; d++) news.push(...w.day(d).news);
  return { w, news };
}

/** 주가는 돌리지 않고 이벤트 엔진만 하루씩 (World.runDay와 같은 ctx). 1년치를 여러 시드로 빠르게 보려고 */
function eventsOnly(seed: string, days: number, stocks: StockDef[] = STOCKS): NewsItem[] {
  const cal = new Calendar(TIME.startDate, HOLIDAYS);
  const src = createEventSource();
  const state = src.initial();
  const news: NewsItem[] = [];
  for (let n = 0; n < days; n++) {
    const date = cal.dateOf(n);
    const plan = src.planDay(state, {
      seed,
      day: n,
      date,
      closedDates: cal.closedDaysBefore(n).map((d) => new Date(d * 86_400_000).toISOString().slice(0, 10)),
      stocks: stocks.filter((s) => !s.since || s.since <= date),
    });
    news.push(...plan.news);
  }
  return news;
}

/** 이벤트의 pick 조건을 어긴 개별 기업 소식 (엔진의 고르기와 따로 다시 적은 검사) */
function pickViolations(news: NewsItem[]): string[] {
  const byId = new Map(EVENTS.map((e) => [e.id, e]));
  const stockById = new Map(STOCKS.map((s) => [s.id, s]));
  const bad: string[] = [];
  for (const x of news) {
    if (x.layer !== 'company') continue;
    const p = byId.get(x.template)!.pick;
    const s = x.stock ? stockById.get(x.stock) : undefined;
    const ok =
      !!s &&
      (!p?.sectors || p.sectors.includes(s.sector)) &&
      (!p?.characters || p.characters.includes(s.character)) &&
      (!p?.tags || p.tags.some((t) => (s.tags ?? []).includes(t)));
    if (!ok) bad.push(`${x.date} ${x.template}.${x.stage} → ${x.stock} (${s?.sector} ${s?.character} ${s?.tags?.join('/')})`);
  }
  return bad;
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

describe('개별 기업 사건은 회사의 주력 사업에 맞는 종목에만 붙는다 (pick 조건)', () => {
  it('이벤트만 돌린 세계가 진짜 세계와 같은 소식을 낸다', () => {
    const w = new World({ seed: TIME.worldSeed, events: createEventSource() });
    const real: NewsItem[] = [];
    for (let d = 0; d < 15; d++) real.push(...w.day(d).news);
    expect(eventsOnly(TIME.worldSeed, 15).map((n) => n.id + n.stock + n.title)).toEqual(real.map((n) => n.id + n.stock + n.title));
  });

  it.each([TIME.worldSeed, '가', 'a', 'b', 'c', 'pick'])('시드 %s, 1년(250거래일)', (seed) => {
    const news = eventsOnly(seed, 250);
    expect(news.filter((n) => n.layer === 'company').length).toBeGreaterThan(1000);
    expect(pickViolations(news)).toEqual([]);
    // 사용자 신고(2026-11-16): 새싹바이오(항암제)에 과자·아이돌 이야기가 붙으면 안 된다
    const saessak = new Set(news.filter((n) => n.stock === 'saessak-bio').map((n) => n.template));
    expect(saessak.has('snack-craze') || saessak.has('idol-debut')).toBe(false);
  });

  it('종목이 적어 맞는 종목이 자주 없을 때(다시 뽑기가 잦을 때)도 조건을 지킨다', () => {
    const few = STOCKS.filter((s) => ['saessak-bio', 'dalkom-confect', 'byeolbit-ent', 'hanbit-semi', 'dundeun-bank'].includes(s.id));
    expect(few.length).toBe(5);
    for (const seed of ['few-a', 'few-b', 'few-c']) {
      const news = eventsOnly(seed, 250, few);
      expect(news.some((n) => n.layer === 'company')).toBe(true);
      expect(pickViolations(news)).toEqual([]);
    }
  });
});
