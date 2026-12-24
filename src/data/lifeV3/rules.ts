// life-v3 시장의 소문 규칙. 기존 사건의 이름표와 단계는 그대로 두고, 소문에서 갈라지는 새 결말을 덧붙인다.
// 수치만 바꾸면 v3 시세가 바뀐다. 이미 시작한 v3 판이 있으면 새 버전(life-v4)을 만든다.
// 후보 A~F의 측정값과 고른 이유는 handoff/features/market-v3.md에 있다.
// 글은 copy.ts에 있다. 글만 고치면 시세와 기사 순서는 그대로다.
import { EVENTS, PUMP_EVENT, type EventStage, type EventTemplate } from '../events.ts';
import { Rng } from '../../engine/rng.ts';
import { LIFE_V3_CLUES, LIFE_V3_COPY, LIFE_V3_ERAS, type StageCopy } from './copy.ts';

export interface LifeV3Rules {
  /** 기업 호재 소문에서 새 결말로 가는 몫. 나머지는 원래 결말의 비율을 따른다 */
  share: { cut: number; doubt: number; snap: number; big: number };
  /** 바로 들통나는 헛소문: 소문 뒤 몇 분, 충격 */
  cut: { delay: [number, number]; shock: number };
  /** 바로 나오는 의심과 며칠 뒤 반전 */
  doubt: { delay: [number, number]; shock: number; late: number; lateAfter: [number, number]; lateImpact: number; lateShock: number };
  /** 같은 날 공시 */
  snap: { delay: [number, number]; impact: number; shock: number };
  /** 소문보다 큰 발표 뒤 며칠 이어지는 상승 */
  big: { after: [number, number]; impact: number; shock: number; hype: [number, number]; runShock: number; topShock: number };
  /** 큰 발표 다음 거래일에 "재료가 다 나왔다"며 내리는 몫. 없으면 늘 이어 오른다 */
  fade?: { p: number; impact: number; shock: number };
  /** 이어 오르던 다음 날(또는 그다음 날) 하루 만에 꺾이는 몫 */
  break?: { p: number; impact: number; shock: number };
  /** 악재 소문: 사건 하나의 뽑힘 무게와 결말 몫 */
  bad: { weight: number; cut: number; clear: number; cutDelay: [number, number]; cutShock: number; clearShock: number };
  /** 단서 글: 소문 기사 중 단서가 든 몫, 단서가 실제 결말 쪽일 확률 */
  clues: { show: number; rate: number };
}

