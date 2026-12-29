// 이벤트 엔진: 매일 아침 그날 일어날 이야기를 정하고, 주가 충격과 뉴스를 만든다.
//
// - 이야기는 단계(소문 → 공식 발표 → 전개 → 종결)를 따라 며칠에 걸쳐 진행되고, 단계마다 확률로 갈린다.
// - 모든 무작위는 (시드, 날짜, 이야기 id, 단계 순번)으로 정해진다. 같은 시드면 모두에게 같은 사건.
// - 주말·공휴일에도 이야기는 생긴다. 그 뉴스는 쉬는 날짜로 기록되고, 주가에는 다음 개장 때 반영된다.
// - 장 마감(20:00) 뒤에 나온 뉴스도 다음 날 개장 때 반영된다.

import { CHAPTER_VOLATILITY } from '../data/chapterVolatility.ts';
import { CHARACTERS } from '../data/characters.ts';
import { PEOPLE } from '../data/people.ts';
import { EVENTS, EVENT_RATES, EVENT_STRENGTH, PUMP_EVENT, type EventImpact, type EventLayer, type EventStage, type EventTemplate, type StageTag } from '../data/events.ts';
import { SECTORS, type SectorId } from '../data/sectors.ts';
import type { StockDef } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { BAR_DURATION_MINUTES, type ScheduledImpulse } from './market.ts';
import { Rng } from './rng.ts';
import type { EventSource, PlanContext } from './world.ts';

export interface NewsItem {
  /** 이야기 id + 단계 */
  id: string;
  story: string;
  template: string;
  layer: EventLayer;
  stage: string;
  tag: StageTag;
  title: string;
  body: string;
  /** 뉴스가 나온 날짜 (쉬는 날일 수 있음) */
  date: string;
  /** 그날 0시부터 센 분 */
  minute: number;
  /** 자동 속보가 이 장중 발표를 위해 한 자리를 남겨 둔다. */
  headline?: true;
  /** 개별 기업 이야기의 대상 종목 */
  stock?: string;
  /** 영향표에 있는 업종 (크게 움직이는 순) */
  sectors: SectorId[];
  /** 이 단계가 영향표 방향으로 움직이나(+1), 반대로 움직이나(-1), 기대감만 걷어 내나(0) */
  direction: number;
  /** 단계별 영향표나 명시 종목을 쓰는 기사의 실제 호재·악재 방향과 직접 영향 종목별 방향 */
  impact?: {
    direction: number;
    stocks: Record<string, number>;
    /** 종목별 직접 효과와 별도로 업종이나 시장 전체에 영향이 있는 경우 */
    sectors: SectorId[];
    market: boolean;
  };
}

export interface ScheduledEventStart {
  /** 시장 달력의 거래일. 휴장일의 예약은 실행되지 않는다. */
  date: string;
  /** 그날 0시부터 센 충격 반영 시각. 기사는 시장의 기존 공개 시각 규칙을 따른다. */
  minute: number;
  template: string;
  /** 기업 이야기의 대상 종목. 영향표의 명시 종목과 별도로 주인공을 고정할 때 사용한다. */
  stock?: string;
}

export interface ActiveStory {
  id: string;
  template: string;
  stock?: string;
  stage: string;
  /** 지금까지 지난 단계 수 (난수 이름표용) */
  step: number;
  /** 이야기가 시작된 날짜 */
  startedOn: string;
  /** 지금까지 나온 마지막 단계의 딱지 (아직 없으면 비어 있음) */
  lastTag?: StageTag;
  dueDay: number;
  dueMinute: number;
  /** 영향 대상이 바뀌는 뒤 단계에서도 같은 이야기의 기대감을 걷어 낼 수 있게 남긴다. */
  anticipatedStocks?: string[];
}

export interface EventState {
  active: ActiveStory[];
  /** 장 마감 뒤에 나온 뉴스의 충격. 다음 날 개장 직전에 반영 */
  carry: Omit<ScheduledImpulse, 'minute'>[];
  /** '종목|이벤트 묶음' → 이 거래일부터 다시 일어날 수 있음 */
  cooldown: Record<string, number>;
  /** 세력 소식을 붙인 종목 → 그 이야기 id (던지는 날 같은 이야기로 이어 붙인다) */
  pumps?: Record<string, string>;
  /** life-v3 기사 글 기억(src/engine/lifeV3News.ts). 다른 판에는 없다 */
  v3News?: LifeV3NewsMemory;
}

export interface LifeV3NewsMemory {
  /** 글 조각의 짧은 열쇠 → 마지막으로 쓴 거래일 */
  used: Record<string, number>;
  /** 이야기 → [종목, 첫 기사 때 가격, 마지막 기사 거래일, 글 수와 고른 번호를 번갈아 적은 것] */
  stories: Record<string, [string, number, number, ...number[]]>;
}

