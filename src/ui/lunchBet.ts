// 이야기 1 「점심 내기」의 화면 카드. 규칙은 src/engine/lunchBet.ts, 문구는 src/data/stories/lunchBet.ts
import laterArt from '../assets/events/lifeMessages.jpg';
import offerArt from '../assets/events/lunchBetPhones.webp';
import resultArt from '../assets/events/lunchBetCoffee.webp';
import { STORY_HIDDEN_TEXT } from '../data/stories/index.ts';
import {
  LUNCH_BET_COPY as COPY, LUNCH_BET_RULES as RULES, LUNCH_BET_STORY, LUNCH_CLIP_MIN_PLAYED, lunchClipFact, lunchSummaryFact,
} from '../data/stories/lunchBet.ts';
import type { Account } from '../engine/account/state.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import {
  LUNCH_MID_STOP, LUNCH_OFFER_STOP, isLunchScheduled, lunchBetOn, lunchTotals, lunchRival, lunchStandings, proofRoomLunch, type LunchBet,
  type LunchChoice,
} from '../engine/lunchBet.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import { sync } from '../engine/player.ts';
import { pct } from './format.ts';
import { markSeen, now, type ChoiceReceipt, type Game } from './game.ts';
import type { LifeStoryCardDetails } from './lifeStoryCards.ts';
import { quote, stockOf } from './market.ts';

export const LUNCH_PICK_CARD = 'lunch-bet-pick';
export const LUNCH_RESULT_CARD = 'lunch-bet-result';
export type LunchCardId = typeof LUNCH_OFFER_STOP | typeof LUNCH_PICK_CARD | typeof LUNCH_MID_STOP | typeof LUNCH_RESULT_CARD;
export type LunchCardChoice = 'lunch-join' | 'lunch-pass' | 'lunch-pick-0' | 'lunch-pick-1' | 'lunch-seen';

const CARD_IDS: readonly string[] = [LUNCH_OFFER_STOP, LUNCH_PICK_CARD, LUNCH_MID_STOP, LUNCH_RESULT_CARD];
export const isLunchCard = (id: string): id is LunchCardId => CARD_IDS.includes(id);
export const isLunchCardChoice = (choice: unknown): choice is LunchCardChoice =>
  typeof choice === 'string' && choice.startsWith('lunch-');

const name = (id: string) => stockOf(id).name;
const people = (bet: LunchBet, game: Game) => lunchRival(bet, game.life?.age) === 'peer'
  ? { body: COPY.people.peer, short: COPY.people.peer } : { body: `옆 팀 ${COPY.people.junior}`, short: COPY.people.junior };
const loserName = (loser: 'me' | 'up' | 'down', bet: LunchBet, game: Game) =>
  loser === 'up' ? COPY.people.up : people(bet, game).short;
const readKeys = (id: LunchCardId, day: number) => [`story-dismissed:${id}:${day}`, `story-read:${id}:${day}`];
const read = (game: Game, id: LunchCardId, day: number) => game.seen.includes(readKeys(id, day)[1]!);
const action = (choice: LunchCardChoice, label: string) => ({ choice, label, cost: 0, requiredCash: 0, minutes: 0 });
const between = (at: GameTime, from: number, until: number) => at.minute >= from && at.minute < until;

function offerText(bet: LunchBet, game: Game): string {
  const mood = game.life && proofRoomLunch(game.account, game.world, bet.day, bundleFactIds(game.life.facts)) ? 'proofRoom' : bet.mood;
  if (mood) return COPY.offer.mood[mood];
  return (lunchRival(bet, game.life?.age) === 'peer' ? COPY.offer.first : COPY.offer.later)[bet.line];
}

/** 결과 카드의 본문과 고른 뒤의 한 줄 */
export function lunchResultCopy(bet: LunchBet, game: Game): { text: string; after: string } | undefined {
  const result = bet.result;
  if (!result || !bet.pick) return;
  const stock = name(bet.pick.me);
  const rate = pct(result.changes[0]);
  const loser = loserName(result.loser, bet, game);
  const r = COPY.result;
  if (result.broke) {
    return { text: r.streakEnded(stock, rate, r.rank[result.rank as 2 | 3]), after: r.ended };
  }
  if (result.rank === 3) return result.paid ? { text: r.last(stock, rate), after: r.paid } : { text: r.broke(stock, rate), after: r.owed };
  if (result.rank === 2) return { text: r.second(stock, rate, loser), after: r.runnerUp(loser) };
  const text = result.loser === 'up' ? r.firstUp(stock, rate)
    : lunchRival(bet, game.life?.age) === 'peer' ? r.firstPeer(stock, rate) : r.firstJunior(stock, rate);
  return { text, after: r.won(loser) };
}

