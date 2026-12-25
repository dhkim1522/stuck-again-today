import { describe, expect, it } from 'vitest';
import { EVENTS } from '../events.ts';
import { PEOPLE } from '../people.ts';
import { STOCKS } from '../stocks.ts';
import { LIFE_V3_CLUES, LIFE_V3_COPY, type StageCopy } from './copy.ts';
import { LIFE_V3_ERA_CLUES, LIFE_V3_ERA_COPY, LIFE_V3_MORE_COPY, type ClueSet } from './eras.ts';
import { LIFE_V3_EVENT_SETS, LIFE_V3_EVENTS } from './rules.ts';

// 아직 rules.ts에 없는 단계. 규칙이 합쳐지면 이 목록을 비운다(handoff/features/v2-1-era-news.md).
const PLANNED_STAGES: string[] = [];
const AGES = [35, 45, 55, 67];
const CLUE_SETS: ClueSet[] = ['good', 'cut', 'doubt', 'badCut', 'badTrue'];
// 번호가 같은 글끼리 한 이야기로 이어지는 사건. 글은 이야기마다 한 번 고른 번호를 모든 단계에 쓴다(engine/events.ts의 stageText).
const PAIRED = ['embezzle', 'factory-fire', 'idol-dating'];
// 기사는 07시부터 자정 넘어서까지 어느 때나 나오고, 앞 단계와의 날수도 정해져 있지 않다.
const CLOCK_WORDS = /아침|점심|저녁|새벽|밤에|밤새|한밤|오전|오후|장중|장 마감|장 시작|장 끝|출근길|퇴근길|그제|어제|오늘|내일|이틀째|사흘째|나흘째|돌자마자|며칠 전|잊을 때쯤/;
// 회장님이 새벽에 올린 글이 사건의 내용이다(기사가 나온 시각이 아니다). 사과 단계의 기존 글이 그 새벽을 받는다.
const CLOCK_WORD_OK: Record<string, RegExp> = { 'ceo-gaffe:announce': /새벽/g };

const byId = new Map(LIFE_V3_EVENT_SETS[0]!.map(tpl => [tpl.id, tpl]));
const eraEntries = Object.entries(LIFE_V3_ERA_COPY).flatMap(([key, eras]) => eras.flatMap(era => era.versions.map(v => ({ key, where: `${key}@${era.age}`, v }))));
const moreEntries = Object.entries(LIFE_V3_MORE_COPY).flatMap(([key, list]) => list.map(v => ({ key, where: `${key}@more`, v })));
const baseEntries = Object.entries(LIFE_V3_COPY).flatMap(([key, list]) => list.map(v => ({ key, where: `${key}@copy`, v })));
const added = [...eraEntries, ...moreEntries];
const eraClues = LIFE_V3_ERA_CLUES.flatMap(era => CLUE_SETS.flatMap(set => era.lines[set].map(line => ({ where: `clue ${set}@${era.age}`, line }))));
const baseClues = CLUE_SETS.flatMap(set => LIFE_V3_CLUES[set].map(line => ({ where: `clue ${set}@copy`, line })));