const BY_ID = new Map(EVENTS.map((e) => [e.id, e]));
const SECTOR_NAME = new Map(SECTORS.map((s) => [s.id, s.name]));
const PRE_OPEN = TIME.preOpen - 1; // 개장 직전

/** 평균 rate의 포아송 난수 (하루에 몇 건) */
function poisson(rng: Rng, rate: number): number {
  const l = Math.exp(-rate);
  let k = 0;
  let p = 1;
  for (;;) {
    p *= rng.next();
    if (p <= l) return k;
    k++;
  }
}

/** 뉴스가 나오는 시각: 대부분 장중, 일부는 아침 일찍이나 밤 */
function pickMinute(rng: Rng, after = TIME.wakeMinute): number {
  const u = rng.next();
  const v = rng.next();
  let m: number;
  if (u < 0.7) m = TIME.preOpen + v * (TIME.afterClose - TIME.preOpen); // 08:00~20:00
  else if (u < 0.9) m = TIME.afterClose + v * (25 * 60 - TIME.afterClose); // 20:00~01:00
  else m = TIME.wakeMinute + v * (TIME.preOpen - TIME.wakeMinute); // 07:00~08:00
  m = Math.floor(m);
  if (m <= after) m = Math.min(25 * 60, after + 30 + Math.floor(v * 120));
  return m;
}

/** {stock}은 대상 종목 이름, {person}은 숨은 이름(PEOPLE) 중 하나. 한 이야기 안에서는 같은 사람이다 */
export function fill(text: string, stock: StockDef | undefined, person: string): string {
  return text.replaceAll('{stock}', stock?.name ?? '').replaceAll('{person}', person);
}

/** 날짜에 맞는 나이별 판. since가 날짜 이하인 것 가운데 가장 늦은 것 */
function eraAt<T extends { since: string }>(eras: readonly T[] | undefined, date: string | undefined): T | undefined {
  return date ? eras?.filter(e => e.since <= date).sort((a, b) => a.since < b.since ? 1 : -1)[0] : undefined;
}

/** 이 단계가 이 날짜에 고를 수 있는 글. 나이별 판이 있으면 그 판의 글만 쓴다 */
export function stageTexts(stage: EventStage, date?: string): { title: string; body: string }[] {
  const era = eraAt(stage.eras, date);
  return era && era.versions.length ? era.versions : [{ title: stage.title, body: stage.body }, ...(stage.versions ?? [])];
}

/** 이 이야기의 이 단계 글. 이야기마다 번호 하나(60으로 나눠지는 수라 글 2~6벌이 고르게 나온다)를 정해 글 수로 나눈 나머지 */
export function stageText(seed: string, storyId: string, stage: EventStage, date?: string): { title: string; body: string } {
  const all = stageTexts(stage, date);
  if (all.length === 1) return all[0]!;
  return all[Rng.of(seed, 'text', storyId).int(0, 59) % all.length]!;
}

/**
 * life-v3 단서 글. 맞는 쪽 글은 rate만큼만 쓰고, 나머지는 다른 갈래의 글을 써서 정답표가 되지 않게 한다.
 * 묶음에 나이별 글이 있으면 기사 날짜에 맞는 글에서 고른다. 뽑는 횟수는 같아서 묶음과 노출 여부는 날짜와 상관없다
 */
export function clueLine(seed: string, storyId: string, stage: EventStage, nextKey: string | null, date?: string): string | undefined {
  const sets = stage.clues?.sets.filter(set => set.lines.length);
  if (!sets?.length) return;
  const rng = Rng.of(seed, 'clue', storyId);
  if (!rng.chance(stage.clues!.show)) return;
  const right = sets.find(set => nextKey !== null && set.to.includes(nextKey));
  const others = sets.filter(set => set !== right);
  const set = right && (rng.chance(stage.clues!.rate) || !others.length) ? right : others.length ? rng.pick(others) : right!;
  return rng.pick(clueLines(set, date));
}

/** 단서 묶음이 이 날짜에 쓰는 글 */
export function clueLines(set: { lines: string[]; eras?: { since: string; lines: string[] }[] }, date?: string): string[] {
  const era = eraAt(set.eras, date);
  return era && era.lines.length ? era.lines : set.lines;
}

/** 다음 단계 후보 중 이날 열려 있는 것. 아직 안 열린 후보(since)의 확률은 나머지가 비율대로 나눠 가진다 */
function openNext(stage: EventStage, date: string): { to: string; p: number }[] {
  const all = stage.next ?? [];
  const open = all.filter((n) => !n.since || n.since <= date);
  if (open.length === all.length) return all;
  const total = all.reduce((a, n) => a + n.p, 0);
  const rest = open.reduce((a, n) => a + n.p, 0);
  return rest > 0 ? open.map((n) => ({ to: n.to, p: (n.p * total) / rest })) : [];
}

