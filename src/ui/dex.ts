// 사건 도감 기록 (V2-3, 기획서 7장 "사건 도감"): 사건 종류(이벤트)마다 한 칸. 그 사건의 소식을 처음 보면
// (모달이 떴거나 뉴스 탭·종목 화면에서 열었을 때) 칸이 열리고, 본 결말(마지막 단계)에 도장이 찍힌다.
// 화면은 DexView.tsx(시안 docs/pixel/codex.src.html). 여기서는 기록과 진행을 낸다.

import { EVENTS, type EventLayer, type StageTag } from '../data/events.ts';
import { save, type Game } from './game.ts';
import { recentNews, type NewsEntry } from './news.ts';
import type { GameTime } from '../engine/clock.ts';

export interface DexEntry {
  /** 처음 본 게임 날짜 */
  first: string;
  /** 처음 본 사건의 종목 (개별 기업) */
  stock?: string;
  /** 그때 그 종목을 들고 있었나 */
  held: boolean;
  /** 본 결말(마지막 단계 이름) */
  endings: string[];
}

/** 사건마다의 결말 (다음 단계가 없는 단계) */
const ENDINGS = new Map(EVENTS.map((e) => [e.id, Object.entries(e.stages).filter(([, st]) => !st.next?.length).map(([k]) => k)]));

export function dexOf(g: Game): Record<string, DexEntry> {
  g.dex ??= {};
  return g.dex;
}

/** 소식을 봤다: 칸을 열고, 결말이면 도장 */
export function recordDex(g: Game, e: NewsEntry): void {
  if (g.life) return;
  const dex = dexOf(g);
  const id = e.item.template;
  let d = dex[id];
  let changed = false;
  if (!d) {
    d = dex[id] = { first: g.world.calendar.dateOf(e.day), stock: e.item.stock, held: !!(e.item.stock && g.account.holdings[e.item.stock]), endings: [] };
    changed = true;
  }
  if (ENDINGS.get(id)?.includes(e.item.stage) && !d.endings.includes(e.item.stage)) {
    d.endings.push(e.item.stage);
    changed = true;
  }
  if (changed) save(g);
}

/** 도감 칸의 사건 이름: events.ts의 name, 없으면 첫 단계 제목({stock}·{person} 자리는 ○○) */
export function dexName(id: string): string {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) return id;
  return e.name ?? (e.stages[e.start]?.title ?? id).replace(/\{(stock|person)\}/g, '○○');
}

/** 진행: 전체와 층별 "108 중 23", 찍힌 결말 도장 수 */
export function dexProgress(g: Game): { seen: number; total: number; stamps: number; byLayer: Record<EventLayer, { seen: number; total: number }> } {
  const dex = dexOf(g);
  const byLayer = { macro: { seen: 0, total: 0 }, industry: { seen: 0, total: 0 }, company: { seen: 0, total: 0 } } as Record<EventLayer, { seen: number; total: number }>;
  for (const e of EVENTS) {
    byLayer[e.layer].total += 1;
    if (dex[e.id]) byLayer[e.layer].seen += 1;
  }
  const known = Object.keys(dex).filter((k) => ENDINGS.has(k));
  return { seen: known.length, total: EVENTS.length, stamps: known.reduce((n, k) => n + dex[k]!.endings.length, 0), byLayer };
}

/** 그 사건의 결말 수와 본 수 ("결말 3개 중 1개") */
export function dexEndings(g: Game, id: string): { seen: number; total: number } {
  return { seen: dexOf(g)[id]?.endings.length ?? 0, total: ENDINGS.get(id)?.length ?? 0 };
}

/** 그 사건의 결말들 (events.ts의 단계 순서. 못 본 결말도 자리를 지킨다) */
export function dexEndingList(id: string): { k: string; tag: StageTag; title: string }[] {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) return [];
  return (ENDINGS.get(id) ?? []).map((k) => ({ k, tag: e.stages[k]!.tag, title: e.stages[k]!.title }));
}

/**
 * 화면 확인용(주소 끝 -seen, -dex): 지난 days거래일 동안 나온 소식을 모두 본 것으로 칸을 연다.
 * 보유 딱지를 볼 수 있게 개별 기업 칸 셋 중 하나는 들고 있었던 것으로 한다(시험용 계좌에서만).
 */
export function seedDex(g: Game, t: GameTime, days = 8): void {
  const all = recentNews(t, days, g.world).flatMap((x) => x.items).reverse();
  for (const e of all) recordDex(g, e);
  let k = 0;
  for (const d of Object.values(dexOf(g))) if (d.stock && k++ % 3 === 0) d.held = true;
}