/** 지금 보여 줄 점심 내기 카드(많아야 하나) */
export function lunchCardDetails(game: Game, at: GameTime): LifeStoryCardDetails | undefined {
  const bet = lunchBetOn(game.account, at.day);
  if (!game.life || !bet) return;
  const { day } = bet;
  const common = { priority: -1, art: offerArt };
  if (!bet.choice && between(at, RULES.offerMinute, RULES.pickUntil)) {
    return { ...common, id: LUNCH_OFFER_STOP, from: { day, minute: RULES.offerMinute }, title: COPY.offer.title,
      text: offerText(bet, game), answerBy: { day, minute: RULES.pickUntil },
      actions: [action('lunch-join', COPY.offer.join), action('lunch-pass', COPY.offer.pass)] };
  }
  if (bet.choice === 'join' && bet.options && !bet.pick && between(at, RULES.offerMinute, RULES.pickUntil)) {
    return { ...common, id: LUNCH_PICK_CARD, from: { day, minute: RULES.offerMinute }, title: COPY.pick.title,
      text: COPY.pick.text(people(bet, game).body), answerBy: { day, minute: RULES.pickUntil },
      details: bet.options.map(id => ({ label: name(id), value: pct(quote(id, at, game.world).change) })),
      actions: bet.options.map((id, i) => action(i === 0 ? 'lunch-pick-0' : 'lunch-pick-1', name(id))) };
  }
  if (bet.pick && between(at, RULES.midMinute, TIME.regularClose) && !read(game, LUNCH_MID_STOP, day)) {
    const two = { day, minute: RULES.midMinute };
    const prices = [bet.pick.me, bet.pick.up, bet.pick.down].map(id => game.world.price(id, two)) as [number, number, number];
    const { rank } = lunchStandings(bet.pick, prices);
    const stock = name(bet.pick.me);
    const text = rank === 1 ? COPY.mid.first(stock) : rank === 2 ? COPY.mid.second(stock) : COPY.mid.last(stock);
    return { ...common, art: laterArt, id: LUNCH_MID_STOP, from: two, title: COPY.mid.title, text, actions: [action('lunch-seen', COPY.mid.seen)] };
  }
  const result = lunchResultCopy(bet, game);
  if (result && between(at, TIME.afterClose, RULES.resultUntil) && !read(game, LUNCH_RESULT_CARD, day)) {
    // 저녁 집에서 보는 단체방과 커피 쿠폰(K2). 두 시 순위는 휴대폰 그림이라 사무실 책상(N2)으로 고른다(phoneArt.ts)
    return { ...common, art: resultArt, id: LUNCH_RESULT_CARD, from: { day, minute: TIME.afterClose }, title: COPY.result.title,
      text: result.text, actions: [action('lunch-seen', COPY.result.seen)] };
  }
}

/** 빨리 감기가 멈출 다음 점심 내기 시각(제안 12:10, 순위 14:00) */
export function nextLunchMinute(game: Game, at: GameTime): number | undefined {
  if (!game.life) return;
  const bet = lunchBetOn(game.account, at.day);
  if (!bet && at.minute < RULES.offerMinute && isLunchScheduled(game.account, game.world, at.day)) {
    const preview = structuredClone(game.account);
    sync(preview, game.world, { day: at.day, minute: RULES.offerMinute });
    return lunchBetOn(preview, at.day) ? RULES.offerMinute : undefined;
  }
  if (bet?.pick && at.minute < RULES.midMinute) return RULES.midMinute;
}

const COMMAND: Partial<Record<LunchCardChoice, LunchChoice>> = {
  'lunch-join': 'join', 'lunch-pass': 'pass', 'lunch-pick-0': 'pick-0', 'lunch-pick-1': 'pick-1',
};

export async function chooseLunchCard(game: Game, id: LunchCardId, choice: LunchCardChoice):
  Promise<(ChoiceReceipt & { after?: string }) | undefined> {
  const from = now(game);
  const receipt = { from, to: from, minutes: 0, cash: 0 };
  if (choice === 'lunch-seen') {
    if (id !== LUNCH_MID_STOP && id !== LUNCH_RESULT_CARD) return;
    const bet = lunchBetOn(game.account, from.day);
    for (const key of readKeys(id, from.day)) markSeen(game, key);
    const after = id === LUNCH_RESULT_CARD && bet ? lunchResultCopy(bet, game)?.after : undefined;
    return after ? { ...receipt, after } : receipt;
  }
  const command = COMMAND[choice];
  if (!command || !await game.commands?.lunch(from.day, command)) return;
  const bet = lunchBetOn(game.account, from.day);
  if (command === 'pass') return { ...receipt, after: COPY.offer.passed };
  if (command === 'join' || !bet?.pick) return receipt;
  const { me, up, down } = bet.pick;
  return { ...receipt, after: COPY.pick.result(name(me), name(up), people(bet, game).short, name(down)) };
}

/** 장 끝의 기록: 몇 번 했고 몇 번 샀는지, 세 번 이상이면 나이 전환 컷을 고를 숨은 기록 */
export function lunchChapterFacts(account: Pick<Account, 'lunchBets'>, chapter: number, age: number, date: string): LifeFact[] {
  const { played, paid, treated } = lunchTotals(account);
  if (!played) return [];
  const fact = (id: string, text: string): LifeFact => ({ id, storyId: LUNCH_BET_STORY, kind: 'result', chapter, age, date, text });
  const facts = [fact(lunchSummaryFact(age), COPY.summary(played, paid))];
  if (played >= LUNCH_CLIP_MIN_PLAYED) {
    facts.push(fact(lunchClipFact(age, treated > paid ? 'treated' : paid > treated ? 'bought' : 'even'), STORY_HIDDEN_TEXT));
  }
  return facts;
}
