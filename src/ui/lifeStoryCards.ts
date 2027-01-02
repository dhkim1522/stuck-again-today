import type { ResultPlace } from '../data/resultPlaces.ts';
import type { StoryPlace } from '../data/lifeStoryBundle.ts';
import { PLACES } from '../data/conditions.ts';
import { LIFE_CARD_TIMES } from '../data/lifeCardTimes.ts';
import { HOME_STORY_CARDS, LIFE_CARD_HOME_TIME_PLACES, OFFICE_STALL_CARDS } from '../data/storyPlaces.ts';
import { isCareerChoice, isCareerStep, type CareerChoice, type CareerStep } from '../engine/careerStory.ts';
import { isBlindDateOption, type BlindDateChoice } from '../engine/blindDateWindows.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { placeAt, seasonOf } from '../engine/conditions.ts';
import { isEmployed } from '../engine/employment.ts';
import { LUNCH_MID_STOP } from '../engine/lunchBet.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import { isBundleChoice, isBundleStep, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import {
  blindDateCardDetails, blindDateUrgent, chooseBlindDateCard, nextBlindDateMinute, type BlindDateCard,
} from './blindDate.ts';
import { careerCardDetails, careerUrgent, chooseCareerCard, nextCareerMinute } from './careerStory.ts';
import { chooseEmploymentCard, employmentCards, type EmploymentCardId, type EmploymentCardChoice } from './employmentPlay.ts';
import { markSeen, type Game } from './game.ts';
import { phoneArtAt, phoneArtFamily } from './phoneArt.ts';
import { isWalkArt, walkArtAt } from './walkArt.ts';
import { scenePlace } from './earlyRetirement.ts';
import { bundleCardDetails, chooseBundleCard, nextBundleMinute } from './lifeStoryBundle.ts';
import {
  chooseLunchCard, isLunchCard, isLunchCardChoice, lunchCardDetails, nextLunchMinute, type LunchCardChoice, type LunchCardId,
} from './lunchBet.ts';
import {
  chooseSoldMateCard, isSoldMateCard, isSoldMateCardChoice, nextSoldMateMinute, soldMateCardDetails,
  type SoldMateCardChoice, type SoldMateCardId,
} from './soldStockMate.ts';

export type LifeStoryCardId = BlindDateCard | CareerStep | BundleStep | EmploymentCardId | LunchCardId | SoldMateCardId;
export type LifeStoryChoice = BlindDateChoice | CareerChoice | BundleChoice | EmploymentCardChoice | LunchCardChoice | SoldMateCardChoice;

export interface LifeStoryCardDetails {
  id: LifeStoryCardId;
  from: GameTime;
  priority?: number;
  title: string;
  text: string;
  details?: readonly { label: string; value: string; emphasis?: boolean }[];
  status?: string;
  notice?: boolean;
  answerBy?: GameTime;
  art?: string;
  /** 차 대신 산책을 고르는 확인 창(「같이 걸을까」)의 그림. 연 시각의 산책 판이다(src/ui/walkArt.ts) */
  walkArt?: string;
  /** 열려 있는 동안 화면 위 장소 글과 배경 (src/data/lifeStoryBundle.ts의 StoryPlace) */
  place?: StoryPlace;
  /** 돈이 드는 버튼이 막혔을 때의 문장. 없으면 카드마다 정한 기존 문장을 쓴다. */
  shortfall?: string;
  actions: readonly {
    choice: LifeStoryChoice;
    resultPlace?: ResultPlace;
    label: string;
    confirmWalk?: boolean;
    /** 고르기 전에 띄우는 확인 창(ConfirmationDialog)의 문구 */
    confirm?: { title: string; text: string; confirm: string; cancel: string };
    disabled?: boolean;
    /** 속보 창처럼 한 버튼을 강조할 때(「관련 종목 보기」) */
    variant?: 'primary';
    cost: number;
    requiredCash: number;
    minutes: number;
  }[];
}

export function lifeStoryWindowKey(card: LifeStoryCardDetails) {
  return `${card.id}:${card.from.day}`;
}

export function lifeStoryDismissedKey(card: LifeStoryCardDetails) {
  return `story-dismissed:${lifeStoryWindowKey(card)}`;
}

export function lifeStoryReadKey(card: LifeStoryCardDetails) {
  return `story-read:${lifeStoryWindowKey(card)}`;
}

