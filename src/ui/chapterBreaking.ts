import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { newsPriority } from './breaking.ts';
import type { Game } from './game.ts';
import { publishedDayNews } from './marketNews.ts';
import type { NewsEntry } from './news.ts';

const DAILY_LIMIT = 2;
const MIN_GAP = 15;
/** 오전에 한 건을 열면 남은 한 건은 이 시각 뒤에 나온 기사의 몫이다. 12~15시를 재어 가장 긴 빈 시간이 가장 짧은 13시로 정했다(handoff/features/news-split.md). */
export const AFTERNOON_MINUTE = 13 * 60;

export interface ChapterBreaking {
  day: number;
  minute: number;
  ids: string[];
}

type Playback = Pick<Game, 'account' | 'breaking' | 'life' | 'seen' | 'world'>;

/**
 * 한 건을 쓴 날, 두 번째 자리를 비워 두고 기다릴 머리기사. 첫 속보 뒤에 나오고 from 시각에 아직 나오는 중이거나 나오기 전인 것만 기다린다.
 * 첫 속보보다 먼저 나온 머리기사는 대기열에 있었다면 가장 강한 기사로 이미 열렸다. 눈뜨기 전이나 건너뛴 시간에 나와 대기열에 없으면
 * 기다려도 오지 않으므로, 나온 시각이 지나면 자리를 풀고 큰 사건 조건으로 다른 기사와 함께 고른다.
 */
function reservedHeadline(game: Playback, day: number, from = -Infinity) {
  if (game.breaking?.day !== day || game.breaking.ids.length !== DAILY_LIMIT - 1) return;
  const used = game.breaking.minute;
  return openableNews(game, day).find(item => item.headline && item.minute > used && item.minute >= from);
}

/**
 * 그날 속보로 열 수 있는 기사. 지켜보는 동안 대기열에 넣는 newsBetween과 같은 목록(publishedDayNews, 그날 날짜)에서
 * 아직 읽지 않았고 마감과 강제 취침 전에 나오는 것만 고른다. 미리 보는 조건이 대기열과 어긋나면 오지 않을 기사에 자리만 잡는다.
 */
function openableNews(game: Playback, day: number) {
  const date = game.world.calendar.dateOf(day);
  const used = game.breaking?.day === day ? game.breaking.ids : [];
  return publishedDayNews(game.world, day).filter(item => item.date === date && item.minute < TIME.forcedSleepMinute &&
    !game.seen.includes(item.id) && !used.includes(item.id) &&
    (!game.life || compareTime({ day, minute: item.minute }, game.life.deadline) < 0));
}

/**
 * 오전에 한 건을 열어 두 번째 자리가 오후 몫으로 남았다. 13시부터 20시 애프터장 마감 전까지 열 수 있는 기사가 그날 실제로 있을 때만 남긴다.
 * 없으면 오전 기사도 기존 간격과 우선순위대로 연다. 20시 결산 뒤 밤 기사는 저녁 활동으로 시간을 건너뛰면 대개 대기열에 오지 않아 치지 않는다.
 * 그날 기사·읽음·속보 기록으로만 정하므로 저장을 다시 열어도 같다.
 */
function afternoonShareLeft(game: Playback, day: number) {
  const used = game.breaking?.day === day ? game.breaking : undefined;
  return used?.ids.length === DAILY_LIMIT - 1 && used.minute < AFTERNOON_MINUTE &&
    openableNews(game, day).some(item => item.minute >= AFTERNOON_MINUTE && item.minute < TIME.afterClose);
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
  // 지금 나왔거나 곧 나올 머리기사가 있으면 두 번째 자리는 그 기사 몫이다. 지난 머리기사는 아래 큰 사건 조건으로 열린다.
  const headline = reservedHeadline(game, at.day, at.minute);
  if (headline) return headline.id === entry.item.id;
  // 오후 몫은 13시(AFTERNOON_MINUTE) 뒤에 나온 기사에 쓴다. 오전 기사를 늦게 띄우면 이미 움직인 시세와 어긋난다.
  // 큰 사건(머리기사·시장을 흔드는 발표·보유 종목의 상·하한가)은 오전에도 바로 연다.
  // 오후에 열 기사가 없는 날은 남겨 둘 몫이 없다.
  return entry.item.minute >= AFTERNOON_MINUTE || !afternoonShareLeft(game, at.day) ||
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
