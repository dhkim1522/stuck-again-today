import billsArt from '../assets/events/lifeBills.jpg';
import messagesArt from '../assets/events/lifeMessages.jpg';
import reunionWalkPark from '../assets/events/reunionWalkPark.webp';
import parkArt from '../assets/weekend/park.png';
import photoStoryArt from '../assets/events/lifePhotoStory.webp';
import leaseStoryArt from '../assets/events/lifeLeaseStory.webp';
import shareholderMeetingArt from '../assets/events/lifeShareholderMeeting.webp';
import shareholderCinemaArt from '../assets/events/lifeShareholderCinema.webp';
import { SHAREHOLDER_ATTENDED, SHAREHOLDER_BOOKED, SHAREHOLDER_STORY, shareholderDates } from '../data/shareholderStory.ts';
import { shareholderStoryCopy as shareholderCopy } from '../data/shareholderStoryCopy.ts';
import dinnerStoryArt from '../assets/events/lifeDinnerStory.webp';
import runningArt from '../assets/events/lifeRomanceRunning.webp';
import reunionArt from '../assets/events/lifeRomanceReunion.webp';
import reunionInviteArt from '../assets/events/lifeReunionInvite.webp';
import runningNoticeArt from '../assets/events/lifeRunningNotice.webp';
import reunionOldPhotosArt from '../assets/events/lifeReunionOldPhotos.webp';
import commuteArt from '../assets/events/lifeCommute.jpg';
import blindDateMeetArt from '../assets/events/lifeBlindDateMeet.jpg';
import weddingArt from '../assets/events/lifeWedding.webp';
import queueShopArt from '../assets/events/queueShop.jpg';
import warehouseArt from '../assets/events/threeDaysWarehouse.webp';
import handoverArt from '../assets/events/threeDaysHandover.webp';
import shoeBoxArt from '../assets/events/limitedShoeBox.webp';
import watchBoxArt from '../assets/events/limitedWatchBox.webp';
import returnedNightMessageArt from '../assets/events/returnedNightMessage.webp';
import returnedRainParkArt from '../assets/events/returnedRainPark.webp';
import returnedTableAlertArt from '../assets/events/returnedTableAlert.webp';
import returnedBusStopArt from '../assets/events/returnedBusStop.webp';
import returnedUmbrellaLeftArt from '../assets/events/returnedUmbrellaLeft.webp';
import returnedEmptySeatArt from '../assets/events/returnedEmptySeat.webp';
import returnedParkAgainArt from '../assets/events/returnedParkAgain.webp';
import returnedKeyRainArt from '../assets/events/returnedKeyRain.webp';
import retireOfferMeetingArt from '../assets/events/retireOfferMeeting.webp';
import retireOfferBoxArt from '../assets/events/retireOfferBox.webp';
import retireOfferNightArt from '../assets/events/retireOfferNight.webp';
import passbookBoxArt from '../assets/events/passbookBox.webp';
import proofRoomFeedArt from '../assets/events/proofRoomFeed.webp';
import messagesHomeArt from '../assets/events/lifeMessagesHome.webp';
import returnedKeyClearArt from '../assets/events/returnedKeyClear.webp';
import returnedBoardAutumnArt from '../assets/events/returnedBoardAutumn.webp';
import returnedEmptySeatDinerArt from '../assets/events/returnedEmptySeatDiner.webp';
import returnedCafeWindowArt from '../assets/events/returnedCafeWindow.webp';
import passbookDrawerArt from '../assets/events/passbookDrawer.webp';
import proofRoomSilentArt from '../assets/events/proofRoomSilent.webp';
import limitedQueueSummerArt from '../assets/events/limitedQueueSummer.webp';
import bridgeUmbrellaSillArt from '../assets/events/bridgeUmbrellaSill.webp';
import retireOfferPantryArt from '../assets/events/retireOfferPantry.webp';
import retireOfferNoticeMonitorArt from '../assets/events/retireOfferNoticeMonitor.webp';
import type { WeekendPlace } from '../data/weekend.ts';
import { FAMILY_CHECK_IN_MEMORY_V3 } from '../data/stories/copyFixes.ts';
import { isShownFactText, STORY_HIDDEN_TEXT, STORY_RACE_NOTICES, STORY_WEDDING_PLACES } from '../data/stories/index.ts';
import { WEEKDAY_NAMES, weekday } from '../engine/calendar.ts';
import {
  BUNDLE_CARD_LIST, FAMILY_CHECK_IN_MEMORY, FAMILY_VISIT, HOUSEHOLD_FINAL, HOUSEHOLD_FINAL_CARD, NEIGHBOR_BOOKED, householdCopy, neighborBookingCopy,
} from '../data/lifeStoryBundle.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { CURRENT_LIFE_STORY_SET } from '../engine/lifeVerification.ts';
import { compareTime, formatMinute, type GameTime } from '../engine/clock.ts';
import {
  applyBundleEffect, bundleActive, bundleFactIds, bundleWindows, declinedRomanceWeekends, isStoryAppointment, isStoryStep, leaseMoveTerms, livesInTwoRoom,
  missedBundleWindows, outfitWardrobeAfter, resolveBundleChoice, storyAutoFacts, type BundleChoice, type BundleDecision, type BundleStep, type BundleWindow,
} from '../engine/lifeStoryBundle.ts';
import { shareholderTradeStock } from '../engine/shareholderStory.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import { investProfit, livingCosts, sync, type Account } from '../engine/player.ts';
import { isVersionedRomanceChoice } from '../engine/romanceRelationships.ts';
import { retireOfferText } from './earlyRetirement.ts';
import { appointmentSkipLabel, dateLabel, josa, won } from './format.ts';
import { goToSleep, now, type Game } from './game.ts';
import type { LifeStoryCardDetails } from './lifeStoryCards.ts';
import { proofRoomWindows } from './proofRoomText.ts';

