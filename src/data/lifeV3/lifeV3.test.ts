import { describe, expect, it } from 'vitest';
import { chapterDeadline } from '../../engine/chapterLife.ts';
import { openChapterMarket } from '../../engine/chapterMarket.ts';
import type { NewsItem } from '../../engine/events.ts';
import { chapterDelisting } from '../../engine/delisting.ts';
import { pinPath } from '../../engine/proofRoomEvents.ts';
import { chapterFingerprint, fingerprintRunSeed } from '../../tools/market-fingerprint.ts';
import { EVENTS, PUMP_EVENT, type EventStage, type EventTemplate } from '../events.ts';
import { lifeMarketSeriesEvents, proofRoomEvent, proofRoomEventOf, seededLifeMarketsV3 } from '../lifeMarkets.ts';
import { HOLIDAYS } from '../holidays.ts';
import { TIME } from '../time.ts';
import { PEOPLE } from '../people.ts';
import { STOCKS } from '../stocks.ts';
import { LIFE_V3_CLUES, LIFE_V3_COPY, PROOF_ROOM_COPY, PROOF_ROOM_SUPPLIER } from './copy.ts';
import { PROOF_ROOM_ID, PROOF_ROOM_RULES } from './proofRoom.ts';
import { LIFE_V3_EVENT_SETS, LIFE_V3_EVENTS, LIFE_V3_ONLY_EVENTS, LIFE_V3_REST, LIFE_V3_REST_STAGES, LIFE_V3_SCHEDULED, LIFE_V3_YEARS, buildLifeV3Events, lifeV3EventsFor, lifeV3Structure, lifeV3YearOf, rewritesRumor } from './rules.ts';

const ALL = LIFE_V3_EVENTS;
const setsById = LIFE_V3_EVENT_SETS.map(set => new Map(set.map(tpl => [tpl.id, tpl])));
const byId = setsById[0]!;
const sign = (stage: EventStage) => Math.sign(stage.impact ?? stage.shock ?? 0);
const STATEMENTS = new Set(['해명', '공식 발표']);
const v3Templates = ALL.filter(tpl => Object.keys(tpl.stages).some(k => k.startsWith('v3-')));

function chapterNews(seed: string, chapter: number) {
  const market = seededLifeMarketsV3(seed)[chapter - 1]!;
  const { world, entryDay } = openChapterMarket(market);
  const end = chapterDeadline(world.calendar, entryDay).day;
  const news: NewsItem[] = [];
  for (let n = entryDay; n <= end; n++) {
    const day = world.day(n);
    news.push(...day.news.filter(item => item.date === day.date));
  }
  return { market, world, news };
}

// 판 둘의 다섯 장 전부를 한 번만 만든다.
const SAMPLE = [0, 1].flatMap(run => [1, 2, 3, 4, 5].map(chapter => ({ run, chapter, ...chapterNews(fingerprintRunSeed(run), chapter) })));

