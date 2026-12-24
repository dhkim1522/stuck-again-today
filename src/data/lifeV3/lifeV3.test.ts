import { describe, expect, it } from 'vitest';
import { chapterDeadline } from '../../engine/chapterLife.ts';
import { openChapterMarket } from '../../engine/chapterMarket.ts';
import type { NewsItem } from '../../engine/events.ts';
import { BAR_DURATION_MINUTES } from '../../engine/market.ts';
import { chapterFingerprint, fingerprintRunSeed } from '../../tools/market-fingerprint.ts';
import { EVENTS, type EventStage, type EventTemplate } from '../events.ts';
import { proofRoomEvent, proofRoomEventOf, seededLifeMarketsV3 } from '../lifeMarkets.ts';
import { PEOPLE } from '../people.ts';
import { STOCKS } from '../stocks.ts';
import { LIFE_V3_CLUES, LIFE_V3_COPY } from './copy.ts';
import { LIFE_V3_EVENT_SETS, LIFE_V3_EVENTS, LIFE_V3_ONLY_EVENTS, LIFE_V3_YEARS, PROOF_ROOM, PROOF_ROOM_ID, buildLifeV3Events, lifeV3EventsFor, lifeV3Structure, lifeV3YearOf } from './rules.ts';

const ALL = [...LIFE_V3_EVENTS, PROOF_ROOM];
const setsById = LIFE_V3_EVENT_SETS.map(set => new Map([...set, PROOF_ROOM].map(tpl => [tpl.id, tpl])));
const byId = setsById[0]!;
const sign = (stage: EventStage) => Math.sign(stage.impact ?? stage.shock ?? 0);
const STATEMENTS = new Set(['해명', '공식 발표']);
const v3Templates = ALL.filter(tpl => Object.keys(tpl.stages).some(k => k.startsWith('v3-')) || tpl.id === PROOF_ROOM_ID);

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
    }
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
      const yearById = new Map([...lifeV3EventsFor(market.seed), PROOF_ROOM].map(tpl => [tpl.id, tpl]));
      const stories = new Map<string, NewsItem[]>();
      for (const item of news) stories.set(item.story, [...(stories.get(item.story) ?? []), item]);
      for (const items of stories.values()) {
        const tpl = yearById.get(items[0]!.template);
        // 상장폐지 공시는 사건 갈래가 아니라 delisting.ts의 계획을 따른다.
        if (!tpl || tpl.id === 'delisting') continue;
        for (let i = 1; i < items.length; i++) {
          const prev = items[i - 1]!, cur = items[i]!;
          if (cur.stage.startsWith('v3-')) v3Stages++;
          expect(tpl.stages[prev.stage]?.next?.some(n => n.to === cur.stage), `${run}:${chapter} ${tpl.id}: ${prev.stage} → ${cur.stage}`).toBe(true);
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
    for (const stage of ['v3-cut', 'v3-doubt', 'v3-late', 'v3-snap', 'v3-big', 'v3-run', 'v3-run2', 'v3-top', 'v3-bad-cut', 'v3-bad-true'])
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

describe('수익 인증방', () => {
  it('판마다 35세나 45세 장에 한 번 나오고, 읽는 함수가 실제 기사 날짜와 같다', () => {
    for (const run of [0, 1, 2, 3]) {
      const seed = fingerprintRunSeed(run);
      const event = proofRoomEvent(seed);
      expect([2, 3]).toContain(event.chapter);
      const { market, world, news } = SAMPLE.find(s => s.run === run && s.chapter === event.chapter) ?? { ...chapterNews(seed, event.chapter) };
      expect(proofRoomEventOf(market.seed)).toEqual(event);
      const items = news.filter(n => n.template === PROOF_ROOM_ID);
      expect(items.map(n => [n.stage, n.date, n.minute, n.stock])).toEqual(event.stages.map(s => [s.stage, s.date, s.minute + BAR_DURATION_MINUTES, event.stock]));
      // 며칠 오르다가 한 번에 무너진다.
      const at = (i: number, minute: number) => world.price(event.stock, { day: world.calendar.indexOf(event.stages[i]!.date), minute });
      const before = at(0, event.stages[0]!.minute - 5);
      const peak = at(2, 15 * 60 + 20);
      expect(peak / before, `${run} 오름`).toBeGreaterThan(1.3);
      expect(at(3, 15 * 60 + 20) / peak, `${run} 무너짐`).toBeLessThan(0.85);
      // 다른 장에는 없다.
      for (const other of SAMPLE.filter(s => s.run === run && s.chapter !== event.chapter)) expect(other.news.some(n => n.template === PROOF_ROOM_ID)).toBe(false);
    }
  });

  it('v1·v2 시드에는 인증방이 없다', () => {
    expect(proofRoomEventOf(`life-v2:${fingerprintRunSeed(0)}:2`)).toBeUndefined();
  });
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