const art = {
  bills: billsArt, messages: messagesArt, park: parkArt,
  'photo-story': photoStoryArt, 'lease-story': leaseStoryArt, 'dinner-story': dinnerStoryArt,
  'shareholder-meeting': shareholderMeetingArt, 'shareholder-cinema': shareholderCinemaArt,
  'romance-running': runningArt, 'romance-reunion': reunionArt, 'reunion-invite': reunionInviteArt,
  'running-notice': runningNoticeArt, 'reunion-old-photos': reunionOldPhotosArt,
  commute: commuteArt, 'blind-date-meet': blindDateMeetArt, wedding: weddingArt, 'queue-shop': queueShopArt,
  'returned-night-message': returnedNightMessageArt, 'returned-rain-park': returnedRainParkArt, 'returned-table-alert': returnedTableAlertArt,
  'returned-bus-stop': returnedBusStopArt, 'returned-umbrella-left': returnedUmbrellaLeftArt, 'returned-empty-seat': returnedEmptySeatArt,
  'returned-park-again': returnedParkAgainArt, 'returned-key-rain': returnedKeyRainArt, 'retire-offer-meeting': retireOfferMeetingArt,
  'retire-offer-box': retireOfferBoxArt, 'retire-offer-night': retireOfferNightArt, 'passbook-box': passbookBoxArt, 'proof-room-feed': proofRoomFeedArt,
  'three-days-warehouse': warehouseArt, 'three-days-handover': handoverArt, 'limited-shoe-box': shoeBoxArt, 'limited-watch-box': watchBoxArt,
  'messages-home': messagesHomeArt, 'returned-key-clear': returnedKeyClearArt, 'returned-board-autumn': returnedBoardAutumnArt,
  'returned-empty-seat-diner': returnedEmptySeatDinerArt, 'returned-cafe-window': returnedCafeWindowArt, 'passbook-drawer': passbookDrawerArt,
  'proof-room-silent': proofRoomSilentArt, 'limited-queue-summer': limitedQueueSummerArt,
  'bridge-umbrella-sill': bridgeUmbrellaSillArt, 'retire-offer-pantry': retireOfferPantryArt, 'retire-offer-notice-monitor': retireOfferNoticeMonitorArt,
};
type Fact = Omit<LifeFact, 'chapter' | 'age'>;
const storyPlaces = new Map<string, Set<WeekendPlace>>();
for (const step of Object.keys(BUNDLE_CARD_LIST) as BundleStep[]) {
  const card = BUNDLE_CARD_LIST[step];
  if (!isStoryStep(step)) continue;
  for (const action of Object.values(card.choices)) {
    if (action.place) storyPlaces.set(card.story, (storyPlaces.get(card.story) ?? new Set()).add(action.place));
  }
}