// 마감 직전에 멈춘 이야기는 읽는 중에도 유효하다. 새 판은 X를 눌러야 닫음으로 남긴다.
export function readScheduledStory(game: Game, card: LifeStoryCardDetails, chapter: boolean) {
  if (!isNewStoryMarket(game.world.calendar)) markSeen(game, lifeStoryDismissedKey(card));
  if (chapter) markSeen(game, lifeStoryReadKey(card));
}

export function isLifeStoryDismissed(game: Game, card: LifeStoryCardDetails) {
  return game.seen.includes(lifeStoryDismissedKey(card)) ||
    (game.seen.includes(`story-dismissed:${card.id}`) &&
      !game.life?.facts.some(fact => fact.id === `blind-date-${card.id}-reschedule`));
}

/** 퇴근해 집에 닿는 시각(장소 시간표의 마지막 집) */
const HOME_FROM = PLACES.at(-1)!.from;

/**
 * 새 판에서 직장에 다니는 사람이 아직 집 밖(출근길·회사·퇴근길)에 있으면 집 안에서 벌어지는 카드를 미룬다(가6).
 * 카드의 창은 그대로라 고를 수 있는 시각은 서버와 같다. 화면에 보여 주는 때만 집에 닿은 뒤로 옮긴다.
 */
export function storyCardAwayFromHome(game: Game, id: string, at: GameTime): boolean {
  return HOME_STORY_CARDS.includes(id) && isNewStoryMarket(game.world.calendar) && isEmployed(game.account) &&
    placeAt(at.minute).id !== 'home' && at.minute < HOME_FROM;
}

/**
 * 열린 생활 카드가 벌어지는 자리(이야기 카드의 place와 같은 모양). 시간표가 「집」인 때에 밖에서 벌어지는 카드는 「동네」 골목,
 * 집 갈래는 「집」. 그 밖(재직 판의 회사·점심·출퇴근길)과 예전 판은 undefined로 시간표의 장소를 그대로 쓴다.
 */
export function lifeCardPlace(game: Game, cardId: string, schedulePlace: string): StoryPlace | undefined {
  if (schedulePlace !== 'home' || !isNewStoryMarket(game.world.calendar)) return undefined;
  const time = LIFE_CARD_TIMES[cardId]?.time;
  const places = time && LIFE_CARD_HOME_TIME_PLACES[time];
  return places ? (isEmployed(game.account) ? places.employed : places.jobless) : undefined;
}

/**
 * 회사(cond.place가 office)에서 열린 카드가 책상 자리에서 벌어지는가. 맞으면 열려 있는 동안 화장실 칸 대신
 * 책상 장면과 「회사」를 띄운다(src/engine/scenes.ts deskScenes). 새 판(life-v3)에만 쓰고, 예전 판은 그 시각의 장면 그대로다
 */
export function cardAtOfficeDesk(game: Game, schedulePlace: string, cardId: string | undefined): boolean {
  return !!cardId && schedulePlace === 'office' && isNewStoryMarket(game.world.calendar) && !OFFICE_STALL_CARDS.includes(cardId);
}

export function lifeStoryCardCandidates(game: Game, at: GameTime): LifeStoryCardDetails[] {
  const career = careerCardDetails(game, at);
  const blindDate = blindDateCardDetails(game, at);
  const cards = bundleCardDetails(game, at).filter(card => !storyCardAwayFromHome(game, card.id, at));
  if (career) cards.push({ ...career, priority: careerUrgent(game, at) ? 1 : 0 });
  if (blindDate) cards.push({ ...blindDate, priority: blindDateUrgent(game, at) ? 1 : 0 });
  const others = [...cards, ...employmentCards(game, at)].filter(card => card.actions.length > 0 || card.notice);
  // 점심 내기의 두 시 순위는 다른 이야기가 열려 있으면 건너뛴다(대본 1-lunch-bet.md 4절)
  const lunch = lunchCardDetails(game, at);
  if (lunch && !(lunch.id === LUNCH_MID_STOP && others.length)) others.push(lunch);
  const soldMate = soldMateCardDetails(game, at);
  if (soldMate) others.push(soldMate);
  // 휴대폰·고지서·명세서 그림은 지금 시각과 장소의 판(아침 식탁·사무실 책상·저녁 식탁·밤 책상, 겨울 판)으로 바꾼다(src/ui/phoneArt.ts).
  // 생활 카드도 같은 함수로 고른다(src/ui/lifeCardArt.ts). 장소는 장면과 같은 판정(scenePlace)이다.
  // 소개팅 상대와 걷는 그림도 같은 자리에서 연 시각의 낮빛·밤 판으로 바꾼다(src/ui/walkArt.ts)
  const place = scenePlace(game.account, at);
  const season = seasonOf(game.world.calendar.dateOf(at.day));
  const newStory = isNewStoryMarket(game.world.calendar);
  return others
    .map(card => card.actions.some(action => action.confirmWalk) ? { ...card, walkArt: walkArtAt(at.minute, season, newStory) } : card)
    .map(card => card.art && phoneArtFamily(card.art) ? { ...card, art: phoneArtAt(card.art, place, at.minute, season) }
      : card.art && isWalkArt(card.art) ? { ...card, art: walkArtAt(at.minute, season, newStory) } : card)
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || compareTime(b.from, a.from));
}

