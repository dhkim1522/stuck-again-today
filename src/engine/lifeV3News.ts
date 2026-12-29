// life-v3 기사 글을 시세에 맞춰 다시 고른다. 주가를 계산한 뒤 글만 바꾸므로 시세·기사 순서·갈래는 그대로다.
// - 최근 28거래일에 나온 제목·본문은 피한다. 다른 이야기나 종목이 같은 공통 글을 쓸 때도 같다.
// - 글이 단정하는 시세(rules.ts LIFE_V3_CLAIMS)가 실제와 맞지 않으면 그 글을 고르지 않는다.
// - 단계끼리 번호가 같은 글을 쓰는 사건(이야기 안에서 글 수가 같은 단계)은 원래처럼 같은 번호를 지킨다.
import { PEOPLE } from '../data/people.ts';
import { LIFE_V3_CLAIMS, type LifeV3Claim } from '../data/lifeV3/rules.ts';
import { PUMP_EVENT, type EventStage, type EventTemplate } from '../data/events.ts';
import type { StockDef } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { clueLines, fill, stageTexts, type EventState, type LifeV3NewsMemory, type NewsItem } from './events.ts';
import type { MarketDay, MarketState } from './market.ts';
import { Rng } from './rng.ts';
import type { EventSource, PlanContext } from './world.ts';

type Source = EventSource<EventState, NewsItem>;

/** 같은 글을 다시 쓰지 않는 거래일 수 */
export const LIFE_V3_NEWS_GAP = 28;
/** 번호 짝을 맺지 않는 사건. 세력 소식은 띄우는 날과 던지는 날의 글이 서로를 받지 않는다 */
const UNLINKED = new Set([PUMP_EVENT.id]);

/** 글 조각의 짧은 열쇠(저장 크기를 줄인다) */
export function textKey(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

/** 기사가 나온 때의 가격. 쉬는 날·개장 전 기사는 전 거래일 마지막 가격, 밤 기사는 20시 가격 */
export function newsPrice(item: Pick<NewsItem, 'date' | 'minute'>, date: string, day: MarketDay['stocks'][string] | undefined, last: number | undefined): number | undefined {
  if (item.date !== date) return last;
  const idx = Math.floor(Math.min(item.minute, TIME.afterClose) - 1 - TIME.preOpen) - 1;
  if (idx < 0 || !day) return last;
  return day.prices[Math.min(idx, day.prices.length - 1)];
}

export interface ClaimCheck { rise: number; date: string; tradingDate: string; minute: number }

/** 이 글이 단정하는 것 가운데 맞지 않는 것 */
export function failedClaims(raw: string, at: ClaimCheck): LifeV3Claim[] {
  return LIFE_V3_CLAIMS.filter(claim => raw.includes(claim.bit) && (
    claim.off ||
    (claim.rise !== undefined && !(at.rise >= claim.rise)) ||
    (claim.before !== undefined && !(at.date === at.tradingDate && at.minute < claim.before))));
}

function plainOf(raw: string, failed: LifeV3Claim[]): string {
  return failed.reduce((text, claim) => claim.plain === undefined ? text : text.replace(claim.bit, claim.plain), raw);
}

interface Story { stock: string; ref: number; links: Map<number, number> }

function readStory(rec: LifeV3NewsMemory['stories'][string]): Story {
  const [stock, ref, , ...pairs] = rec;
  const links = new Map<number, number>();
  for (let i = 0; i + 1 < pairs.length; i += 2) links.set(pairs[i]!, pairs[i + 1]!);
  return { stock, ref, links };
}

function writeStory(story: Story, day: number): LifeV3NewsMemory['stories'][string] {
  return [story.stock, story.ref, day, ...[...story.links].flat()];
}

/** 같은 사건의 다른 단계에서 그대로 가져온 글(해명·확인 글을 섞은 v3 단계)은 그 단계의 번호를 따른다 */
function borrowedSlots(tpl: EventTemplate, name: string, date: string): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>();
  for (const [other, stage] of Object.entries(tpl.stages)) {
    if (other === name || other.startsWith('v3-')) continue;
    const pool = stageTexts(stage, date);
    if (pool.length < 2) continue;
    pool.forEach((text, k) => out.set(text.title + '\n' + text.body, [pool.length, k]));
  }
  return out;
}

