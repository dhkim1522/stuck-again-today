import { HOLIDAYS } from '../data/holidays.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { TIME } from '../data/time.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';
import { openChapterMarket, type ChapterCheckpoints } from '../engine/chapterMarket.ts';
import { sameChapterSettlementQuote, type ChapterSalePolicy } from '../engine/chapterSettlement.ts';
import { sync } from '../engine/player.ts';
import { chapterCursor, chooseChapterLife, confirmChapter, createChapterProgress, previewChapter, sameChapterCursor,
  startArrivedChapter, updatePlayingAccount, type ChapterCursor, type ChapterMarket, type ChapterPreview,
  type ChapterProgress, type ChapterWorld, type LifeChoice } from '../engine/chapterProgress.ts';
import { loadChapter, saveChapter, type StoreFailure } from './chapterStore.ts';
import { newGame, now, playState, SPEEDS, type Game } from './game.ts';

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

type Writer = typeof saveChapter;
type Initialize = Parameters<typeof chooseChapterLife>[2];
type MarketFiles = { holidays: typeof HOLIDAYS; checkpoints?: ChapterCheckpoints };
export type ResolveChapterMarket = (market: ChapterMarket) => MarketFiles | Promise<MarketFiles>;

function arrivalStage(progress: ChapterProgress, play: PlayState, market: ChapterWorld, onProblem: OnProblem, write: Writer) {
  return {
    phase: 'arrival' as const,
    progress: structuredClone(progress),
    async start() {
      const started = startArrivedChapter(progress);
      if (!started.ok) return started;
      const game: Game = { ...structuredClone(play), world: market.world, account: structuredClone(started.next.account) };
      game.clock.real = Date.now();
      sync(game.account, game.world, game.clock.game);
      const next = { ...started.next, account: game.account, play: playState(game) };
      const saved = await write(chapterCursor(progress), next);
      if (!saved.ok) return saved;
      return { ok: true, session: playingSession(game, next, onProblem, write) } as const;
    },
  };
}

function choiceStage(progress: ChapterProgress, play: PlayState, onProblem: OnProblem, write: Writer) {
  return {
    phase: 'choice' as const,
    progress: structuredClone(progress),
    async choose(choice: LifeChoice, initialize: Initialize) {
      const chosen = chooseChapterLife(progress, choice, initialize);
      if (!chosen.ok) return chosen;
      const game = newGame(play.name, chosen.next.market.entryDate, chosen.opened.world);
      game.clock.speed = play.clock.speed;
      const { seen, opens, usedFull } = play.guide;
      game.guide = { seen, opens, usedFull };
      game.dex = play.dex;
      if (play.note) game.note = { tab: play.note.tab, diary: -1 };
      const next = { ...chosen.next, play: playState(game) };
      const saved = await write(chapterCursor(progress), next);
      if (!saved.ok) return saved;
      return { ok: true, stage: arrivalStage(next, next.play, chosen.opened, onProblem, write) } as const;
    },
  };
}

