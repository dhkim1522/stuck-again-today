import { BLIND_DATE_CARDS, BLIND_DATE_TEA_OUTCOMES } from '../data/blindDateCards.ts';
import { TIME } from '../data/time.ts';
import { blindDateMissedWindows, blindDateWindows, TEA, WALK } from '../engine/blindDateWindows.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { specialDaysOf } from '../engine/conditions.ts';
import { livingCosts } from '../engine/player.ts';
import { BLIND_DATE_ID } from './blindDate.ts';
import { blindDateTeaOutcome } from './blindDatePresentation.ts';
import type { Game } from './game.ts';

const NEARBY_RENT_DAYS = 14;
const teaExpenseLabel = BLIND_DATE_CARDS.tea.actions.find(action => action.choice === true)?.label;
type TeaOutcome = keyof typeof BLIND_DATE_TEA_OUTCOMES;

function teaResult(game: Game, date: string, day: number, outcome: TeaOutcome) {
  const title = BLIND_DATE_TEA_OUTCOMES[outcome].title;
  if (outcome === 'yes') {
    const expenses = game.account.ledger.filter(entry => entry.day === day && entry.minute < TIME.afterClose &&
      entry.kind === 'card' && entry.card === BLIND_DATE_ID && entry.amount < 0);
    const cost = expenses.find(entry => entry.note === teaExpenseLabel) ??
      (expenses.length === 1 && !expenses[0]?.note ? expenses[0] : undefined);
    return { date, title, amount: cost?.amount, minutes: TEA.minutes };
  }
  return { date, title, amount: 0, minutes: outcome === 'walk' ? WALK.minutes : 0 };
}

/** 장을 마치기 전에도 기한이 지난 약속은 당일 결산에서 읽을 수 있다. */
export function teaResultAtClose(game: Game, day: number) {
  const life = game.life;
  if (life?.age !== 29 || day > life.deadline.day) return;
  const { calendar } = game.world;
  const date = calendar.dateOf(day);
  const facts = life.facts.filter(fact => fact.age === 29 && fact.storyId === BLIND_DATE_ID && fact.date <= date);
  const outcome = blindDateTeaOutcome(facts.filter(fact => fact.date === date));
  if (outcome) return teaResult(game, date, day, outcome);

  const windows = blindDateWindows(life.age, game.account.startDay, life.deadline, facts.map(fact => fact.id), calendar, game.account);
  const missed = blindDateMissedWindows(windows, { day, minute: TIME.afterClose })
    .some(window => window.step === 'tea' && window.until.day === day);
  if (missed) return teaResult(game, date, day, 'missed');
}

/** 아침 월세 차감과 같은 달력·주거 비용을 읽는다. */
export function nearbyRent(game: Game, afterDay: number) {
  if (!game.life) return;
  const { calendar } = game.world;
  const { startDay } = game.account;
  const lastDate = calendar.epochDayOf(afterDay) + NEARBY_RENT_DAYS;
  for (let day = afterDay + 1; day <= game.life.deadline.day && calendar.epochDayOf(day) <= lastDate; day++) {
    if (specialDaysOf(calendar, day, startDay).includes('rentday')) {
      return { date: calendar.dateOf(day), amount: livingCosts(game.account).rent };
    }
  }
}

/** 납부한 월세에 앞선 가장 가까운 약속 결과를 장부와 이력에서 찾는다. */
export function rentAndPreviousChoice(game: Game, at: GameTime, month: string) {
  const { calendar } = game.world;
  const rent = game.account.ledger.find(entry => entry.kind === 'rent' && entry.amount < 0 &&
    compareTime(entry, at) <= 0 && calendar.dateOf(entry.day).startsWith(month));
  if (!rent) return;
  const date = calendar.dateOf(rent.day);
  if (game.life?.age !== 29) return { date };
  const lastDate = calendar.epochDayOf(rent.day) - NEARBY_RENT_DAYS;
  for (let day = rent.day - 1; day >= game.account.startDay && calendar.epochDayOf(day) >= lastDate; day--) {
    const previous = teaResultAtClose(game, day);
    if (previous) return { date, previous };
  }
  return { date };
}