describe('life-v3 나이별 글', () => {
  // lifeV3.test.ts, content.test.ts의 새 사건 창 기준과 같다.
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

  it('제목과 본문이 새 사건 창의 두 줄 안에 든다', () => {
    for (const { where, v } of added) {
      expect(v.title.length && v.body.length, where).toBeTruthy();
      expect(lineWidth(v.title.replace('{stock}', '종목이름')), `${where} ${v.title}`).toBeLessThanOrEqual(28.5);
      expect(lineCount(fill(v.title.replace(/^\{stock\}(, | )/, '')), 14), `${where} 제목: ${v.title}`).toBeLessThanOrEqual(2);
      expect(lineCount(fill(v.body), 17.5), `${where} 본문: ${v.body}`).toBeLessThanOrEqual(2);
    }
    for (const { where, line } of eraClues) {
      expect(line.length, where).toBeGreaterThan(0);
      expect(lineCount(line, 17.5), `${where}: ${line}`).toBeLessThanOrEqual(2);
    }
  });

  it('번호 짝 사건은 모든 단계를 네 나이에 같은 벌 수로 채운다', () => {
    for (const id of PAIRED) {
      const stages = Object.keys(byId.get(id)?.stages ?? {});
      expect(stages.length, id).toBeGreaterThan(1);
      // 기본 글도 단계끼리 수가 같아야 29세 장의 번호가 이어진다.
      expect(new Set(stages.map(stage => 1 + (byId.get(id)!.stages[stage]!.versions?.length ?? 0))).size, `${id} 기본 글`).toBe(1);
      for (const stage of stages) {
        const eras = LIFE_V3_ERA_COPY[`${id}:${stage}`];
        expect(eras?.map(era => era.age), `${id}:${stage}`).toEqual(AGES);
        // 기본 글에 덧붙일 때는 모든 단계에 같은 수를 더한다. 한 단계만 더하면 그 단계만 번호가 밀린다.
        expect(LIFE_V3_MORE_COPY[`${id}:${stage}`]?.length ?? 0, `${id}:${stage} 덧붙이는 글`).toBe(LIFE_V3_MORE_COPY[`${id}:${stages[0]}`]?.length ?? 0);
      }
      for (const age of AGES) {
        const counts = stages.map(stage => LIFE_V3_ERA_COPY[`${id}:${stage}`]?.find(era => era.age === age)?.versions.length);
        expect(new Set(counts).size, `${id}@${age} ${counts.join('·')}`).toBe(1);
      }
    }
  });

  it('열쇠가 실제 사건과 단계를 가리킨다', () => {
    for (const key of [...Object.keys(LIFE_V3_ERA_COPY), ...Object.keys(LIFE_V3_MORE_COPY)]) {
      const [id, stage, ...rest] = key.split(':') as [string, string];
      expect(rest, key).toEqual([]);
      if (id === '*') expect(PLANNED_STAGES.includes(stage) || LIFE_V3_EVENTS.some(tpl => tpl.stages[stage]), key).toBe(true);
      else expect(byId.get(id)?.stages[stage], key).toBeTruthy();
    }
    // 예정된 단계가 규칙에 들어오면 위 목록에서 지운다.
    for (const stage of PLANNED_STAGES) expect(LIFE_V3_EVENTS.some(tpl => tpl.stages[stage]), `${stage}: 규칙이 생겼으니 PLANNED_STAGES에서 지운다`).toBe(false);
  });

  it('나이는 35·45·55·67 가운데 하나이고, 한 열쇠 안에서 오름차순으로 한 번씩만 나온다', () => {
    const check = (where: string, ages: number[]) => {
      for (const age of ages) expect(AGES, `${where} ${age}`).toContain(age);
      expect(ages, where).toEqual([...new Set(ages)].sort((a, b) => a - b));
    };
    for (const [key, eras] of Object.entries(LIFE_V3_ERA_COPY)) {
      expect(eras.length, key).toBeGreaterThan(0);
      check(key, eras.map(era => era.age));
      for (const era of eras) expect(era.versions.length, `${key}@${era.age}`).toBeGreaterThan(0);
    }
    check('단서', LIFE_V3_ERA_CLUES.map(era => era.age));
    for (const era of LIFE_V3_ERA_CLUES) for (const set of CLUE_SETS) expect(era.lines[set]?.length, `단서 ${set}@${era.age}`).toBeGreaterThan(0);
    for (const list of Object.values(LIFE_V3_MORE_COPY)) expect(list.length).toBeGreaterThan(0);
  });

  it('실적 소문·호실적·부진은 같은 나이를 함께 채운다', () => {
    const ages = (key: string) => (LIFE_V3_ERA_COPY[key] ?? []).map(era => era.age);
    expect(ages('earnings:beat')).toEqual(ages('earnings:rumor'));
    expect(ages('earnings:miss')).toEqual(ages('earnings:rumor'));
  });

  it('같은 본문이 두 번 나오지 않는다 (기존 글과도)', () => {
    const seen = new Map<string, string>();
    const put = (text: string, where: string, fresh: boolean) => {
      if (fresh) expect(seen.get(text), `${where}: ${text}`).toBeUndefined();
      seen.set(text, where);
    };
    for (const tpl of EVENTS) for (const [k, stage] of Object.entries(tpl.stages)) for (const v of [stage, ...(stage.versions ?? [])]) put(v.body, `${tpl.id}:${k}`, false);
    for (const { where, v } of baseEntries) put(v.body, where, false);
    for (const { where, line } of baseClues) put(line, where, false);
    for (const { where, v } of added) put(v.body, where, true);
    for (const { where, line } of eraClues) put(line, where, true);
  });

  it('한 열쇠 안에서 제목이 겹치지 않는다 (기본 글과 덧붙이는 글, 모든 나이)', () => {
    const titles = new Map<string, Map<string, string>>();
    const all: { key: string; where: string; v: StageCopy }[] = [...baseEntries, ...added];
    for (const { key, where, v } of all) {
      const seen = titles.get(key) ?? new Map<string, string>();
      titles.set(key, seen);
      expect(seen.get(v.title), `${where}: ${v.title}`).toBeUndefined();
      seen.set(v.title, where);
    }
  });

  it('숨은 이름 자리를 쓰지 않는다', () => {
    for (const { where, v } of added) expect(v.title + v.body, where).not.toContain('{person}');
    for (const { where, line } of eraClues) expect(line, where).not.toMatch(/\{(stock|person)\}/);
  });

  it('시각이나 날수가 드러나는 말을 쓰지 않는다 (새로 쓴 글과 copy.ts의 v3 글)', () => {
    for (const { key, where, v } of [...baseEntries, ...added]) {
      const ok = CLOCK_WORD_OK[key];
      const text = ok ? `${v.title} ${v.body}`.replace(ok, '') : `${v.title} ${v.body}`;
      expect(text, where).not.toMatch(CLOCK_WORDS);
    }
    for (const { where, line } of [...baseClues, ...eraClues]) expect(line, where).not.toMatch(CLOCK_WORDS);
  });
});