describe('life-v3 소문의 순서', () => {
  it('새 결말은 소문 뒤에만 오고, 해명이 나온 뒤에는 좋은 공시로 뒤집히지 않는다', () => {
    for (const tpl of v3Templates) {
      expect(tpl.stages[tpl.start]!.tag, tpl.id).toBe('소문');
      const walk = (key: string, denied: boolean, path: string[]) => {
        const stage = tpl.stages[key]!;
        if (denied) expect(stage.tag === '공식 발표' && sign(stage) > 0, `${tpl.id}: ${path.join(' → ')} → ${key}`).toBe(false);
        const nowDenied = denied || (stage.tag === '해명' && (tpl.impact.target ?? 0) > 0);
        for (const next of stage.next ?? []) if (!path.includes(next.to)) walk(next.to, nowDenied, [...path, key]);
      };
      walk(tpl.start, false, []);
    }
  });

  it('갈래 몫의 합이 1이다', () => {
    for (const tpl of v3Templates) for (const [key, stage] of Object.entries(tpl.stages)) {
      if (!stage.next?.length) continue;
      expect(stage.next.reduce((a, n) => a + n.p, 0), `${tpl.id}:${key}`).toBeCloseTo(1, 9);
      if (stage.fixedNext) expect(stage.fixedNext.reduce((a, n) => a + n.p, 0), `${tpl.id}:${key} 첫날`).toBeCloseTo(1, 9);
    }
  });

  it('큰 발표 뒤 이어질지 꺾일지는 다음 기사가 나와야 안다', () => {
    let checked = 0;
    for (const sets of setsById) for (const tpl of sets.values()) {
      const s = tpl.stages;
      if (!s['v3-big']) continue;
      checked++;
      expect(s['v3-big'].next!.map(n => n.to).sort(), tpl.id).toEqual(['v3-fade', 'v3-run']);
      expect(s['v3-run']!.next!.map(n => n.to).sort(), tpl.id).toEqual(['v3-break', 'v3-run2']);
      // 꺾이는 기사는 이어지는 기사와 같은 꼬리표로 같은 날짜 폭에 나오고, 그 기사에서 이야기가 끝난다
      for (const [go, stop] of [['v3-run', 'v3-fade'], ['v3-run2', 'v3-break']] as const) {
        expect(s[stop]!.tag, `${tpl.id}:${stop}`).toBe(s[go]!.tag);
        expect(s[stop]!.after, `${tpl.id}:${stop}`).toEqual(s[go]!.after);
        expect(sign(s[stop]!), `${tpl.id}:${stop}`).toBe(-1);
        expect(s[stop]!.next, `${tpl.id}:${stop}`).toBeUndefined();
      }
      // 큰 발표와 첫 후속 보도에는 단서 글이 없다
      expect(s['v3-big'].clues ?? s['v3-run']!.clues, tpl.id).toBeUndefined();
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('기존 사건과 이름이 같은 단계는 끝나는지 여부가 같다', () => {
    for (const sets of setsById) for (const tpl of EVENTS) {
      const v3 = sets.get(tpl.id)!;
      for (const [key, stage] of Object.entries(tpl.stages)) expect(!v3.stages[key]!.next?.length, `${tpl.id}:${key}`).toBe(!stage.next?.length);
    }
  });

  it('해마다 같은 사건 이름과 단계 이름을 쓴다', () => {
    for (const sets of setsById) {
      expect([...sets.keys()]).toEqual([...byId.keys()]);
      for (const [id, tpl] of sets) expect(Object.keys(tpl.stages), id).toEqual(Object.keys(byId.get(id)!.stages));
    }
  });

  it('실제 판에서 기사가 사건의 갈래를 따라 나오고, 한 이야기에서 회사가 하루에 두 번 말하지 않는다', () => {
    let v3Stages = 0;
    for (const { run, chapter, news, market } of SAMPLE) {
      const yearById = new Map(lifeV3EventsFor(market.seed).map(tpl => [tpl.id, tpl]));
      const stories = new Map<string, NewsItem[]>();
      for (const item of news) stories.set(item.story, [...(stories.get(item.story) ?? []), item]);
      for (const items of stories.values()) {
        const tpl = yearById.get(items[0]!.template);
        // 상장폐지 공시와 인증방 기사는 사건 갈래가 아니라 각자의 계획을 따른다.
        if (!tpl || tpl.id === 'delisting') continue;
        const opening = items[0]!.story.startsWith(market.entryDate + '-fixed-');
        for (let i = 1; i < items.length; i++) {
          const prev = items[i - 1]!, cur = items[i]!;
          if (cur.stage.startsWith('v3-')) v3Stages++;
          const stage = tpl.stages[prev.stage];
          const next = i === 1 && opening && stage?.fixedNext ? stage.fixedNext : stage?.next;
          expect(next?.some(n => n.to === cur.stage), `${run}:${chapter} ${tpl.id}: ${prev.stage} → ${cur.stage}`).toBe(true);
          expect(prev.date < cur.date || (prev.date === cur.date && prev.minute <= cur.minute), `${tpl.id} 순서`).toBe(true);
        }
        const said = new Map<string, number>();
        for (const item of items) if (STATEMENTS.has(item.tag)) said.set(item.date, (said.get(item.date) ?? 0) + 1);
        for (const [date, count] of said) expect(count, `${run}:${chapter} ${items[0]!.story} ${date}`).toBe(1);
      }
    }
    expect(v3Stages).toBeGreaterThan(100);
  });

  it('바로 들통나는 헛소문과 바로 확인되는 소문이 실제로 나오고, 그날(밤 11시 넘은 소문은 다음 거래일) 답이 난다', () => {
    const stages = new Set(SAMPLE.flatMap(s => s.news.map(n => n.stage)));
    for (const stage of ['v3-cut', 'v3-doubt', 'v3-late', 'v3-snap', 'v3-big', 'v3-run', 'v3-run2', 'v3-top', 'v3-fade', 'v3-break', 'v3-bad-cut', 'v3-bad-true'])
      expect(stages.has(stage), stage).toBe(true);
    let sameDay = 0;
    for (const { news, world } of SAMPLE) for (const item of news.filter(n => n.stage === 'v3-cut' || n.stage === 'v3-snap')) {
      const rumor = news.find(n => n.story === item.story && n.tag === '소문');
      if (!rumor) continue;
      if (rumor.minute <= 23 * 60) { expect(item.date, item.id).toBe(rumor.date); sameDay++; }
      else expect(world.calendar.indexOf(item.date) - world.calendar.indexOf(rumor.date), item.id).toBe(1);
    }
    expect(sameDay).toBeGreaterThan(20);
  });
});

describe('life-v3 시세', () => {
  it('시세는 시드로만 정해진다', () => {
    const market = seededLifeMarketsV3(fingerprintRunSeed(0))[1]!;
    expect(chapterFingerprint(market)).toBe(chapterFingerprint({ ...market }));
  });

  it('글만 바꾸면 시장 버전과 시세, 기사 순서가 그대로다', () => {
    const blank = (tpl: EventTemplate): EventTemplate => ({ ...tpl, name: 'x', stages: Object.fromEntries(Object.entries(tpl.stages).map(([key, stage]) => {
      const { versions: _v, eras: _e, ...rest } = stage;
      return [key, { ...rest, title: '{stock} 다른 글', body: '다른 본문', ...(stage.clues && { clues: { ...stage.clues, sets: stage.clues.sets.map(set => ({ ...set, lines: ['단서'] })) } }) }];
    })) });
    const market = seededLifeMarketsV3(fingerprintRunSeed(1))[0]!;
    const year = lifeV3YearOf(market.seed);
    const rewritten = buildLifeV3Events(year.rules).map(blank);
    expect(lifeV3Structure(rewritten)).toEqual(lifeV3Structure(lifeV3EventsFor(market.seed)));
    expect(chapterFingerprint(market, { templates: rewritten, withoutText: true })).toBe(chapterFingerprint(market, { withoutText: true }));
  });

  it('해마다 소문 규칙이 시드로 정해지고, 판 안에서 두 가지가 모두 나온다', () => {
    const years = Array.from({ length: 40 }, (_, run) => seededLifeMarketsV3(fingerprintRunSeed(run)).map(m => lifeV3YearOf(m.seed).id)).flat();
    for (const { id } of LIFE_V3_YEARS) expect(years.filter(y => y === id).length, id).toBeGreaterThan(40);
    const m = seededLifeMarketsV3(fingerprintRunSeed(3))[2]!;
    expect(lifeV3YearOf(m.seed)).toBe(lifeV3YearOf(m.seed));
  });

  it('버전이 다르면 같은 시드라도 시장 버전이 다르다', () => {
    const [chapter] = seededLifeMarketsV3(fingerprintRunSeed(0));
    expect(chapter!.seed.startsWith('life-v3:')).toBe(true);
    expect(chapter!.dataVersion.startsWith('life-v3-')).toBe(true);
  });
});

describe('예정된 일', () => {
  it('회사가 알린 일정에는 v3 결말과 단서 글이 붙지 않고 원래 성공·실패 결말을 쓴다', () => {
    expect(LIFE_V3_SCHEDULED.size).toBe(11);
    for (const set of LIFE_V3_EVENT_SETS) for (const id of LIFE_V3_SCHEDULED) {
      const tpl = set.find(x => x.id === id)!, base = EVENTS.find(x => x.id === id)!;
      expect(rewritesRumor(base), id).toBe(false);
      expect(Object.keys(tpl.stages), id).toEqual(Object.keys(base.stages));
      for (const [name, stage] of Object.entries(tpl.stages)) {
        expect(stage.clues, id + ':' + name).toBeUndefined();
        expect(stage.next, id + ':' + name).toEqual(base.stages[name]!.next);
        expect([stage.title, stage.body], id + ':' + name).toEqual([base.stages[name]!.title, base.stages[name]!.body]);
      }
    }
    const seen = SAMPLE.flatMap(({ news }) => news.filter(item => LIFE_V3_SCHEDULED.has(item.template)));
    expect(seen.length).toBeGreaterThan(20);
    expect(seen.filter(item => item.stage.startsWith('v3-')).map(item => item.template + ':' + item.stage)).toEqual([]);
  });
});

describe('꺾인 종목 쉬기', () => {
  it('v3에서만 꺾이는 단계와 며칠 하한가가 이어지는 단계에 쉬는 날이 있다', () => {
    for (const tpl of EVENTS) for (const stage of Object.values(tpl.stages)) expect(stage.rest, tpl.id).toBeUndefined();
    for (const set of LIFE_V3_EVENT_SETS) for (const tpl of set) for (const [name, stage] of Object.entries(tpl.stages)) {
      const want = (LIFE_V3_REST as Record<string, number>)[name] ?? LIFE_V3_REST_STAGES[tpl.id + ':' + name];
      expect(stage.rest, tpl.id + ':' + name).toBe(want);
    }
  });

  it('실제 판에서 쉬는 동안 그 종목에 새 기업 이야기가 시작되지 않는다', () => {
    let rests = 0;
    for (const { world, news } of SAMPLE) {
      const at = (item: NewsItem) => world.calendar.indexOf(item.date) * 2000 + item.minute;
      const starts = new Map<string, NewsItem>();
      // 세력 소식은 그날 실제로 오른 시세를 보고 엔진이 붙이는 설명이라(값을 움직이지 않는다) 쉬는 날에도 붙는다
      for (const item of news) if (item.story && item.template !== PUMP_EVENT.id && !starts.has(item.story)) starts.set(item.story, item);
      for (const item of news) {
        const rest = item.stock && ((LIFE_V3_REST as Record<string, number>)[item.stage] ?? LIFE_V3_REST_STAGES[item.template + ':' + item.stage]);
        if (!rest) continue;
        rests++;
        const until = (world.calendar.indexOf(item.date) + rest) * 2000;
        const crowd = [...starts.values()].filter(x => x.stock === item.stock && x.layer === 'company' && x.story !== item.story && at(x) > at(item) && at(x) < until);
        expect(crowd.map(x => `${item.date} ${item.template}:${item.stage} → ${x.date} ${x.template}`), item.stock).toEqual([]);
      }
    }
    expect(rests).toBeGreaterThan(50);
  });
});

describe('수익 인증방', () => {
  const R = PROOF_ROOM_RULES;
  const RUNS = Array.from({ length: 300 }, (_, run) => fingerprintRunSeed(run));
  // 후보 넷이 모두 그 장의 예약 종목이면 사건을 열지 않는다. 이 300판에는 그런 판이 없다
  const EVENTS_BY_RUN = RUNS.map(seed => proofRoomEvent(seed)!);

  // 시세와 기사는 판 몇 개만 실제로 돌린다. 06-15까지 하루씩 만든다.
  const played = new Map<number, ReturnType<typeof playChapterOne>>();
  function playChapterOne(run: number) {
    const market = seededLifeMarketsV3(RUNS[run]!)[0]!;
    const { world } = openChapterMarket(market);
    const end = world.calendar.indexOf('2026-06-15');
    const days = Array.from({ length: end + 1 }, (_, n) => world.day(n));
    return { market, world, days, news: days.flatMap(day => day.news.filter(item => item.date === day.date)) };
  }
  const play = (run: number) => played.get(run) ?? played.set(run, playChapterOne(run)).get(run)!;
  const PLAY_RUNS = Array.from({ length: 12 }, (_, run) => run);

  it('판마다 29세 장에만 있고, 사기인 판이 3분의 2쯤이다', () => {
    expect(EVENTS_BY_RUN.every(Boolean)).toBe(true);
    const scams = EVENTS_BY_RUN.filter(event => event.kind === 'scam').length;
    expect(scams / RUNS.length).toBeGreaterThan(0.6);
    expect(scams / RUNS.length).toBeLessThan(0.73);
    for (const [run, event] of EVENTS_BY_RUN.entries()) {
      expect(event.chapter).toBe(1);
      expect(event.invite).toBe('2026-05-18');
      const markets = seededLifeMarketsV3(RUNS[run]!);
      expect(proofRoomEventOf(markets[0]!.seed)).toEqual(event);
      if (run < 8) for (const market of markets) expect(proofRoomEventOf(market.seed)).toEqual(event);
    }
    expect(proofRoomEventOf(`life-v2:${RUNS[0]}:1`)).toBeUndefined();
    expect(proofRoomEventOf(`life-v1:${RUNS[0]}:1`)).toBeUndefined();
  });

  it('종목은 판마다 후보 넷 가운데 고르고, 그 장의 예약 종목과 겹치지 않는다', () => {
    const counts = new Map<string, number>();
    for (const [run, event] of EVENTS_BY_RUN.entries()) {
      expect(R.stocks).toContain(event.stock);
      counts.set(event.stock, (counts.get(event.stock) ?? 0) + 1);
      const series = lifeMarketSeriesEvents(seededLifeMarketsV3(RUNS[run]!)[0]!)!;
      expect(series.schedule.map(item => item.stock), `${run}`).not.toContain(event.stock);
    }
    for (const stock of R.stocks) expect(counts.get(stock) ?? 0, stock).toBeGreaterThan(RUNS.length / 4 * 0.7);
  });

  it('05-25 대체공휴일은 쉬고, 시세 날짜는 모두 거래일이다', () => {
    expect(HOLIDAYS.some(h => h.date === '2026-05-25')).toBe(true);
    for (const run of [0, 1, 2]) {
      const { world } = openChapterMarket(seededLifeMarketsV3(RUNS[run]!)[0]!);
      expect(world.calendar.indexOf('2026-05-25')).toBe(-1);
      for (const kind of ['scam', 'plain'] as const) {
        for (const { date } of R.days[kind]) expect(world.calendar.indexOf(date), date).toBeGreaterThanOrEqual(0);
        expect(R.days[kind].map(day => day.date)).not.toContain('2026-05-25');
      }
      expect(world.calendar.indexOf('2026-05-26') - world.calendar.indexOf('2026-05-22')).toBe(1);
    }
  });

  it('두 정체 모두 날짜별 종가가 목표의 2%p 안이고, 사기인 판은 05-26 10:40부터 무너진다', () => {
    const kinds = new Set<string>();
    for (const run of PLAY_RUNS) {
      const event = EVENTS_BY_RUN[run]!;
      kinds.add(event.kind);
      const { world, days } = play(run);
      const close = (date: string) => days[world.calendar.indexOf(date)]!.stocks[event.stock]!.regularClose;
      for (const target of R.days[event.kind]) {
        const day = world.calendar.indexOf(target.date);
        const base = days[day - 1]!.stocks[event.stock]!.regularClose;
        const change = close(target.date) / base - 1;
        expect(Math.abs(change - target.points.at(-1)![1]), `${run} ${event.kind} ${target.date} ${change}`).toBeLessThanOrEqual(0.02);
        // 가격제한폭 안이다
        expect(Math.abs(change)).toBeLessThanOrEqual(0.3);
      }
      if (event.kind === 'scam') {
        const day = world.calendar.indexOf('2026-05-26');
        const base = days[day - 1]!.stocks[event.stock]!.regularClose;
        const at = (minute: number) => world.price(event.stock, { day, minute }) / base - 1;
        expect(at(10 * 60 + 41), `${run} 10:40`).toBeGreaterThan(0.06);
        expect(at(11 * 60 + 1), `${run} 11:00`).toBeLessThan(-0.05);
      } else {
        // 평범한 판의 05-28은 정해 둔 길이 없다
        expect(event.days.map(day => day.date)).not.toContain('2026-05-28');
      }
    }
    expect([...kinds].sort()).toEqual(['plain', 'scam']);
  }, 120_000);

  it('기사: 대본 표의 날짜·분·단계·꼬리표·방향 그대로이고, 첫 기사는 05-19 10:30, 05-18~05-28에 다른 사건이 겹치지 않는다', () => {
    for (const run of PLAY_RUNS) {
      const event = EVENTS_BY_RUN[run]!;
      const { news } = play(run);
      const stock = STOCKS.find(s => s.id === event.stock)!;
      const mine = news.filter(item => item.template === PROOF_ROOM_ID);
      expect(mine.map(item => [item.date, item.minute, item.stage, item.tag, item.direction]), `${run}`)
        .toEqual(R.news[event.kind].map(item => [item.date, item.minute, item.stage, item.tag, item.direction]));
      for (const item of mine) {
        expect(item.title + item.body).not.toMatch(/\{stock\}|\{납품처\}/);
        expect(item.title).toContain(stock.name);
        expect(item.headline).toBe(true);
        expect(item.impact).toEqual({ direction: item.direction, stocks: { [stock.id]: item.direction }, sectors: [], market: false });
      }
      expect(mine.map(item => item.stage)).toEqual(event.kind === 'scam' ? ['volume', 'inquiry', 'dump', 'vanish', 'arrest'] : ['rumor', 'wait', 'contract']);
      expect([mine[0]!.date, mine[0]!.minute]).toEqual(['2026-05-19', 10 * 60 + 30]);
      if (event.kind === 'scam') expect(mine.at(-1)!).toMatchObject({ stage: 'arrest', date: '2026-06-15', minute: 8 * 60 + 10, tag: '공식 발표' });
      else expect(mine.find(item => item.stage === 'contract')!.body).toContain(PROOF_ROOM_SUPPLIER[stock.id]!);
      // 공지 한 주 앞부터 05-28까지 이 종목을 따로 말하거나 미는 다른 기사가 없다. 업종 전체 기사(impact.sectors)는 업종의 모든 종목에 같이 간다
      const others = news.filter(item => item.template !== PROOF_ROOM_ID && item.date >= '2026-05-11' && item.date <= R.quietUntil &&
        (item.stock === event.stock || Object.hasOwn(item.impact?.stocks ?? {}, event.stock) || (item.title + item.body).includes(stock.name)));
      expect(others.map(item => `${item.date} ${item.template}:${item.stage}`), `${run}`).toEqual([]);
    }
  }, 120_000);

  it('기사에 적힌 수와 방향이 그 분의 시세와 맞는다', () => {
    const kinds = new Set<string>();
    for (const run of PLAY_RUNS) {
      const event = EVENTS_BY_RUN[run]!;
      kinds.add(event.kind);
      const { world, days } = play(run);
      const dayOf = (date: string) => world.calendar.indexOf(date);
      const close = (day: number) => days[day]!.stocks[event.stock]!.regularClose;
      // 그 분에 화면에 보이는 값(world.price는 그 분 직전 봉의 체결가)을 전날 정규장 종가와 견준다
      const change = (date: string, minute: number) => world.price(event.stock, { day: dayOf(date), minute }) / close(dayOf(date) - 1) - 1;
      const label = (what: string) => `${run} ${event.kind} ${what}`;
      if (event.kind === 'scam') {
        expect(change('2026-05-19', 10 * 60 + 30), label('거래량 열 배')).toBeGreaterThan(0.03);
        // 급등 사유를 물을 만큼 올라 있다: 05-18 종가보다 20% 넘게
        const inquiry = world.price(event.stock, { day: dayOf('2026-05-21'), minute: 13 * 60 + 20 }) / close(dayOf('2026-05-18')) - 1;
        expect(inquiry, label('급등 사유')).toBeGreaterThan(0.2);
        // 「아침에 8% 오르다 꺾였다」: 09:00~10:40 고점이 7.5~8.5%, 10:50에는 고점 아래이고 전날 종가보다 낮다
        const day = dayOf('2026-05-26');
        const base = close(day - 1);
        const prices = days[day]!.stocks[event.stock]!.prices;
        let high = -Infinity;
        for (let minute = 9 * 60; minute <= 10 * 60 + 40; minute++) high = Math.max(high, prices[minute - TIME.preOpen]! / base - 1);
        expect(high, label('아침 고점')).toBeGreaterThanOrEqual(0.075);
        expect(high, label('아침 고점')).toBeLessThanOrEqual(0.085);
        expect(change('2026-05-26', 10 * 60 + 50), label('장중 급락')).toBeLessThan(0);
        // 운영자 잠적(08:20) 뒤 그날 시가는 전날 종가보다 낮다
        expect(days[dayOf('2026-05-27')]!.stocks[event.stock]!.prices[9 * 60 - TIME.preOpen]! / close(dayOf('2026-05-27') - 1) - 1, label('잠적 다음 시가')).toBeLessThan(-0.03);
      } else {
        expect(change('2026-05-19', 10 * 60 + 30), label('계약설 오름세')).toBeGreaterThan(0);
        // 「사흘 오르고 연휴 앞에 내려」: 앞의 사흘은 올랐고, 15:00에는 전날 종가보다 낮다
        const wait = dayOf('2026-05-22');
        for (let day = wait - 3; day < wait; day++) expect(close(day), label(`${world.calendar.dateOf(day)} 오름`)).toBeGreaterThan(close(day - 1));
        expect(change('2026-05-22', 15 * 60), label('사흘 오르고 내려')).toBeLessThan(0);
        // 계약 공시(10:30) 다음 분부터 오른 값이 보인다
        expect(change('2026-05-26', 10 * 60 + 31) - change('2026-05-26', 10 * 60 + 30), label('계약 공시')).toBeGreaterThan(0.04);
        expect(change('2026-05-26', 10 * 60 + 31), label('계약 공시')).toBeGreaterThan(0);
      }
    }
    expect([...kinds].sort()).toEqual(['plain', 'scam']);
  }, 120_000);

  it('05-18~06-15에 그 종목은 세력·퇴출 대상이 아니다', () => {
    for (const run of PLAY_RUNS) {
      const event = EVENTS_BY_RUN[run]!;
      const { days, news } = play(run);
      for (const day of days.filter(day => day.date >= R.invite && day.date <= R.through)) {
        expect(['accumulate', 'pump', 'dump'], `${run} ${day.date}`).not.toContain(day.stocks[event.stock]!.pumpPhase);
        expect(day.stocks[event.stock]!.regularClose, `${run} ${day.date}`).toBeGreaterThan(0);
      }
      expect(news.some(item => item.stock === event.stock && item.template === 'delisting' && item.date <= R.through)).toBe(false);
    }
    for (const [run, event] of EVENTS_BY_RUN.slice(0, 60).entries()) {
      expect(chapterDelisting(seededLifeMarketsV3(RUNS[run]!)[0]!.seed)?.stock, `${run}`).not.toBe(event.stock);
    }
  }, 120_000);

  it('시세는 시장 시드로만 정해진다. 같은 판을 다시 열어도 같다', () => {
    const run = PLAY_RUNS.find(r => EVENTS_BY_RUN[r]!.kind === 'scam')!;
    const event = EVENTS_BY_RUN[run]!;
    const first = play(run);
    const { world } = openChapterMarket({ ...first.market });
    for (const date of event.days.map(day => day.date)) {
      const day = world.calendar.indexOf(date);
      for (let n = 0; n <= day; n++) world.day(n);
      expect([...world.day(day).stocks[event.stock]!.prices]).toEqual([...first.days[day]!.stocks[event.stock]!.prices]);
    }
  }, 120_000);

  it('정해 둔 점 사이를 이어도 점의 값은 그대로다', () => {
    const points = R.days.scam[4]!.points;
    const path = pinPath(points);
    for (const point of points) expect(path).toContainEqual([point[0], point[1]]);
    for (let i = 1; i < path.length; i++) expect(path[i]![0] - path[i - 1]![0]).toBeLessThanOrEqual(5);
  });

  it('글 칸이 두 정체의 기사 단계를 모두 덮고, 후보마다 납품처가 있다', () => {
    for (const kind of ['scam', 'plain'] as const) for (const { stage } of R.news[kind]) expect(PROOF_ROOM_COPY[kind + ':' + stage], stage).toBeTruthy();
    expect(Object.keys(PROOF_ROOM_COPY).sort()).toEqual((['scam', 'plain'] as const).flatMap(kind => R.news[kind].map(item => kind + ':' + item.stage)).sort());
    expect(Object.keys(PROOF_ROOM_SUPPLIER).sort()).toEqual([...R.stocks].sort());
    for (const id of R.stocks) expect(STOCKS.find(s => s.id === id)?.character, id).toBe('penny');
  });
});

describe('첫 출근날 소문', () => {
  it('그날 바로 들통나거나 확인되지 않고, 결말은 다음 거래일 이후에 좋게도 나쁘게도 난다', () => {
    const outcomes = new Set<number>();
    for (let run = 0; run < 24; run++) {
      const market = seededLifeMarketsV3(fingerprintRunSeed(run))[0]!;
      const { world, entryDay } = openChapterMarket(market);
      const news: NewsItem[] = [];
      for (let n = entryDay; n <= entryDay + 35; n++) news.push(...world.day(n).news);
      const rumor = news.find(item => item.id.startsWith(market.entryDate + '-fixed-') && item.stage === 'rumor')!;
      expect(rumor, `${run}`).toBeTruthy();
      const story = news.filter(item => item.story === rumor.story && item !== rumor);
      for (const item of story) expect(['v3-cut', 'v3-snap'], `${run}`).not.toContain(item.stage);
      const ends = story.filter(item => item.stage !== 'v3-doubt');
      for (const item of ends) expect(item.date > rumor.date, `${run} ${item.stage}`).toBe(true);
      const last = story.at(-1);
      const tpl = lifeV3EventsFor(market.seed).find(t => t.id === rumor.template)!;
      if (last && !tpl.stages[last.stage]!.next?.length) outcomes.add(sign(tpl.stages[last.stage]!) * Math.sign(tpl.impact.target ?? 1));
    }
    expect(outcomes.has(1) && outcomes.has(-1), [...outcomes].join()).toBe(true);
  }, 120_000);
});

describe('life-v3 글', () => {
  // content.test.ts의 새 사건 창 기준과 같다.
  const lineWidth = (s: string) => [...s].reduce((a, ch) => a + (/[가-힣ㄱ-ㅎ…%~]/.test(ch) ? 1 : 0.5), 0);
  const lineCount = (s: string, cap: number) => {
    let n = 1;
    let cur = -0.5;
    for (const word of s.split(' ')) {
      const ww = lineWidth(word);
      if (cur < 0 || cur + 0.5 + ww <= cap) cur += 0.5 + ww;
      else { n++; cur = ww; }
    }
    return n;
  };
  const longest = (xs: readonly string[]) => xs.reduce((a, b) => (lineWidth(b) > lineWidth(a) ? b : a), '');
  const fill = (s: string) => s.replaceAll('{stock}', longest(STOCKS.map(s => s.name))).replaceAll('{person}', longest(PEOPLE));
  const texts = (stage: EventStage) => [stage, ...(stage.versions ?? []), ...(stage.eras ?? []).flatMap(era => era.versions)];

  it('v3에서 새로 쓴 글이 새 사건 창의 두 줄 안에 든다', () => {
    for (const tpl of [...LIFE_V3_ONLY_EVENTS, ...LIFE_V3_EVENTS]) for (const [key, stage] of Object.entries(tpl.stages)) for (const v of texts(stage)) {
      expect(v.title.length && v.body.length, `${tpl.id}:${key}`).toBeTruthy();
      expect(lineWidth(v.title.replace('{stock}', '종목이름')), `${tpl.id}:${key} ${v.title}`).toBeLessThanOrEqual(28.5);
      expect(lineCount(fill(v.title.replace(/^\{stock\}(, | )/, '')), 14), `${tpl.id}:${key} 제목: ${v.title}`).toBeLessThanOrEqual(2);
      expect(lineCount(fill(v.body), 17.5), `${tpl.id}:${key} 본문: ${v.body}`).toBeLessThanOrEqual(2);
    }
    for (const line of Object.values(LIFE_V3_CLUES).flat()) expect(lineCount(line, 17.5), line).toBeLessThanOrEqual(2);
    // 인증방 기사. 종목은 후보 넷 가운데 가장 긴 이름, 납품처는 가장 긴 값으로 잰다
    const proofStock = longest(PROOF_ROOM_RULES.stocks.map(id => STOCKS.find(s => s.id === id)!.name));
    const proofFill = (s: string) => s.replaceAll('{stock}', proofStock).replaceAll('{납품처}', longest(Object.values(PROOF_ROOM_SUPPLIER)));
    for (const [key, v] of Object.entries(PROOF_ROOM_COPY)) {
      expect(lineWidth(v.title.replace('{stock}', '종목이름')), `proof-room ${key} ${v.title}`).toBeLessThanOrEqual(28.5);
      expect(lineCount(proofFill(v.title.replace(/^\{stock\}(, | )/, '')), 14), `proof-room ${key} 제목: ${v.title}`).toBeLessThanOrEqual(2);
      expect(lineCount(proofFill(v.body), 17.5), `proof-room ${key} 본문: ${v.body}`).toBeLessThanOrEqual(2);
    }
  });

  it('글 칸의 열쇠가 실제 단계를 가리키고, 실명 자리를 쓰지 않는다', () => {
    for (const [key, list] of Object.entries(LIFE_V3_COPY)) {
      const [id, stage] = key.split(':') as [string, string];
      if (id === '*') expect(LIFE_V3_EVENTS.some(tpl => tpl.stages[stage]), key).toBe(true);
      else expect(byId.get(id)?.stages[stage], key).toBeTruthy();
      for (const v of list) expect(v.title + v.body, key).not.toContain('{person}');
    }
  });
});