/** 묶음 카드가 읽는 계좌. 사흘의 옷 길이 옷장(장 진행 기록의 값)을 함께 읽는다 */
const storyAccount = (game: Game) => ({ ...game.account, ownedWardrobe: game.ownedWardrobe });

function openWindows(game: Game, pendingFact?: string, at?: GameTime) {
  const life = game.life;
  if (!life) return [];
  const ids = bundleFactIds(life.facts);
  if (pendingFact) ids.push(pendingFact);
  return proofRoomWindows(bundleWindows(life.age, storyAccount(game), life.deadline, ids, game.world.calendar, CURRENT_LIFE_STORY_SET,
    at ?? game.account.at), game.world.calendar);
}

function neighborMeetingDate(game: Game) {
  const window = openWindows(game, NEIGHBOR_BOOKED).find(w => w.step === 'neighbor-meeting');
  if (!window) return;
  const [, month, day] = game.world.calendar.dateOf(window.from.day).split('-').map(Number);
  return `${month}월 ${day}일`;
}

const amount = (value: number) => (Math.round(value) < 0 ? '−' : '') + won(Math.abs(Math.round(value))) + '원';

function householdDetails(game: Game, at: GameTime, step: BundleStep) {
  const { account, world } = game;
  const costs = livingCosts(account);
  const cashAndCosts = householdCopy.costs(amount(costs.rent), amount(costs.livingPerDay), amount(account.cash));
  const pnl = Math.round(investProfit(account, world, at).amount);
  const trading = !account.everBought ? householdCopy.noTrade
    : pnl > 0 ? householdCopy.profit(amount(pnl))
      : pnl < 0 ? householdCopy.loss(amount(-pnl)) : householdCopy.flat;
  const date = new Date(world.calendar.dateOf(at.day));
  const monthDays = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 2, 0)).getUTCDate();
  const shortfall = account.cash < costs.rent + monthDays * costs.livingPerDay ? householdCopy.shortfall : '';
  return [cashAndCosts, trading, step === 'household-book-and-account' || step === 'household-last-pay' ||
    step === HOUSEHOLD_FINAL_CARD ? shortfall : ''].filter(Boolean).join(' ');
}

function shareholderTime({ date, minute }: { date: string; minute: number }) {
  return `${dateLabel(date)} ${formatMinute(minute)}`;
}

function shareholderBasis(game: Game) {
  return game.life?.facts.some(fact => fact.id === SHAREHOLDER_ATTENDED)
    ? shareholderCopy.earningsNews.questioned : shareholderCopy.earningsNews.read;
}

