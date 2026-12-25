// life-v3에 나이별 글이 붙는 길. 글은 eras.ts, 고르는 규칙은 rules.ts, 글의 검사는 eras.test.ts.
import { describe, expect, it } from 'vitest';
import { chapterDeadline } from '../../engine/chapterLife.ts';
import { openChapterMarket } from '../../engine/chapterMarket.ts';
import { clueLine, stageText } from '../../engine/events.ts';
import { fingerprintRunSeed } from '../../tools/market-fingerprint.ts';
import { EVENTS, type EventStage } from '../events.ts';
import { seededLifeMarketsV3 } from '../lifeMarkets.ts';
import { LIFE_V3_CLUES, LIFE_V3_COPY, type StageCopy } from './copy.ts';
import { LIFE_V3_ERA_CLUES, LIFE_V3_ERA_COPY, LIFE_V3_MORE_COPY, type EraAge } from './eras.ts';
import { AGE_SINCE, LIFE_V3_EVENT_SETS, LIFE_V3_LINKED_STAGES, LIFE_V3_LONE_STAGES, LIFE_V3_NUMBER_MORE, LIFE_V3_OFF_TONE } from './rules.ts';

const AGES = Object.keys(AGE_SINCE).map(Number) as EraAge[];
const eraAt = (date: string) => AGES.filter(age => AGE_SINCE[age] <= date).sort((a, b) => b - a)[0] ?? 29;
const dateOf = (age: EraAge) => AGE_SINCE[age].slice(0, 4) + '-03-02';
const ageList = (key: string) => (LIFE_V3_ERA_COPY[key] ?? []).map(era => era.age).sort();
const bodies = (list: readonly StageCopy[]) => list.map(v => v.body);
const textsOf = (stage: EventStage) => [{ title: stage.title, body: stage.body }, ...(stage.versions ?? [])];
const linked = (id: string, stage: string) => LIFE_V3_LINKED_STAGES.some(link => link.id === id && link.stages.includes(stage));

