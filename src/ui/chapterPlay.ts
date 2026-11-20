import { HOLIDAYS } from '../data/holidays.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { TIME } from '../data/time.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { chapterCursor, createChapterProgress, updatePlayingAccount, type ChapterCursor, type ChapterProgress } from '../engine/chapterProgress.ts';
import { loadChapter, saveChapter, type StoreFailure } from './chapterStore.ts';
import { newGame, playState, SPEEDS, type Game } from './game.ts';

const firstMarket = {
  seed: FIRST_CHAPTER.seed, startDate: FIRST_CHAPTER.startDate, entryDate: FIRST_CHAPTER.entryDate,
  dataVersion: chapterMarketVersion(FIRST_CHAPTER.seed, FIRST_CHAPTER.startDate, HOLIDAYS),
};

type PlayState = ReturnType<typeof playState>;
export type ChapterProblem = StoreFailure['reason'] | 'unsupportedChapter';
type OnProblem = (reason: ChapterProblem) => void;

function validPlay(p: Partial<PlayState> | undefined, startDay: number): p is PlayState {
  const clock = p?.clock;
  const strings = (v: unknown) => Array.isArray(v) && v.every(s => typeof s === 'string');
  const at = (t: Game['clock']['game'] | undefined) => !!t && Number.isSafeInteger(t.day) && t.day >= startDay &&
    Number.isFinite(t.minute) && t.minute >= TIME.wakeMinute && t.minute < TIME.forcedSleepMinute;
  return !!p && typeof p.name === 'string' && p.name.trim().length > 0 && !!clock &&
    at(clock.game) && Number.isFinite(clock.real) && clock.real > 0 && SPEEDS.some(s => s === clock.speed) &&
    strings(p.seen) && !!p.guide && strings(p.guide.seen) && Number.isSafeInteger(p.guide.opens) &&
    typeof p.guide.usedFull === 'boolean' && (!p.guide.firstDay || strings(p.guide.firstDay.done)) &&
    (!p.calls || (Array.isArray(p.calls) && p.calls.every(c => c && typeof c.stock === 'string' && Number.isFinite(c.price)))) &&
    (!p.note || (typeof p.note === 'object' && Number.isSafeInteger(p.note.diary))) &&
    (!p.dex || (typeof p.dex === 'object' && Object.values(p.dex).every(e => e && strings(e.endings)))) &&
    (!p.moments || (typeof p.moments === 'object' && Object.values(p.moments).every(Number.isSafeInteger))) &&
    (!p.momentShots || (typeof p.momentShots === 'object' && Object.values(p.momentShots).every(s => s && typeof s.scene === 'string'))) &&
    (!p.weekendVisit || (at(p.weekendVisit.from) && Number.isFinite(p.weekendVisit.fromTotal) &&
      ['home', 'park'].includes(p.weekendVisit.weekendPlace))) &&
    (!p.lastSeen || (at(p.lastSeen.at) && Number.isFinite(p.lastSeen.total)));
}

/** 같은 탭 안에서는 마지막으로 커밋한 커서 다음에만 쓴다. 한 번 실패한 판의 대기 쓰기도 모두 중단한다. */
export function playingSession(game: Game, initial: ChapterProgress, onProblem: OnProblem, write = saveChapter) {
  let current = initial;
  let pending = Promise.resolve(true);
  let stopped = false;
  function failed(reason: ChapterProblem) {
    stopped = true;
    onProblem(reason);
    return false;
  }
  game.persist = () => {
    if (stopped) return Promise.resolve(false);
    let snapshot: { play: PlayState; account: Game['account'] };
    try {
      snapshot = structuredClone({ play: playState(game), account: game.account });
    } catch {
      return Promise.resolve(failed('invalidProgress'));
    }
    pending = pending.then(async ok => {
      if (!ok || stopped) return false;
      const update = updatePlayingAccount(current, snapshot.account);
      if (!update.ok) return failed('invalidProgress');
      const next = { ...update.next, play: snapshot.play };
      const result = await write(chapterCursor(current), next);
      if (!result.ok) return failed(result.reason);
      current = next;
      return true;
    }).catch(() => failed('storageFailure'));
    return pending;
  };
  return { game, cursor: () => chapterCursor(current) };
}
export type PlayingSession = ReturnType<typeof playingSession>;

export async function resumeChapter(onProblem: OnProblem) {
  const result = await loadChapter();
  if (!result.ok) return result;
  if (!result.progress) return { ok: true, session: null } as const;
  const p = result.progress;
  if (p.phase !== 'playing' || p.chapter !== 1 || p.market.entryDate !== firstMarket.entryDate ||
      p.market.startDate !== firstMarket.startDate || p.market.seed !== firstMarket.seed || p.market.dataVersion !== firstMarket.dataVersion)
    return { ok: false, reason: 'unsupportedChapter' } as const;
  const play = (p as ChapterProgress & { play?: Partial<PlayState> }).play;
  if (!validPlay(play, p.account.startDay)) return { ok: false, reason: 'corrupt' } as const;
  const { world, entryDay } = openChapterMarket(p.market, HOLIDAYS);
  if (entryDay !== p.account.startDay) return { ok: false, reason: 'corrupt' } as const;
  const game = { ...structuredClone(play), world, account: structuredClone(p.account) };
  return { ok: true, session: playingSession(game, p, onProblem) } as const;
}

export async function beginChapter(name: string, previous: ChapterCursor | null, onProblem: OnProblem) {
  const { world } = openChapterMarket(firstMarket, HOLIDAYS);
  const game = newGame(name, firstMarket.entryDate, world);
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  const { age, target } = FIRST_CHAPTER;
  const chapter = createChapterProgress(crypto.randomUUID(), { market: firstMarket, target, age }, game.account);
  const next = { ...chapter, play: playState(game) };
  const result = await saveChapter(previous, next, previous !== null);
  return result.ok ? { ok: true, session: playingSession(game, next, onProblem) } as const : result;
}