export function bundleCardDetails(game: Game, at: GameTime): LifeStoryCardDetails[] {
  const life = game.life;
  if (!life) return [];
  const newStories = isNewStoryMarket(game.world.calendar);
  return openWindows(game, undefined, at).filter(window => !window.weekendDate && bundleActive(window, at)).map(window => {
    const { from, step, bookingDate } = window;
    // 다음 날(자정을 넘긴 첫날 밤 포함)에 보는 카드는 그날에 맞는 글과 그림을 쓴다. 선택지와 기록은 그대로다.
    const nextDay = at.day > from.day || at.minute >= 24 * 60;
    const card = nextDay && window.card.nextDay ? { ...window.card, ...window.card.nextDay } : window.card;
    const detail = card.story === 'household' ? householdDetails(game, at, step)
      : step === 'family-check-in' ? (newStories ? FAMILY_CHECK_IN_MEMORY_V3 : FAMILY_CHECK_IN_MEMORY)[
        life.facts.some(fact => fact.id === FAMILY_VISIT) ? 'visit' : 'share']
      : step === 'shareholder-earnings' || step === 'shareholder-comparison' ? shareholderBasis(game) : '';
    const meetingDate = step === 'neighbor-contact' && neighborMeetingDate(game);
    const reservation = step === 'shareholder-reservation' ? shareholderCopy.reservation : undefined;
    // 새 판에서 예약할 수 없는 판은 「갈까?」라고 묻지 않는다(대본 9 나5)
    const closed = reservation && newStories && !window.canReserve ? reservation.closed : undefined;
    const offer = bookingDate ? (newStories ? `날짜는 ${dateLabel(bookingDate)}이다.` : `약속 날짜는 ${dateLabel(bookingDate)}이에요.`)
      : meetingDate ? neighborBookingCopy.offer(meetingDate) : step === 'lease-contract' && !livesInTwoRoom(game.account)
      ? `이사비 ${amount(leaseMoveTerms.cost)}. 이사 후 월세·관리비 ${amount(livingCosts(game.account).rent + leaseMoveTerms.rentIncrease)}.`
      : '';
    return {
      id: step, from, priority: card.chained ? 2 : card.appointment ? 1 : 0,
      title: closed?.title ?? card.title, art: card.art === 'none' ? undefined : art[card.art],
      text: storyWords(game, from.day, retireOfferText([detail, closed?.text ?? card.text, offer].filter(Boolean).join(' '), game.account), window.outfit),
      ...(card.place && { place: card.place }),
      ...(card.shortfall && { shortfall: card.shortfall }),
      ...(reservation && {
        details: [
          { label: reservation.dateLabel, value: shareholderTime(shareholderDates.meeting), emphasis: true },
          { label: reservation.conditionLabel, value: reservation.condition(shareholderTime(shareholderDates.announcement)) },
        ],
        status: window.canReserve ? undefined : reservation.ineligible,
      }),
      actions: window.choices.flatMap(choice => {
        const decision = resolveBundleChoice(window, choice, at, life.deadline, game.account);
        const confirm = decision?.action.confirm;
        return decision ? [{ choice, label: decision.action.label, minutes: decision.minutes, cost: decision.cost, requiredCash: decision.cost,
          ...(confirm && { confirm: { ...confirm, text: retireOfferText(confirm.text, game.account) } }) }] : [];
      }),
    };
  });
}

/**
 * 대사 속 자리 글(이야기 2 「사흘」). `{내일}`·`{모레}`는 카드가 열린 날의 다음·그다음 거래일이 달력으로 내일·모레일 때만 그 말,
 * 주말이나 휴장일이 끼면 요일 이름이다. `{종목}`은 카드가 열린 날 처음 산 종목이다.
 * `{옷}`과 `{값}`은 옷 길에서 내놓는 옷의 이름과 판 값이다. `{옷}{을/를}`처럼 바로 뒤의 조사를 받침에 맞춘다.
 */
function storyWords(game: Game, day: number, text: string, outfit?: Pick<NonNullable<BundleDecision['outfit']>, 'item' | 'value'>) {
  if (!text.includes('{')) return text;
  const calendar = game.world.calendar;
  const today = calendar.epochDayOf(day);
  const later = (days: number, word: string) => {
    const date = calendar.epochDayOf(day + days);
    return date - today === days ? word : `${WEEKDAY_NAMES[weekday(date)]}요일`;
  };
  const bought = game.account.ledger.find(entry => entry.kind === 'buy' && entry.day === day)?.stock;
  const stock = game.world.stocks.find(item => item.id === bought)?.name ?? '';
  const name = outfit?.item.label ?? '';
  return text.replaceAll('{내일}', later(1, '내일')).replaceAll('{모레}', later(2, '모레')).replaceAll('{종목}', stock)
    .replace(/\{옷\}(?:\{(\S)\/(\S)\})?/g, (_, withBatchim?: string, without?: string) => withBatchim ? josa(name, withBatchim, without!) : name)
    .replaceAll('{값}', outfit ? won(outfit.value) : '');
}

