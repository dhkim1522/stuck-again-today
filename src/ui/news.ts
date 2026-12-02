// 뉴스: 지금까지 나온 소식, 지켜보는 동안 새로 나온 소식, 소식마다 함께 보여 줄 움직임 한 줄.

import { SECTORS } from '../data/sectors.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import type { NewsItem } from '../engine/events.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { historyDay } from '../engine/marketHistory.ts';
import { epochDayToDate, dateToEpochDay } from '../engine/calendar.ts';
import type { GameWorld } from '../engine/player.ts';
import { dateLabel, pct } from './format.ts';
import { world as legacyWorld } from './game.ts';
import { quote, stockOf } from './market.ts';

/** 소식과, 그 소식이 주가에 반영된 거래일 (주말 소식은 다음 개장일) */
export interface NewsEntry {
  item: NewsItem;
  day: number;
}

/** 거래일 n에 딸린 소식 중 t 시각까지 나온 것 */
function shownOn(n: number, t: GameTime, world: GameWorld): NewsEntry[] {
  const date = world.calendar.dateOf(n);
  return chapterDayNews(world, n, historyDay(world, n)?.news).filter((x) => n < t.day || x.date < date || x.minute <= t.minute)
    .map((item) => ({ item, day: n }));
}

/** from 뒤로 to까지 나온 그날의 새 소식 (지켜보는 동안 뜬 것). 날이 바뀌었으면 없음 */
export function newsBetween(from: GameTime, to: GameTime, world = legacyWorld): NewsEntry[] {
  if (from.day !== to.day || compareTime(to, from) <= 0) return [];
  const date = world.calendar.dateOf(to.day);
  return chapterDayNews(world, to.day).filter((x) => x.date === date && x.minute > from.minute && x.minute <= to.minute)
    .sort((a, b) => a.minute - b.minute)
    .map((item) => ({ item, day: to.day }));
}

/** 생활 선택으로 직접 보낸 시간. 거래일 경계의 휴일 기사는 기존 주말 요약에서 보여 준다. */
export function newsDuringChoice(from: GameTime, to: GameTime, world = legacyWorld): NewsEntry[] {
  if (from.day === to.day) return newsBetween(from, to, world);
  const entries: NewsEntry[] = [];
  for (let day = from.day; day <= to.day; day++) {
    const start = day === from.day ? from : { day, minute: -1 };
    const end = day === to.day ? to : { day, minute: Infinity };
    entries.push(...newsBetween(start, end, world));
  }
  return entries;
}

/** 최근 거래일 days일치 소식을 날짜별로 (새것이 위) */
export function recentNews(t: GameTime, days = 5, world = legacyWorld): { label: string; date: string; items: NewsEntry[] }[] {
  const all: NewsEntry[] = [];
  for (let n = t.day; n >= Math.max(0, t.day - days + 1); n--) all.push(...shownOn(n, t, world));
  const today = world.calendar.dateOf(t.day);
  // 26:00 같은 자정 넘김은 다음 날짜로 친다
  const realDate = (e: NewsEntry) => (e.item.minute >= 1440 ? epochDayToDate(dateToEpochDay(e.item.date) + 1) : e.item.date);
  const nowDate = t.minute >= 1440 ? epochDayToDate(dateToEpochDay(today) + 1) : today;
  const yesterday = epochDayToDate(dateToEpochDay(nowDate) - 1);
  const groups = new Map<string, NewsEntry[]>();
  for (const e of all) {
    const d = realDate(e);
    groups.set(d, [...(groups.get(d) ?? []), e]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, items]) => ({
      date,
      label: date === nowDate ? '오늘' : date === yesterday ? '어제' : dateLabel(date),
      items: items.sort((a, b) => (a.item.date === b.item.date ? b.item.minute - a.item.minute : a.item.date < b.item.date ? 1 : -1)),
    }));
}

/** 그 거래일의 등락률 (오늘이면 지금까지). 증권 앱과 같은 기준: 전날 정규장 종가 → 그날 정규장 종가 */
function changeOn(id: string, n: number, t: GameTime, world: GameWorld): number | undefined {
  if (n === t.day) return quote(id, t, world).change;
  const s = (historyDay(world, n) ?? world.day(n)).stocks[id];
  return s ? s.regularClose / s.base - 1 : undefined;
}

function average(ids: string[], n: number, t: GameTime, world: GameWorld): number {
  const v = ids.map((id) => changeOn(id, n, t, world)).filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}

/** 소식과 함께 보여 줄 움직임 한 줄: 대상 종목, 업종, 시장 전체 */
export function newsMove(e: NewsEntry, t: GameTime, world = legacyWorld): { label: string; change: number } {
  const { item, day } = e;
  if (item.stock) return { label: stockOf(item.stock).name, change: changeOn(item.stock, day, t, world) ?? 0 };
  const listed = world.listedOn(world.calendar.dateOf(day));
  if (item.layer === 'industry' && item.sectors[0]) {
    const sec = item.sectors[0];
    return { label: SECTORS.find((s) => s.id === sec)!.name, change: average(listed.filter((s) => s.sector === sec).map((s) => s.id), day, t, world) };
  }
  return { label: '시장 전체', change: average(listed.map((s) => s.id), day, t, world) };
}

export function moveText(m: { label: string; change: number }): string {
  return `${m.label} ${pct(m.change)}`;
}

/** 소식의 시각 표시 ('13:20', 주말 소식은 '토 10:00') */
export function newsWhen(e: NewsEntry): string {
  const m = Math.floor(e.item.minute) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** 관련 업종 이름 (모달의 시각 옆) */
export function newsSector(item: NewsItem): string {
  if (item.stock) return SECTORS.find((s) => s.id === stockOf(item.stock!).sector)!.name;
  if (item.layer === 'macro') return '시장 전체';
  return item.sectors[0] ? SECTORS.find((s) => s.id === item.sectors[0])!.name : '';
}
