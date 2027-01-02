import { enrollLife, lifeServerUrl } from '../net/lifeVerification.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { CURRENT_LIFE_STORY_SET, type LifeEnrollment, type LifeInput } from '../engine/lifeVerification.ts';
import { chapterTestMode } from '../edition.ts';
import { chapterDeadline, completedLife, LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { carryEmployment, currentEmployer, retireEmployment } from '../engine/employment.ts';
import { compareTime } from '../engine/clock.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { canWearWardrobe, DEFAULT_WARDROBE, isStoredCharacterAppearance, isWardrobe, type CharacterAppearance, type Wardrobe } from '../data/characterAppearance.ts';
import { purchaseWardrobeItem } from '../engine/wardrobePurchase.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { carryLifeCardLog, noteBridgeTimes, notePartner } from '../engine/account/lifeCardLog.ts';
import { datingNow } from '../engine/datingNow.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { SIDE_JOBS } from '../data/sideJobs.ts';
import { TIME } from '../data/time.ts';
import { WEEKEND_PLACES } from '../data/weekend.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { chapterTradeRules, realizedFromLedger, sync } from '../engine/player.ts';
import { chapterCursor, chapterStatus, chooseChapterLife, advanceChapter, createChapterProgress, dayRecord,
  startArrivedChapter, updatePlayingAccount, type ChapterCursor,
  type ChapterIntroProgress, type ChapterProgress, type ChapterWorld, type LifeChoice } from '../engine/chapterProgress.ts';
import { validRaceResult } from '../engine/weekendRace.ts';
import { bridgeCardTimes, bundleFactIds } from '../engine/lifeStoryBundle.ts';
import { applyLunchChoice } from '../engine/lunchBet.ts';
import { applySoldMateChoice } from '../engine/soldStockMate.ts';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { hourlyJobReceipt } from '../engine/hourlyJobReceipt.ts';
import { canStartHourlyJob, completeHourlyJob } from '../engine/hourlySideJob.ts';
import { settleSeen } from './popups.ts';
import { lunchChapterFacts } from './lunchBet.ts';
import { applyRaceWeekend } from './weekendRace.ts';
import { applyDesignatedDrive } from './designatedDriver.ts';
import { blindDateFinalFacts, declinedWeekendFact } from './blindDate.ts';
import { employmentHistoryFacts } from './lifeStoryEnding.ts';
import { RETIRE_OFFER_STAY_END, RETIRE_OFFER_STORY } from '../data/stories/earlyRetirement.ts';
import { STORY_HIDDEN_TEXT } from '../data/stories/index.ts';
import { retireOfferStayedToEnd } from '../engine/earlyRetirement.ts';
import { CAREER_RETIREMENT_TEXT } from '../data/careerStory.ts';
import { missedCareerFact } from './careerStory.ts';
import { bundleMissedFacts, bundleSelectionFact, bundleWeekendDeclineFacts, finalHouseholdFact, shareholderTradeFacts, storyAutoLifeFacts } from './lifeStoryBundle.ts';
import { validChapterBreaking } from './chapterBreaking.ts';
import { flushLifeInputs, loadChapter, saveChapter, type StoreFailure } from './chapterStore.ts';
import { getToken } from '../net/client.ts';
import { firstMarket, loadChapterMarketFiles, nextLifeMarket, type ResolveChapterMarket } from './chapterMarketFiles.ts';
import { applyOrder } from './gameCommands.ts';
import { applyRecoveryClose, applyRecoveryEvening, unreadBankruptcyClose } from './recoveryPlay.ts';
import { applyDailyStop, applyWatch } from './dailyPlay.ts';
import { pauseOnOpen } from './clockPause.ts';
import { applySkipToday } from './skipToday.ts';
import { commitLifeDecision, newGame, now, pendingDriveReceipt, pendingSideJobScene, playState, touch, CHAPTER_SPEEDS, TEST_SPEEDS, type Game } from './game.ts';

type PlayState = ReturnType<typeof playState>;
export type ChapterProblem = StoreFailure['reason'] | 'unsupportedChapter';
type OnProblem = (reason: ChapterProblem) => void;

const LEGACY_CHAPTER_SPEEDS = [3, 4, 5] as const;
const legacyChapterSpeed = (speed: unknown) => LEGACY_CHAPTER_SPEEDS.some(value => value === speed);
const resumeSpeed = (speed: number) => legacyChapterSpeed(speed) ? 2 : speed;

function prepareLifeAccount(account: Game['account'], age: number, cutoffDay: number) {
  account.lifeEventAge = age;
  account.lifeEventDays = cutoffDay - account.startDay + 1;
  account.realized ??= realizedFromLedger(account);
}

function validPlay(p: Partial<PlayState> | undefined, account: Game['account']): p is PlayState {
  const { startDay } = account;
  const clock = p?.clock;
  const speed = clock?.speed;
  const validSpeed = CHAPTER_SPEEDS.some(s => s === speed) || legacyChapterSpeed(speed) ||
    (chapterTestMode && TEST_SPEEDS.some(s => s === speed));
  const strings = (v: unknown) => Array.isArray(v) && v.every(s => typeof s === 'string');
  const at = (t: Game['clock']['game'] | undefined) => !!t && Number.isSafeInteger(t.day) && t.day >= startDay &&
    Number.isFinite(t.minute) && t.minute >= TIME.wakeMinute && t.minute < TIME.forcedSleepMinute;
  const drive = p?.designatedDrive;
  const recoveryClose = p?.unreadRecoveryClose;
  const validRecoveryClose = recoveryClose === undefined || (dayRecord(recoveryClose) &&
    recoveryClose.day >= account.startDay && recoveryClose.day <= account.at.day &&
    !!account.recovery?.events.some(e => e.kind === 'bankrupt' && e.date === recoveryClose.date && e.age === account.lifeEventAge));
  const validDrive = drive === undefined || (() => {
    if (!at(drive) || drive.minute < TIME.afterClose || drive.minute >= DESIGNATED_DRIVER.cutoffMinute ||
      !clock?.game || p?.weekendVisit?.race) return false;
    const receipt = pendingDriveReceipt({ designatedDrive: drive, pendingDriveElapsedMs: p?.pendingDriveElapsedMs });
    if (!receipt) return false;
    const { to, cash } = receipt;
    return compareTime(to, clock.game) <= 0 && compareTime(to, account.at) <= 0 &&
      (drive.day < (account.days[0]?.day ?? startDay) ||
        account.ledger.some(entry => entry.kind === 'designatedDrive' &&
          entry.elapsedMs === p?.pendingDriveElapsedMs && entry.amount === cash && compareTime(entry, to) === 0));
  })();
  const active = p?.activeSideJob;
  const validActive = active === undefined || (!!active && (active.kind === 'designatedDrive' || active.kind === 'shopShift') &&
    !!clock && at(clock.game) && at(active.from) && active.from.day === clock.game.day &&
    active.from.minute === Math.floor(clock.game.minute) && active.from.minute < DESIGNATED_DRIVER.cutoffMinute &&
    active.from.day < startDay + (account.lifeEventDays ?? 0) - 1 && account.days.at(-1)?.day === active.from.day && !!hourlyJobReceipt(clock.game, active.elapsedMs) &&
    !drive && !p?.weekendVisit?.race && Array.isArray(p?.seen) && p.seen.includes('settle:' + active.from.day) &&
    account.at.day === active.from.day && compareTime(account.at, clock.game) === 0 &&
    !account.ledger.some(e => e.day === active.from.day && ['budgetWeek', 'designatedDrive', 'shopShift'].includes(e.kind)) &&
    (active.kind === 'shopShift' ? account.lifeEventAge === 67 && account.retired && !!account.recovery :
      !account.retired && account.lifeEventAge !== undefined && account.lifeEventAge >= 29 && account.lifeEventAge <= 55 &&
      !(account.lifeEventAge === 29 && active.from.day === startDay)));
  const pendingShop = p?.pendingShopDay;
  const validShop = pendingShop === undefined || (!drive && !active && Number.isSafeInteger(pendingShop) &&
    pendingShop >= startDay && pendingShop <= account.at.day && account.lifeEventAge === 67 &&
    (pendingShop < (account.days[0]?.day ?? startDay) || !!account.ledger.some(e =>
      e.kind === 'shopShift' && e.day === pendingShop && e.elapsedMs !== undefined)));
  return !!p && !!validActive && validShop && typeof p.name === 'string' && p.name.trim().length > 0 && !!clock &&
    (clock.msPerMinute === undefined || clock.msPerMinute === TIME.chapterMsPerGameMinuteAt1x) &&
    (clock.paused === undefined || clock.paused === true) && (clock.onCard === undefined || clock.onCard === true && clock.paused === true) && (p.autoAdvance === undefined || p.autoAdvance === true) &&
    at(clock.game) && Number.isFinite(clock.real) && clock.real > 0 && validSpeed &&
    strings(p.seen) && !!p.guide && strings(p.guide.seen) && Number.isSafeInteger(p.guide.opens) &&
    typeof p.guide.usedFull === 'boolean' && (!p.guide.firstDay || strings(p.guide.firstDay.done)) &&
    (!p.calls || (Array.isArray(p.calls) && p.calls.every(c => c && typeof c.stock === 'string' && Number.isFinite(c.price)))) &&
    (!p.note || (typeof p.note === 'object' && Number.isSafeInteger(p.note.diary))) &&
    (!p.dex || (typeof p.dex === 'object' && Object.values(p.dex).every(e => e && strings(e.endings)))) &&
    (!p.moments || (typeof p.moments === 'object' && Object.values(p.moments).every(Number.isSafeInteger))) &&
    (!p.momentShots || (typeof p.momentShots === 'object' && Object.values(p.momentShots).every(s => s && typeof s.scene === 'string'))) &&
    (!p.weekendVisit || (at(p.weekendVisit.from) && Number.isFinite(p.weekendVisit.fromTotal) &&
      Object.hasOwn(WEEKEND_PLACES, p.weekendVisit.weekendPlace) &&
      (p.weekendVisit.weekendPlace !== 'racecourse' || validRaceResult(p.weekendVisit.race)))) &&
    validDrive && (drive !== undefined || p.pendingDriveElapsedMs === undefined) && validRecoveryClose &&
    (!p.lastSeen || (at(p.lastSeen.at) && Number.isFinite(p.lastSeen.total))) &&
    (!p.dailyArrival || (at(p.dailyArrival.at) &&
      ['settlement', 'news', 'card', 'story'].includes(p.dailyArrival.kind) &&
      (p.dailyArrival.articles === undefined || strings(p.dailyArrival.articles)) &&
      (p.dailyArrival.kind === 'settlement' || typeof p.dailyArrival.id === 'string'))) &&
    (p.breaking === undefined || (!!p.breaking && validChapterBreaking(p.breaking, startDay)));
}

type Writer = typeof saveChapter;
type Initialize = Parameters<typeof chooseChapterLife>[2];
export type { ResolveChapterMarket } from './chapterMarketFiles.ts';

type IntroStage = {
  phase: 'intro';
  progress: ChapterIntroProgress;
  name: string;
  finishPrologue: () => Promise<StoreFailure | { ok: true; stage: IntroStage }>;
  start: (selection: Wardrobe | CharacterAppearance) => Promise<StoreFailure | { ok: true; session: PlayingSession }>;
};

function introStage(progress: ChapterIntroProgress, play: PlayState, market: ChapterWorld, onProblem: OnProblem, write: Writer): IntroStage {
  return {
    phase: 'intro',
    progress: structuredClone(progress),
    name: play.name,
    async finishPrologue() {
      if (progress.phase !== 'prologue') return { ok: false, reason: 'invalidProgress' };
      const next = { ...progress, phase: 'appearance' as const, revision: progress.revision + 1, play };
      const saved = await write(chapterCursor(progress), next);
      return saved.ok ? { ok: true, stage: introStage(next, play, market, onProblem, write) } : saved;
    },
    async start(selection) {
      if (progress.phase !== 'appearance') return { ok: false, reason: 'invalidProgress' };
      const wardrobe = isWardrobe(selection) && canWearWardrobe(selection)
        ? { hair: selection.hair, outfit: selection.outfit, bottom: selection.bottom, accessory: selection.accessory }
        : undefined;
      const appearance = !wardrobe && isStoredCharacterAppearance(selection) ? selection : undefined;
      if (!wardrobe && !appearance) return { ok: false, reason: 'invalidProgress' };
      const game: Game = { ...structuredClone(play), world: market.world, account: structuredClone(progress.account) };
      game.clock.real = Date.now();
      game.clock.speed = resumeSpeed(game.clock.speed);
      game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
      const next = { ...progress, phase: 'playing' as const, revision: progress.revision + 1, wardrobe, appearance, play: playState(game) };
      const saved = await write(chapterCursor(progress), next, false, { kind: 'start', speed: game.clock.speed, msPerMinute: TIME.chapterMsPerGameMinuteAt1x });
      if (!saved.ok) return saved;
      return { ok: true, session: playingSession(game, next, onProblem, write) };
    },
  };
}

function arrivalStage(progress: ChapterProgress, play: PlayState, market: ChapterWorld, onProblem: OnProblem, write: Writer) {
  return {
    phase: 'arrival' as const,
    name: play.name,
    progress: structuredClone(progress),
    world: market.world,
    async start() {
      const started = startArrivedChapter(progress);
      if (!started.ok) return started;
      const game: Game = { ...structuredClone(play), world: market.world, account: structuredClone(started.next.account) };
      game.clock.real = Date.now();
      game.clock.speed = resumeSpeed(game.clock.speed);
      game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
      sync(game.account, game.world, game.clock.game);
      const next = { ...started.next, account: game.account, play: playState(game) };
      const saved = await write(chapterCursor(progress), next, false, { kind: 'start', speed: game.clock.speed, msPerMinute: TIME.chapterMsPerGameMinuteAt1x });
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
      game.clock.speed = resumeSpeed(play.clock.speed);
      // 자동 진행은 판의 설정이라 다음 나이로 이어진다 (ui/clockPause.ts)
      if (play.autoAdvance) game.autoAdvance = true;
      const { seen, opens, usedFull } = play.guide;
      game.guide = { seen, opens, usedFull };
      game.dex = play.dex;
      if (!chosen.next.facts && play.note) game.note = { tab: play.note.tab, diary: -1 };
      const next = { ...chosen.next, play: playState(game) };
      const saved = await write(chapterCursor(progress), next);
      if (!saved.ok) return saved;
      return { ok: true, stage: arrivalStage(next, next.play, chosen.opened, onProblem, write) } as const;
    },
  };
}

/** 일반 저장과 정산을 호출 순서대로 처리한다. 전환 뒤에는 이전 Game의 저장을 닫는다. */
export function playingSession(game: Game, initial: ChapterProgress, onProblem: OnProblem, write = saveChapter) {
  let current = structuredClone(initial);
  const { appearance } = current;
  if (appearance?.face === 'glasses') {
    const rounded = { hair: appearance.hair, face: 'rounded' } as const;
    current.appearance = rounded;
    game.appearance = rounded;
  } else {
    game.appearance = appearance;
  }
  game.wardrobe = current.wardrobe ?? DEFAULT_WARDROBE;
  let ownedWardrobe = current.ownedWardrobe;
  game.ownedWardrobe = ownedWardrobe ?? [];
  const market = { world: game.world, dataVersion: initial.market.dataVersion };
  let pending = Promise.resolve();
  let stopped: StoreFailure['reason'] | undefined;
  let facts = initial.facts && structuredClone(initial.facts);
  let pendingTransitions = 0;
  let nextInput: LifeInput | undefined;
  game.recordTime = input => { nextInput = input; };
  let committedPlay = structuredClone(playState(game));

  function canAct(at = now(game), working = false) {
    return !stopped && pendingTransitions === 0 && current.phase === 'playing' &&
      (!game.activeSideJob || working) && game.pendingShopDay === undefined && !game.designatedDrive && !game.confirmingDesignatedDrive && !pendingSideJobScene(game) &&
      (!game.life || compareTime(at, game.life.deadline) < 0);
  }

  // 클릭 시점에 초안을 적용하고 그 순서대로 저장한다. 쓰기 완료를 기다린 뒤 예전 초안을
  // 덮어쓰면 그 사이 발생한 틱·다음 선택·열람 기록을 잃게 된다.
  async function commitCommand<T extends { ok: boolean }>(
    apply: (draft: Game) => T | undefined, record: (result: T) => LifeInput | undefined, newFacts: readonly LifeFact[] | ((result: T) => readonly LifeFact[]) = [], working = false,
  ): Promise<T | undefined> {
    if (!canAct(now(game), working)) return;
    let draft: Game;
    let result: T | undefined;
    try {
      draft = {
        ...structuredClone({ ...playState(game), account: game.account }), world: game.world,
        life: game.life, persist: async () => true,
      };
      result = apply(draft);
    } catch {
      await enqueue(() => failed('invalidProgress'));
      return;
    }
    if (!result?.ok) return result;
    const input = record(result);
    if ((input?.kind === 'designatedDrive' || input?.kind === 'shopShift') && input.animated) {
      draft.clock.real += SIDE_JOBS[input.kind].sceneMs;
    }
    Object.assign(game, playState(draft), { account: draft.account });
    const additions = typeof newFacts === 'function' ? newFacts(result) : newFacts;
    if (additions.length && facts) facts = [...facts, ...additions];
    nextInput = input;
    return await game.persist!() ? result : undefined;
  }

  game.commands = {
    wear(selection) {
      if (!canAct() || !isWardrobe(selection)) return Promise.resolve(false);
      const { hair, outfit, bottom, accessory } = selection;
      const wardrobe = { hair, outfit, bottom, accessory };
      return enqueue(async () => {
        if (stopped || current.phase !== 'playing' || !canWearWardrobe(wardrobe, current.ownedWardrobe)) return false;
        const previous = current.wardrobe ?? DEFAULT_WARDROBE;
        if (previous.hair === hair && previous.outfit === outfit && previous.bottom === bottom && previous.accessory === accessory) return true;
        // 이전 쓰기의 확정본에 옷만 보탠다. 시계와 거래 입력은 일반 저장이 맡는다.
        const next = { ...current, revision: current.revision + 1, wardrobe };
        const saved = await write(chapterCursor(current), next);
        if (!saved.ok) return saved.reason === 'conflict' ? failed(saved.reason) : false;
        current = next;
        game.wardrobe = wardrobe;
        return true;
      }).catch(() => false);
    },
    async buyWardrobeItem(id) {
      const at = now(game);
      if (!canAct(at)) return { ok: false, reason: 'unavailable' };
      if (ownedWardrobe?.includes(id) && !game.ownedWardrobe?.includes(id)) {
        return enqueue(() => ({ ok: false, reason: stopped ?? 'alreadyOwned' }));
      }
      const bought = await commitCommand(draft => {
        const purchase = purchaseWardrobeItem(draft.account, draft.world, at, current.age, ownedWardrobe ?? [], id);
        if (purchase.ok) ownedWardrobe = [...(ownedWardrobe ?? []), purchase.item.id];
        return purchase;
      }, receipt => receipt.ok ? { kind: 'wardrobePurchase', at: receipt.at, item: receipt.item.id } : undefined);
      return bought ?? { ok: false, reason: stopped ?? 'unavailable' };
    },
    trade: order => commitCommand(draft => applyOrder(draft, order, chapterTradeRules(draft.world.calendar, current.age)),
      // 신용으로 빌린 매수만 신용으로 남긴다. 현금으로 충분했던 신용 주문은 현금 매수와 같다
      result => ({ kind: order.side, at: order.at, stock: order.stock, qty: order.qty,
        ...(order.side === 'buy' && result.ok && result.loan && { pay: 'credit' as const }) }),
      result => result.ok ? shareholderTradeFacts(game, order.at, order.stock, result.qty, order.side) : []),
    async race(expectedDay, choice) {
      const result = await commitCommand(draft => applyRaceWeekend(draft, expectedDay, choice),
        receipt => ({ kind: 'race', at: receipt.from, choice: receipt.race.choice }),
        receipt => {
          const declined = receipt.declined && declinedWeekendFact(game, receipt.from, receipt.declined);
          return declined ? [{ ...declined, chapter: initial.chapter, age: initial.age }] : [];
        });
      return result?.race;
    },
    async lunch(expectedDay, choice) {
      const result = await commitCommand(draft => {
        const at = now(draft);
        if (at.day !== expectedDay || !draft.life) return;
        sync(draft.account, draft.world, at);
        return { ok: applyLunchChoice(draft.account, draft.world, at, choice, bundleFactIds(draft.life.facts)), at };
      }, receipt => ({ kind: 'lunch', at: receipt.at, choice }));
      return !!result?.ok;
    },
    async soldMate(expectedDay, choice) {
      const result = await commitCommand(draft => {
        const at = now(draft);
        if (at.day !== expectedDay || !draft.life) return;
        sync(draft.account, draft.world, at);
        return { ok: applySoldMateChoice(draft.account, at, choice), at };
      }, receipt => ({ kind: 'soldMate', at: receipt.at, choice }));
      return !!result?.ok;
    },
    async beginSideJob(kind, expectedDay) {
      const result = await commitCommand(draft => {
        const at = now(draft);
        if (at.day !== expectedDay || !draft.life || draft.weekendVisit?.race || !settleSeen(draft, at)) return;
        sync(draft.account, draft.world, at);
        if (!canStartHourlyJob(draft.account, draft.world, at, draft.life.deadline, kind)) return;
        draft.activeSideJob = { kind, from: { ...at, minute: Math.floor(at.minute) }, elapsedMs: 0 };
        draft.clock = { ...draft.clock, game: at, real: Date.now() };
        return { ok: true, at };
      }, ({ at }) => ({ kind: 'beginSideJob', at, job: kind }));
      return !!result;
    },
    async checkpointSideJob(elapsedMs) {
      const job = game.activeSideJob;
      if (!job || !canAct(now(game), true) || elapsedMs < job.elapsedMs || !hourlyJobReceipt(game.clock.game, elapsedMs)) return false;
      if (elapsedMs === job.elapsedMs) return true;
      game.activeSideJob = { ...job, elapsedMs };
      return game.persist!();
    },
    async finishSideJob(elapsedMs) {
      const result = await commitCommand(draft => {
        const job = draft.activeSideJob;
        const at = draft.clock.game;
        if (!job || !draft.life || elapsedMs < job.elapsedMs) return;
        const receipt = completeHourlyJob(draft.account, draft.world, at, draft.life.deadline, job.kind, elapsedMs);
        if (!receipt) return;
        draft.activeSideJob = undefined;
        if (job.kind === 'designatedDrive') {
          draft.designatedDrive = at;
          draft.pendingDriveElapsedMs = elapsedMs;
        } else draft.pendingShopDay = at.day;
        draft.clock = { ...draft.clock, game: receipt.to, real: Date.now() };
        sync(draft.account, draft.world, receipt.to);
        touch(draft, receipt.to);
        return { ok: true, at, receipt };
      }, ({ at }) => ({ kind: 'finishSideJob', at, elapsedMs }), [], true);
      return result?.receipt;
    },
    async confirmShop() {
      if (game.pendingShopDay === undefined) return false;
      game.pendingShopDay = undefined;
      return game.persist!();
    },
    async drive(expectedDay, animated) {
      const result = await commitCommand(draft => applyDesignatedDrive(draft, expectedDay),
        ({ receipt }) => ({ kind: 'designatedDrive', at: receipt.from, ...(animated && { animated: true }) }));
      return result?.receipt;
    },
    async confirmDrive() {
      if (!game.designatedDrive || game.confirmingDesignatedDrive) return false;
      game.confirmingDesignatedDrive = true;
      game.designatedDrive = undefined;
      game.pendingDriveElapsedMs = undefined;
      try {
        return await game.persist!();
      } finally {
        game.confirmingDesignatedDrive = false;
      }
    },
    async confirmRecoveryClose(expectedDay) {
      const result = await commitCommand(draft => applyRecoveryClose(draft, expectedDay),
        ({ at }) => ({ kind: 'recoveryClose', at }));
      return !!result;
    },
    async recoveryEvening(expectedDay, action, animated) {
      const result = await commitCommand(draft => applyRecoveryEvening(draft, expectedDay, action),
        ({ receipt }) => action === 'shopShift'
          ? { kind: action, at: receipt.from, ...(animated && { animated: true }) }
          : { kind: action, at: receipt.from });
      return result?.receipt;
    },
    dailyStop: day => commitCommand(draft => applyDailyStop(draft, day),
      result => ({ kind: 'dailyStop', at: result.from, watch: result.watch, storySet: CURRENT_LIFE_STORY_SET,
        ...(result.legacyReunionMissed && { legacyReunionMissed: true as const }) })),
    watch: (from, to) => commitCommand(draft => applyWatch(draft, from, to),
      result => ({ kind: 'watch', at: result.from, to: result.to, watch: result.watch,
        ...(result.legacyReunionMissed && { legacyReunionMissed: true as const }) })),
    skipToday: (expectedDay, confirmed) => commitCommand(draft => applySkipToday(draft, expectedDay, confirmed),
      result => result.ok ? { kind: 'skip', at: result.from } : undefined),
    async decide(decision) {
      const result = await commitCommand(draft => {
        const receipt = commitLifeDecision(draft, decision);
        if (receipt) return { ok: true, receipt };
      }, result => ({ ...decision, at: result.receipt.from }));
      return result?.receipt;
    },
  };
  if (facts) {
    const cutoff = chapterDeadline(game.world.calendar, game.account.startDay);
    for (const account of [game.account, current.account]) {
      prepareLifeAccount(account, initial.age, cutoff.day);
    }
    // 기한이 없던 구판에서 이미 체결된 거래까지 정산한 경우 그 계좌의 마지막 시각을 보존한다.
    const deadline = compareTime(initial.account.at, cutoff) > 0 ? { ...initial.account.at } : cutoff;
    if (compareTime(initial.account.at, cutoff) > 0) {
      game.clock = { ...game.clock, game: deadline, real: Date.now() };
    }
    game.life = {
      chapter: initial.chapter, age: initial.age, startCash: initial.startCash, deadline,
      get facts() { return facts ?? []; },
      async commit(input, apply, record) {
        if (!canAct() || !facts) return false;
        if (facts.some(fact => fact.id === input.id)) return enqueue(() => !stopped);
        const selected = record?.kind === 'bundle' && bundleSelectionFact(game, record.step, record.choice, record.at);
        const workedWeekend = record?.kind === 'employment' && record.action.kind === 'weekendWork';
        const declined = workedWeekend && declinedWeekendFact(game, record.at);
        const marks = record?.kind === 'bundle' ? storyAutoLifeFacts(game, record.at) : [];
        const newFacts = [...marks, ...(selected ? [selected] : []), input, ...(declined ? [declined] : [])]
          .map(fact => ({ ...fact, chapter: initial.chapter, age: initial.age }));
        return !!await commitCommand(draft => {
          // 이야기 선택이 옷장을 바꿀 수 있다(사흘의 옷 길). 쓰기 전 확정본 대신 대기 중인 구매까지 든 옷장을 넘긴다
          const before = ownedWardrobe ?? [];
          draft.ownedWardrobe = before;
          if (apply?.(draft) === false) return undefined;
          if (draft.ownedWardrobe !== before) ownedWardrobe = draft.ownedWardrobe;
          return { ok: true };
        }, () => record, newFacts);
      },
    };
  }
  function enqueue<T>(operation: () => T | Promise<T>) {
    const result = pending.then(operation);
    pending = result.then(() => {}, () => {});
    return result;
  }
  function failed(reason: StoreFailure['reason']) {
    if (stopped) return false;
    stopped = reason;
    Object.assign(game, structuredClone(committedPlay), { account: structuredClone(current.account) });
    facts = current.facts && structuredClone(current.facts);
    ownedWardrobe = current.ownedWardrobe;
    onProblem(reason);
    return false;
  }
  function includeCardChoices() {
    if (!facts) return;
    for (const card of game.account.cards) {
      if (card.pending || card.missed || card.choice === undefined) continue;
      const id = 'life-card-' + card.key;
      if (facts.some(fact => fact.id === id)) continue;
      const definition = lifeCardById(card.card);
      const choice = definition?.choices?.[card.choice];
      if (choice && definition) facts = [...facts, { id, storyId: card.card, kind: 'choice', chapter: initial.chapter,
        age: initial.age, date: game.world.calendar.dateOf(card.chosenDay ?? card.day), text: definition.title + ' · ' + choice.label }];
    }
  }
  function persist(retryStorage = false): Promise<boolean> {
    if (stopped || pendingTransitions > 0 || current.phase !== 'playing') return Promise.resolve(false);
    const input = nextInput;
    nextInput = undefined;
    let snapshot: { play: PlayState; account: Game['account']; facts?: LifeFact[];
      ownedWardrobe?: ChapterProgress['ownedWardrobe'] };
    try {
      includeCardChoices();
      const missed = missedCareerFact(game, game.account.at);
      if (facts) {
        const visit = game.weekendVisit;
        const selectedWeekend = input && (input.kind === 'sleep' || input.kind === 'story' || input.kind === 'bundle' || input.kind === 'race') &&
          visit && visit.from.day === input.at.day && game.account.at.day > input.at.day;
        if (selectedWeekend || (input?.kind === 'employment' && input.action.kind === 'weekendWork')) {
          facts = [...facts, ...bundleWeekendDeclineFacts(game, input.at)];
        }
        facts = [...facts, ...(missed ? [missed] : []), ...bundleMissedFacts(game, game.account.at)];
        // 서버는 입력을 다 적용한 뒤 같은 값을 적는다(verifiedLife.ts applyLifeInput). 입력 없는 저장에서는 바꾸지 않는다
        if (input && input.kind !== 'start' && input.kind !== 'clockUpgrade' && input.kind !== 'settle') {
          notePartner(game.account, game.world.calendar, datingNow(facts.map(fact => fact.id)));
          // 다 카드가 열리는 때도 같은 자리에서 적는다(서버 verifiedLife.ts applyLifeInput)
          if (game.life) {
            noteBridgeTimes(game.account, game.world.calendar, bridgeCardTimes(game.life.age,
              { ...game.account, ownedWardrobe: ownedWardrobe ?? [] }, game.life.deadline, bundleFactIds(facts), game.world.calendar));
          }
        }
      }
      snapshot = structuredClone({ play: playState(game), account: game.account, facts, ownedWardrobe });
    } catch {
      return enqueue(() => failed('invalidProgress'));
    }
    return enqueue(async () => {
      if (stopped || current.phase !== 'playing') return false;
      // 입고 있던 옷을 팔았으면 그 자리는 기본 옷으로 돌아간다(사흘의 옷 길)
      const worn = current.wardrobe;
      const wardrobe = worn && !canWearWardrobe(worn, snapshot.ownedWardrobe) ? { ...worn, outfit: DEFAULT_WARDROBE.outfit } : worn;
      const update = updatePlayingAccount({ ...current, ownedWardrobe: snapshot.ownedWardrobe, wardrobe }, snapshot.account);
      if (!update.ok) return failed('invalidProgress');
      const next = { ...update.next, facts: snapshot.facts, play: snapshot.play };
      const result = await write(chapterCursor(current), next, false, input);
      if (!result.ok) {
        if (retryStorage && (result.reason === 'storageFailure' || result.reason === 'unavailable')) return false;
        return failed(result.reason);
      }
      current = next;
      game.ownedWardrobe = current.ownedWardrobe ?? [];
      if (wardrobe !== worn) game.wardrobe = wardrobe;
      committedPlay = snapshot.play;
      return true;
    }).catch(() => retryStorage ? false : failed('storageFailure'));
  }
  game.persist = persist;

  function flush() {
    if (stopped || pendingTransitions > 0 || current.phase !== 'playing') return Promise.resolve(false);
    sync(game.account, game.world, now(game));
    return persist(true);
  }
  function status() {
    return enqueue(() => {
      if (stopped) return { ok: false, reason: stopped } as const;
      return chapterStatus({ ...current, account: game.account }, market, now(game));
    });
  }
  function advance() {
    const at = now(game);
    if (game.activeSideJob || game.pendingShopDay !== undefined || game.designatedDrive || game.confirmingDesignatedDrive || unreadBankruptcyClose(game, at)) {
      return Promise.resolve({ ok: false, reason: 'wrongPhase' } as const);
    }
    includeCardChoices();
    const finishToken = initial.age === 67 && current.verification && lifeServerUrl() ? getToken() ?? undefined : undefined;
    const settledGame = { ...game, account: structuredClone(game.account) };
    sync(settledGame.account, game.world, at);
    const finalFacts = facts && [
      ...facts, ...blindDateFinalFacts(settledGame, at).filter(addition => !facts!.some(f => f.id === addition.id)),
      ...bundleMissedFacts(settledGame, at),
    ];
    const missed = missedCareerFact(settledGame, at);
    if (missed) finalFacts?.push(missed);
    const snapshot = structuredClone({ at, account: settledGame.account, play: playState(game), facts: finalFacts });
    pendingTransitions++;
    return enqueue(async () => {
      if (stopped) return { ok: false, reason: stopped } as const;
      const result = advanceChapter({ ...current, facts: snapshot.facts, account: snapshot.account }, market, snapshot.at);
      if (!result.ok) return result;
      const next = { ...result.next, play: snapshot.play };
      if (next.facts && next.age === 67 && next.phase === 'choice') {
        next.settlement.completedAt = Date.now();
        const household = finalHouseholdFact(game, snapshot.account, next.account, snapshot.at.day);
        if (household) next.facts.push(household);
      }
      if (next.facts && next.phase === 'choice') {
        next.facts.push(...employmentHistoryFacts(next.account, market.world.calendar, next.chapter, next.age, next.settlement.date));
        next.facts.push(...lunchChapterFacts(snapshot.account, next.chapter, next.age, next.settlement.date));
        if (next.age === 55) {
          // 희망퇴직 없이 그 직장에서 55세 장을 마친 판의 숨은 기록. 55세 끝의 컷이 남은 판의 문장을 고른다(이야기 7).
          if (retireOfferStayedToEnd(next.account, market.world.calendar, next.facts.map(fact => fact.id))) {
            next.facts.push({ id: RETIRE_OFFER_STAY_END, storyId: RETIRE_OFFER_STORY, chapter: next.chapter, age: next.age,
              date: next.settlement.date, kind: 'result', text: STORY_HIDDEN_TEXT });
          }
          const employer = currentEmployer(next.account);
          if (employer) {
            retireEmployment(next.account, market.world.calendar, next.account.at);
            next.facts.push({ id: 'career.retired', storyId: 'career', chapter: next.chapter, age: next.age,
              date: next.settlement.date, kind: 'result', text: CAREER_RETIREMENT_TEXT(employer.name) });
          }
        }
      }
      const saved = await write(chapterCursor(current), next, false, { kind: 'settle', at: snapshot.at, expectedCash: next.account.cash }, finishToken);
      if (!saved.ok) {
        if (saved.reason === 'conflict') failed(saved.reason);
        return saved;
      }
      current = next;
      return { ok: true, stage: choiceStage(next, next.play, onProblem, write) } as const;
    }).finally(() => { pendingTransitions--; });
  }
  async function finishLife() {
    if (pendingTransitions > 0) return { ok: false, reason: 'wrongPhase' } as const;
    return advance();
  }
  return { phase: 'playing' as const, game, startCash: initial.startCash, cursor: () => chapterCursor(current), status, advance, finishLife, flush };
}
export type PlayingSession = ReturnType<typeof playingSession>;

export async function resumeChapterStage(onProblem: OnProblem, resolveMarket: ResolveChapterMarket = loadChapterMarketFiles, life = false) {
  const result = await readChapterStage(onProblem, resolveMarket, life);
  // 두 탭이 같은 이전 저장을 열었으면 먼저 전환한 탭의 확정본을 다시 읽는다.
  if (!result.ok && result.reason === 'conflict') return readChapterStage(onProblem, resolveMarket, life);
  return result;
}

async function readChapterStage(onProblem: OnProblem, resolveMarket: ResolveChapterMarket, life: boolean) {
  flushLifeInputs();
  const result = await loadChapter();
  if (!result.ok) return result;
  let p = result.progress;
  if (!p) return { ok: true, stage: null } as const;
  const play = (p as ChapterProgress & { play?: Partial<PlayState> }).play;
  if (!validPlay(play, p.account)) return { ok: false, reason: 'corrupt' } as const;
  if (life && !p.facts) {
    const age = LIFE_AGES[p.chapter - 1];
    if (age === undefined) return { ok: false, reason: 'unsupportedChapter' } as const;
    const facts: LifeFact[] = [];
    for (const h of p.history) {
      if (!['one', 'two'].includes(h.choice.id)) continue;
      facts.push({ id: 'housing-' + h.chapter, storyId: 'housing', kind: 'choice', chapter: h.chapter,
        age: h.age, date: h.date, text: h.choice.id === 'two' ? '살던 원룸을 떠나 투룸으로 이사했다.' : '살던 원룸에 머물렀다.' });
    }
    p = { ...p, age, facts, target: p.phase === 'choice' ? p.target : 0 };
  }
  if (p.phase === 'choice') return { ok: true, stage: choiceStage(p, play, onProblem, saveChapter) } as const;
  let opened: ReturnType<typeof openChapterMarket>;
  try {
    const files = await resolveMarket(structuredClone(p.market));
    opened = openChapterMarket(p.market, files.holidays, files.checkpoints);
  } catch {
    return { ok: false, reason: 'unsupportedChapter' } as const;
  }
  if (opened.entryDay !== p.account.startDay) return { ok: false, reason: 'corrupt' } as const;
  if (p.phase === 'prologue' || p.phase === 'appearance') {
    if (play.clock.game.day !== opened.entryDay || play.clock.game.minute !== TIME.wakeMinute)
      return { ok: false, reason: 'corrupt' } as const;
    return { ok: true, stage: introStage(p, play, opened, onProblem, saveChapter) } as const;
  }
  if (p.phase === 'arrival') {
    if (play.clock.game.day !== opened.entryDay || play.clock.game.minute !== TIME.wakeMinute)
      return { ok: false, reason: 'corrupt' } as const;
    return { ok: true, stage: arrivalStage(p, play, opened, onProblem, saveChapter) } as const;
  }
  const game = { ...structuredClone(play), world: opened.world, account: structuredClone(p.account) };
  const upgradeClock = game.clock.msPerMinute === undefined;
  const limitSpeed = legacyChapterSpeed(game.clock.speed);
  if (upgradeClock || limitSpeed) {
    const real = Date.now();
    const oldTime = now(game, real);
    const at = compareTime(oldTime, game.account.at) < 0 ? game.account.at : oldTime;
    const deadline = chapterDeadline(opened.world.calendar, game.account.startDay);
    // 이미 기한에 닿았으면 기존 규칙으로 정산하고 다음 장의 아침부터 전환한다.
    if (compareTime(at, deadline) < 0) {
      game.clock = { ...game.clock, game: { ...at }, real, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
      if (upgradeClock) {
        const next = { ...p, revision: p.revision + 1, play: playState(game) };
        const saved = await saveChapter(chapterCursor(p), next, false, { kind: 'clockUpgrade', at });
        if (!saved.ok) return saved;
        p = next;
      }
      if (limitSpeed) {
        game.clock = { ...game.clock, speed: 2 };
        if (p.facts) prepareLifeAccount(game.account, p.age, deadline.day);
        sync(game.account, game.world, at);
        const next = { ...p, account: game.account, revision: p.revision + 1, play: playState(game) };
        const saved = await saveChapter(chapterCursor(p), next, false, { kind: 'speed', at, speed: 2, migration: true });
        if (!saved.ok) return saved;
        p = next;
      }
    }
  }
  // 새 판은 닫아 둔 동안 시계가 멈춰 있다. 멈추지 않은 채 남은 저장은 마지막으로 정산한 시각에서 멈춘 것으로 본다(ui/clockPause.ts)
  const stage = playingSession(game, p, onProblem);
  pauseOnOpen(game);
  return { ok: true, stage } as const;
}

export async function resumeChapter(onProblem: OnProblem) {
  const result = await resumeChapterStage(onProblem);
  if (!result.ok) return result;
  if (result.stage && (result.stage.phase !== 'playing' || result.stage.cursor().chapter !== 1))
    return { ok: false, reason: 'unsupportedChapter' } as const;
  return { ok: true, session: result.stage } as const;
}

function localLifeSeed() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function firstChapter(name: string, generateMarkets?: typeof seededLifeMarkets, enrollment?: LifeEnrollment) {
  const settings = generateMarkets ? generateMarkets(enrollment?.runSeed ?? localLifeSeed())[0]! : firstMarket;
  const life = generateMarkets !== undefined;
  const market = openChapterMarket(settings, HOLIDAYS);
  const game = newGame(name, settings.entryDate, market.world);
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  game.account.soldStockMates = [];
  game.account.lifeCards35 = true;
  const { age, target } = FIRST_CHAPTER;
  if (life) game.account.lifeEventAge = age;
  const chapter = createChapterProgress(enrollment?.runId ?? crypto.randomUUID(), { market: settings, target: life ? 0 : target, age }, game.account);
  const next = { ...chapter, ...(life ? { facts: [] } : {}),
    ...(enrollment && { verification: { token: enrollment.token, seq: 0 } }), play: playState(game) };
  return { game, next, market };
}

const SEEDED_GENERATORS = { 'seeded-v2': seededLifeMarketsV2, 'seeded-v3': seededLifeMarketsV3 } as const;

/** 바로 시작의 true는 구판과 공유하는 검수 저장에 쓰는 시장이다. 'seeded-v2'·'seeded-v3'은 그 버전의 새 판 시장이다. */
export async function beginChapter(name: string, previous: ChapterCursor | null, onProblem: OnProblem, life: boolean | keyof typeof SEEDED_GENERATORS = false) {
  const generateMarkets = typeof life === 'string' ? SEEDED_GENERATORS[life] : life ? seededLifeMarkets : undefined;
  const { game, next } = firstChapter(name, generateMarkets);
  const result = await saveChapter(previous, next, previous !== null);
  return result.ok ? { ok: true, session: playingSession(game, next, onProblem) } as const : result;
}

export async function beginChapterIntro(name: string, previous: ChapterCursor | null, onProblem: OnProblem) {
  const { next, market } = firstChapter(name, seededLifeMarketsV3, await enrollLife());
  const intro = { ...next, phase: 'prologue' as const };
  const saved = await saveChapter(previous, intro, previous !== null);
  return saved.ok ? { ok: true, stage: introStage(intro, intro.play, market, onProblem, saveChapter) } as const : saved;
}

export type LifeStage = NonNullable<Extract<Awaited<ReturnType<typeof resumeChapterStage>>, {ok: true}>['stage']>;

export async function enterNextAge(stage: Extract<LifeStage, {phase: 'choice'}>) {
  const p = stage.progress;
  const market = nextLifeMarket(p.market, p.chapter);
  const age = LIFE_AGES[p.chapter];
  if (!market || !age) return { ok: false, reason: 'unsupportedChapter' } as const;
  const opened = openChapterMarket(market, HOLIDAYS);
  return stage.choose({ id: 'years-pass', cost: 0 }, cash => {
    const game = newGame('', market.entryDate, opened.world);
    const account = game.account;
    account.cash = account.base = cash;
    account.retired = age === 67;
    account.lifeEventAge = age;
    carryEmployment(p.account, account, opened.world.calendar);
    account.watch = [...p.account.watch];
    account.forks = p.account.forks?.filter(f => !f.pending && f.choice).map(f => ({ ...f, day: account.startDay }));
    carryLifeCardLog(p.account, account, opened.world.calendar, datingNow((p.facts ?? []).map(f => f.id)));
    return { ...opened, account, market, age, target: p.facts ? 0 : Math.max(0, Math.ceil(cash / 5)) };
  });
}

export function endingFor(stage: LifeStage) {
  if (stage.phase !== 'choice') return;
  return completedLife(stage.progress, (stage.progress as ChapterProgress & { play: PlayState }).play.name);
}