function bundleAppointment(game: Game, { step, from, card, weekendDate }: BundleWindow) {
  const fromDate = game.world.calendar.dateOf(from.day);
  return { id: step, date: weekendDate ?? fromDate, title: card.appointmentTitle ?? card.scheduleTitle ?? card.title,
    ...(weekendDate && isStoryAppointment(card.story) ? { availableDate: fromDate } : {}),
    ...(weekendDate ? {} : { minute: from.minute }) };
}

export function bundleAppointments(game: Game, at: GameTime) {
  // 약속은 닫힐 때까지, 발표처럼 기다리는 일정(`scheduleTitle`)은 열리기 전까지 보인다.
  return openWindows(game).filter(w => w.card.appointment ? compareTime(at, w.until) < 0
    : w.card.scheduleTitle && compareTime(at, w.from) < 0).map(w => bundleAppointment(game, w));
}

export function bundleSkipWarning(game: Game, from: GameTime, to: GameTime) {
  const windows = openWindows(game).filter(w => w.card.warning && from.day >= w.from.day &&
    compareTime(from, w.until) < 0 && compareTime(to, w.until) >= 0);
  const appointment = windows.find(w => w.card.appointment);
  if (appointment) return appointmentSkipLabel(bundleAppointment(game, appointment), game.world.calendar.dateOf(from.day));
  return windows[0]?.card.warning;
}

export function nextBundleMinute(game: Game, at: GameTime) {
  const minutes = openWindows(game).filter(w => !w.weekendDate && w.from.day === at.day && w.from.minute > at.minute).map(w => w.from.minute);
  if (minutes.length) return Math.min(...minutes);
}

function bundleFact(game: Game, window: BundleWindow, id: string, kind: Fact['kind'], day: number, text: string): Fact {
  return { id, storyId: window.card.story, personId: window.card.person, kind, date: game.world.calendar.dateOf(day), text };
}

export function bundleMissedFacts(game: Game, at: GameTime): LifeFact[] {
  const life = game.life;
  if (!life) return [];
  const missed = missedBundleWindows(openWindows(game), at).map(missed => ({
    ...bundleFact(game, missed.window, missed.id, 'result', missed.at.day, missed.text),
    date: missed.window.weekendDate ?? game.world.calendar.dateOf(missed.at.day), chapter: life.chapter, age: life.age,
  }));
  return [...missed, ...storyAutoLifeFacts(game, at)];
}

/** 새 이야기 카드가 열릴 때의 숨은 기록과 놓침. 카드를 고르기 전에도 먼저 남긴다(서버 재생과 같은 순서). */
export function storyAutoLifeFacts(game: Game, at: GameTime): LifeFact[] {
  const life = game.life;
  if (!life) return [];
  return storyAutoFacts(life.age, storyAccount(game), life.deadline, bundleFactIds(life.facts), game.world.calendar, at)
    .map(({ window, id, day, text }) => ({
      ...bundleFact(game, window, id, 'result', day, text || STORY_HIDDEN_TEXT),
      date: window.weekendDate ?? game.world.calendar.dateOf(day), chapter: life.chapter, age: life.age,
    }));
}

/** 새 이야기의 주말 약속에 다녀온 뒤 요약에 보일 결과 문장. 장소의 기본 문장 대신 그 판의 기록을 쓴다. */
export function storyWeekendResult(game: Game, place: WeekendPlace, fromDate: string, toDate: string): string | undefined {
  return game.life?.facts.find(fact => fact.date > fromDate && fact.date <= toDate && fact.kind === 'activity' &&
    storyPlaces.get(fact.storyId)?.has(place))?.text;
}

export function bundleWeekendDeclineFacts(game: Game, at: GameTime): LifeFact[] {
  const life = game.life;
  if (!life) return [];
  // 잠든 뒤의 시각으로 보면 새 이야기의 주말 약속은 이미 「놓침」으로 닫혀 있다. 고른 그 시각의 창으로 본다.
  return declinedRomanceWeekends(openWindows(game, undefined, at), at).map(({ window, id, text }) => ({
    ...bundleFact(game, window, id, 'choice', at.day, text), date: window.weekendDate!, chapter: life.chapter, age: life.age,
  }));
}