/** 분봉의 종가가 주문에 쓰이기 시작하는 시각에 해당 장중 기사를 연다. */
function publicationMinute(minute: number, date: string, tradingDate: string, impulses: ScheduledImpulse[]) {
  return date === tradingDate && impulses.length && minute >= TIME.preOpen && minute < TIME.afterClose
    ? minute + BAR_DURATION_MINUTES : minute;
}

function isCalendarDate(date: string): boolean {
  const midnight = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(midnight.getTime()) && midnight.toISOString().slice(0, 10) === date;
}

function isTradingMinute(minute: number): boolean {
  return Number.isInteger(minute) && minute >= TIME.preOpen && minute < TIME.afterClose;
}

export function createEventSource(
  templates: EventTemplate[] = EVENTS,
  timing: 'scheduled' | 'barClose' = 'scheduled',
  balanced = false,
  schedule: readonly ScheduledEventStart[] = [],
  sectorOutlook?: (day: number, sector: SectorId) => number,
  reservedForDelisting?: (day: number, stock: string) => boolean,
): EventSource<EventState, NewsItem> {
  const byId = templates === EVENTS ? BY_ID : new Map(templates.map((e) => [e.id, e]));
  const groupOf = (id: string) => byId.get(id)?.group ?? id;
  const changingImpact = new Set<string>();
  let hasClosedStages = false;
  for (const tpl of templates) {
    for (const [key, stage] of Object.entries(tpl.stages)) {
      if (stage.impactOverride) changingImpact.add(tpl.id);
      if (stage.closedDay) {
        const { date, minute } = stage.closedDay;
        if (key === tpl.start || stage.after || stage.tradingMinute !== undefined || !isCalendarDate(date) ||
            !Number.isInteger(minute) || minute < 0 || minute >= 24 * 60) {
          throw new RangeError(`Invalid closed day for event stage: ${tpl.id}.${key}`);
        }
        hasClosedStages = true;
      }
      if (stage.tradingMinute !== undefined &&
          (key === tpl.start || (stage.after?.[0] ?? 1) < 1 || !isTradingMinute(stage.tradingMinute))) {
        throw new RangeError(`Invalid trading minute for event stage: ${tpl.id}.${key}`);
      }
      if (stage.sameDay && (stage.after?.[0] !== 0 || stage.after[1] !== 0 || stage.sameDay[0] < 1 || stage.sameDay[1] < stage.sameDay[0])) {
        throw new RangeError(`Invalid same-day delay for event stage: ${tpl.id}.${key}`);
      }
    }
  }
  const scheduledTemplates = new Set<string>();
  const scheduledDates = new Map<string, Map<string, ScheduledEventStart>>();
  for (const start of schedule) {
    const tpl = byId.get(start.template);
    if (!tpl || tpl.id === PUMP_EVENT.id || (tpl.since && start.date < tpl.since)) {
      throw new RangeError(`Invalid scheduled event: ${start.template} on ${start.date}`);
    }
    if (!isTradingMinute(start.minute)) {
      throw new RangeError(`Invalid scheduled event minute: ${start.minute}`);
    }
    if (!isCalendarDate(start.date)) {
      throw new RangeError(`Invalid scheduled event date: ${start.date}`);
    }
    const starts = scheduledDates.get(start.date) ?? new Map<string, ScheduledEventStart>();
    if (starts.has(tpl.id)) throw new RangeError(`Duplicate scheduled event: ${tpl.id} on ${start.date}`);
    starts.set(tpl.id, { ...start });
    scheduledDates.set(start.date, starts);
    scheduledTemplates.add(tpl.id);
  }

  // 신규 시장 첫 출근의 기사 대상은 발표 전까지 다른 기업 이야기와 겹치지 않는다.
  const reserved = sectorOutlook ? schedule.filter(s => s.stock) : [];
  const closedDayOf = (story: ActiveStory) => byId.get(story.template)?.stages[story.stage]?.closedDay;

  return {
    initial: () => ({ active: [], carry: [], cooldown: {} }),

    planDay(state, ctx) {
      const impulses: ScheduledImpulse[] = state.carry.map((i) => ({ ...i, minute: PRE_OPEN }) as ScheduledImpulse);
      state.carry = [];
      const news: NewsItem[] = [];
      const stockById = new Map(ctx.stocks.map((s) => [s.id, s]));
      // 등장일이 지난 이벤트만 (나중에 더한 이벤트가 지난 날짜를 바꾸지 않게)
      const byLayer: Record<EventLayer, EventTemplate[]> = { macro: [], industry: [], company: [] };
      // weight 0(세력 소식처럼 엔진이 직접 붙이는 것)은 뽑지 않는다. 뽑을 확률이 0이라 빼도 다른 뽑기는 그대로다
      // 첫 출근에 한 번 예약한 일반 기업 사건은 이후에도 다른 기업에서 발생한다.
      for (const t of templates) {
        const available = !scheduledTemplates.has(t.id) || (sectorOutlook && t.layer === 'company');
        if (available && t.weight > 0 && (!t.since || t.since <= ctx.date)) byLayer[t.layer].push(t);
      }
      for (const [k, until] of Object.entries(state.cooldown)) if (until <= ctx.day) delete state.cooldown[k];

      /** 한 단계를 터뜨린다. effectMinute: 주가에 반영될 시각 */
      const fire = (story: ActiveStory, date: string, newsMinute: number, effectMinute: number) => {
        const tpl = byId.get(story.template)!;
        const stage = tpl.stages[story.stage]!;
        const target = story.stock ? stockById.get(story.stock) : undefined;
        const impact = stage.impactOverride ?? tpl.impact;
        const changing = changingImpact.has(tpl.id);
        const detailed = changing || !!impact.stocks;
        const decisive = balanced ? decisiveReaction(tpl, stage, impact, target, ctx.seed, story.id) : undefined;
        // 재료가 확정되는 큰 발표는 정규장에서 발표와 시세를 함께 볼 수 있게 한다.
        const startsOnAnotherDay = story.step === 0 || (stage.after?.[0] ?? 1) > 0;
        const scheduledStart = story.step === 0 && scheduledTemplates.has(tpl.id) &&
          (!sectorOutlook || story.id === `${date}-fixed-${tpl.id}`);
        const fixedMinute = stage.tradingMinute !== undefined || scheduledStart;
        const openingHeadline = sectorOutlook && scheduledStart && tpl.layer === 'company' && story.stage === 'rumor';
        if (!fixedMinute && decisive !== undefined && date === ctx.date && startsOnAnotherDay &&
            (newsMinute < TIME.regularOpen || newsMinute >= TIME.regularClose)) {
          const minutesBeforeLateSession = TIME.regularClose - TIME.regularOpen - 60;
          newsMinute = TIME.regularOpen + 10 + newsMinute % minutesBeforeLateSession;
          effectMinute = newsMinute;
        }
        const out = stageImpulses(tpl, stage, impact, story, ctx.stocks, balanced, decisive);
        if (changing) {
          if (stage.unwind) delete story.anticipatedStocks;
          else if (stage.hype) {
            const anticipated = new Set(story.anticipatedStocks);
            for (const impulse of out) if (impulse.kind === 'anticipate') anticipated.add(impulse.stock);
            if (anticipated.size) story.anticipatedStocks = [...anticipated];
          }
        }
        if (effectMinute >= TIME.afterClose) {
          for (const imp of out) {
            const { minute: _m, ...rest } = imp;
            state.carry.push(rest);
          }
        } else {
          for (const imp of out) impulses.push({ ...imp, minute: effectMinute });
        }
        const sectors = Object.entries(impact.sectors ?? {})
          .filter(([, strength]) => !detailed || !!strength)
          .sort((a, b) => Math.abs(b[1]!) - Math.abs(a[1]!))
          .map(([k]) => k as SectorId);
        const dir = stage.impact ?? stage.shock ?? stage.hype ?? 0;
        const affected = detailed ? describeImpact(tpl.layer, impact, story.stock, ctx.stocks, sectors, dir) : undefined;
        const stock = !affected || (target && Object.hasOwn(affected.stocks, target.id)) ? story.stock : undefined;
        if (target && stock && !sectors.includes(target.sector)) sectors.unshift(target.sector);
        if (affected) {
          for (const id of Object.keys(affected.stocks)) {
            const sector = stockById.get(id)!.sector;
            if (!sectors.includes(sector)) sectors.push(sector);
          }
        }
        // 다음 단계 정하기. 단서 문장이 실제 갈래를 알아야 하므로 기사보다 먼저 굴린다 (굴림은 기사와 무관하다)
        const rng = Rng.of(ctx.seed, 'story', story.id, story.step);
        const roll = rng.next();
        let acc = 0;
        let nextKey: string | null = null;
        // 장 첫날 예약한 소문은 그날 바로 결말이 나지 않는다 (life-v3)
        const branches = openNext(scheduledStart && stage.fixedNext ? { ...stage, next: stage.fixedNext } : stage, date);
        const outlook = target && sectorOutlook ? sectorOutlook(ctx.day, target.sector) : 0;
        const odds = outlook && branches.length > 1 ? branches.map(n => {
          const outcome = tpl.stages[n.to]!;
          const direct = directImpact(outcome.impactOverride ?? tpl.impact, target!.id, target!.id);
          return n.p * Math.exp(outlook * Math.sign(direct * (outcome.impact ?? outcome.shock ?? 0)));
        }) : undefined;
        const factor = odds ? branches.reduce((sum, n) => sum + n.p, 0) / odds.reduce((a, b) => a + b, 0) : 1;
        for (const [i, n] of branches.entries()) {
          acc += odds ? odds[i]! * factor : n.p;
          if (roll < acc) {
            nextKey = n.to;
            break;
          }
        }

        const person = Rng.of(ctx.seed, 'person', story.id).pick(PEOPLE);
        const text = stage.eras ? stageText(ctx.seed, story.id, stage, date) : stageText(ctx.seed, story.id, stage);
        const clue = stage.clues && clueLine(ctx.seed, story.id, stage, nextKey, date);
        news.push({
          id: `${story.id}:${story.stage}`,
          story: story.id,
          template: tpl.id,
          layer: tpl.layer,
          stage: story.stage,
          tag: stage.tag,
          title: fill(text.title, target, person),
          body: fill(clue ?? text.body, target, person),
          date,
          minute: timing === 'barClose' ? publicationMinute(newsMinute, date, ctx.date, out) : newsMinute,
          ...((stage.headline || openingHeadline) && { headline: true as const }),
          stock,
          sectors,
          direction: Math.sign(dir),
          ...(affected && { impact: affected }),
        });

        // 꺾인 종목은 되돌림이 끝날 때까지 새 기업 이야기를 받지 않는다 (life-v3의 rest. 다른 판에는 없어 그대로다)
        if (stage.rest && story.stock) {
          const key = `${story.stock}|*`;
          state.cooldown[key] = Math.max(state.cooldown[key] ?? 0, ctx.day + stage.rest);
        }
        story.lastTag = stage.tag;
        if (!nextKey || !tpl.stages[nextKey]) return null;
        const next = tpl.stages[nextKey]!;
        if (next.closedDay) {
          if (next.closedDay.date <= date) return null;
          story.stage = nextKey;
          story.step += 1;
          story.dueMinute = next.closedDay.minute;
          return story;
        }
        const [a, b] = next.after ?? [1, 1];
        let delay = rng.int(a, b);
        const nowMinute = date === ctx.date ? newsMinute : PRE_OPEN;
        let minute = next.tradingMinute ?? pickMinute(rng);
        if (delay === 0 && !stage.closedDay) {
          if (nowMinute > 23 * 60) delay = 1;
          else minute = next.sameDay ? Math.min(25 * 60, nowMinute + rng.int(...next.sameDay)) : pickMinute(rng, nowMinute);
        }
        story.stage = nextKey;
        story.step += 1;
        story.dueDay = ctx.day + (stage.closedDay ? Math.max(0, delay - 1) : delay);
        story.dueMinute = minute;
        return story;
      };

      /** 새 이야기 만들기 */
      const spawn = (date: string, off: boolean): ActiveStory[] => {
        const created: ActiveStory[] = [];
        for (const layer of ['macro', 'industry', 'company'] as const) {
          const list = byLayer[layer];
          if (!list.length) continue;
          const rate = EVENT_RATES[layer].perDay * (off ? EVENT_RATES[layer].offDay : 1);
          const rng = Rng.of(ctx.seed, 'spawn', date, layer);
          const count = poisson(rng, rate);
          for (let n = 0; n < count; n++) {
            let tpl = rng.pick(list, (t) => t.weight);
            const busy = [...state.active, ...created];
            let stock: string | undefined;
            if (layer === 'company') {
              const holders = new Set(busy.map((s) => s.stock).filter(Boolean));
              // 업종·성격·주력 사업 꼬리표(stocks.ts의 tags)가 맞고, 다른 이야기 중이 아니며, 쉬는 기간이 아닌 종목.
              // 한 번에 하나만인 이벤트(solo, 연재 사건)는 같은 묶음 이야기가 어느 종목에서든 진행 중이면 맞는 종목이 없는 것으로 친다
              for (const start of reserved) if (date <= start.date) holders.add(start.stock);
              const eligibleFor = (t: EventTemplate) =>
                t.solo && busy.some((s) => groupOf(s.template) === (t.group ?? t.id))
                  ? []
                  : ctx.stocks.filter((s) => !holders.has(s.id) && !reservedForDelisting?.(ctx.day, s.id) &&
                    !(`${s.id}|${t.group ?? t.id}` in state.cooldown) && !(`${s.id}|*` in state.cooldown) && fitsPick(t, s));
              // 맞는 종목이 모두 쉬는 중이면 그날 소식을 버리지 않고 다른 이벤트를 다시 뽑는다 (8번까지).
              // 다시 뽑은 이벤트도 그 이벤트의 조건으로 고른 종목에만 붙는다(tpl과 eligible이 늘 함께 바뀐다)
              let eligible = eligibleFor(tpl);
              for (let tries = 1; !eligible.length && tries < 8; tries++) {
                tpl = rng.pick(list, (t) => t.weight);
                eligible = eligibleFor(tpl);
              }
              if (!eligible.length) continue;
              const group = tpl.group ?? tpl.id;
              stock = rng.pick(eligible).id;
              state.cooldown[`${stock}|${group}`] = ctx.day + (tpl.cooldown ?? 20);
            } else {
              // 같은 시장 전체·업종 이야기는 동시에 둘 진행하지 않고, 끝난 뒤에도 한동안 쉰다
              const key = `*|${tpl.id}`;
              if (busy.some((s) => s.template === tpl.id) || key in state.cooldown) continue;
              state.cooldown[key] = ctx.day + (tpl.cooldown ?? (layer === 'macro' ? 60 : 30));
            }
            created.push({
              id: `${date}-${layer[0]}${n}`,
              template: tpl.id,
              stock,
              stage: tpl.start,
              step: 0,
              startedOn: date,
              dueDay: ctx.day,
              dueMinute: pickMinute(rng),
            });
          }
        }
        return created;
      };

      // 1) 쉬는 날 생긴 이야기와 예약 보도: 그날 날짜로 뉴스가 나오고, 주가에는 오늘 개장 직전에 반영
      for (const date of ctx.closedDates) {
        if (hasClosedStages) {
          for (const due of state.active.filter(s => closedDayOf(s)?.date === date)) {
            state.active = state.active.filter(s => s !== due);
            const kept = fire(due, date, due.dueMinute, PRE_OPEN);
            if (kept) state.active.push(kept);
          }
        }
        for (const story of spawn(date, true)) {
          const kept = fire(story, date, story.dueMinute, PRE_OPEN);
          if (kept) state.active.push(kept);
        }
      }

      // 달력에서 실제로 쉰 날짜에만 예약 보도를 낸다. 그날 장이 열렸다면 이어지는 단계도 끝낸다.
      if (hasClosedStages) {
        state.active = state.active.filter(s => {
          const closed = closedDayOf(s);
          return !closed || closed.date > ctx.date;
        });
      }

      // 2) 오늘 새 이야기.
      state.active.push(...spawn(ctx.date, false));
      for (const start of scheduledDates.get(ctx.date)?.values() ?? []) {
        if (start.stock !== undefined && !stockById.has(start.stock)) {
          throw new RangeError(`Scheduled event stock is not listed: ${start.stock} on ${start.date}`);
        }
        const tpl = byId.get(start.template)!;
        if (sectorOutlook && start.stock) state.cooldown[`${start.stock}|${tpl.group ?? tpl.id}`] = ctx.day + (tpl.cooldown ?? 20);
        state.active.push({
          id: `${ctx.date}-fixed-${tpl.id}`,
          template: tpl.id,
          stock: start.stock,
          stage: tpl.start,
          step: 0,
          startedOn: ctx.date,
          dueDay: ctx.day,
          dueMinute: start.minute,
        });
      }

      // 3) 오늘 차례인 단계를 시각 순서대로 터뜨린다 (같은 날 다음 단계가 이어질 수 있음)
      for (;;) {
        const due = state.active
          .filter((s) => s.dueDay <= ctx.day && (!hasClosedStages || !closedDayOf(s)))
          .sort((a, b) => a.dueMinute - b.dueMinute || (a.id < b.id ? -1 : 1))[0];
        if (!due) break;
        state.active = state.active.filter((s) => s !== due);
        const minute = due.dueDay < ctx.day ? PRE_OPEN : due.dueMinute;
        const kept = fire(due, ctx.date, minute, minute);
        if (kept) state.active.push(kept);
      }

      news.sort(byTime);
      return { impulses, news };
    },

    // 세력 소식: 주가를 계산한 뒤, 세력이 띄우는 첫날과 던지는 첫날에 소식을 붙인다(주가는 바꾸지 않는다)
    afterDay(state, ctx, day, before, news) {
      const tpl = byId.get(PUMP_EVENT.id);
      if (!tpl || (tpl.since && tpl.since > ctx.date)) return news;
      const pumps = (state.pumps ??= {});
      const out = [...news];
      for (const s of ctx.stocks) {
        const d = day.stocks[s.id];
        const was = before.stocks[s.id]?.pump.phase;
        if (!d || !was) continue;
        let stage: 'pump' | 'against' | 'dump' | undefined;
        let storyId = '';
        let at = -1;
        if (was === 'accumulate' && d.pumpPhase === 'pump') {
          const mine = news.map((n) => n.impact ? n.impact.stocks[s.id] ?? 0 : n.stock === s.id ? n.direction : 0);
          // 진행 중인 기존 종목 이야기가 좋은 쪽(영향표 +)이면 오를 이유가 있는 셈, 나쁜 쪽이면 거꾸로 오르는 날
          const going = state.active
            .filter((a) => a.stock === s.id && a.lastTag && !changingImpact.has(a.template))
            .map((a) => byId.get(a.template)?.impact.target ?? 0);
          // 오를 소식이나 이야기가 있는 날은 이유가 있으니 붙이지 않는다
          if (d.high < d.base * (1 + PUMP_EVENT.minRise) || mine.some((x) => x > 0) || going.some((x) => x > 0)) continue;
          stage = mine.some((x) => x < 0) || going.some((x) => x < 0) ? 'against' : 'pump';
          storyId = `${ctx.date}-f-${s.id}`;
          pumps[s.id] = storyId;
          const half = d.base + (d.high - d.base) / 2;
          at = d.prices.findIndex((p) => p >= half);
        } else if (was === 'pump' && d.pumpPhase === 'dump') {
          storyId = pumps[s.id] ?? '';
          delete pumps[s.id];
          if (!storyId || d.low > d.base * (1 - PUMP_EVENT.minDrop)) continue;
          stage = 'dump';
          const half = d.base - (d.base - d.low) / 2;
          at = d.prices.findIndex((p) => p <= half);
        }
        if (!stage || at < 0) continue;
        const st = tpl.stages[stage];
        if (!st) continue;
        const minute = TIME.preOpen + at + 1 + Rng.of(ctx.seed, 'pump-news', s.id, ctx.date).int(3, 25);
        const person = Rng.of(ctx.seed, 'person', storyId).pick(PEOPLE);
        const text = st.eras ? stageText(ctx.seed, storyId, st, ctx.date) : stageText(ctx.seed, storyId, st);
        out.push({
          id: `${storyId}:${stage}`,
          story: storyId,
          template: tpl.id,
          layer: 'company',
          stage,
          tag: st.tag,
          title: fill(text.title, s, person),
          body: fill(text.body, s, person),
          date: ctx.date,
          minute,
          stock: s.id,
          sectors: [s.sector],
          direction: stage === 'dump' ? -1 : 1,
        });
      }
      // 상장 폐지 등으로 사라진 종목은 기억에서 지운다
      for (const id of Object.keys(pumps)) if (!day.stocks[id]) delete pumps[id];
      return out.sort(byTime);
    },
  };
}

