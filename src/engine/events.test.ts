import { describe, expect, it } from 'vitest';
import { EVENTS, PUMP_EVENT, type EventTemplate } from '../data/events.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { BAR_DURATION_MINUTES } from './market.ts';
import { buy, CHAPTER_TRADE_RULES, loadAccount, newAccount, saveAccount, sync } from './player.ts';
import { createEventSource, stageText, type NewsItem } from './events.ts';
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

  it('한 종목에 개별 기업 이야기가 겹치지 않는다 (세력 소식은 이야기 사이에 끼어들 수 있어 빼고)', () => {
    const active = new Map<string, string>();
    for (const n of news.filter((x) => x.layer === 'company' && x.template !== PUMP_EVENT.id)) {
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

describe('시장 일정과 단계별 영향표', () => {
  const orderDate = '2026-01-09';
  const orderMinute = 10 * 60 + 20;
  const reportMinute = 11 * 60 + 10;
  const cancelMinute = 13 * 60 + 20;
  const supplier = 'mirae-chips';
  const theme = 'kkaebi-ai';
  const energy = 'black-gold';
  const unrelated = 'hanbit-semi';
  const stocks = STOCKS.filter(s => [supplier, theme, energy, unrelated].includes(s.id));
  const template: EventTemplate = {
    id: 'fixed-test', layer: 'industry', weight: 100,
    impact: { sectors: { oil: 0.015 }, stocks: { [supplier]: 0.07, [theme]: 0.05 } },
    days: 3, start: 'order',
    stages: {
      order: { tag: '소문', title: '수주', body: '수주 소식', shock: 1, hype: 0.7, next: [{ to: 'report', p: 1 }] },
      report: {
        tag: '공식 발표', title: '실적', body: '실적 발표', after: [2, 2], tradingMinute: reportMinute,
        impactOverride: { stocks: { [supplier]: 0.1 } }, impact: 1, shock: 1, next: [{ to: 'cancel', p: 1 }],
      },
      cancel: {
        tag: '공식 발표', title: '취소', body: '발주 취소', after: [1, 1], tradingMinute: cancelMinute,
        impactOverride: { stocks: { [supplier]: 0.04, [theme]: -0.25 } }, shock: 1, unwind: true,
      },
    },
  };
  const fixed = { date: orderDate, minute: orderMinute, template: template.id };
  const calendar = new Calendar('2026-01-09', [{ date: '2026-01-12', name: '검사용 휴장' }]);
  const open = (event = template, timing: 'barClose' | 'scheduled' = 'barClose') => new World({
    seed: 'fixed-stage-impacts', stocks, calendar,
    events: createEventSource([event], timing, false, [
      fixed, { ...fixed, date: '2026-01-10' }, { ...fixed, date: '2026-01-12' },
    ]),
  });

  it('휴장일 일정과 추첨 중복 없이 예약 순서와 거래일 간격을 지킨다', () => {
    const world = open();
    const news = Array.from({ length: 50 }, (_, day) => world.day(day).news).flat();
    expect(news.map(({ date, minute, stage }) => ({ date, minute, stage }))).toEqual([
      { date: '2026-01-09', minute: orderMinute + BAR_DURATION_MINUTES, stage: 'order' },
      { date: '2026-01-14', minute: reportMinute + BAR_DURATION_MINUTES, stage: 'report' },
      { date: '2026-01-15', minute: cancelMinute + BAR_DURATION_MINUTES, stage: 'cancel' },
    ]);
    expect(new Set(news.map(n => n.story)).size).toBe(1);
    expect(new Set(news.map(n => n.id)).size).toBe(3);
    expect(news[0]!.impact).toEqual({
      direction: 1, stocks: { [supplier]: 1, [theme]: 1 }, sectors: ['oil'], market: false,
    });
    expect(news[1]).toMatchObject({ sectors: ['semi'], impact: { direction: 1, stocks: { [supplier]: 1 }, sectors: [] } });
    expect(news[2]).toMatchObject({ impact: { direction: -1, stocks: { [supplier]: 1, [theme]: -1 }, sectors: [] } });

    const drawn = new World({ seed: world.seed, stocks, calendar, events: createEventSource([template]) });
    expect(Array.from({ length: 50 }, (_, day) => drawn.day(day).news).flat().length).toBeGreaterThan(0);
  });

  it('선택한 영향표로 방향이 갈리고 같은 이야기에서 쌓인 기대감은 영향표를 바꿔도 걷는다', () => {
    const world = open();
    const cancel = template.stages.cancel!;
    const control = open({
      ...template, stages: { ...template.stages, cancel: { ...cancel, impactOverride: {}, shock: 0, unwind: false } },
    });
    const reportImpulses = world.day(2).impulses;
    expect(reportImpulses).toHaveLength(2);
    expect(reportImpulses.every(i => i.minute === reportMinute && 'stock' in i && i.stock === supplier)).toBe(true);

    const day = 3;
    const eventPrices = world.day(day);
    const mood = eventPrices.impulses.filter(i => i.kind === 'mood');
    expect(mood).toEqual([
      { kind: 'mood', scope: 'stock', stock: supplier, minute: cancelMinute, size: expect.any(Number) },
      { kind: 'mood', scope: 'stock', stock: theme, minute: cancelMinute, size: expect.any(Number) },
    ]);
    const unwind = eventPrices.impulses.filter(i => i.kind === 'anticipate');
    expect(unwind.map(i => i.stock)).toEqual([supplier, theme, energy]);
    expect(unwind.every(i => i.key === eventPrices.news[0]!.story && i.level === 0)).toBe(true);

    const before = { day, minute: cancelMinute };
    const published = { day, minute: cancelMinute + BAR_DURATION_MINUTES };
    const compared = (id: string, at: typeof published) => world.price(id, at) - control.price(id, at);
    expect(eventPrices.news[0]!.minute).toBe(published.minute);
    expect([supplier, theme, unrelated].map(id => compared(id, before))).toEqual([0, 0, 0]);
    expect(compared(supplier, published)).toBeGreaterThan(0);
    expect(compared(theme, published)).toBeLessThan(0);
    expect(compared(unrelated, published)).toBe(0);
    expect(open(template, 'scheduled').day(day).news[0]!.minute).toBe(cancelMinute);
  });

  it('보정판에서도 예약된 마지막 애프터 분봉에 반영한 뒤 20시에 기사를 공개한다', () => {
    const event: EventTemplate = {
      id: 'ai-assistant', layer: 'company', weight: 0,
      impact: { target: -0.1 }, days: 1, start: 'announce',
      stages: { announce: { tag: '공식 발표', title: '결과', body: '발표', shock: 1 } },
    };
    const minute = TIME.afterClose - BAR_DURATION_MINUTES;
    const source = createEventSource([event], 'barClose', true, [
      { ...fixed, template: event.id, minute, stock: theme },
    ]);
    const world = new World({ seed: 'fixed-late-trading-minute', stocks, calendar, events: source });
    const { impulses, news } = world.day(0);
    expect(impulses).toEqual([{ kind: 'mood', scope: 'stock', stock: theme, minute, size: expect.any(Number) }]);
    expect(news[0]).toMatchObject({ stock: theme, minute: TIME.afterClose });
  });

  it('같은 시장의 아침 상태를 저장했다가 복구해도 후속 뉴스와 분봉이 같다', () => {
    const world = open();
    const restored = open();
    const checkpoint = JSON.parse(JSON.stringify(world.checkpoint(2)));
    expect(checkpoint.story.active[0].dueMinute).toBe(reportMinute);
    restored.addCheckpoints([checkpoint]);
    expect(restored.day(2)).toEqual(world.day(2));
    expect(restored.day(3)).toEqual(world.day(3));
  });

  it('중복 예약과 당일 연결에 고정 분이 지정된 정의를 거부한다', () => {
    expect(() => createEventSource([template], 'barClose', false, [fixed, fixed])).toThrow(/Duplicate scheduled event/);
    const withSameDayMinute = {
      ...template, stages: { ...template.stages, report: { ...template.stages.report!, after: [0, 1] as [number, number] } },
    };
    expect(() => createEventSource([withSameDayMinute])).toThrow(/Invalid trading minute for event stage/);
  });
});

describe('지정 휴장일에 이어지는 시장 기사', () => {
  const noticeDate = '2064-07-07';
  const closedDate = '2064-07-08';
  const reopenDate = '2064-07-09';
  const noticeMinute = 14 * 60 + 20;
  const reportMinute = 23 * 60 + 59;
  const stock = STOCKS.find(s => s.id === 'mirae-chips')!;
  const template: EventTemplate = {
    id: 'fixed-closure-test', layer: 'macro', weight: 0, impact: { stocks: { [stock.id]: 0.15 } }, days: 3,
    start: 'notice',
    stages: {
      notice: { tag: '공식 발표', title: '휴장 공지', body: '', next: [{ to: 'report', p: 1 }] },
      report: {
        tag: '공식 발표', title: '복구 진행', body: '', closedDay: { date: closedDate, minute: reportMinute },
        next: [{ to: 'reopen', p: 1 }],
      },
      reopen: { tag: '공식 발표', title: '거래 재개', body: '', tradingMinute: TIME.preOpen, shock: 1 },
    },
  };
  const start = { date: noticeDate, minute: noticeMinute, template: template.id };
  const open = (closed = true, schedule = [start], event = template) => new World({
    seed: 'fixed-closure', stocks: [stock],
    calendar: new Calendar(noticeDate, closed ? [{ date: closedDate, name: '임시 휴장' }] : []),
    events: createEventSource([event], 'barClose', false, schedule),
  });

  it('휴장일 분봉 없이 실제 발행 날짜를 보존하고 첫 공개 체결가와 재개 기사를 맞춘다', () => {
    const world = open();
    const noEvent = open(true, []);
    expect(world.calendar.indexOf(closedDate)).toBe(-1);
    expect(world.calendar.dateOf(1)).toBe(reopenDate);
    const first = world.day(0);
    const reopened = world.day(1);
    expect(first.news[0]).toMatchObject({ date: noticeDate, minute: noticeMinute, stage: 'notice' });
    expect(reopened.news.map(({ date, minute, stage }) => ({ date, minute, stage }))).toEqual([
      { date: closedDate, minute: reportMinute, stage: 'report' },
      { date: reopenDate, minute: TIME.preOpen + BAR_DURATION_MINUTES, stage: 'reopen' },
    ]);
    expect(new Set([first.news[0]!.story, ...reopened.news.map(n => n.story)]).size).toBe(1);
    expect(first.impulses).toEqual([]);
    expect(reopened.impulses).toEqual([
      { kind: 'mood', scope: 'stock', stock: stock.id, minute: TIME.preOpen, size: expect.any(Number) },
    ]);
    const beforeOpen = { day: 1, minute: TIME.preOpen - 1 };
    const openMinute = { day: 1, minute: TIME.preOpen };
    const publication = { day: 1, minute: reopened.news[1]!.minute };
    const previousClose = first.stocks[stock.id]!.close;
    expect(world.price(stock.id, openMinute)).toBe(previousClose);
    expect(world.price(stock.id, publication)).toBe(reopened.stocks[stock.id]!.prices[0]);
    expect(world.price(stock.id, publication)).toBeGreaterThan(noEvent.price(stock.id, publication));

    const account = newAccount(world, noticeDate);
    expect(buy(account, world, { day: 0, minute: noticeMinute }, stock.id, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const continued = loadAccount(saveAccount(account));
    expect(buy(continued, world, beforeOpen, stock.id, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'closed' });
    expect(continued.holdings[stock.id]?.qty).toBe(1);
    expect(buy(continued, world, publication, stock.id, 1, 'cash', CHAPTER_TRADE_RULES))
      .toMatchObject({ ok: true, price: reopened.stocks[stock.id]!.prices[0] });
    sync(continued, world, { day: 2, minute: TIME.wakeMinute });
    const trades = continued.ledger.filter(e => e.kind === 'buy');
    expect(trades.map(e => world.calendar.dateOf(e.day))).toEqual([noticeDate, reopenDate]);
    expect(continued.holdings[stock.id]?.qty).toBe(2);
  });

  it('휴장과 다른 날짜의 거래일에는 보도나 충격을 옮기지 않는다', () => {
    const world = open(false);
    const noEvent = open(false, []);
    expect(world.calendar.indexOf(closedDate)).toBe(1);
    for (const day of [1, 2]) expect(world.day(day)).toEqual(noEvent.day(day));
    expect(world.storyAt(2).active).toEqual([]);
  });

  it('아침 상태를 저장했다 복구하거나 같은 날짜를 다시 조회해도 기사가 중복되지 않는다', () => {
    const world = open();
    const restored = open();
    restored.addCheckpoints([JSON.parse(JSON.stringify(world.checkpoint(1)))]);
    expect(restored.day(1)).toEqual(world.day(1));
    expect(restored.day(2).news).toEqual([]);
    for (let day = 3; day <= 12; day++) restored.day(day);
    expect(restored.day(1)).toEqual(world.day(1));
    expect(new Set(restored.day(1).news.map(n => n.id)).size).toBe(2);
  });

  it.each([{ date: '2064-02-30', minute: 660 }, { date: closedDate, minute: 1440 }])(
    '유효하지 않은 휴장일 기사 날짜와 시각을 거부한다 (%o)', closedDay => {
      const report = { ...template.stages.report!, closedDay };
      expect(() => open(true, [start], { ...template, stages: { ...template.stages, report } })).toThrow(/Invalid closed day/);
    },
  );
});

describe('개별 기업 사건은 회사의 주력 사업에 맞는 종목에만 붙는다 (pick 조건)', () => {
  it('이벤트만 돌린 세계가 진짜 세계와 같은 소식을 낸다', () => {
    const w = new World({ seed: TIME.worldSeed, events: createEventSource() });
    const real: NewsItem[] = [];
    for (let d = 0; d < 15; d++) real.push(...w.day(d).news.filter((n) => n.template !== PUMP_EVENT.id)); // 세력 소식은 주가를 계산한 뒤에 붙는다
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

describe('사건 글 여러 벌, 진짜였다 갈래, 대박 연재 (2026-11-16)', () => {
  const seeds = [TIME.worldSeed, '가', 'a', 'b', 'c', 'pick'];
  const runs = new Map(seeds.map((s) => [s, eventsOnly(s, 250)]));
  const stockNames = [...STOCKS].sort((a, b) => b.name.length - a.name.length).map((s) => s.name);
  const plain = (t: string) => stockNames.reduce((x, n) => x.replaceAll(n, '○○'), t);
  const storiesOf = (news: NewsItem[], ids: string[]) => {
    const m = new Map<string, NewsItem[]>();
    for (const n of news) if (ids.includes(n.template)) m.set(n.story, [...(m.get(n.story) ?? []), n]);
    return [...m.values()];
  };

  it('글 번호는 이야기마다 하나라, 글 수가 같은 단계끼리 이어진다(소문의 둘째 글 → 해명의 둘째 글)', () => {
    const pt = EVENTS.find((e) => e.id === 'political-theme')!;
    const all = (k: string) => [pt.stages[k]!, ...(pt.stages[k]!.versions ?? [])].map((v) => v.title);
    expect(all('rumor').length).toBe(all('deny').length);
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const r = all('rumor').indexOf(stageText('x', `s${i}`, pt.stages.rumor!).title);
      expect(all('deny').indexOf(stageText('x', `s${i}`, pt.stages.deny!).title)).toBe(r);
      seen.add(r);
    }
    expect(seen.size).toBe(all('rumor').length);
  });

  it('자주 나오는 일반 사건은 첫 단계 글이 3벌 넘게, 한 벌이 절반을 넘지 않게 나온다', () => {
    const news = runs.get('가')!;
    for (const id of ['earnings', 'earnings-shock', 'buyback', 'block-sale', 'rights-offering', 'celeb-buy', 'ma-target', 'political-theme', 'youtuber-pick']) {
      const tpl = EVENTS.find((e) => e.id === id)!;
      const count = new Map<string, number>();
      for (const n of news) if (n.template === id && n.stage === tpl.start) count.set(plain(n.body), (count.get(plain(n.body)) ?? 0) + 1);
      const total = [...count.values()].reduce((a, b) => a + b, 0);
      expect(count.size, id).toBeGreaterThanOrEqual(3);
      expect(Math.max(...count.values()) / total, id).toBeLessThan(0.5);
    }
  });

  it('테마주·유튜버 추천에 "진짜였다" 갈래: 등장일 전에는 없고, 뒤에는 10~20% 안팎', () => {
    const since = EVENTS.find((e) => e.id === 'political-theme')!.stages.rumor!.next!.find((n) => n.to === 'real')!.since!;
    let all = 0;
    let real = 0;
    for (const news of runs.values()) {
      for (const l of storiesOf(news, ['political-theme', 'youtuber-pick'])) {
        if (l.length < 2) continue; // 아직 결말 전
        const isReal = l.some((n) => n.stage === 'real');
        if (l[0]!.date < since) expect(isReal, l[0]!.story).toBe(false);
        else {
          all += 1;
          if (isReal) real += 1;
        }
      }
    }
    expect(all).toBeGreaterThan(200);
    expect(real / all).toBeGreaterThan(0.08);
    expect(real / all).toBeLessThan(0.22);
  });

  it('대박 연재: 한 번에 하나, 1년에 몇 번, 단서 → 부분 확인 → 과열 → 결말(셋 중 하나)이 몇 주에 걸쳐', () => {
    const sagas = EVENTS.filter((e) => e.group === 'saga').map((e) => e.id);
    const cal = new Calendar(TIME.startDate, HOLIDAYS);
    const dayOf = (date: string) => {
      for (let n = 0; n < 400; n++) if (cal.dateOf(n) >= date) return n;
      return 400;
    };
    let total = 0;
    for (const [seed, news] of runs) {
      const list = storiesOf(news, sagas).sort((a, b) => (a[0]!.date < b[0]!.date ? -1 : 1));
      expect(list.length, seed).toBeGreaterThanOrEqual(1);
      expect(list.length, seed).toBeLessThanOrEqual(7);
      total += list.length;
      for (let i = 1; i < list.length; i++) expect(list[i]![0]!.date >= list[i - 1]!.at(-1)!.date, seed).toBe(true);
      for (const l of list) {
        expect(l.map((n) => n.stage).slice(0, 3)).toEqual(['clue', 'partial', 'frenzy'].slice(0, l.length));
        if (l.length === 4) {
          expect(['boom', 'half', 'bust']).toContain(l[3]!.stage);
          const weeks = (dayOf(l[3]!.date) - dayOf(l[0]!.date)) / 5;
          expect(weeks).toBeGreaterThanOrEqual(3);
          expect(weeks).toBeLessThanOrEqual(6.5);
        }
      }
    }
    expect(total / seeds.length).toBeGreaterThanOrEqual(2);
    expect(total / seeds.length).toBeLessThanOrEqual(6);
  });
});

describe('세력 소식 (주가를 계산한 뒤에 붙는다)', () => {
  const { w, news } = collect(TIME.worldSeed, 120);
  const pumps = news.filter((n) => n.template === PUMP_EVENT.id);
  const dayOfDate = new Map<string, number>();
  for (let d = 0; d < 120; d++) dayOfDate.set(w.calendar.dateOf(d), d);

  it('세력이 띄우는 첫날, 오를 소식 없이 크게 오른 날에만 붙고, 오른 뒤에 나온다', () => {
    const up = pumps.filter((n) => n.stage !== 'dump');
    expect(up.length).toBeGreaterThan(5);
    for (const n of up) {
      const day = w.day(dayOfDate.get(n.date)!);
      const s = day.stocks[n.stock!]!;
      expect(s.pumpPhase).toBe('pump');
      expect(s.high).toBeGreaterThanOrEqual(s.base * (1 + PUMP_EVENT.minRise));
      expect(day.news.some((x) => x.stock === n.stock && x.template !== PUMP_EVENT.id && x.direction > 0)).toBe(false);
      const half = s.base + (s.high - s.base) / 2;
      expect(n.minute).toBeGreaterThan(TIME.preOpen + s.prices.findIndex((p) => p >= half));
    }
  });

  it('던지는 날 소식은 같은 이야기로 이어지고, 실제로 내린 날이다', () => {
    const down = pumps.filter((n) => n.stage === 'dump');
    expect(down.length).toBeGreaterThan(0);
    for (const n of down) {
      const first = pumps.find((x) => x.story === n.story && x.stage !== 'dump');
      expect(first, n.id).toBeDefined();
      expect(first!.date < n.date).toBe(true);
      const s = w.day(dayOfDate.get(n.date)!).stocks[n.stock!]!;
      expect(s.pumpPhase).toBe('dump');
      expect(s.low).toBeLessThanOrEqual(s.base * (1 - PUMP_EVENT.minDrop));
    }
  });

  it('하루 소식은 시각 순서이고, 세력 소식을 붙여도 주가는 그대로다', () => {
    for (let d = 0; d < 120; d++) {
      const l = w.day(d).news;
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1]!;
        const b = l[i]!;
        expect(a.date < b.date || (a.date === b.date && a.minute <= b.minute)).toBe(true);
      }
    }
    const { afterDay: _skip, ...noAfter } = createEventSource();
    const plain = new World({ seed: TIME.worldSeed, events: noAfter });
    const day = dayOfDate.get(pumps[0]!.date)!;
    expect(Array.from(plain.day(day).stocks[pumps[0]!.stock!]!.prices)).toEqual(Array.from(w.day(day).stocks[pumps[0]!.stock!]!.prices));
  });
});