export function hasBundleWeekend(game: Game, at: GameTime) {
  return openWindows(game).some(window => window.weekendDate && bundleActive(window, at));
}

export function bundleSelectionFact(game: Game, step: BundleStep, choice: BundleChoice, at: GameTime): Fact | undefined {
  const window = openWindows(game).find(window => window.step === step);
  const decision = window && game.life && resolveBundleChoice(window, choice, at, game.life.deadline, game.account);
  if (window && decision && decision.selectionId && decision.action.selected) {
    return bundleFact(game, window, decision.selectionId, 'choice', at.day, decision.action.selected);
  }
}

export async function chooseBundleCard(game: Game, step: BundleStep, choice: BundleChoice, selectedAt = now(game)) {
  const life = game.life;
  const window = openWindows(game, undefined, selectedAt).find(window => window.step === step);
  if (!life || !window || window.weekendDate) return;
  const from = selectedAt;
  const decision = resolveBundleChoice(window, choice, from, life.deadline, game.account);
  if (!decision) return;
  const { action, id, to, minutes } = decision;
  const meetingDate = id === NEIGHBOR_BOOKED && neighborMeetingDate(game);
  const text = meetingDate ? neighborBookingCopy.booked(meetingDate)
    : id === SHAREHOLDER_BOOKED ? `${action.fact} ${shareholderCopy.reservation.dateLabel} ${shareholderTime(shareholderDates.meeting)}`
    : step === 'shareholder-earnings' ? `${shareholderBasis(game)} ${action.fact}`
    : storyWords(game, from.day, retireOfferText(action.fact, game.account, false), decision.outfit ?? window.outfit);
  const fact = bundleFact(game, window, id, action.kind ?? 'choice', to.day, text);
  const accepted = await life.commit(fact, draft => {
    sync(draft.account, draft.world, from);
    // 옷 길에서 판 옷은 옷장에서 빠지고 되사면 돌아온다. 장 진행 기록의 옷장은 life.commit이 넘겨준 값이다
    const owned = outfitWardrobeAfter(draft.ownedWardrobe ?? [], decision);
    if (!owned) return false;
    if (!applyBundleEffect(draft.account, step, decision, from)) return false;
    draft.ownedWardrobe = owned;
    if (minutes) {
      draft.clock = { ...draft.clock, game: to, real: Date.now() };
      sync(draft.account, draft.world, to);
    }
  }, { kind: 'bundle', at: from, step, choice,
    ...(isVersionedRomanceChoice(step) && { storySet: CURRENT_LIFE_STORY_SET }) });
  // 숨은 기록(신용 알림처럼 확인만 받는 카드)은 결과 창을 띄우지 않는다
  if (accepted) return { from, to, minutes, cash: -decision.cost || 0, ...(isShownFactText(text) && { after: text }),
    openInvestment: step === HOUSEHOLD_FINAL_CARD && choice === 'check' };
}

/** 주말 경마 화면의 이야기 약속 알림. 결혼식, 이야기마다 정한 약속(본가 등), 그 밖의 만남을 나눠 쓴다. */
export function romanceRaceNotices(plans: readonly { place: WeekendPlace; romanceAppointment?: boolean }[]): string[] {
  const appointments = plans.filter(plan => plan.romanceAppointment);
  const own = appointments.flatMap(plan => Object.hasOwn(STORY_RACE_NOTICES, plan.place) ? [STORY_RACE_NOTICES[plan.place]!] : []);
  const meeting = (place: string) => !STORY_WEDDING_PLACES.has(place) && !Object.hasOwn(STORY_RACE_NOTICES, place);
  return [
    ...appointments.some(plan => STORY_WEDDING_PLACES.has(plan.place)) ? ['베팅하거나 관전하면 이번 주말 결혼식에 가지 않아요.'] : [],
    ...new Set(own),
    ...appointments.some(plan => meeting(plan.place)) ? ['베팅하거나 관전하면 이번 주말 만남에 가지 않아요.'] : [],
  ];
}

