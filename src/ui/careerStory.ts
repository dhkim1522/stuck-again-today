import {
  CAREER_CARDS, CAREER_HANDOVER_CANCELLED_TEXT, CAREER_CONTACT_MESSAGES, CAREER_COWORKER_CONTACT_MESSAGES, CAREER_COWORKER_SHARED_TEXT,
  CAREER_CURRENT_OWNER_CARDS, CAREER_CURRENT_OWNER_TITLE, CAREER_CURRENT_OWNER_WARNING,
  CAREER_HANDOVER_RESULTS, CAREER_HANDOVER_TITLE, CAREER_HANDOVER_WARNING, CAREER_SHARED_CHECKS_MEMORY, CAREER_SOLO_REVISION,
} from '../data/careerStory.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import {
  CAREER_CURRENT_OWNER_ID, CAREER_HANDOVER_ACCEPTED, CAREER_HANDOVER_CANCELLED, CAREER_PERSON_ID, CAREER_STORY_ID, careerOutcome, careerWindow, missedCareerHandover, recordCareerDecision, resolveCareerChoice,
  type CareerChoice, type CareerStep, type CareerWindow,
} from '../engine/careerStory.ts';
import { careerWorkplaceMatches, isEmployed } from '../engine/employment.ts';
import { sync } from '../engine/player.ts';
import { now, type ChoiceReceipt, type Game } from './game.ts';

function openWindow(game: Game) {
  const life = game.life;
  if (life) return careerWindow(life.age, game.account.startDay, life.deadline, life.facts.map(fact => fact.id), game.world.calendar, game.account);
}

function activeWindow(game: Game, at: GameTime) {
  const window = openWindow(game);
  if (window && compareTime(at, window.from) >= 0 && compareTime(at, window.until) < 0) return window;
}

function cardCopy(window: CareerWindow) {
  if (window.step === 'career-coworker' && window.sharedChecks) {
    const copy = CAREER_CARDS[window.step];
    return {
      ...copy, text: CAREER_COWORKER_SHARED_TEXT,
      actions: copy.actions.map(action => ({ ...action, fact: `${action.fact} ${CAREER_SHARED_CHECKS_MEMORY}` })),
    };
  }
  if (window.step === 'career-revise' && !window.returningCoworker) return CAREER_SOLO_REVISION;
  if ((window.step === 'career-offer' || window.step === 'career-handover') && !window.returningCoworker) {
    return CAREER_CURRENT_OWNER_CARDS[window.step];
  }
  if (window.step === 'career-contact') {
    const messages = window.returningCoworker ? CAREER_COWORKER_CONTACT_MESSAGES : CAREER_CONTACT_MESSAGES;
    return { ...CAREER_CARDS[window.step], text: messages[window.outcome] };
  }
  return CAREER_CARDS[window.step];
}

export function careerCardDetails(game: Game, at: GameTime) {
  const window = activeWindow(game, at);
  if (!window || !game.life) return;
  const { title, art, actions, text } = cardCopy(window);
  const deadline = game.life.deadline;
  return {
    id: window.step, from: window.from, title, art, text,
    actions: actions.flatMap(action => {
      const decision = resolveCareerChoice(window, action.choice, at, deadline);
      return decision ? [{ ...action, minutes: decision.minutes, cost: 0, requiredCash: 0 }] : [];
    }),
  };
}

export function careerUrgent(game: Game, at: GameTime) {
  return activeWindow(game, at)?.step === 'career-handover';
}

export function careerAppointment(game: Game, at: GameTime) {
  const window = openWindow(game);
  if (window?.step === 'career-handover' && compareTime(at, window.until) < 0) {
    return { id: window.step, date: game.world.calendar.dateOf(window.from.day),
      title: window.returningCoworker ? CAREER_HANDOVER_TITLE : CAREER_CURRENT_OWNER_TITLE, minute: window.from.minute };
  }
}

export function careerSkipWarning(game: Game, from: GameTime, to: GameTime) {
  const window = openWindow(game);
  if (window?.step === 'career-handover' && from.day === window.from.day && compareTime(to, window.until) >= 0) {
    return window.returningCoworker ? CAREER_HANDOVER_WARNING : CAREER_CURRENT_OWNER_WARNING;
  }
}

export function nextCareerMinute(game: Game, at: GameTime) {
  const from = openWindow(game)?.from;
  if (from?.day === at.day && from.minute > at.minute) return from.minute;
}

type Fact = Omit<LifeFact, 'chapter' | 'age'>;

function careerFact(game: Game, window: CareerWindow, id: string, kind: Fact['kind'], day: number, text: string): Fact {
  let personId: string | undefined;
  if (window.step === 'career-coworker' || ('returningCoworker' in window && window.returningCoworker)) {
    personId = CAREER_PERSON_ID;
  } else if (window.step === 'career-offer' || window.step === 'career-handover' || window.step === 'career-contact') {
    const previous = game.life?.facts.find(fact => fact.storyId === CAREER_STORY_ID && fact.age === 55 &&
      fact.id.startsWith('career-handover-') && fact.personId);
    personId = previous?.personId ?? CAREER_CURRENT_OWNER_ID;
  }
  return { id, storyId: CAREER_STORY_ID, ...(personId && { personId }), kind, date: game.world.calendar.dateOf(day), text };
}

export function missedCareerFact(game: Game, at: GameTime): LifeFact | undefined {
  const life = game.life;
  const window = openWindow(game);
  if (life?.age === 55 && !window) {
    const ids = life.facts.map(fact => fact.id);
    const booking = life.facts.find(fact => fact.id === CAREER_HANDOVER_ACCEPTED);
    if (booking && !ids.includes(CAREER_HANDOVER_CANCELLED) && !careerOutcome(ids) &&
      (!isEmployed(game.account) || !careerWorkplaceMatches(game.account, CAREER_HANDOVER_ACCEPTED))) {
      return { ...booking, id: CAREER_HANDOVER_CANCELLED, kind: 'result', date: game.world.calendar.dateOf(at.day),
        text: CAREER_HANDOVER_CANCELLED_TEXT };
    }
  }
  const missed = missedCareerHandover(window, at);
  if (life && window && missed) {
    return { ...careerFact(game, window, missed.id, 'result', missed.at.day, CAREER_HANDOVER_RESULTS.missed),
      chapter: life.chapter, age: life.age };
  }
}

export async function chooseCareerCard(game: Game, step: CareerStep, choice: CareerChoice):
Promise<(ChoiceReceipt & { after: string }) | undefined> {
  const life = game.life;
  const from = now(game);
  const window = activeWindow(game, from);
  if (!life || window?.step !== step) return;
  const decision = resolveCareerChoice(window, choice, from, life.deadline);
  const copy = cardCopy(window);
  const action = copy.actions.find(action => action.choice === choice);
  if (!decision || !action) return;

  const text = step === 'career-contact' ? `${copy.text} ${action.fact}` : action.fact;
  const accepted = await life.commit(careerFact(game, window, decision.id, decision.kind, from.day, text), draft => {
    sync(draft.account, draft.world, from);
    const current = activeWindow(draft, from);
    if (current?.step !== step || cardCopy(current).text !== copy.text) return false;
    recordCareerDecision(draft.account, draft.world, from, life.deadline, decision);
    if (decision.minutes) {
      draft.clock = { ...draft.clock, game: decision.to, real: Date.now() };
      sync(draft.account, draft.world, decision.to);
    }
  }, { kind: 'career', at: from, choice });
  if (accepted) return { from, to: decision.to, minutes: decision.minutes, cash: 0, after: action.fact };
}