/**
 * at에 고를 수 있게 열려 있는 이야기 카드의 창 열쇠(lifeStoryWindowKey). 화면에 띄우는 때만 미루는 거름(집 밖의 집 카드,
 * 점심 두 시 순위)은 빼지 않는다. 창이 정말 닫혔는지 볼 때 쓴다(ui/clockPause.ts)
 */
export function openLifeStoryWindows(game: Game, at: GameTime): string[] {
  const career = careerCardDetails(game, at);
  const blindDate = blindDateCardDetails(game, at);
  const lunch = lunchCardDetails(game, at);
  const soldMate = soldMateCardDetails(game, at);
  const cards: LifeStoryCardDetails[] = [...bundleCardDetails(game, at), ...employmentCards(game, at)];
  for (const card of [career, blindDate, lunch, soldMate]) if (card) cards.push(card);
  return cards.filter(card => card.actions.length > 0 && !isLifeStoryDismissed(game, card)).map(lifeStoryWindowKey);
}

function isEmploymentCard(id: LifeStoryCardId): id is EmploymentCardId {
  return id.startsWith('employment:');
}

export function chooseLifeStoryCard(game: Game, id: LifeStoryCardId, choice: LifeStoryChoice) {
  if (isSoldMateCard(id)) {
    if (isSoldMateCardChoice(choice)) return chooseSoldMateCard(game, id, choice);
  } else if (isLunchCard(id)) {
    if (isLunchCardChoice(choice)) return chooseLunchCard(game, id, choice);
  } else if (isEmploymentCard(id)) {
    if (choice === 'employment-interview' || choice === 'employment-accept' || choice === 'employment-decline') {
      return chooseEmploymentCard(game, id, choice);
    }
  } else if (isCareerStep(id)) {
    if (isCareerChoice(choice)) return chooseCareerCard(game, id, choice);
  } else if (isBundleStep(id)) {
    if (isBundleChoice(id, choice)) return chooseBundleCard(game, id, choice);
  } else if (typeof choice === 'boolean' || isBlindDateOption(choice)) {
    return chooseBlindDateCard(game, id, choice);
  }
}

/** 다음에 열리는 묶음 카드의 시각. 집 밖에서 미룬 카드만 열리는 때는 건너뛰고 집에 닿는 시각에 멈춘다. */
function nextShownBundleMinute(game: Game, at: GameTime): number | undefined {
  const minute = nextBundleMinute(game, at);
  if (minute === undefined) return;
  const there = { day: at.day, minute };
  const opening = bundleCardDetails(game, there).filter(card => card.from.day === at.day && card.from.minute === minute);
  if (!opening.length || opening.some(card => !storyCardAwayFromHome(game, card.id, there))) return minute;
  const later = nextShownBundleMinute(game, there);
  return later !== undefined && later < HOME_FROM ? later : Math.max(HOME_FROM, at.minute + 1);
}

export function nextLifeStoryMinute(game: Game, at: GameTime) {
  const minutes = [nextCareerMinute(game, at), nextBlindDateMinute(game, at), nextShownBundleMinute(game, at), nextLunchMinute(game, at),
    nextSoldMateMinute(game, at)]
    .filter(minute => minute !== undefined);
  if (minutes.length) return Math.min(...minutes);
}