export function bundleWeekendOptions(game: Game, at: GameTime) {
  const life = game.life;
  if (!life) return [];
  const windows = openWindows(game, undefined, at).filter(window => window.weekendDate && bundleActive(window, at));
  return windows.flatMap(window => window.choices.flatMap(choice => {
    const decision = resolveBundleChoice(window, choice, at, life.deadline, game.account);
    const place = decision?.action.place;
    return decision && place && choice !== 'rest' && window.card.art !== 'none' ? [{
      place, minutes: decision.minutes,
      art: place === 'reunion-walk' && isNewStoryMarket(game.world.calendar) ? reunionWalkPark : art[window.card.art],
      romanceAppointment: isStoryAppointment(window.card.story),
      cost: decision.cost, affordable: game.account.cash >= decision.cost || decision.cost === 0 }] : [];
  }));
}

export function bundleWeekendRest(game: Game, at: GameTime): WeekendPlace | undefined {
  return openWindows(game).find(item => item.weekendDate && bundleActive(item, at) && item.card.choices.rest?.place)
    ?.card.choices.rest?.place;
}

export async function chooseBundleWeekend(game: Game, place: WeekendPlace): Promise<GameTime | undefined> {
  const life = game.life;
  const from = now(game);
  if (!life) return;
  const window = openWindows(game, undefined, from).find(item => item.weekendDate && bundleActive(item, from) &&
    item.choices.some(choice => item.card.choices[choice]?.place === place));
  const choice = window?.choices.find(choice => window.card.choices[choice]?.place === place);
  if (!window?.weekendDate || !choice) return;
  const { step } = window;
  const decision = resolveBundleChoice(window, choice, from, life.deadline, game.account);
  if (!decision) return;
  const { action, id } = decision;
  let slept: GameTime | undefined;
  const accepted = await life.commit({
    ...bundleFact(game, window, id, action.kind ?? 'choice', from.day, action.fact), date: window.weekendDate,
  }, draft => {
    sync(draft.account, draft.world, from);
    if (!applyBundleEffect(draft.account, step, decision, from)) return false;
    slept = goToSleep(draft, { day: from.day, weekendPlace: place, weekendAppointment: true });
    if (!slept) return false;
  }, { kind: 'bundle', at: from, step, choice });
  return accepted ? slept : undefined;
}

export function shareholderTradeFacts(game: Game, at: GameTime, stock: string, qty: number, side: 'buy' | 'sell'): LifeFact[] {
  const life = game.life;
  if (!life || shareholderTradeStock(life.age, at, game.world.calendar) !== stock) return [];
  const id = `${SHAREHOLDER_STORY}:trade:${life.age}:${side}`;
  const company = game.world.stocks.find(item => item.id === stock);
  if (!company || life.facts.some(fact => fact.id === id)) return [];
  return [{
    id, storyId: SHAREHOLDER_STORY, kind: 'activity', chapter: life.chapter, age: life.age,
    date: game.world.calendar.dateOf(at.day), text: shareholderCopy.retrospect.trade(company.name, qty, side),
  }];
}

export function finalHouseholdFact(game: Game, before: Account, settled: Account, day: number): LifeFact | undefined {
  const life = game.life;
  if (life?.age !== 67) return;
  const lastWeek = BUNDLE_CARD_LIST[HOUSEHOLD_FINAL_CARD].start;
  if (!('beforeDeadline' in lastWeek)) return;
  const orders = before.ledger.filter(entry => entry.day >= life.deadline.day - lastWeek.beforeDeadline &&
    (entry.kind === 'buy' || entry.kind === 'sell' && !entry.forced));
  const profit = (settled.realized ?? 0) - (settled.credit?.interest ?? 0);
  const text = [householdCopy.orders(orders.length), householdCopy.final(amount(settled.cash), settled.everBought, amount(profit))].join(' ');
  return { id: HOUSEHOLD_FINAL, storyId: 'household', kind: 'result', date: game.world.calendar.dateOf(day),
    chapter: life.chapter, age: life.age, text };
}
