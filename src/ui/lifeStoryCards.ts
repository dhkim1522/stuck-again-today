import type { StoryPlace } from '../data/lifeStoryBundle.ts';
import { isCareerChoice, isCareerStep, type CareerChoice, type CareerStep } from '../engine/careerStory.ts';
import { isBlindDateOption, type BlindDateChoice } from '../engine/blindDateWindows.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { placeAt, seasonOf } from '../engine/conditions.ts';
import { isEmployed } from '../engine/employment.ts';
import { LUNCH_MID_STOP } from '../engine/lunchBet.ts';
import { isBundleChoice, isBundleStep, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import {
  blindDateCardDetails, blindDateUrgent, chooseBlindDateCard, nextBlindDateMinute, type BlindDateCard,
} from './blindDate.ts';
import { careerCardDetails, careerUrgent, chooseCareerCard, nextCareerMinute } from './careerStory.ts';
import { chooseEmploymentCard, employmentCards, type EmploymentCardId, type EmploymentCardChoice } from './employmentPlay.ts';
import type { Game } from './game.ts';
import { phoneArtAt, phoneArtFamily } from './phoneArt.ts';
import { bundleCardDetails, chooseBundleCard, nextBundleMinute } from './lifeStoryBundle.ts';
import {
  chooseLunchCard, isLunchCard, isLunchCardChoice, lunchCardDetails, nextLunchMinute, type LunchCardChoice, type LunchCardId,
} from './lunchBet.ts';

export type LifeStoryCardId = BlindDateCard | CareerStep | BundleStep | EmploymentCardId | LunchCardId;
export type LifeStoryChoice = BlindDateChoice | CareerChoice | BundleChoice | EmploymentCardChoice | LunchCardChoice;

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
  /** 열려 있는 동안 화면 위 장소 글과 배경 (src/data/lifeStoryBundle.ts의 StoryPlace) */
  place?: StoryPlace;
  /** 돈이 드는 버튼이 막혔을 때의 문장. 없으면 카드마다 정한 기존 문장을 쓴다. */
  shortfall?: string;
  actions: readonly {
    choice: LifeStoryChoice;
    label: string;
    confirmWalk?: boolean;
    /** 고르기 전에 띄우는 확인 창(ConfirmationDialog)의 문구 */
    confirm?: { title: string; text: string; confirm: string; cancel: string };
    disabled?: boolean;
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

export function isLifeStoryDismissed(game: Game, card: LifeStoryCardDetails) {
  return game.seen.includes(lifeStoryDismissedKey(card)) ||
    (game.seen.includes(`story-dismissed:${card.id}`) &&
      !game.life?.facts.some(fact => fact.id === `blind-date-${card.id}-reschedule`));
}

export function lifeStoryCardCandidates(game: Game, at: GameTime): LifeStoryCardDetails[] {
  const career = careerCardDetails(game, at);
  const blindDate = blindDateCardDetails(game, at);
  const cards = bundleCardDetails(game, at);
  if (career) cards.push({ ...career, priority: careerUrgent(game, at) ? 1 : 0 });
  if (blindDate) cards.push({ ...blindDate, priority: blindDateUrgent(game, at) ? 1 : 0 });
  const others = [...cards, ...employmentCards(game, at)].filter(card => card.actions.length > 0 || card.notice);
  // 점심 내기의 두 시 순위는 다른 이야기가 열려 있으면 건너뛴다(대본 1-lunch-bet.md 4절)
  const lunch = lunchCardDetails(game, at);
  if (lunch && !(lunch.id === LUNCH_MID_STOP && others.length)) others.push(lunch);
  // 휴대폰·고지서·명세서 그림은 지금 시각과 장소의 판(아침 식탁·사무실 책상·저녁 식탁·밤 책상, 겨울 판)으로 바꾼다(src/ui/phoneArt.ts).
  // 생활 카드도 같은 함수로 고른다(src/ui/lifeCardArt.ts). 월말 표 카드는 사무실 낮에 사무실 책상의 월말 표다
  const place = isEmployed(game.account) ? placeAt(at.minute).id : 'home';
  const season = seasonOf(game.world.calendar.dateOf(at.day));
  return others
    .map(card => card.art && phoneArtFamily(card.art) ? { ...card, art: phoneArtAt(card.art, place, at.minute, season, isCareerStep(card.id)) } : card)
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || compareTime(b.from, a.from));
}

function isEmploymentCard(id: LifeStoryCardId): id is EmploymentCardId {
  return id.startsWith('employment:');
}

export function chooseLifeStoryCard(game: Game, id: LifeStoryCardId, choice: LifeStoryChoice) {
  if (isLunchCard(id)) {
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

export function nextLifeStoryMinute(game: Game, at: GameTime) {
  const minutes = [nextCareerMinute(game, at), nextBlindDateMinute(game, at), nextBundleMinute(game, at), nextLunchMinute(game, at)]
    .filter(minute => minute !== undefined);
  if (minutes.length) return Math.min(...minutes);
}
