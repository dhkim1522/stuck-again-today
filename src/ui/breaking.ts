// 속보 연출과 새 사건 창의 계산 (사용자 결정 2026-11-16·17, 시안 docs/pixel/breaking.src.html, 타이밍은 handoff/engine.md).
// 사건마다: 호재인지 악재인지(소식의 방향), 무엇이 움직였나(종목·업종·시장 전체와 등락), 내 종목인가, 연출의 세기(1 보통, 2 내 종목, 3 큰 사건).
// 주문 중에는 주문 종목에 영향이 없는 소식을 한 줄로 알리고 기사는 주문 화면을 닫은 뒤 연다.

import { EVENTS } from '../data/events.ts';
import { SECTORS, type SectorId } from '../data/sectors.ts';
import type { StockDef } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import type { NewsItem } from '../engine/events.ts';
import type { Account } from '../engine/player.ts';
import { world } from './game.ts';
import { quote, stockOf } from './market.ts';
import { newsMove, type NewsEntry } from './news.ts';

export type Verdict = 'good' | 'bad' | 'none';
/** 1 보통 (0.9초) · 2 내 종목 (1.5초) · 3 큰 사건 (2.4초) */
export type Level = 1 | 2 | 3;

const TPL = new Map(EVENTS.map((e) => [e.id, e]));
const STRONG_MARKET_IMPACT = 0.025;

/**
 * 호재·악재: 등락 색이 아니라 소식의 방향. 이미 반대로 움직인 날(악재인데 빨강)도 그대로 둔다.
 * 종목 사건은 영향표의 대상 종목 부호 × 단계 방향, 업종 사건은 가장 크게 움직이는 업종의 부호 × 방향, 시장 전체는 시장 부호 × 방향.
 * 영향표가 빈 사건(세력 소식)은 방향만.
 */
export function verdictOf(item: NewsItem): Verdict {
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

/** 제목에서 종목 이름을 뗀다 (종목은 창에 크게 있으니). "로봇친구, 어닝 쇼크…" → "어닝 쇼크…" */
export function headOf(item: NewsItem): string {
  const name = item.stock ? stockOf(item.stock).name : '';
  if (!name || !item.title.startsWith(name)) return item.title;
  const rest = item.title.slice(name.length);
  const cut = rest.match(/^(,\s*|\s+)/);
  return cut && rest.length > cut[0].length ? rest.slice(cut[0].length) : item.title;
}

/** 이 사건으로 움직이는 내 종목 (종목 사건은 그 종목, 업종 사건은 영향표의 업종들, 시장 전체는 가진 것 모두) */
function myStocks(item: NewsItem, a: Account): string[] {
  const held = Object.keys(a.holdings).filter((id) => (a.holdings[id]?.qty ?? 0) > 0);
  if (item.stock) return held.filter((id) => id === item.stock);
  if (item.layer === 'macro') return held;
  return held.filter((id) => item.sectors.includes(stockOf(id).sector));
}

/** 머리띠 오른쪽 끝 보유 딱지: "보유 12주" / "내 종목 1개" / 없으면 빈 글 */
export function ownText(item: NewsItem, a: Account): string {
  if (item.stock) {
    const q = a.holdings[item.stock]?.qty ?? 0;
    return q > 0 ? `보유 ${q.toLocaleString('ko-KR')}주` : '';
  }
  const n = myStocks(item, a).length;
  return n ? `내 종목 ${n}개` : '';
}

/** 종목 직접 소식, 관련 업종 소식, 시장 전체 소식은 주문에 영향을 줄 수 있다. */
export function affectsOrder(item: NewsItem, stock: string): boolean {
  if (item.stock) return item.stock === stock;
  return item.layer === 'macro' || item.sectors.includes(stockOf(stock).sector);
}

/** 창의 종목 줄: 종목(또는 업종·시장 전체)과 그날 등락, 상·하한가 */
export interface Subject {
  kind: 'stock' | 'sector' | 'market';
  name: string;
  stock?: StockDef;
  sector?: SectorId;
  change: number;
  limit: 'upper' | 'lower' | null;
  /** 등락 옆 작은 말: "오늘"·"그날"(종목), "업종 평균", "시장 평균" */
  note: string;
}

export function subjectOf(e: NewsEntry, t: GameTime): Subject {
  const { item } = e;
  const today = e.day === t.day;
  const change = newsMove(e, t).change;
  if (item.stock) {
    let limit: Subject['limit'] = null;
    if (today) limit = quote(item.stock, t).limit;
    else {
      const d = world.day(e.day).stocks[item.stock];
      if (d) limit = d.regularClose >= d.upper ? 'upper' : d.regularClose <= d.lower ? 'lower' : null;
    }
    return { kind: 'stock', name: stockOf(item.stock).name, stock: stockOf(item.stock), change, limit, note: today ? '오늘' : '그날' };
  }
  if (item.layer === 'industry' && item.sectors[0]) {
    const sec = item.sectors[0];
    return { kind: 'sector', name: `${SECTORS.find((s) => s.id === sec)!.name} 업종`, sector: sec, change, limit: null, note: '업종 평균' };
  }
  return { kind: 'market', name: '시장 전체', change, limit: null, note: '시장 평균' };
}

/** 연출의 세기 (하루에 둘째 큰 사건부터 낮추는 것은 claimLevel) */
export function levelOf(e: NewsEntry, a: Account, t: GameTime): Level {
  const { item } = e;
  if (item.tag === '공식 발표' && item.layer === 'macro') {
    const template = TPL.get(item.template);
    const stage = template?.stages[item.stage];
    const marketImpact = Math.abs(template?.impact.market ?? 0);
    const stageImpact = Math.max(Math.abs(stage?.impact ?? 0), Math.abs(stage?.shock ?? 0));
    if (marketImpact * stageImpact >= STRONG_MARKET_IMPACT) return 3;
  }
  const related = myStocks(item, a);
  // 프리장 전에 표시되는 전날 종가로 오늘 종목의 상·하한가를 판정하지 않는다.
  if (item.stock && related.length && e.day === t.day && t.minute >= TIME.preOpen && quote(item.stock, t).limit) return 3;
  return related.length ? 2 : 1;
}

/** 큰 사건(3)을 연출한 거래일과 그날 몇 번째인지 (저장하지 않는다: 다시 열면 처음부터 센다) */
const bigDays = new Map<number, number>();

/** 실제로 연출할 세기: 하루에 둘째 큰 사건부터는 2로 낮춘다 */
export function claimLevel(level: Level, day: number): Level {
  if (level < 3) return level;
  const n = bigDays.get(day) ?? 0;
  bigDays.set(day, n + 1);
  return n ? 2 : 3;
}

/** 같은 때 여럿이 뜨면 가장 센 것 하나만 연출한다: 가장 센 것의 자리 (같으면 먼저 온 것) */
export function strongest(list: NewsEntry[], a: Account, t: GameTime): number {
  let at = 0;
  let best = 0;
  list.forEach((e, i) => {
    const l = levelOf(e, a, t);
    if (l > best) {
      best = l;
      at = i;
    }
  });
  return at;
}