function byTime(a: NewsItem, b: NewsItem): number {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : a.minute - b.minute;
}

/** 개별 기업 이벤트가 이 종목에 붙을 수 있나: pick의 업종·성격·주력 사업 꼬리표(하나라도 겹치면)가 모두 맞아야 한다 */
export function fitsPick(tpl: EventTemplate, s: StockDef): boolean {
  const p = tpl.pick;
  return (!p?.sectors || p.sectors.includes(s.sector)) && (!p?.characters || p.characters.includes(s.character)) && (!p?.tags || p.tags.some((tag) => s.tags?.includes(tag)));
}

/** 큰 재료는 같은 사건의 시드와 종목 성격으로 반응 폭을 정한다. */
function decisiveReaction(tpl: EventTemplate, stage: EventStage, impact: EventImpact, stock: StockDef | undefined, seed: string, storyId: string): number | undefined {
  if (!stock || (stock.character !== 'theme' && stock.character !== 'dream')) return;
  const ch = stock.character;
  if (!stage.shock || (stage.tag !== '공식 발표' && stage.tag !== '해명')) return;
  const ids: readonly string[] = CHAPTER_VOLATILITY.decisive[ch];
  if (!ids.includes(tpl.id)) return;
  const [min, max] = CHAPTER_VOLATILITY.decisiveShock[ch];
  const magnitude = min + (max - min) * Rng.of(seed, 'decisive', storyId).next();
  const amount = magnitude + (CHAPTER_VOLATILITY.decisiveBoost[tpl.id] ?? 0);
  return amount * Math.sign(directImpact(impact, stock.id, stock.id) * stage.shock);
}

