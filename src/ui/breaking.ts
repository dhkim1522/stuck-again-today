// 속보 기사의 대상과 딱지, 동시에 온 기사 사이의 우선순위.
// 주문 중에는 주문 종목에 영향이 없는 소식을 한 줄로 알리고 기사는 주문 화면을 닫은 뒤 연다.

import { EVENTS } from '../data/events.ts';
import { LIFE_V3_ONLY_EVENTS } from '../data/lifeV3/rules.ts';
import { SECTORS } from '../data/sectors.ts';
import { TIME } from '../data/time.ts';
import type { SoundId } from '../data/sounds.ts';
import type { GameTime } from '../engine/clock.ts';
import type { NewsItem } from '../engine/events.ts';
import type { Account } from '../engine/player.ts';
import { world as legacyWorld } from './game.ts';
import { quote, stockOf } from './market.ts';
import type { NewsEntry } from './news.ts';
import { detailedNewsAffectsStock } from './newsImpact.ts';

export type Verdict = 'good' | 'bad' | 'none';
// life-v3에만 있는 사건(악재 소문·인증방)도 방향을 찾는다. 같은 id는 기존 사건을 쓴다.
const TPL = new Map([...LIFE_V3_ONLY_EVENTS, ...EVENTS].map((e) => [e.id, e]));
const STRONG_MARKET_IMPACT = 0.025;

/**
 * 호재·악재: 등락 색이 아니라 소식의 방향. 이미 반대로 움직인 날(악재인데 빨강)도 그대로 둔다.
 * 종목 사건은 영향표의 대상 종목 부호 × 단계 방향, 업종 사건은 가장 크게 움직이는 업종의 부호 × 방향, 시장 전체는 시장 부호 × 방향.
 * 영향표가 빈 사건(세력 소식)은 방향만.
 */
export function verdictOf(item: NewsItem): Verdict {
  if (item.impact) {
    const { direction, market, stocks } = item.impact;
    if (!market) {
      const directions = Object.values(stocks);
      if (directions.some(value => value > 0) && directions.some(value => value < 0)) return 'none';
    }
    return direction > 0 ? 'good' : direction < 0 ? 'bad' : 'none';
  }
  const imp = TPL.get(item.template)?.impact ?? {};
  let base: number | undefined;
  if (item.layer === 'company') base = imp.target;
  else if (item.layer === 'industry') base = item.sectors[0] ? imp.sectors?.[item.sectors[0]] : undefined;
  else base = imp.market;
  const s = Math.sign(base ?? 1) * item.direction;
  return s > 0 ? 'good' : s < 0 ? 'bad' : 'none';
}

/** 머리띠의 말: "▲ 호재" / "▼ 악재" (소문이면 끝에 "?"). 방향이 없으면 빈 글 */
export function verdictText(item: NewsItem): string {
  const v = verdictOf(item);
  if (v === 'none') return '';
  return (v === 'good' ? '▲ 호재' : '▼ 악재') + (item.tag === '소문' ? '?' : '');
}

/** 이 사건으로 움직이는 내 종목 (종목 사건은 그 종목, 업종 사건은 영향표의 업종들, 시장 전체는 가진 것 모두) */
function myStocks(item: NewsItem, a: Account): string[] {
  const held = Object.keys(a.holdings).filter((id) => (a.holdings[id]?.qty ?? 0) > 0);
  return held.filter((id) => affectsOrder(item, id));
}

/** 머리띠 오른쪽 끝 보유 딱지: "보유 12주" / "내 종목 1개" / 없으면 빈 글 */
export function ownText(item: NewsItem, a: Account): string {
  if (item.stock && (!item.impact || !item.impact.market && !item.impact.sectors.length && Object.keys(item.impact.stocks).length === 1)) {
    const q = a.holdings[item.stock]?.qty ?? 0;
    return q > 0 ? `보유 ${q.toLocaleString('ko-KR')}주` : '';
  }
  const n = myStocks(item, a).length;
  return n ? `보유 종목 ${n}개` : '';
}

/** 종목 직접 소식, 관련 업종 소식, 시장 전체 소식은 주문에 영향을 줄 수 있다. */
export function affectsOrder(item: NewsItem, stock: string): boolean {
  if (item.impact) return detailedNewsAffectsStock(item.impact, stockOf(stock));
  if (item.stock) return item.stock === stock;
  return item.layer === 'macro' || item.sectors.includes(stockOf(stock).sector);
}

/** 제목이나 딱지에 강조할 종목·대표 업종 이름. */
export function subjectOf(item: NewsItem): { kind: 'stock' | 'sector'; name: string } | undefined {
  if (item.stock) return { kind: 'stock', name: stockOf(item.stock).name };
  if (item.layer !== 'industry') return;
  const sector = SECTORS.find((s) => s.id === item.sectors[0]);
  if (sector) return { kind: 'sector', name: sector.name };
}

/** 표시 우선순위: 큰 사건, 보유 종목과 관련된 소식, 그 밖의 사건 순서. */
export function newsPriority(e: NewsEntry, a: Account, t: GameTime, world = legacyWorld): 1 | 2 | 3 {
  const { item } = e;
  if (item.headline) return 3;
  if (item.tag === '공식 발표' && item.layer === 'macro') {
    const template = TPL.get(item.template);
    const stage = template?.stages[item.stage];
    const marketImpact = Math.abs(template?.impact.market ?? 0);
    const stageImpact = Math.max(Math.abs(stage?.impact ?? 0), Math.abs(stage?.shock ?? 0));
    if (marketImpact * stageImpact >= STRONG_MARKET_IMPACT) return 3;
  }
  const related = myStocks(item, a);
  // 프리장 전에 표시되는 전날 종가로 오늘 종목의 상·하한가를 판정하지 않는다.
  if (item.stock && related.length && e.day === t.day && t.minute >= TIME.preOpen && quote(item.stock, t, world).limit) return 3;
  return related.length ? 2 : 1;
}

/** 처음 표시하는 기사에 현재 속보 규칙과 같은 기준으로 신호를 붙인다. */
export function newsCue(entry: NewsEntry, account: Account, at: GameTime, world = legacyWorld): SoundId {
  if (entry.item.tag === '소문') return 'rumor';
  if (newsPriority(entry, account, at, world) === 3) return 'breaking';
  return entry.item.tag === '공식 발표' ? 'official' : 'rumor';
}

/** 같이 온 소식에서 우선순위가 높은 기사의 위치. 같으면 먼저 온 것을 고른다. */
export function strongest(list: NewsEntry[], a: Account, t: GameTime, world = legacyWorld): number {
  let at = 0;
  let best = 0;
  list.forEach((e, i) => {
    const priority = newsPriority(e, a, t, world);
    if (priority > best) {
      best = priority;
      at = i;
    }
  });
  return at;
}
