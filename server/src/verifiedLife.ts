import { applyEmploymentAction, carryEmployment, isEmploymentAction, retireEmployment } from '../../src/engine/employment.ts';
import { initializeRecovery, confirmRecoveryClose, completeRecoveryEvening } from '../../src/engine/recovery.ts';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { lifeCardById } from '../../src/data/lifeCardCatalog.ts';
import { carryLifeCardLog, noteBridgeTimes, notePartner } from '../../src/engine/account/lifeCardLog.ts';
import { datingNow } from '../../src/engine/datingNow.ts';
import { COWORKER_DINNER_ATTENDED } from '../../src/data/lifeStoryBundle.ts';
import { MILESTONES } from '../../src/data/milestones.ts';
import { REUNION_RELATIONSHIP, REUNION_RELATIONSHIP_DATE, REUNION_RELATIONSHIP_MISSED } from '../../src/data/romanceStoryCopy.ts';
import { wardrobeShopItem, type WardrobeShopItemId } from '../../src/data/wardrobeShop.ts';
import { purchaseWardrobeItem } from '../../src/engine/wardrobePurchase.ts';
import { hourlyJobReceipt } from '../../src/engine/hourlyJobReceipt.ts';
import { canStartHourlyJob, completeHourlyJob } from '../../src/engine/hourlySideJob.ts';
import { SIDE_JOBS, type SideJobKind } from '../../src/data/sideJobs.ts';
import { TIME } from '../../src/data/time.ts';
import { nextDailyStop, nightStoryStop } from '../../src/engine/dailyStop.ts';
import { STOCKS } from '../../src/data/stocks.ts';
import { blindDateFactId, blindDateMissedWindows, blindDateWindows, isBlindDateOption, isBlindDateStep,
  resolveBlindDateChoice, weekendAfter } from '../../src/engine/blindDateWindows.ts';
import { chapterDeadline, LIFE_AGES } from '../../src/engine/chapterLife.ts';
import type { EventState } from '../../src/engine/events.ts';
import type { Checkpoint } from '../../src/engine/world.ts';
import type { ChapterMarket } from '../../src/engine/chapterProgress.ts';
import { careerWindow, isCareerChoice, missedCareerHandover, recordCareerDecision, resolveCareerChoice } from '../../src/engine/careerStory.ts';
import { prepareChapterSettlement } from '../../src/engine/chapterSettlement.ts';
import { advance, compareTime, sleep, type GameTime } from '../../src/engine/clock.ts';
import { applyBundleEffect, attendedCoworkerDinner, bridgeCardTimes, bundleWindows, declinedRomanceWeekends, isBundleChoice, isBundleStep, missedBundleWindows, outfitWardrobeAfter, storyAutoFacts, resolveBundleChoice } from '../../src/engine/lifeStoryBundle.ts';
import { CURRENT_LIFE_MARKET_GENERATOR, CURRENT_LIFE_STORY_SET, type LifeInput, type LifeStorySet } from '../../src/engine/lifeVerification.ts';
import { isRomanceFollowUp, isVersionedRomanceChoice } from '../../src/engine/romanceRelationships.ts';
import { completeDesignatedDrive } from '../../src/engine/designatedDriver.ts';
import { raceWeekendWindow, settleWeekendRace, validRaceChoice } from '../../src/engine/weekendRace.ts';
import { applyLunchChoice, isLunchChoice } from '../../src/engine/lunchBet.ts';
import { applySoldMateChoice, isSoldMateChoice } from '../../src/engine/soldStockMate.ts';
import { buy, CHAPTER_TRADE_RULES, chapterTradeRules, chooseCard, chooseFork, newAccount, sell, sellForChapterTransition, sync, type Account, type GameWorld } from '../../src/engine/player.ts';
import { fail } from './http.ts';
import { RecordedWorld, type SeededMarketGenerator } from './lifeMarket.ts';

const reject = (): never => fail(422, 'bad-request');