function directImpact(impact: EventImpact, target: string | undefined, stock: string): number {
  return (target === stock ? impact.target ?? 0 : 0) + (impact.stocks?.[stock] ?? 0);
}

function describeImpact(
  layer: EventLayer, impact: EventImpact, target: string | undefined, stocks: StockDef[],
  sectors: readonly SectorId[], multiplier: number,
): NonNullable<NewsItem['impact']> {
  const direction = (strength: number) => Math.sign(strength * multiplier) || 0;
  const directlyAffected = stocks.map(stock => ({ stock, strength: directImpact(impact, target, stock.id) }))
    .filter(({ strength }) => strength !== 0)
    .sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength));
  const sectorStrength = sectors[0] ? impact.sectors?.[sectors[0]] : undefined;
  const broadStrength = layer === 'macro' ? impact.market : layer === 'industry' ? sectorStrength : undefined;
  const primaryStrength = broadStrength || directlyAffected[0]?.strength || sectorStrength || impact.market || 0;
  return {
    direction: direction(primaryStrength),
    stocks: Object.fromEntries(directlyAffected.map(({ stock, strength }) => [stock.id, direction(strength)])),
    sectors: [...sectors],
    market: !!impact.market,
  };
}

/** 한 단계의 주가 충격. 영향표 × 단계 배수 × 종목 성격의 뉴스 반응 배수 */
function stageImpulses(
  tpl: EventTemplate, stage: EventStage, imp: EventImpact,
  story: Pick<ActiveStory, 'stock' | 'id' | 'anticipatedStocks'>, stocks: StockDef[], balanced = false, decisive?: number,
): ScheduledImpulse[] {
  const out: ScheduledImpulse[] = [];
  const anticipated = stage.unwind && story.anticipatedStocks ? new Set(story.anticipatedStocks) : undefined;
  for (const s of stocks) {
    const ch = CHARACTERS[s.character];
    const direct = directImpact(imp, story.stock, s.id);
    const raw = direct + (imp.sectors?.[s.sector] ?? 0) + (imp.market ?? 0) * ch.marketBeta;
    const base = raw * ch.eventScale * EVENT_STRENGTH;
    if (raw !== 0 && stage.hype) out.push({ kind: 'anticipate', stock: s.id, key: story.id, level: base * stage.hype, minute: 0 });
    if (stage.unwind && (raw !== 0 || anticipated?.has(s.id))) out.push({ kind: 'anticipate', stock: s.id, key: story.id, level: 0, minute: 0 });
    if (raw !== 0 && stage.impact) out.push({ kind: 'value', stock: s.id, size: base * stage.impact, days: tpl.days, minute: 0 });
    if (stage.shock && direct && (raw !== 0 || stage.impactOverride || imp.stocks)) {
      let size = direct * ch.eventScale * EVENT_STRENGTH * stage.shock;
      if (balanced && tpl.group !== 'saga') {
        const { shockScale, shockCap } = CHAPTER_VOLATILITY.characters[s.character];
        const limited = Math.sign(size) * Math.min(shockCap, Math.abs(size) * shockScale);
        size = story.stock === s.id ? decisive ?? limited : limited;
      }
      out.push({ kind: 'mood', scope: 'stock', stock: s.id, size, minute: 0 });
    }
  }
  // 업종·시장 분위기는 종목마다가 아니라 한 번만 (종목은 업종·시장 민감도만큼 따라간다)
  if (stage.shock) {
    for (const [sector, size] of Object.entries(imp.sectors ?? {})) {
      if (size) out.push({ kind: 'mood', scope: 'sector', sector, size: size * EVENT_STRENGTH * stage.shock, minute: 0 });
    }
    if (imp.market) out.push({ kind: 'mood', scope: 'market', size: imp.market * EVENT_STRENGTH * stage.shock, minute: 0 });
  }
  return out;
}

/** 2.0 기사는 충격을 받은 분봉의 체결가와 함께 공개한다. 저장된 옛 기사에도 같은 규칙을 적용한다. */
export function upgradeChapterNewsTimes(news: NewsItem[], date: string, stocks: StockDef[]): NewsItem[] {
  return news.map(item => {
    if (item.date !== date || item.minute < TIME.preOpen || item.minute >= TIME.afterClose ||
        item.template === PUMP_EVENT.id) return item;
    const template = BY_ID.get(item.template);
    const stage = template?.stages[item.stage];
    if (!template || !stage) return item;
    const impulses = stageImpulses(template, stage, stage.impactOverride ?? template.impact, { id: item.story, stock: item.stock }, stocks);
    return { ...item, minute: publicationMinute(item.minute, item.date, date, impulses) };
  }).sort(byTime);
}

export function sectorName(id: SectorId): string {
  return SECTOR_NAME.get(id) ?? id;
}

export type { PlanContext };