export function withLifeV3News(base: Source, templates: readonly EventTemplate[]): Source {
  const byId = new Map(templates.map(tpl => [tpl.id, tpl]));
  return {
    initial: base.initial,
    planDay: (state, ctx) => base.planDay(state, ctx),
    afterDay(state: EventState, ctx: PlanContext, day: MarketDay, before: MarketState, news: NewsItem[]) {
      const all = base.afterDay ? base.afterDay(state, ctx, day, before, news) : news;
      const memory = (state.v3News ??= { used: {}, stories: {} });
      const touched = new Set<string>();
      const fresh = (key: string) => {
        const last = memory.used[key];
        return last === undefined || ctx.day - last >= LIFE_V3_NEWS_GAP;
      };
      const age = (key: string) => memory.used[key] ?? -Infinity;
      const out = all.map(item => {
        const tpl = byId.get(item.template);
        const stage = tpl?.stages[item.stage];
        if (!tpl || !stage) return item;
        const active = state.active.find(story => story.id === item.story);
        const saved = memory.stories[item.story];
        const story = saved ? readStory(saved) : { stock: item.stock ?? active?.stock ?? '', ref: 0, links: new Map<number, number>() };
        const stockId = item.stock ?? active?.stock ?? story.stock;
        const def = ctx.stocks.find(stock => stock.id === stockId);
        const price = def ? newsPrice(item, ctx.date, day.stocks[def.id], before.stocks[def.id]?.last) : undefined;
        if (!saved) {
          story.stock = stockId;
          story.ref = price ?? 0;
        }
        touched.add(item.story);
        const rise = price && story.ref ? price / story.ref - 1 : 0;
        const at: ClaimCheck = { rise, date: item.date, tradingDate: ctx.date, minute: item.minute };
        const result = rewriteItem(item, tpl, stage, def, story, at, ctx, fresh, age);
        memory.stories[item.story] = writeStory(story, ctx.day);
        for (const key of result.keys) memory.used[key] = ctx.day;
        return result.item;
      });
      // 끝난 이야기와 오래된 글은 잊는다
      const keep = new Set([...state.active.map(story => story.id), ...Object.values(state.pumps ?? {}), ...touched]);
      for (const id of Object.keys(memory.stories)) if (!keep.has(id)) delete memory.stories[id];
      for (const [key, last] of Object.entries(memory.used)) if (ctx.day - last >= LIFE_V3_NEWS_GAP) delete memory.used[key];
      return out;
    },
  };
}

function rewriteItem(
  item: NewsItem, tpl: EventTemplate, stage: EventStage, def: StockDef | undefined, story: Story,
  at: ClaimCheck, ctx: PlanContext, fresh: (key: string) => boolean, age: (key: string) => number,
): { item: NewsItem; keys: string[] } {
  const person = Rng.of(ctx.seed, 'person', item.story).pick(PEOPLE);
  const put = (text: string) => fill(text, def, person);
  const pool = stageTexts(stage, item.date);
  let now = pool.findIndex(text => put(text.title) === item.title && put(text.body) === item.body);
  let clueSet: string[] | undefined;
  if (now < 0) {
    now = pool.findIndex(text => put(text.title) === item.title);
    const sets = stage.clues?.sets.map(set => clueLines(set, item.date)).filter(lines => lines.length) ?? [];
    // 단서 글이 두 묶음에 함께 있으면 어느 묶음인지 모르니 그대로 둔다
    const found = sets.filter(lines => lines.some(line => put(line) === item.body));
    if (now < 0 || found.length !== 1) return { item, keys: [] };
    clueSet = found[0];
  }
  const usable = (raw: string) => !raw.includes('{stock}') || !!def;
  // 쉬운 말(plain)로 바꿔 쓸 수 있는 주장은 틀려도 후보로 둔다
  const passes = (raw: string) => failedClaims(raw, at).every(claim => claim.plain !== undefined);

  // 제목과 기본 본문
  let pick = now;
  if (pool.length > 1) {
    const linked = !UNLINKED.has(tpl.id) && !item.stage.startsWith('v3-');
    const forced = linked ? story.links.get(pool.length) : undefined;
    if (forced !== undefined && forced < pool.length) pick = forced;
    else {
      const borrowed = item.stage.startsWith('v3-') && !UNLINKED.has(tpl.id) ? borrowedSlots(tpl, item.stage, item.date) : undefined;
      const allowed = (k: number) => {
        const text = pool[k]!;
        if (!usable(text.title) || !usable(text.body)) return false;
        const slot = borrowed?.get(text.title + '\n' + text.body);
        const fixed = slot && story.links.get(slot[0]);
        return fixed === undefined || fixed === slot![1];
      };
      const order = pool.map((_, i) => (now + i) % pool.length).filter(allowed);
      const ok = order.filter(k => passes(pool[k]!.title) && (clueSet || passes(pool[k]!.body)));
      const list = ok.length ? ok : order;
      const keysOf = (k: number) => clueSet ? [textKey(pool[k]!.title)] : [textKey(pool[k]!.title), textKey(pool[k]!.body)];
      pick = list.find(k => keysOf(k).every(fresh)) ??
        list.reduce((best, k) => Math.max(...keysOf(k).map(age)) < Math.max(...keysOf(best).map(age)) ? k : best, list[0] ?? now);
      if (linked) story.links.set(pool.length, pick);
    }
  }
  const chosen = pool[pick]!;
  let title = chosen.title;
  let body = chosen.body;
  // 단서 글은 같은 묶음 안에서 고른다(묶음이 결말의 힌트다)
  if (clueSet) {
    const at0 = clueSet.findIndex(line => put(line) === item.body);
    const order = clueSet.map((_, i) => (at0 + i) % clueSet.length).filter(k => usable(clueSet[k]!));
    const ok = order.filter(k => passes(clueSet[k]!));
    const list = ok.length ? ok : order;
    const k = list.find(i => fresh(textKey(clueSet[i]!))) ??
      list.reduce((best, i) => age(textKey(clueSet[i]!)) < age(textKey(clueSet[best]!)) ? i : best, list[0] ?? at0);
    body = clueSet[k]!;
  }
  const keys = pool.length > 1 || clueSet ? [textKey(title), textKey(body)] : [];
  title = plainOf(title, failedClaims(title, at));
  body = plainOf(body, failedClaims(body, at));
  const next = { title: put(title), body: put(body) };
  return { item: next.title === item.title && next.body === item.body ? item : { ...item, ...next }, keys };
}