/** 일반 저장과 정산을 호출 순서대로 처리한다. 전환 뒤에는 이전 Game의 저장을 닫는다. */
export function playingSession(game: Game, initial: ChapterProgress, onProblem: OnProblem, write = saveChapter) {
  let current = initial;
  const market = { world: game.world, dataVersion: initial.market.dataVersion };
  let pending = Promise.resolve();
  let stopped: ChapterProblem | undefined;
  let generation = 0;
  let active: ChapterPreview | undefined;
  let displayed: ChapterPreview | undefined;
  function enqueue<T>(operation: () => T | Promise<T>) {
    const result = pending.then(operation);
    pending = result.then(() => {}, () => {});
    return result;
  }
  function failed(reason: ChapterProblem) {
    stopped = reason;
    onProblem(reason);
    return false;
  }
  function cancelPreview() {
    generation++;
    active = undefined;
    displayed = undefined;
  }
  function display(quote: ChapterPreview) {
    displayed = quote;
    active = structuredClone(quote);
  }
  game.persist = () => {
    if (stopped || current.phase !== 'playing') return Promise.resolve(false);
    let snapshot: { play: PlayState; account: Game['account'] };
    try {
      snapshot = structuredClone({ play: playState(game), account: game.account });
    } catch {
      return Promise.resolve(failed('invalidProgress'));
    }
    return enqueue(async () => {
      if (stopped || current.phase !== 'playing') return false;
      const update = updatePlayingAccount(current, snapshot.account);
      if (!update.ok) return failed('invalidProgress');
      const next = { ...update.next, play: snapshot.play };
      const result = await write(chapterCursor(current), next);
      if (!result.ok) return failed(result.reason);
      current = next;
      return true;
    }).catch(() => failed('storageFailure'));
  };
  function preview(sale: ChapterSalePolicy) {
    cancelPreview();
    const request = generation;
    const snapshot = structuredClone({ at: now(game), account: game.account });
    return enqueue(() => {
      if (stopped) return { ok: false, reason: stopped } as const;
      if (request !== generation) return { ok: false, reason: 'stalePreview' } as const;
      const result = previewChapter({ ...current, account: snapshot.account }, market, snapshot.at, sale);
      if (result.ok) display(result.preview);
      return result;
    });
  }
  function confirm(sale: ChapterSalePolicy, shown: ChapterPreview) {
    const request = generation;
    const snapshot = structuredClone({ at: now(game), shown, account: game.account, play: playState(game) });
    return enqueue(async () => {
      if (stopped) return { ok: false, reason: stopped } as const;
      if (current.phase !== 'playing') return { ok: false, reason: 'wrongPhase' } as const;
      if (!active || shown !== displayed || request !== generation || !sameChapterCursor(active.cursor, snapshot.shown.cursor) ||
          active.quote.at.minute !== snapshot.shown.quote.at.minute ||
          !sameChapterSettlementQuote(active.quote, snapshot.shown.quote)) return { ok: false, reason: 'stalePreview' } as const;
      const result = confirmChapter({ ...current, account: snapshot.account }, market, snapshot.at, sale, active);
      if (!result.ok) {
        if (result.reason === 'quoteChanged') display(result.preview);
        return result;
      }
      const next = { ...result.next, play: snapshot.play };
      const saved = await write(chapterCursor(current), next);
      if (!saved.ok) {
        if (saved.reason === 'conflict') failed(saved.reason);
        return saved;
      }
      current = next;
      cancelPreview();
      return { ok: true, stage: choiceStage(next, next.play, onProblem, write) } as const;
    });
  }
  return { phase: 'playing' as const, game, cursor: () => chapterCursor(current), preview, cancelPreview, confirm };
}
export type PlayingSession = ReturnType<typeof playingSession>;

function firstMarketOnly(market: ChapterMarket): MarketFiles {
  if (market.entryDate !== firstMarket.entryDate || market.startDate !== firstMarket.startDate ||
      market.seed !== firstMarket.seed || market.dataVersion !== firstMarket.dataVersion) throw new Error('Unsupported market');
  return { holidays: HOLIDAYS };
}

export async function resumeChapterStage(onProblem: OnProblem, resolveMarket: ResolveChapterMarket = firstMarketOnly) {
  const result = await loadChapter();
  if (!result.ok) return result;
  const p = result.progress;
  if (!p) return { ok: true, stage: null } as const;
  const play = (p as ChapterProgress & { play?: Partial<PlayState> }).play;
  if (!validPlay(play, p.account.startDay)) return { ok: false, reason: 'corrupt' } as const;
  if (p.phase === 'choice') return { ok: true, stage: choiceStage(p, play, onProblem, saveChapter) } as const;
  let opened: ReturnType<typeof openChapterMarket>;
  try {
    const files = await resolveMarket(structuredClone(p.market));
    opened = openChapterMarket(p.market, files.holidays, files.checkpoints);
  } catch {
    return { ok: false, reason: 'unsupportedChapter' } as const;
  }
  if (opened.entryDay !== p.account.startDay) return { ok: false, reason: 'corrupt' } as const;
  if (p.phase === 'arrival') {
    if (play.clock.game.day !== opened.entryDay || play.clock.game.minute !== TIME.wakeMinute)
      return { ok: false, reason: 'corrupt' } as const;
    return { ok: true, stage: arrivalStage(p, play, opened, onProblem, saveChapter) } as const;
  }
  const game = { ...structuredClone(play), world: opened.world, account: structuredClone(p.account) };
  return { ok: true, stage: playingSession(game, p, onProblem) } as const;
}

export async function resumeChapter(onProblem: OnProblem) {
  const result = await resumeChapterStage(onProblem);
  if (!result.ok) return result;
  if (result.stage && (result.stage.phase !== 'playing' || result.stage.cursor().chapter !== 1))
    return { ok: false, reason: 'unsupportedChapter' } as const;
  return { ok: true, session: result.stage } as const;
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
