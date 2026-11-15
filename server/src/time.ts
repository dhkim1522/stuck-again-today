// 서버 시각과 날짜 규칙. 한국 시각(UTC+9, 서머타임 없음) 기준.
// 게임 날짜는 잠자기·주말 건너뛰기 때문에 현실보다 앞서 간다(기획서 3장). 그래서 시계 조작은
// "게임 날짜가 현실 시간으로 갈 수 있는 것보다 빠른가"(빠르기 검사)로만 본다.

import { Calendar } from '../../src/engine/calendar.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { TIME } from '../../src/data/time.ts';
import { PACE_SLACK_DAYS } from './rules.ts';
import type { ServerTime } from '../../src/net/types.ts';

const KST_MS = 9 * 3_600_000;

export const calendar = new Calendar(TIME.startDate, HOLIDAYS);

export function kst(now: number): ServerTime {
  const d = new Date(now + KST_MS);
  return { now, kstDate: d.toISOString().slice(0, 10), kstMinute: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function isDate(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
}

/** 게임 날짜 → 거래일 번호 (거래일이 아니면 -1) */
export function tradingIndex(date: string): number {
  if (!isDate(date)) return -1;
  // 너무 먼 날짜는 달력을 끝없이 늘리지 않게 막는다
  if (date > '2100-01-01') return -1;
  return calendar.indexOf(date);
}

/**
 * 빠르기 검사: (기준 거래일, 기준 시각)에서 지금까지 흐른 현실 시간으로 갈 수 있는 가장 먼 거래일.
 * paceHours가 0이면 검사하지 않는다(Infinity).
 */
export function maxReachableIndex(anchorIndex: number, anchorAt: number, now: number, paceHours: number): number {
  if (!(paceHours > 0)) return Infinity;
  const steps = Math.floor(Math.max(0, now - anchorAt) / (paceHours * 3_600_000));
  return anchorIndex + steps + PACE_SLACK_DAYS;
}