export interface VerifiedLife {
  /** Server-issued identity and morning states are committed with the verified account revision. */
  runSeed?: string;
  marketGenerator?: SeededMarketGenerator;
  marketCheckpoints?: Checkpoint<EventState>[];
  chapter: number;
  phase: 'ready' | 'playing' | 'complete';
  account: Account;
  stories: string[];
  dinnerEvidenceChecked?: true;
  ownedWardrobe?: readonly WardrobeShopItemId[];
  activeSideJob?: { kind: SideJobKind; at: GameTime; started: number };
  clock: GameTime;
  real: number;
  speed: number;
  msPerMinute?: typeof TIME.chapterMsPerGameMinuteAt1x;
}

export function freshLife(chapter = 1, previous?: VerifiedLife, market = lifeMarkets[chapter - 1]!): VerifiedLife {
  const world = new RecordedWorld(market);
  const account = newAccount(world, market.entryDate);
  initializeRecovery(account, market, previous?.account);
  const start = account.startDay;
  const deadline = chapterDeadline(world.calendar, start);
  account.lifeEventAge = LIFE_AGES[chapter - 1]!;
  account.lifeEventDays = deadline.day - start + 1;
  if (previous) {
    account.cash = account.base = previous.account.cash;
    account.retired = account.lifeEventAge === 67;
    account.forks = previous.account.forks?.filter(f => !f.pending && f.choice).map(f => ({ ...f, day: start }));
    account.watch = previous.account.watch;
    carryEmployment(previous.account, account, world.calendar);
    carryLifeCardLog(previous.account, account, world.calendar, datingNow(previous.stories));
  } else {
    account.firstDayDinner = account.firstWeekStories = true;
    // 판 종목을 동기가 산다(29세): 첫 주 이야기처럼 새로 시작한 판에만 빈 목록을 둔다. 옛 저장에는 없어 장면이 나오지 않는다
    account.soldStockMates = [];
    // 35세 생활 카드 20장(#356): 새로 시작한 판에만 둔다. 다음 나이에는 carryLifeCardLog가 넘긴다
    account.lifeCards35 = true;
  }
  return { chapter, account, runSeed: previous?.runSeed, marketGenerator: previous?.marketGenerator, stories: previous ? [...previous.stories] : [], dinnerEvidenceChecked: previous?.dinnerEvidenceChecked ?? (!previous ? true : undefined),
    ownedWardrobe: previous?.ownedWardrobe && [...previous.ownedWardrobe],
    phase: 'ready', real: 0, msPerMinute: previous?.msPerMinute,
    clock: { day: start, minute: TIME.wakeMinute }, speed: previous?.speed ?? 1 };
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const speed = (s: unknown) => Number.isInteger(s) && Number(s) >= 1 && Number(s) <= 5;
const id = (s: unknown) => typeof s === 'string' && s.length > 0 && s.length <= 120;

export function validInput(v: unknown): v is LifeInput {
  if (!object(v)) return false;
  if (v.kind === 'start') return speed(v.speed) && (keys(v, ['kind', 'speed']) ||
    (keys(v, ['kind', 'speed', 'msPerMinute']) && v.msPerMinute === TIME.chapterMsPerGameMinuteAt1x));
  const at = v.at;
  if (!object(at) || !keys(at, ['day', 'minute']) || !Number.isSafeInteger(at.day) || Number(at.day) < 0 ||
    typeof at.minute !== 'number' || !(at.minute >= TIME.wakeMinute && at.minute < TIME.forcedSleepMinute)) return false;
  const fields = (...extra: string[]) => keys(v, ['kind', 'at', ...extra]);
  switch (v.kind) {
    case 'dailyStop': return (fields('watch') ||
      fields('watch', 'storySet') && (v.storySet === 2 || v.storySet === 3 || v.storySet === 4 || v.storySet === CURRENT_LIFE_STORY_SET) ||
      fields('watch', 'storySet', 'legacyReunionMissed') && v.storySet === CURRENT_LIFE_STORY_SET && v.legacyReunionMissed === true) &&
      Array.isArray(v.watch) && v.watch.length <= STOCKS.length &&
      new Set(v.watch).size === v.watch.length && v.watch.every(stock => STOCKS.some(item => item.id === stock));
    case 'watch': {
      const to = v.to;
      return (fields('to', 'watch') || fields('to', 'watch', 'legacyReunionMissed') && v.legacyReunionMissed === true) &&
        object(to) && keys(to, ['day', 'minute']) && to.day === at.day && typeof to.minute === 'number' &&
        to.minute > Number(at.minute) && to.minute <= TIME.afterClose &&
        Array.isArray(v.watch) && v.watch.length <= STOCKS.length &&
        new Set(v.watch).size === v.watch.length && v.watch.every(stock => STOCKS.some(item => item.id === stock));
    }
    case 'speed': return fields('speed') && speed(v.speed) ||
      fields('speed', 'migration') && v.speed === 2 && v.migration === true;
    case 'sleep': return fields() || fields('weekendAlternative') && v.weekendAlternative === true || fields('nightStory') && v.nightStory === true;
    case 'beginSideJob': return fields('job') && (v.job === 'designatedDrive' || v.job === 'shopShift');
    case 'finishSideJob': return fields('elapsedMs') && typeof v.elapsedMs === 'number' &&
      Number.isSafeInteger(v.elapsedMs) && !!hourlyJobReceipt(at as unknown as GameTime, v.elapsedMs);
    case 'designatedDrive': case 'shopShift': return fields() || fields('animated') && v.animated === true;
    case 'clockUpgrade': case 'skip': case 'work': case 'recoveryClose': case 'budgetWeek': return fields();
    case 'buy': case 'sell': return (fields('stock', 'qty') || v.kind === 'buy' && fields('stock', 'qty', 'pay') && v.pay === 'credit') &&
      id(v.stock) && Number.isSafeInteger(v.qty) && Number(v.qty) > 0;
    case 'wardrobePurchase': return fields('item') && wardrobeShopItem(v.item) !== undefined;
    case 'card': return fields('key', 'pick') && id(v.key) && (v.pick === 0 || v.pick === 1);
    case 'fork': return fields('id', 'pick') && id(v.id) && (v.pick === 'yes' || v.pick === 'no');
    case 'story': return isBlindDateStep(v.step) && ((fields('step', 'accept') && typeof v.accept === 'boolean') ||
      (fields('step', 'option') && isBlindDateOption(v.option)) ||
      (fields('step', 'accept', 'weekendAlternative') && v.accept === false && v.weekendAlternative === true));
    case 'employment': return fields('action') && isEmploymentAction(v.action);
    case 'career': return fields('choice') && isCareerChoice(v.choice);
    case 'bundle': return isBundleStep(v.step) && isBundleChoice(v.step, v.choice) &&
      (fields('step', 'choice') && !isRomanceFollowUp(v.step) ||
        fields('step', 'choice', 'storySet') && v.storySet === CURRENT_LIFE_STORY_SET && isVersionedRomanceChoice(v.step));
    case 'race': return fields('choice') && validRaceChoice(v.choice);
    case 'lunch': return fields('choice') && isLunchChoice(v.choice);
    case 'soldMate': return fields('choice') && isSoldMateChoice(v.choice);
    case 'settle': return fields('expectedCash') && Number.isSafeInteger(v.expectedCash);
    default: return false;
  }
}

/** 검증 계좌를 시작할 때 해당 시장의 달력으로 계산해 저장한 마지막 거래일. */
export function verifiedLifeDeadline({ account }: VerifiedLife): GameTime {
  return { day: account.startDay + account.lifeEventDays! - 1, minute: TIME.afterClose };
}

const linear = (at: GameTime) => at.day * (TIME.forcedSleepMinute - TIME.wakeMinute) + at.minute;
const cap = (at: GameTime, end: GameTime) => compareTime(at, end) < 0 ? at : end;

/**
 * 새 판(life-v3, seeded-v3)의 시계는 앱을 닫거나 카드를 기다리는 동안 멈춘다(src/engine/clockRules.ts).
 * 그래서 입력이 현실보다 늦은 것은 받고, 앞선 것만 거부한다. 예전 판은 앞뒤 모두 10초 안이어야 한다.
 */
export function pausableClock(run: Pick<VerifiedLife, 'marketGenerator'>): boolean {
  return run.marketGenerator === CURRENT_LIFE_MARKET_GENERATOR;
}

/** Orders must reach the server at the recorded game clock (10s transport allowance).
 * Jump destinations are derived from the public controls. Preserve fractional clock skew
 * when changing anchors so repeated speed changes cannot accumulate the allowance. */
export function checkClock(run: VerifiedLife, input: LifeInput, now: number) {
  if (input.kind === 'start') {
    if (run.phase !== 'ready' || (run.msPerMinute !== undefined && input.msPerMinute !== run.msPerMinute)) reject();
    return;
  }
  if (run.phase !== 'playing') reject();
  if (input.kind === 'finishSideJob') {
    const active = run.activeSideJob;
    if (!active || compareTime(active.at, input.at) !== 0 || !hourlyJobReceipt(active.at, input.elapsedMs) ||
      now < active.started + input.elapsedMs) reject();
    return;
  }
  if (run.activeSideJob) reject();
  const deadline = verifiedLifeDeadline(run);
  const at = input.at;
  if (compareTime(at, run.account.at) < 0 || compareTime(at, deadline) > 0) reject();
  if (input.kind === 'clockUpgrade' && run.msPerMinute !== undefined) reject();
  const speedMigration = input.kind === 'speed' && input.migration === true;
  if (speedMigration && (run.speed < 3 || run.speed > 5 || compareTime(at, run.clock) < 0)) reject();
  const msPerMinute = run.msPerMinute ?? TIME.realMsPerGameMinuteAt1x;
  const elapsed = (now - run.real) * run.speed / msPerMinute;
  const rawClock = linear(run.clock) + elapsed;
  const expected = input.kind === 'settle' ? Math.min(linear(deadline), rawClock) : rawClock;
  // Automatic clock upgrades and legacy speed limits may have waited offline behind earlier inputs. Their
  // instant must be reachable using the old rate, after the last accepted
  // action. Unlike an order it can arrive late: it moves no cash or game time.
  // inputReal below pins the new slope to that instant, never to receipt time.
  const difference = linear(at) - expected;
  const delta = input.kind === 'clockUpgrade' || speedMigration || pausableClock(run) ? difference : Math.abs(difference);
  if (delta > 10_000 * run.speed / msPerMinute || (input.kind === 'settle' ? compareTime(at, deadline) !== 0 : compareTime(at, deadline) >= 0)) reject();
}

export function applyLifeInput(run: VerifiedLife, input: LifeInput, world: GameWorld, now: number,
  marketSequence: readonly ChapterMarket[] = lifeMarkets): VerifiedLife {
  const a = run.account;
  const deadline = verifiedLifeDeadline(run);
  const career = () => careerWindow(a.lifeEventAge!, a.startDay, deadline, run.stories, world.calendar, a);
  // 사흘의 옷 길은 옷장을 함께 읽는다(클라이언트 lifeStoryBundle.ts storyAccount)
  const storyAccount = () => ({ ...a, ownedWardrobe: run.ownedWardrobe ?? [] });
  const bundle = (storySet: LifeStorySet = CURRENT_LIFE_STORY_SET, facts = run.stories) =>
    bundleWindows(a.lifeEventAge!, storyAccount(), deadline, facts, world.calendar, storySet);
  function recordMissed(at: GameTime) {
    const missed = missedCareerHandover(career(), at);
    if (missed) run.stories.push(missed.id);
    for (const expired of missedBundleWindows(bundle(), at)) run.stories.push(expired.id);
    for (const fact of storyAutoFacts(a.lifeEventAge!, storyAccount(), deadline, run.stories, world.calendar, at)) run.stories.push(fact.id);
  }
  if (input.kind === 'start') {
    run.phase = 'playing';
    run.real = now;
    run.speed = input.speed;
    run.msPerMinute = input.msPerMinute;
    sync(a, world, run.clock);
    return run;
  }
  const at = input.at;
  const msPerMinute = run.msPerMinute ?? TIME.realMsPerGameMinuteAt1x;
  const inputReal = run.real + (linear(at) - linear(run.clock)) * msPerMinute / run.speed;
  if (input.kind === 'clockUpgrade') {
    run.real = inputReal;
    run.clock = at;
    run.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
    return run;
  }
  sync(a, world, at);
  let to = at;
  let nextSpeed = run.speed;
  let selectedWeekend = false;
  switch (input.kind) {
    case 'dailyStop': case 'watch': {
      // 지켜보기는 새 판에만 있다. 넘기는 끝은 dailyStop이 멈출 자리를 넘지 못한다
      if (input.kind === 'watch' && !pausableClock(run)) return reject();
      const storySet = input.kind === 'watch' ? CURRENT_LIFE_STORY_SET : input.storySet;
      const legacyReunionMissed = 'legacyReunionMissed' in input && input.legacyReunionMissed === true;
      a.watch = [...input.watch];
      const reunionOpening = a.lifeEventAge === 35 && world.calendar.dateOf(at.day).slice(5) === REUNION_RELATIONSHIP_DATE;
      let facts = run.stories;
      if (storySet === CURRENT_LIFE_STORY_SET) {
        if (legacyReunionMissed && (!reunionOpening || !facts.includes('reunion-distance:yes'))) return reject();
        if (reunionOpening) {
          // Older clients could save an expired card without sending an input, so the
          // two saves can differ on this single fact at the new opening time.
          facts = facts.filter(id => id !== REUNION_RELATIONSHIP_MISSED);
          if (legacyReunionMissed) facts.push(REUNION_RELATIONSHIP_MISSED);
        }
      }
      const stop = nextDailyStop(a, world, at, deadline, facts, storySet ?? 1);
      if (!stop) return reject();
      if (input.kind === 'watch' && compareTime(input.to, stop.at) > 0) return reject();
      to = input.kind === 'watch' ? input.to : stop.at;
      break;
    }
    case 'speed': nextSpeed = input.speed; break;
    case 'work':
      // The client uses this input for both commuting and starting the day at home.
      if (at.minute >= TIME.preOpen) reject();
      to = { day: at.day, minute: TIME.preOpen };
      break;
    case 'skip': case 'sleep':
      if (input.kind === 'skip' ? at.minute >= TIME.preOpen : at.minute < TIME.afterClose) reject();
      if (input.kind === 'sleep' && input.weekendAlternative) {
        if (weekendAfter(world.calendar, at.day).from.day !== at.day) reject();
        selectedWeekend = true;
      }
      if (input.kind === 'sleep' && input.nightStory) {
        // 새 판의 잠자기는 그날 밤 이야기 카드가 남았으면 그 시각까지만 간다(클라이언트 ui/game.ts goToNightStory)
        const stop = nightStoryStop(storyAccount(), world, at, deadline, run.stories);
        if (!stop) return reject();
        to = stop.at;
        break;
      }
      to = cap(sleep(at), deadline);
      break;
    case 'buy': case 'sell': {
      if (!world.stocks.some(s => s.id === input.stock)) reject();
      // 신용은 life-v3 판의 35~55세 장에서만 열린다. 다른 판·나이의 신용 입력은 noCredit으로 거절된다
      const trade = input.kind === 'buy'
        ? buy(a, world, at, input.stock, input.qty, input.pay ?? 'cash', chapterTradeRules(world.calendar, a.lifeEventAge))
        : sell(a, world, at, input.stock, input.qty, CHAPTER_TRADE_RULES);
      // 신용 입력은 실제로 빌린 매수에만 남는다
      if (!trade.ok || input.kind === 'buy' && !!input.pay !== !!trade.loan) reject();
      break;
    }
    case 'wardrobePurchase': {
      const owned = run.ownedWardrobe ?? [];
      const purchase = purchaseWardrobeItem(a, world, at, LIFE_AGES[run.chapter - 1] ?? 0, owned, input.item);
      if (!purchase.ok) return reject();
      run.ownedWardrobe = [...owned, purchase.item.id];
      break;
    }
    case 'card': {
      const card = a.cards.find(c => c.key === input.key);
      if (!card || !chooseCard(a, input.key, input.pick, at)) return reject();
      const minutes = lifeCardById(card.card)!.choices![input.pick].minutes ?? 0;
      to = cap(advance(at, minutes), deadline);
      if (a.lifeEventAge === 29 && attendedCoworkerDinner(a) && !run.stories.includes(COWORKER_DINNER_ATTENDED)) {
        run.stories.push(COWORKER_DINNER_ATTENDED);
      }
      break;
    }
    case 'fork': {
      if (!chooseFork(a, world, input.id, input.pick, at)) reject();
      to = cap(advance(at, MILESTONES.find(m => m.id === input.id)![input.pick].minutes ?? 0), deadline);
      break;
    }
    case 'story': {
      const window = blindDateWindows(a.lifeEventAge!, a.startDay, deadline, run.stories, world.calendar, a)
        .find(w => w.step === input.step);
      const choice = 'option' in input ? input.option : input.accept;
      const decision = window && resolveBlindDateChoice(window, choice, at, deadline, a.cash);
      if (!decision) return reject();
      const alternative = 'weekendAlternative' in input && input.weekendAlternative;
      if (alternative && !decision.weekend) return reject();
      to = decision.to;
      selectedWeekend = decision.weekend && (decision.kind === 'activity' || !!alternative);
      if (decision.weekend) sync(a, world, to);
      if (decision.cost) {
        a.cash -= decision.cost;
        a.flow -= decision.cost;
        a.ledger.push({ ...decision.payAt, kind: 'card', card: 'blind-date', amount: -decision.cost });
      }
      run.stories.push(decision.id);
      break;
    }
    case 'employment': {
      const result = applyEmploymentAction(a, world, at, deadline, input.action, { stories: run.stories });
      if (!result) return reject();
      to = result.to;
      selectedWeekend = result.selectedWeekend;
      if (selectedWeekend) {
        const window = blindDateWindows(a.lifeEventAge!, a.startDay, deadline, run.stories, world.calendar, a)
          .find(item => item.weekendDate && compareTime(item.from, at) <= 0 && compareTime(at, item.until) < 0);
        const declined = window && resolveBlindDateChoice(window, false, at, deadline, a.cash);
        if (declined) run.stories.push(declined.id);
      }
      break;
    }
    case 'career': {
      const window = career();
      const decision = window && resolveCareerChoice(window, input.choice, at, deadline);
      if (!decision) return reject();
      run.stories.push(decision.id);
      recordCareerDecision(a, world, at, deadline, decision);
      to = decision.to;
      break;
    }
    case 'bundle': {
      const storySet = isVersionedRomanceChoice(input.step) ? input.storySet ?? 4 : CURRENT_LIFE_STORY_SET;
      const currentReunion = input.step === REUNION_RELATIONSHIP && storySet === CURRENT_LIFE_STORY_SET;
      // A v5 choice inside the new window supersedes a v4 expiry recorded by the verifier alone.
      const facts = currentReunion ? run.stories.filter(id => id !== REUNION_RELATIONSHIP_MISSED) : run.stories;
      const window = bundle(storySet, facts).find(item => item.step === input.step);
      const decision = window && resolveBundleChoice(window, input.choice, at, deadline, a);
      const owned = decision && outfitWardrobeAfter(run.ownedWardrobe ?? [], decision);
      if (!decision || !owned || !applyBundleEffect(a, input.step, decision, at)) return reject();
      if (decision.outfit && decision.outfit.kind !== 'list') run.ownedWardrobe = owned;
      run.stories = facts;
      // 새 이야기 카드가 열릴 때의 숨은 기록은 고른 기록보다 먼저 남긴다. 고른 뒤에는 그 카드가 닫혀 다시 읽을 수 없다.
      for (const fact of storyAutoFacts(a.lifeEventAge!, storyAccount(), deadline, run.stories, world.calendar, at)) run.stories.push(fact.id);
      if (decision.selectionId) run.stories.push(decision.selectionId);
      run.stories.push(decision.id);
      to = decision.to;
      selectedWeekend = !!window.weekendDate && !!decision.action.place;
      break;
    }
    case 'race': {
      const window = raceWeekendWindow(a, world, at, deadline, run.stories);
      if (!window || !settleWeekendRace(a, world, at, input.choice)) return reject();
      if (window.declined) run.stories.push(window.declined);
      to = window.to;
      selectedWeekend = true;
      break;
    }
    case 'lunch': {
      if (!applyLunchChoice(a, world, at, input.choice, run.stories)) return reject();
      break;
    }
    case 'soldMate': {
      if (!applySoldMateChoice(a, at, input.choice)) return reject();
      break;
    }
    case 'recoveryClose': {
      if (!confirmRecoveryClose(a, world, at)) return reject();
      break;
    }
    case 'beginSideJob': {
      if (run.activeSideJob || !canStartHourlyJob(a, world, at, deadline, input.job)) return reject();
      run.activeSideJob = { kind: input.job, at, started: now };
      break;
    }
    case 'finishSideJob': {
      const active = run.activeSideJob;
      if (!active || compareTime(active.at, at) !== 0 || now < active.started + input.elapsedMs) return reject();
      const receipt = completeHourlyJob(a, world, at, deadline, active.kind, input.elapsedMs);
      if (!receipt) return reject();
      to = receipt.to;
      delete run.activeSideJob;
      break;
    }
    case 'shopShift': case 'budgetWeek': {
      const receipt = completeRecoveryEvening(a, world, at, deadline, input.kind);
      if (!receipt) return reject();
      to = receipt.to;
      break;
    }
    case 'designatedDrive': {
      const receipt = completeDesignatedDrive(a, at, deadline);
      if (!receipt) return reject();
      to = receipt.to;
      break;
    }
    case 'settle': {
      const settled = prepareChapterSettlement(a, world, deadline, 0, sellForChapterTransition, true);
      if (!settled.ok || settled.account.cash !== input.expectedCash) return reject();
      const windows = blindDateWindows(a.lifeEventAge!, a.startDay, deadline, run.stories, world.calendar, a);
      run.stories.push(...blindDateMissedWindows(windows, at).map(w => blindDateFactId(w.step, 'missed')));
      recordMissed(at);
      run.account = settled.account;
      retireEmployment(run.account, world.calendar, at);
      if (run.chapter < LIFE_AGES.length) return freshLife(run.chapter + 1, run, marketSequence[run.chapter]!);
      run.phase = 'complete';
      return run;
    }
  }
  sync(a, world, to);
  // 클라이언트(bundleWeekendDeclineFacts)와 같이, 주말 장소를 고른 그 시각의 창으로 본다.
  if (selectedWeekend && to.day > at.day) {
    const windows = bundleWindows(a.lifeEventAge!, storyAccount(), deadline, run.stories, world.calendar, CURRENT_LIFE_STORY_SET, at);
    run.stories.push(...declinedRomanceWeekends(windows, at).map(result => result.id));
  }
  recordMissed(to);
  // 새 판의 「지금 사귀는 중」은 입력마다 이야기 기록을 다 적은 뒤 바꾼다. 클라이언트(chapterPlay.ts persist)와 같은 자리다
  notePartner(a, world.calendar, datingNow(run.stories));
  noteBridgeTimes(a, world.calendar, bridgeCardTimes(a.lifeEventAge!, storyAccount(), deadline, run.stories, world.calendar));
  // 새 판은 입력마다 받은 시각에 다시 맞춘다. 멈춰 있던 시간은 늦게 온 입력으로 받되, 쌓아 두었다가 앞당겨 쓸 수 없다.
  const pausable = pausableClock(run);
  if (pausable || compareTime(to, at) || nextSpeed !== run.speed || input.kind === 'finishSideJob') {
    run.clock = to;
    const sideJobSceneMs = (input.kind === 'designatedDrive' || input.kind === 'shopShift') && input.animated
      ? SIDE_JOBS[input.kind].sceneMs : 0;
    run.real = input.kind === 'finishSideJob' ? now : (pausable ? Math.max(inputReal, now) : inputReal) + sideJobSceneMs;
    run.speed = nextSpeed;
  }
  return run;
}
