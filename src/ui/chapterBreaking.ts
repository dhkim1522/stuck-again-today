import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { newsPriority } from './breaking.ts';
import type { Game } from './game.ts';
import type { NewsEntry } from './news.ts';

const DAILY_LIMIT = 2;
const MIN_GAP = 15;
/** 오전에 한 건을 열면 남은 한 건은 이 시각 뒤에 나온 기사의 몫이다. */
export const AFTERNOON_MINUTE = 12 * 60;

export interface ChapterBreaking {
  day: number;
  minute: number;
  ids: string[];
}

type Playback = Pick<Game, 'account' | 'breaking' | 'life' | 'seen' | 'world'>;

function reservedHeadline(game: Playback, day: number) {
  if (game.breaking?.day !== day || game.breaking.ids.length !== DAILY_LIMIT - 1) return;
  const { date, news } = game.world.day(day);
  return news.find(item => item.headline && item.date === date && !game.seen.includes(item.id) &&
    (!game.life || compareTime({ day, minute: item.minute }, game.life.deadline) < 0));
}

/** 오전에 한 건을 열어 두 번째 자리가 오후 몫으로 남았다. */
function afternoonShareLeft(game: Playback, day: number) {
  const used = game.breaking?.day === day ? game.breaking : undefined;
  return used?.ids.length === DAILY_LIMIT - 1 && used.minute < AFTERNOON_MINUTE;
}

export function nextChapterBreakingAt(game: Playback, day: number): number | undefined {
  const used = game.breaking?.day === day ? game.breaking : undefined;
  if (used && used.ids.length >= DAILY_LIMIT) return;
  const headline = reservedHeadline(game, day);
  const minute = Math.max(used ? used.minute + MIN_GAP : TIME.wakeMinute, headline?.minute ?? 0);
  const limit = game.life?.deadline;
  if (minute >= TIME.forcedSleepMinute || (limit && compareTime({ day, minute }, limit) >= 0)) return;
  return minute;
}

export function validChapterBreaking(v: ChapterBreaking, startDay: number): boolean {
  return Number.isSafeInteger(v.day) && v.day >= startDay && Number.isFinite(v.minute) &&
    v.minute >= TIME.wakeMinute && v.minute < TIME.forcedSleepMinute &&
    Array.isArray(v.ids) && v.ids.length > 0 && v.ids.length <= DAILY_LIMIT &&
    v.ids.every(id => typeof id === 'string' && id.length > 0) && new Set(v.ids).size === v.ids.length;
}

export function inChapterBreakingQueue(game: Playback, entry: NewsEntry, at: GameTime): boolean {
  if (entry.day !== at.day || entry.item.minute > at.minute || game.seen.includes(entry.item.id) ||
      (game.breaking?.day === at.day && game.breaking.ids.includes(entry.item.id))) return false;
  const headline = reservedHeadline(game, at.day);
  if (headline) return headline.id === entry.item.id;
  // 오후 몫은 12시 뒤에 나온 기사에 쓴다. 오전 기사를 늦게 띄우면 이미 움직인 시세와 어긋난다.
  // 큰 사건(머리기사·시장을 흔드는 발표·보유 종목의 상·하한가)은 오전에도 바로 연다.
  return !afternoonShareLeft(game, at.day) || entry.item.minute >= AFTERNOON_MINUTE ||
    newsPriority(entry, game.account, at, game.world) === 3;
}

export function canOpenChapterBreaking(game: Playback, at: GameTime): boolean {
  const earliest = nextChapterBreakingAt(game, at.day);
  return earliest !== undefined && at.minute >= earliest && at.minute < TIME.forcedSleepMinute &&
    (!game.life || compareTime(at, game.life.deadline) < 0);
}

/** 실제 열 때만 자리를 쓴다. 기사 읽음과 함께 이 값을 저장한다. */
export function recordChapterBreaking(game: Playback, entry: NewsEntry, at: GameTime): boolean {
  if (!canOpenChapterBreaking(game, at) || !inChapterBreakingQueue(game, entry, at)) return false;
  const ids = game.breaking?.day === at.day ? game.breaking.ids : [];
  game.breaking = { ...at, ids: [...ids, entry.item.id] };
  return true;
}
