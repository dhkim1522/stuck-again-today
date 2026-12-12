// 화면에 쓰는 숫자·날짜·조사 모양

import { WEEKDAY_NAMES, dateToEpochDay, epochDayToDate, weekday, type Calendar } from '../engine/calendar.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';

/** 받침이 있으면 withBatchim, 없으면 withoutBatchim을 붙인다. */
export function josa(name: string, withBatchim: string, withoutBatchim: string): string {
  const ending = name.charCodeAt(name.length - 1) - 0xac00;
  return name + (ending >= 0 && ending < 11172 && ending % 28 !== 0 ? withBatchim : withoutBatchim);
}

export function iGa(name: string): string {
  return josa(name, '이', '가').slice(-1);
}

/** 1234567 → '1,234,567' */
export function won(n: number): string {
  return Math.round(n).toLocaleString('ko-KR');
}

/** 0.0123 → '+1.2%' (UI_RULES: 소수 한 자리) */
export function pct(rate: number): string {
  const v = Math.round(rate * 1000) / 10;
  return `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v).toFixed(1)}%`;
}

/** 214000 → '+214,000원', -64200 → '-64,200원' (부호는 금액 쪽에만) */
export function signedWon(n: number): string {
  const r = Math.round(n);
  return `${r > 0 ? '+' : r < 0 ? '-' : ''}${won(Math.abs(r))}원`;
}

/** 0.043 → '4.3%' (부호 없이. 금액 옆 괄호 안에 쓴다) */
export function plainPct(rate: number): string {
  return `${(Math.abs(Math.round(rate * 1000)) / 10).toFixed(1)}%`;
}

/** 'up' | 'down' | '' : 등락 색. 화면에 0(0원, 0.0%)으로 보이는 값은 색 없이 */
export function tone(n: number): string {
  return n >= 0.0005 ? 'up' : n < -0.0005 ? 'down' : '';
}

/** 소식 딱지의 모양: 공식 발표는 어디서나 밝은 바탕(사건 창과 같게, UI_RULES 딱지), 나머지는 노랑 */
export function newsTag(tag: string): string {
  return tag === '공식 발표' ? ' official' : '';
}

/** 화면에 쓰는 달력 시각. 거래일의 24:00 이후는 달력의 다음 날짜다. */
export function calendarDateTime(date: string, minute: number): { date: string; minute: number } {
  return {
    date: minute < 1440 ? date : epochDayToDate(dateToEpochDay(date) + Math.floor(minute / 1440)),
    minute: Math.floor(minute) % 1440,
  };
}

export function gameCalendarDate(calendar: Calendar, { day, minute }: GameTime): string {
  return calendarDateTime(calendar.dateOf(day), minute).date;
}

/** '2026-11-16' → '11월 16일 월' */
export function dateLabel(date: string): string {
  const [, m, d] = date.split('-').map(Number) as [number, number, number];
  return `${m}월 ${d}일 ${WEEKDAY_NAMES[weekday(dateToEpochDay(date))]}`;
}

export function appointmentSkipLabel({ date, title, minute }: { date: string; title: string; minute?: number }, today: string): string {
  if (minute === undefined) return `주말 · ${title}`;
  const day = date === today ? '오늘' : `${dateLabel(date)}요일`;
  return `${day} ${formatMinute(minute)} · ${title}`;
}