describe('life-v3 나이별 글 연결', () => {
  it('v1·v2가 쓰는 events.ts의 사건에는 나이별 글이 없다', () => {
    for (const tpl of EVENTS) for (const [name, stage] of Object.entries(tpl.stages)) {
      expect(stage.eras, tpl.id + ':' + name).toBeUndefined();
      for (const set of stage.clues?.sets ?? []) expect(set.eras, tpl.id + ':' + name).toBeUndefined();
    }
  });

  it('한 장은 한 나이의 글만 쓴다. 장의 첫날과 마감이 같은 나이 구간에 있다', () => {
    for (const market of seededLifeMarketsV3(fingerprintRunSeed(0))) {
      const { world, entryDay } = openChapterMarket(market);
      const first = world.calendar.dateOf(0);
      const last = world.calendar.dateOf(chapterDeadline(world.calendar, entryDay).day + 10);
      expect(eraAt(first), `${first}~${last}`).toBe(eraAt(last));
    }
  });

  it('기존 사건 단계에도 v3에서만 나이별 글이 붙는다', () => {
    for (const set of LIFE_V3_EVENT_SETS) for (const [key, eras] of Object.entries(LIFE_V3_ERA_COPY)) {
      const [id, name] = key.split(':') as [string, string];
      if (id === '*') continue;
      const stage = set.find(tpl => tpl.id === id)?.stages[name];
      expect(stage, key).toBeDefined();
      for (const era of eras) {
        const text = stageText('seed', 'story', stage!, dateOf(era.age));
        expect(bodies(stage!.eras!.find(e => e.since === AGE_SINCE[era.age])!.versions), key).toContain(text.body);
        expect(bodies(era.versions).concat(bodies([...(LIFE_V3_ERA_COPY['*:' + name] ?? []).flatMap(e => e.versions)])), key).toContain(text.body);
      }
    }
  });

  it('사건 전용 나이별 글은 짝 단계가 아니면 같은 나이의 공통 글과 합쳐 고른다', () => {
    for (const set of LIFE_V3_EVENT_SETS) for (const tpl of set) for (const [name, stage] of Object.entries(tpl.stages)) {
      const key = tpl.id + ':' + name;
      const mine = LIFE_V3_ERA_COPY[key];
      const common = LIFE_V3_ERA_COPY['*:' + name];
      for (const age of AGES) {
        const era = stage.eras?.filter(e => e.since <= AGE_SINCE[age]).sort((a, b) => a.since < b.since ? 1 : -1)[0];
        const own = mine?.filter(e => e.age <= age).sort((a, b) => b.age - a.age)[0]?.versions;
        const shared = common?.filter(e => e.age <= age).sort((a, b) => b.age - a.age)[0]?.versions;
        if (!own && !shared) continue;
        if (linked(tpl.id, name)) expect(era?.versions, key + '@' + age).toEqual(own);
        else {
          if (own) for (const v of own) expect(era?.versions, key + '@' + age).toContainEqual(v);
          if (shared) for (const v of shared) expect(era?.versions, key + '@' + age).toContainEqual(v);
        }
      }
    }
  });

  it('번호 짝 단계는 같은 나이를 함께 채우고, 공통 글을 붙이지 않으며, 덧붙이는 글은 짝 단계 모두에 같은 수로 더한다', () => {
    for (const link of LIFE_V3_LINKED_STAGES) {
      const keys = link.stages.map(stage => link.id + ':' + stage);
      const tpl = EVENTS.find(e => e.id === link.id);
      expect(tpl, link.id).toBeDefined();
      for (const stage of link.stages) expect(tpl!.stages[stage], link.id + ':' + stage).toBeDefined();
      for (const key of keys) {
        expect(ageList(key), key).toEqual(ageList(keys[0]!));
        expect(LIFE_V3_MORE_COPY[key]?.length ?? 0, key + ' 덧붙이는 글 수').toBe(LIFE_V3_MORE_COPY[keys[0]!]?.length ?? 0);
        expect(LIFE_V3_COPY[key], key).toBeUndefined();
      }
      // 나이별 글이 없는 장(29세)의 글은 기본 글 뒤에 덧붙이는 글이 같은 순서로 붙어 단계끼리 수가 같다
      for (const set of LIFE_V3_EVENT_SETS) {
        const built = set.find(e => e.id === link.id)!;
        const pools = link.stages.map(stage => {
          const pool = [{ title: built.stages[stage]!.title, body: built.stages[stage]!.body }, ...built.stages[stage]!.versions ?? []];
          const base = tpl!.stages[stage]!;
          expect(pool, link.id + ':' + stage).toEqual([{ title: base.title, body: base.body }, ...base.versions ?? [], ...LIFE_V3_MORE_COPY[link.id + ':' + stage] ?? []]);
          return pool.length;
        });
        expect(new Set(pools).size, `${link.id} ${pools.join('·')}`).toBe(1);
      }
      if (link.by === 'number') for (const era of LIFE_V3_ERA_COPY[keys[0]!] ?? []) for (const key of keys)
        expect(LIFE_V3_ERA_COPY[key]!.find(e => e.age === era.age)!.versions.length, `${key}@${era.age}`).toBe(era.versions.length);
    }
  });

  it('앞뒤 단계가 있는 기존 사건 단계의 나이별 글은 짝인지 혼자인지 정해 둔다', () => {
    for (const key of [...Object.keys(LIFE_V3_ERA_COPY), ...Object.keys(LIFE_V3_MORE_COPY)]) {
      const [id, name] = key.split(':') as [string, string];
      const tpl = EVENTS.find(e => e.id === id);
      if (id === '*' || name.startsWith('v3-') || !tpl) continue;
      const neighbors = [...(tpl.stages[name]?.next ?? []).map(n => n.to),
        ...Object.entries(tpl.stages).filter(([, s]) => s.next?.some(n => n.to === name)).map(([other]) => other)];
      if (neighbors.some(other => !other.startsWith('v3-')))
        expect(linked(id, name) || LIFE_V3_LONE_STAGES.includes(key) || LIFE_V3_NUMBER_MORE.includes(id),
          `${key}: LIFE_V3_LINKED_STAGES나 LIFE_V3_LONE_STAGES, LIFE_V3_NUMBER_MORE에 적는다`).toBe(true);
    }
    for (const key of LIFE_V3_LONE_STAGES) expect(linked(...key.split(':') as [string, string]), key).toBe(false);
  });

  it('번호로 이어지는 기본 글에 덧붙일 때는 모든 단계에 같은 수를 더하고 번호가 그대로 이어진다', () => {
    for (const id of LIFE_V3_NUMBER_MORE) {
      const base = EVENTS.find(e => e.id === id)!;
      const names = Object.keys(base.stages);
      expect(names.some(name => linked(id, name) || LIFE_V3_LONE_STAGES.includes(id + ':' + name) || LIFE_V3_ERA_COPY[id + ':' + name]), id).toBe(false);
      const counts = names.map(name => 1 + (base.stages[name]!.versions?.length ?? 0) + (LIFE_V3_MORE_COPY[id + ':' + name]?.length ?? 0));
      expect(new Set(counts).size, `${id} ${counts.join('·')}`).toBe(1);
      for (const set of LIFE_V3_EVENT_SETS) {
        const tpl = set.find(e => e.id === id)!;
        for (const name of names) {
          const pool = [{ title: tpl.stages[name]!.title, body: tpl.stages[name]!.body }, ...tpl.stages[name]!.versions ?? []];
          const own = [{ title: base.stages[name]!.title, body: base.stages[name]!.body }, ...base.stages[name]!.versions ?? [], ...LIFE_V3_MORE_COPY[id + ':' + name]!];
          expect(pool, id + ':' + name).toEqual(own);
        }
      }
    }
  });

  it('급등 발표(v3-snap·v3-late)에 급등과 어긋나는 기존 확인 글을 섞지 않는다', () => {
    for (const [key, off] of Object.entries(LIFE_V3_OFF_TONE)) {
      const [id, name] = key.split(':') as [string, string];
      const source = EVENTS.find(e => e.id === id)?.stages[name];
      expect(source, key).toBeDefined();
      const texts = textsOf(source!);
      const banned = off === '*' ? texts : texts.filter(t => off.some(bit => t.body.includes(bit)));
      if (off !== '*') for (const bit of off) expect(texts.some(t => t.body.includes(bit)), `${key}: "${bit}"`).toBe(true);
      for (const set of LIFE_V3_EVENT_SETS) for (const stage of ['v3-snap', 'v3-late']) {
        const built = set.find(tpl => tpl.id === id)!.stages[stage]!;
        const all = bodies([...textsOf(built), ...(built.eras ?? []).flatMap(e => e.versions)]);
        for (const t of banned) expect(all, `${id}:${stage}`).not.toContain(t.body);
      }
    }
  });

  it('단서 글은 기사 날짜의 나이 묶음에서 고르고, 단서가 나오는지와 묶음은 날짜와 상관없다', () => {
    const tpl = LIFE_V3_EVENT_SETS[0]!.find(t => t.id === 'earnings')!;
    const rumor = tpl.stages.rumor!;
    const named = (line: string) => (Object.keys(LIFE_V3_CLUES) as (keyof typeof LIFE_V3_CLUES)[]).find(set =>
      LIFE_V3_CLUES[set].includes(line) || LIFE_V3_ERA_CLUES.some(era => era.lines[set].includes(line)));
    let shown = 0;
    for (let n = 0; n < 300; n++) {
      const story = 'story-' + n;
      const next = ['beat', 'v3-cut', 'v3-doubt'][n % 3]!;
      const plain = clueLine('seed', story, rumor, next);
      expect(clueLine('seed', story, rumor, next, '2030-05-01'), story).toBe(plain);
      for (const era of LIFE_V3_ERA_CLUES) {
        const line = clueLine('seed', story, rumor, next, dateOf(era.age));
        expect(line === undefined, story).toBe(plain === undefined);
        if (line === undefined || plain === undefined) continue;
        expect(Object.values(era.lines).flat(), `${story}@${era.age}`).toContain(line);
        expect(named(line), story).toBe(named(plain));
        shown++;
      }
    }
    expect(shown).toBeGreaterThan(0);
  });

  it('실제 45세 장의 단서와 기사가 그 나이의 글로 나온다', () => {
    const market = seededLifeMarketsV3(fingerprintRunSeed(0))[2]!;
    const { world, entryDay } = openChapterMarket(market);
    const end = chapterDeadline(world.calendar, entryDay).day;
    const raw = new Set<string>();
    for (let d = entryDay; d <= end; d++) for (const item of world.day(d).news) raw.add(item.body);
    expect(eraAt(world.calendar.dateOf(entryDay))).toBe(45);
    const at45 = LIFE_V3_ERA_CLUES.find(era => era.age === 45)!;
    const otherClues = [...Object.values(LIFE_V3_CLUES).flat(), ...LIFE_V3_ERA_CLUES.filter(era => era.age !== 45).flatMap(era => Object.values(era.lines).flat())]
      .filter(line => !Object.values(at45.lines).flat().includes(line));
    const has = (text: string) => [...raw].some(body => body === text);
    expect(Object.values(at45.lines).flat().some(has)).toBe(true);
    expect(otherClues.filter(has)).toEqual([]);
    const era45 = Object.values(LIFE_V3_ERA_COPY).flatMap(eras => eras.filter(e => e.age === 45).flatMap(e => e.versions.map(v => v.body)));
    const era55 = Object.values(LIFE_V3_ERA_COPY).flatMap(eras => eras.filter(e => e.age !== 45).flatMap(e => e.versions.map(v => v.body)))
      .filter(body => !era45.includes(body));
    expect(era45.filter(has).length).toBeGreaterThan(era45.length / 2);
    expect(era55.filter(has)).toEqual([]);
  });
});