export const LIFE_V3_CANDIDATES: Record<string, LifeV3Rules> = {
  // A. 반전을 조금만 더한다.
  mild: {
    share: { cut: 0.18, doubt: 0.1, snap: 0.05, big: 0.07 },
    cut: { delay: [40, 300], shock: -2 },
    doubt: { delay: [40, 240], shock: -1.4, late: 0.65, lateAfter: [1, 4], lateImpact: 1, lateShock: 0.8 },
    snap: { delay: [40, 240], impact: 1, shock: 0.8 },
    big: { after: [1, 3], impact: 1.5, shock: 1.2, hype: [2, 3], runShock: 0.4, topShock: -0.8 },
    bad: { weight: 0.3, cut: 0.4, clear: 0.25, cutDelay: [40, 300], cutShock: -2, clearShock: -1.2 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // B. 오후 폭로를 자주 낸다.
  exposed: {
    share: { cut: 0.32, doubt: 0.12, snap: 0.05, big: 0.08 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.65, lateAfter: [1, 4], lateImpact: 1, lateShock: 0.8 },
    snap: { delay: [30, 240], impact: 1, shock: 0.8 },
    big: { after: [1, 3], impact: 1.5, shock: 1.2, hype: [2, 3], runShock: 0.4, topShock: -0.8 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.4, clearShock: -1.2 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // C. 폭로와 큰 판을 함께 키운다.
  jackpot: {
    share: { cut: 0.28, doubt: 0.14, snap: 0.06, big: 0.13 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.2, shock: 1 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [3, 4.5], runShock: 0.6, topShock: -1 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // D. 같은 날 공시로 크게 뛰는 소문을 늘리고 폭로는 조금 줄인다.
  surge: {
    share: { cut: 0.24, doubt: 0.12, snap: 0.14, big: 0.12 },
    cut: { delay: [30, 300], shock: -2.2 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.5, shock: 1.8 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [3, 4.5], runShock: 0.6, topShock: -1 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // E. D보다 폭로와 같은 날 공시를 함께 늘린다. 그날 끝나는 소문이 더 많다.
  swing: {
    share: { cut: 0.28, doubt: 0.12, snap: 0.17, big: 0.12 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.5, shock: 2.2 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [3, 4.5], runShock: 0.6, topShock: -1 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // F. 해마다 둘 중 하나. 소문이 잘 맞는 해(D보다 같은 날 공시가 많다)와 헛소문이 들통나는 해(B보다 폭로가 많다).
  hot: {
    share: { cut: 0.2, doubt: 0.1, snap: 0.2, big: 0.14 },
    cut: { delay: [30, 300], shock: -2.2 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.5, shock: 2.2 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [1.5, 11], runShock: 0.6, topShock: -1 },
    fade: { p: 0.32, impact: -1, shock: -2.4 },
    break: { p: 0.55, impact: -1, shock: -3.5 },
    bad: { weight: 0.3, cut: 0.45, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  cold: {
    share: { cut: 0.38, doubt: 0.12, snap: 0.05, big: 0.08 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.65, lateAfter: [1, 4], lateImpact: 1, lateShock: 0.8 },
    snap: { delay: [30, 240], impact: 1, shock: 0.8 },
    big: { after: [1, 3], impact: 1.5, shock: 1.2, hype: [1.5, 6.5], runShock: 0.4, topShock: -0.8 },
    fade: { p: 0.25, impact: -0.75, shock: -2 },
    break: { p: 0.5, impact: -0.75, shock: -3 },
    bad: { weight: 0.5, cut: 0.35, clear: 0.25, cutDelay: [30, 300], cutShock: -2.4, clearShock: -1.2 },
    clues: { show: 0.45, rate: 0.6 },
  },
};

/**
 * v3 시장은 장(한 해)마다 소문 규칙 하나를 시드로 고른다. 소문 매매가 통하는 해와 당하는 해가 섞여서,
 * 같은 매매를 해도 해마다 결과가 크게 갈린다. 기사 하나하나의 폭은 기존 상한(shockCap)을 그대로 쓴다.
 */
export interface LifeV3Year { id: string; rules: LifeV3Rules; weight: number }
export const LIFE_V3_YEARS: readonly LifeV3Year[] = [
  { id: 'hot', rules: LIFE_V3_CANDIDATES.hot!, weight: 0.45 },
  { id: 'cold', rules: LIFE_V3_CANDIDATES.cold!, weight: 0.55 },
];

const SKIP = new Set(['delisting', PUMP_EVENT.id]);

/** 새 결말을 붙일 기업 호재 소문 */
export function rewritesRumor(tpl: EventTemplate): boolean {
  const start = tpl.stages[tpl.start];
  return tpl.layer === 'company' && tpl.group !== 'saga' && !SKIP.has(tpl.id) && (tpl.impact.target ?? 0) > 0 &&
    start?.tag === '소문' && !!start.hype && !!start.next?.length;
}

function outcomeSign(stage: EventStage): number {
  return Math.sign(stage.impact ?? stage.shock ?? 0);
}

function copyOf(key: string, fallback: StageCopy[] = []): Pick<EventStage, 'title' | 'body' | 'versions' | 'eras'> {
  const stage = key.split(':')[1]!;
  const all = [...(LIFE_V3_COPY[key] ?? []), ...fallback, ...(LIFE_V3_COPY['*:' + stage] ?? [])];
  const [first, ...versions] = all;
  if (!first) throw new Error('life-v3 글이 없다: ' + key);
  const eras = (LIFE_V3_ERAS[key] ?? LIFE_V3_ERAS['*:' + stage])?.map(era => ({ since: AGE_SINCE[era.age], versions: era.versions }));
  return { title: first.title, body: first.body, ...(versions.length && { versions }), ...(eras?.length && { eras }) };
}

/** 나이별 글이 시작하는 날. 각 장은 그해 1월에 시작한다 */
export const AGE_SINCE = { 35: '2032-01-01', 45: '2042-01-01', 55: '2052-01-01', 67: '2064-01-01' } as const;

function textsOf(stage: EventStage): StageCopy[] {
  return [{ title: stage.title, body: stage.body }, ...(stage.versions ?? [])];
}

function rewrite(tpl: EventTemplate, r: LifeV3Rules): EventTemplate {
  const start = tpl.stages[tpl.start]!;
  const origin = start.next!;
  const good = origin.filter(n => outcomeSign(tpl.stages[n.to]!) > 0);
  const bad = origin.filter(n => outcomeSign(tpl.stages[n.to]!) <= 0);
  const denial = bad.map(n => tpl.stages[n.to]!).find(stage => stage.tag === '해명');
  const confirm = good.map(n => tpl.stages[n.to]!).find(stage => stage.tag === '공식 발표');
  const { cut, doubt, snap, big } = r.share;
  const rest = 1 - cut - doubt - snap - big;
  const key = (stage: string) => tpl.id + ':' + stage;
  const stages: Record<string, EventStage> = {
    ...tpl.stages,
    [tpl.start]: {
      ...start,
      next: [...origin.map(n => ({ to: n.to, p: n.p * rest })),
        { to: 'v3-cut', p: cut }, { to: 'v3-doubt', p: doubt }, { to: 'v3-snap', p: snap }, { to: 'v3-big', p: big }],
      // 장 첫날 예약한 소문은 같은 날 끝나는 갈래(v3-cut, v3-snap)를 빼고 나머지를 같은 비율로 키운다
      fixedNext: [...origin.map(n => ({ to: n.to, p: n.p * rest / (1 - cut - snap) })),
        { to: 'v3-doubt', p: doubt / (1 - cut - snap) }, { to: 'v3-big', p: big / (1 - cut - snap) }],
      clues: { ...r.clues, sets: [
        { to: ['v3-cut', ...bad.map(n => n.to)], lines: LIFE_V3_CLUES.cut },
        { to: ['v3-snap', 'v3-big', ...good.map(n => n.to)], lines: LIFE_V3_CLUES.good },
        { to: ['v3-doubt'], lines: LIFE_V3_CLUES.doubt },
      ] },
    },
    'v3-cut': {
      tag: '해명', ...copyOf(key('v3-cut'), denial && textsOf(denial)),
      after: [0, 0], sameDay: r.cut.delay, unwind: true, shock: r.cut.shock,
    },
    'v3-doubt': {
      tag: '후속 보도', ...copyOf(key('v3-doubt')),
      after: [0, 0], sameDay: r.doubt.delay, unwind: true, shock: r.doubt.shock,
      next: [{ to: 'v3-late', p: r.doubt.late }, ...bad.map(n => ({ to: n.to, p: (1 - r.doubt.late) / bad.length }))],
    },
    'v3-late': {
      tag: '공식 발표', ...copyOf(key('v3-late'), confirm && textsOf(confirm)),
      after: r.doubt.lateAfter, impact: r.doubt.lateImpact, shock: r.doubt.lateShock,
    },
    'v3-snap': {
      tag: '공식 발표', ...copyOf(key('v3-snap'), confirm && textsOf(confirm)),
      after: [0, 0], sameDay: r.snap.delay, unwind: true, impact: r.snap.impact, shock: r.snap.shock,
    },
    'v3-big': {
      tag: '공식 발표', ...copyOf(key('v3-big')),
      after: r.big.after, unwind: true, impact: r.big.impact, shock: r.big.shock,
      next: r.fade ? [{ to: 'v3-run', p: 1 - r.fade.p }, { to: 'v3-fade', p: r.fade.p }] : [{ to: 'v3-run', p: 1 }],
    },
    // 이어질지 꺾일지는 다음 기사가 나와야 안다. 꺾이는 기사는 이어지는 기사와 같은 날짜 폭에 나온다
    ...r.fade && { 'v3-fade': {
      tag: '후속 보도', ...copyOf(key('v3-fade')),
      after: [1, 1], unwind: true, impact: r.fade.impact, shock: r.fade.shock,
    } satisfies EventStage },
    'v3-run': {
      tag: '후속 보도', ...copyOf(key('v3-run')),
      after: [1, 1], hype: r.big.hype[0], shock: r.big.runShock,
      next: r.break ? [{ to: 'v3-run2', p: 1 - r.break.p }, { to: 'v3-break', p: r.break.p }] : [{ to: 'v3-run2', p: 1 }],
    },
    ...r.break && { 'v3-break': {
      tag: '후속 보도', ...copyOf(key('v3-break')),
      after: [1, 2], unwind: true, impact: r.break.impact, shock: r.break.shock,
    } satisfies EventStage },
    'v3-run2': {
      tag: '후속 보도', ...copyOf(key('v3-run2')),
      after: [1, 2], hype: r.big.hype[1], shock: r.big.runShock, next: [{ to: 'v3-top', p: 1 }],
    },
    'v3-top': {
      tag: '후속 보도', ...copyOf(key('v3-top')),
      after: [1, 3], unwind: true, shock: r.big.topShock,
    },
  };
  // 이미 있는 사건이 v3 단계를 갖고 있으면 덮어쓰지 않는다.
  for (const stage of Object.keys(tpl.stages)) if (stage.startsWith('v3-')) throw new Error('v3 단계 이름이 겹친다: ' + key(stage));
  return { ...tpl, stages };
}

const BAD_RUMORS: { id: string; name: string; pick: EventTemplate['pick']; target: number }[] = [
  { id: 'recall-rumor', name: '리콜설', pick: { characters: ['bluechip', 'cyclical', 'growth'] }, target: -0.1 },
  { id: 'loan-call-rumor', name: '자금난설', pick: { characters: ['growth', 'theme', 'penny', 'dream'] }, target: -0.12 },
  { id: 'ceo-exit-rumor', name: '대표 사임설', pick: { characters: ['bluechip', 'growth', 'theme', 'cyclical', 'dream'] }, target: -0.1 },
];

function badRumor({ id, name, pick, target }: typeof BAD_RUMORS[number], r: LifeV3Rules): EventTemplate {
  const b = r.bad;
  const key = (stage: string) => id + ':' + stage;
  return {
    id, name, layer: 'company', weight: b.weight, cooldown: 150, pick, impact: { target }, days: 3, start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', ...copyOf(key('rumor')), hype: 0.8, shock: 0.4,
        next: [{ to: 'v3-bad-cut', p: b.cut }, { to: 'v3-bad-clear', p: b.clear }, { to: 'v3-bad-true', p: 1 - b.cut - b.clear }],
        clues: { ...r.clues, sets: [
          { to: ['v3-bad-cut', 'v3-bad-clear'], lines: LIFE_V3_CLUES.badCut },
          { to: ['v3-bad-true'], lines: LIFE_V3_CLUES.badTrue },
        ] },
      },
      'v3-bad-cut': { tag: '해명', ...copyOf(key('v3-bad-cut')), after: [0, 0], sameDay: b.cutDelay, unwind: true, shock: b.cutShock },
      'v3-bad-clear': { tag: '해명', ...copyOf(key('v3-bad-clear')), after: [1, 3], unwind: true, shock: b.clearShock },
      'v3-bad-true': { tag: '공식 발표', ...copyOf(key('v3-bad-true')), after: [1, 3], unwind: true, impact: 1, shock: 1 },
    },
  };
}

/** 규칙 하나로 만든 v3 사건 목록 */
export function buildLifeV3Events(r: LifeV3Rules): EventTemplate[] {
  return [...EVENTS.map(tpl => rewritesRumor(tpl) ? rewrite(tpl, r) : tpl), ...BAD_RUMORS.map(b => badRumor(b, r))];
}

/** 해마다 쓸 사건 목록. LIFE_V3_YEARS와 순서가 같다 */
export const LIFE_V3_EVENT_SETS: readonly EventTemplate[][] = LIFE_V3_YEARS.map(year => buildLifeV3Events(year.rules));
/** 모든 해의 v3 사건. 같은 id가 해마다 하나씩 있다. 이름표로 찾는 표(이야기 끝 판정 등)에 쓴다 */
export const LIFE_V3_EVENTS: readonly EventTemplate[] = LIFE_V3_EVENT_SETS.flat();

/** 장 시드(life-v3:...:n)로 그해의 소문 규칙을 고른다 */
export function lifeV3YearOf(seed: string): LifeV3Year {
  let roll = Rng.of(seed, 'life-v3-year').next() * LIFE_V3_YEARS.reduce((a, y) => a + y.weight, 0);
  for (const year of LIFE_V3_YEARS) if ((roll -= year.weight) < 0) return year;
  return LIFE_V3_YEARS[LIFE_V3_YEARS.length - 1]!;
}

/** 장 시드에 맞는 v3 사건 목록 */
export function lifeV3EventsFor(seed: string): readonly EventTemplate[] {
  return LIFE_V3_EVENT_SETS[LIFE_V3_YEARS.indexOf(lifeV3YearOf(seed))]!;
}

/**
 * v3에만 있는 사건. 화면의 호재·악재 판정과 이야기 끝 판정이 이 목록도 본다.
 * 수익 인증방(proofRoom.ts)은 사건 틀 없이 기사마다 방향을 적어 내보낸다.
 */
export const LIFE_V3_ONLY_EVENTS = LIFE_V3_EVENT_SETS[0]!.filter(tpl => !EVENTS.some(e => e.id === tpl.id));

const TEXT_KEYS = new Set(['title', 'body', 'versions', 'clues', 'eras', 'name']);
/** 시세에 닿는 구조만 남긴 모양. 시장 버전을 이 값으로 정해서 글만 고친 v3 판이 그대로 이어지게 한다 */
export function lifeV3Structure(templates: readonly EventTemplate[]): unknown {
  return JSON.parse(JSON.stringify(templates, (k, v) => TEXT_KEYS.has(k) ? undefined : v));
}
