import { budgetCoversRace } from './recovery.ts';
import { TIME } from '../data/time.ts';
import { RACE_HORSES, RACE_STAKES, type RaceChoice, type RaceResult } from '../data/weekendRace.ts';
import { addFlow, type Account, type GameWorld } from './account/state.ts';
import { blindDateWindows, resolveBlindDateChoice } from './blindDateWindows.ts';
import { weekday } from './calendar.ts';
import { compareTime, sleep, type GameTime } from './clock.ts';
import { bundleActive, bundleWindows } from './lifeStoryBundle.ts';
import { Rng } from './rng.ts';

export function validRaceChoice(value: unknown): value is RaceChoice {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2 || !('horse' in value) || !('stake' in value)) return false;
  return value.horse === null ? value.stake === 0 :
    RACE_HORSES.some(horse => horse.number === value.horse) && RACE_STAKES.some(stake => stake === value.stake);
}

function payoutFor(choice: RaceChoice, winner: number) {
  return choice.horse === winner ? Math.round(choice.stake * RACE_HORSES[winner - 1]!.odds) : 0;
}

export function validRaceResult(value: unknown): value is RaceResult {
  if (!value || typeof value !== 'object' || !('choice' in value) || !validRaceChoice(value.choice) ||
    !('order' in value) || !Array.isArray(value.order) || value.order.length !== RACE_HORSES.length) return false;
  const order = value.order;
  const payout = payoutFor(value.choice, order[0]);
  return RACE_HORSES.every(horse => order.includes(horse.number)) &&
    'payout' in value && value.payout === payout && 'net' in value && value.net === payout - value.choice.stake;
}

export function raceWeekendWindow(account: Account, world: GameWorld, at: GameTime, deadline: GameTime, facts: string[]) {
  if (at.minute < TIME.afterClose || at.minute >= TIME.forcedSleepMinute || compareTime(sleep(at), deadline) > 0) return;
  const age = account.lifeEventAge;
  if (!age) return;
  const calendar = world.calendar;
  const appointment = blindDateWindows(age, account.startDay, deadline, facts, calendar, account)
    .find(window => window.weekendDate && compareTime(window.from, at) <= 0 && compareTime(at, window.until) < 0);
  if (weekday(calendar.epochDayOf(at.day)) !== 5 && !appointment &&
    !bundleWindows(age, account, deadline, facts, calendar).some(window => window.weekendDate && bundleActive(window, at))) return;
  const declined = appointment && resolveBlindDateChoice(appointment, false, at, deadline, account.cash);
  return { declined: declined?.id, to: sleep(at) };
}

/** The race belongs to this market and weekend. Choice, stake and click time cannot change the field. */
export function settleWeekendRace(account: Account, world: GameWorld, from: GameTime, choice: RaceChoice): RaceResult | undefined {
  if (!validRaceChoice(choice) || (choice.stake > 0 && (account.cash < choice.stake || budgetCoversRace(account, world, from)))) return;
  const rng = Rng.of(world.seed, world.calendar.dateOf(from.day), 'weekend-race-v1');
  const field = [...RACE_HORSES];
  const order: RaceResult['order'] = [];
  while (field.length) {
    const horse = rng.pick(field, horse => 1 / horse.odds);
    order.push(horse.number);
    field.splice(field.indexOf(horse), 1);
  }
  const payout = payoutFor(choice, order[0]!);
  const net = payout - choice.stake;
  addFlow(account, { ...sleep(from), kind: 'race', amount: net });
  return { choice: { ...choice }, order, payout, net };
}
