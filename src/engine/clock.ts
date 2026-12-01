// 게임 시계. 게임 시각은 (거래일 번호, 그날의 분)으로 나타낸다.
// 하루는 07:00 기상 ~ 다음 날 02:00(26:00). 주말·공휴일은 시계에 아예 없다(건너뜀).
//
// 시계는 저장하지 않고 계산한다: 마지막으로 확인한 게임 시각 + 그사이 흐른 현실 시간 × 배속.
// 그래서 접속하지 않은 동안에도 시간이 흐른다.

import { TIME } from '../data/time.ts';
import { dateToEpochDay, type Calendar } from './calendar.ts';

export interface GameTime {
  /** 거래일 번호 (0 = 게임 첫날) */
  day: number;
  /** 그날 0시부터 센 분. 420(07:00) 이상 1560(다음 날 02:00) 미만 */
  minute: number;
}

export type Session = 'beforeOpen' | 'pre' | 'regular' | 'after' | 'closed';

/** 장 구분: 개장 전 / 프리장 / 정규장 / 애프터장 / 장 마감 */
export function sessionAt(minute: number): Session {
  if (minute < TIME.preOpen) return 'beforeOpen';
  if (minute < TIME.regularOpen) return 'pre';
  if (minute < TIME.regularClose) return 'regular';
  if (minute < TIME.afterClose) return 'after';
  return 'closed';
}

export const SESSION_NAMES: Record<Session, string> = {
  beforeOpen: '개장 전',
  pre: '프리장',
  regular: '정규장',
  after: '애프터장',
  closed: '장 마감',
};

export function isMarketOpen(minute: number): boolean {
  const s = sessionAt(minute);
  return s === 'pre' || s === 'regular' || s === 'after';
}

/** 첫날 아침 */
export function gameStart(): GameTime {
  return { day: 0, minute: TIME.wakeMinute };
}

/**
 * 플레이어가 처음 시작하는 게임 시각: 실제 오늘 날짜의 아침 (확정 2026-11-13).
 * 오늘이 주말·공휴일이면 다음 거래일 아침. 세계 첫날보다 이르면 세계 첫날.
 */
export function playerStart(calendar: Calendar, realDate: string): GameTime {
  const target = Math.max(dateToEpochDay(realDate), calendar.startEpochDay);
  let day = 0;
  while (calendar.epochDayOf(day) < target) day++;
  return { day, minute: TIME.wakeMinute };
}

/** 잠자기: 다음 거래일 07:00 */
export function sleep(t: GameTime): GameTime {
  return { day: t.day + 1, minute: TIME.wakeMinute };
}

/**
 * 게임 분만큼 시계를 앞으로 돌린다. 02:00이 되면 강제 취침해 다음 거래일 07:00으로 넘어가고,
 * 남은 시간은 그 아침부터 이어서 흐른다.
 */
export function advance(t: GameTime, gameMinutes: number): GameTime {
  if (gameMinutes < 0) throw new RangeError('시계는 뒤로 가지 않는다');
  let { day, minute } = t;
  let left = gameMinutes;
  const dayLength = TIME.forcedSleepMinute - TIME.wakeMinute;
  while (left > 0) {
    const untilSleep = TIME.forcedSleepMinute - minute;
    if (left < untilSleep) {
      minute += left;
      left = 0;
    } else {
      left -= untilSleep;
      day += 1;
      minute = TIME.wakeMinute;
      // 하루 이상 남았으면 통째로 건너뛴다
      if (left >= dayLength) {
        const skip = Math.floor(left / dayLength);
        day += skip;
        left -= skip * dayLength;
      }
    }
  }
  return { day, minute };
}

/** 현실 시간(ms) × 배속 → 게임 분 */
export function realMsToGameMinutes(realMs: number, speed: number, msPerMinute: number = TIME.realMsPerGameMinuteAt1x): number {
  return (realMs * speed) / msPerMinute;
}

export function compareTime(a: GameTime, b: GameTime): number {
  return a.day !== b.day ? a.day - b.day : a.minute - b.minute;
}

/** 'HH:MM' (26:00 같은 자정 넘김은 02:00으로) */
export function formatMinute(minute: number): string {
  const m = Math.floor(minute) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
