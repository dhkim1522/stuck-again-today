// 2.0 새 판(life-v3)의 시간 규칙 (사용자 결정, handoff/features/v2-1-clock-rules.md)
// - 앱을 닫거나 숨기면 시계가 멈추고, 돌아오면 멈춘 시각에서 이어진다.
// - 「자동 진행」을 켜 두면 닫아 둔 동안 다음 20:00 결산까지만 흐른다(20:00 뒤에 닫았으면 다음 날 20:00).
//   다음 날이 쉬는 날이면 그날 밤에서 멈춘다. 고를 카드가 뜬 채 닫았으면 흐르지 않는다.
// 서버(server/src/verifiedLife.ts pausableClock)는 현실보다 늦은 입력을 받고 앞선 입력만 거부한다.

import { TIME } from '../data/time.ts';
import type { Calendar } from './calendar.ts';
import { advance, compareTime, realMsToGameMinutes, type GameTime } from './clock.ts';
import { isNewStoryMarket } from './storyConditions.ts';

/** 이 판의 시계가 닫아 둔 동안 멈추나 (life-v3 판만. 예전 판은 지금처럼 흐른다) */
export function pausesClock(calendar: Pick<Calendar, 'lifeMarketSeed'> | undefined): boolean {
  return isNewStoryMarket(calendar);
}

/** 쉬는 날 앞의 밤에 자동 진행이 멈추는 자리. 02:00 강제 취침 바로 앞이라 주말 고르기를 지나치지 않는다 */
export const AUTO_NIGHT_STOP = TIME.forcedSleepMinute - 1;

/** 다음 날이 쉬는 날(주말·공휴일)인가 */
export function holidayFollows(calendar: Pick<Calendar, 'epochDayOf'>, day: number): boolean {
  return calendar.epochDayOf(day + 1) - calendar.epochDayOf(day) > 1;
}

/** 자동 진행을 켜 두고 at에 닫았을 때 흐를 수 있는 끝 (at보다 앞서지 않고, 장의 기한을 넘지 않는다) */
export function autoAdvanceLimit(calendar: Pick<Calendar, 'epochDayOf'>, at: GameTime, deadline: GameTime): GameTime {
  let end: GameTime;
  if (at.minute < TIME.afterClose) end = { day: at.day, minute: TIME.afterClose };
  else if (holidayFollows(calendar, at.day)) end = { day: at.day, minute: Math.max(at.minute, AUTO_NIGHT_STOP) };
  else end = { day: at.day + 1, minute: TIME.afterClose };
  if (compareTime(end, deadline) > 0) end = { ...deadline };
  return compareTime(end, at) < 0 ? { ...at } : end;
}

export interface PausedClock {
  game: GameTime;
  /** 멈춘 현실 시각 (ms) */
  real: number;
  speed: number;
  msPerMinute?: number;
}

/**
 * 돌아온 시각(real)의 게임 시각. 자동 진행이 꺼져 있으면 멈춘 자리 그대로,
 * 켜져 있으면 닫아 둔 현실 시간만큼 흐르되 autoAdvanceLimit까지만.
 */
export function resumedAt(clock: PausedClock, real: number, auto: boolean, calendar: Pick<Calendar, 'epochDayOf'>, deadline: GameTime): GameTime {
  if (!auto) return { ...clock.game };
  const limit = autoAdvanceLimit(calendar, clock.game, deadline);
  const flowed = advance(clock.game, realMsToGameMinutes(Math.max(0, real - clock.real), clock.speed, clock.msPerMinute));
  return compareTime(flowed, limit) < 0 ? flowed : limit;
}
