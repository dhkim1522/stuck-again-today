import billsArt from '../assets/events/lifeBills.jpg';
import messagesArt from '../assets/events/lifeMessages.jpg';
import parkArt from '../assets/weekend/park.png';
import {
  BUNDLE_CARD_LIST, FAMILY_CHECK_IN_MEMORY, FAMILY_VISIT, HOUSEHOLD_FINAL, HOUSEHOLD_FINAL_CARD, NEIGHBOR_BOOKED, householdCopy, neighborBookingCopy,
} from '../data/lifeStoryBundle.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import {
  bundleActive, bundleWindows, missedBundleWindows, resolveBundleChoice, type BundleChoice, type BundleStep, type BundleWindow,
} from '../engine/lifeStoryBundle.ts';
import { investProfit, livingCosts, sync, type Account } from '../engine/player.ts';
import { appointmentSkipLabel, won } from './format.ts';
import { now, type Game } from './game.ts';
import type { LifeStoryCardDetails } from './lifeStoryCards.ts';

const art = { bills: billsArt, messages: messagesArt, park: parkArt };
type Fact = Omit<LifeFact, 'chapter' | 'age'>;

function openWindows(game: Game, pendingFact?: string) {
  const life = game.life;
  if (!life) return [];
  const ids = life.facts.map(fact => fact.id);
  if (pendingFact) ids.push(pendingFact);
  return bundleWindows(life.age, game.account, life.deadline, ids, game.world.calendar);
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

export function bundleCardDetails(game: Game, at: GameTime): LifeStoryCardDetails[] {
  const life = game.life;
  if (!life) return [];
  return openWindows(game).filter(window => bundleActive(window, at)).map(window => {
    const { card, from, step } = window;
    const detail = card.story === 'household' ? householdDetails(game, at, step)
      : step === 'family-check-in' ? FAMILY_CHECK_IN_MEMORY[life.facts.some(fact => fact.id === FAMILY_VISIT) ? 'visit' : 'share'] : '';
    const meetingDate = step === 'neighbor-contact' && neighborMeetingDate(game);
    const offer = meetingDate ? neighborBookingCopy.offer(meetingDate) : '';
    return {
      id: step, from, priority: card.appointment ? 1 : 0,
      title: card.title, text: [detail, card.text, offer].filter(Boolean).join(' '), art: art[card.art],
      actions: (Object.entries(card.choices) as [BundleChoice, (typeof card.choices)[string]][]).flatMap(([choice, action]) => {
        const decision = resolveBundleChoice(window, choice, at, life.deadline);
        return decision ? [{ choice, label: action.label, minutes: decision.minutes, cost: 0, requiredCash: 0 }] : [];
      }),
    };
  });
}

function bundleAppointment(game: Game, { step, from, card }: BundleWindow) {
  return { id: step, date: game.world.calendar.dateOf(from.day), title: card.title, minute: from.minute };
}

export function bundleAppointments(game: Game, at: GameTime) {
  return openWindows(game).filter(w => w.card.appointment && compareTime(at, w.until) < 0).map(w => bundleAppointment(game, w));
}

export function bundleSkipWarning(game: Game, from: GameTime, to: GameTime) {
  const windows = openWindows(game).filter(w => w.card.warning && from.day >= w.from.day &&
    compareTime(from, w.until) < 0 && compareTime(to, w.until) >= 0);
  const appointment = windows.find(w => w.card.appointment);
  if (appointment) return appointmentSkipLabel(bundleAppointment(game, appointment), game.world.calendar.dateOf(from.day));
  return windows[0]?.card.warning;
}

export function nextBundleMinute(game: Game, at: GameTime) {
  const minutes = openWindows(game).filter(w => w.from.day === at.day && w.from.minute > at.minute).map(w => w.from.minute);
  if (minutes.length) return Math.min(...minutes);
}

function bundleFact(game: Game, window: BundleWindow, id: string, kind: Fact['kind'], day: number, text: string): Fact {
  return { id, storyId: window.card.story, personId: window.card.person, kind, date: game.world.calendar.dateOf(day), text };
}

export function bundleMissedFacts(game: Game, at: GameTime): LifeFact[] {
  const life = game.life;
  if (!life) return [];
  return missedBundleWindows(openWindows(game), at).map(missed => ({
    ...bundleFact(game, missed.window, missed.id, 'result', missed.at.day, missed.text), chapter: life.chapter, age: life.age,
  }));
}

export function bundleSelectionFact(game: Game, step: BundleStep, choice: BundleChoice, at: GameTime): Fact | undefined {
  const window = openWindows(game).find(window => window.step === step);
  const decision = window && game.life && resolveBundleChoice(window, choice, at, game.life.deadline);
  if (window && decision && decision.selectionId && decision.action.selected) {
    return bundleFact(game, window, decision.selectionId, 'choice', at.day, decision.action.selected);
  }
}

export async function chooseBundleCard(game: Game, step: BundleStep, choice: BundleChoice, selectedAt = now(game)) {
  const life = game.life;
  const window = openWindows(game).find(window => window.step === step);
  if (!life || !window) return;
  const from = selectedAt;
  const decision = resolveBundleChoice(window, choice, from, life.deadline);
  if (!decision) return;
  const { action, id, to, minutes } = decision;
  const meetingDate = id === NEIGHBOR_BOOKED && neighborMeetingDate(game);
  const text = meetingDate ? neighborBookingCopy.booked(meetingDate) : action.fact;
  const fact = bundleFact(game, window, id, action.kind ?? 'choice', to.day, text);
  const accepted = await life.commit(fact, draft => {
    sync(draft.account, draft.world, from);
    if (minutes) {
      draft.clock = { ...draft.clock, game: to, real: Date.now() };
      sync(draft.account, draft.world, to);
    }
  }, { kind: 'bundle', at: from, step, choice });
  if (accepted) return { from, to, minutes, cash: 0, after: text,
    openInvestment: step === HOUSEHOLD_FINAL_CARD && choice === 'check' };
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
