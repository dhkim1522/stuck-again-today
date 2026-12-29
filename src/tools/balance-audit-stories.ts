import { LIFE_CARDS, type LifeCard } from '../data/lifeCards.ts';
import { LIFE_CARDS_V3 } from '../data/lifeCardsV3.ts';
import { COWORKER_DINNER_ATTENDED } from '../data/lifeStoryBundle.ts';
import { addFlow } from '../engine/account/state.ts';
import { attendedCoworkerDinner, applyBundleEffect, bundleActive, bundleWindows, missedBundleWindows,
  resolveBundleChoice, type BundleWindow } from '../engine/lifeStoryBundle.ts';
import { blindDateFactId, blindDateMissedWindows, blindDateWindows, resolveBlindDateChoice,
  type BlindDateWindow } from '../engine/blindDateWindows.ts';
import { CAREER_CHOICES, careerWindow, missedCareerHandover, resolveCareerChoice, type CareerWindow } from '../engine/careerStory.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { advance, compareTime, type GameTime } from '../engine/clock.ts';
import { chooseCard, type Account, type CardShown, type GameWorld } from '../engine/player.ts';
import type { Rng } from '../engine/rng.ts';

type Window = { kind: 'bundle'; window: BundleWindow }
  | { kind: 'blind'; window: BlindDateWindow }
  | { kind: 'career'; window: CareerWindow };

export interface StoryState {
  ids: string[];
  facts: LifeFact[];
  offered: Set<string>;
  pendingWeekendPay?: { cost: number; at: GameTime };
}

export const cardDefinitions = new Map<string, LifeCard>([...LIFE_CARDS, ...LIFE_CARDS_V3].map(card => [card.id, card]));

function remember(stories: StoryState, chapter: number, age: number, storyId: string, id: string, kind: LifeFact['kind'],
  date: string, text: string) {
  if (stories.ids.includes(id)) return;
  stories.ids.push(id);
  stories.facts.push({ id, storyId, kind, chapter, age, date, text });
}

export function chooseAuditCard(account: Account, world: GameWorld, stories: StoryState, shown: CardShown, at: GameTime,
  chapter: number, spend: boolean, rng: Rng, deadline: GameTime) {
  const card = cardDefinitions.get(shown.card)!;
  const choices = card.choices!;
  const cheap = Number(choices[1].cash > choices[0].cash) as 0 | 1;
  const expensive = (1 - cheap) as 0 | 1;
  const pick = choices[0].cash === choices[1].cash ? rng.int(0, 1) as 0 | 1
    : rng.chance(spend ? 0.84 : 0.12) ? expensive : cheap;
  if (!chooseCard(account, shown.key, pick, at)) return;
  if (account.lifeEventAge === 29 && shown.day === account.startDay && attendedCoworkerDinner(account) &&
      !stories.ids.includes(COWORKER_DINNER_ATTENDED)) stories.ids.push(COWORKER_DINNER_ATTENDED);
  const choice = choices[pick];
  remember(stories, chapter, account.lifeEventAge!, card.id, 'life-card-' + shown.key, 'choice',
    world.calendar.dateOf(at.day), card.title + ' · ' + choice.label);
  const to = advance(at, choice.minutes ?? 0);
  return compareTime(to, deadline) < 0 ? to : deadline;
}

function windows(account: Account, world: GameWorld, state: StoryState, deadline: GameTime) {
  const { lifeEventAge: age, startDay: start } = account;
  const { calendar } = world;
  const { ids } = state;
  return { bundles: bundleWindows(age!, account, deadline, ids, calendar),
    blind: blindDateWindows(age!, start, deadline, ids, calendar), career: careerWindow(age!, start, deadline, ids, calendar) };
}

export function nextStory(account: Account, world: GameWorld, state: StoryState, deadline: GameTime, at: GameTime) {
  const { bundles, blind, career } = windows(account, world, state, deadline);
  const candidates: Window[] = [
    ...bundles.map(window => ({ kind: 'bundle' as const, window })),
    ...blind.map(window => ({ kind: 'blind' as const, window })),
  ];
  if (career) candidates.push({ kind: 'career', window: career });
  let next: { entry: Window; at: GameTime; key: string } | undefined;
  for (const entry of candidates) {
    const { window } = entry;
    const key = `${entry.kind}:${window.step}:${window.from.day}`;
    if (state.offered.has(key) || compareTime(at, window.until) >= 0) continue;
    const time = compareTime(at, window.from) > 0 ? at : window.from;
    if (!next || compareTime(time, next.at) < 0) next = { entry, at: time, key };
  }
  return next;
}

function preferByCost<T>(choices: readonly T[], cost: (item: T) => number, spend: boolean, rng: Rng) {
  const weighted = [...choices].sort((a, b) => cost(b) - cost(a));
  if (weighted.length < 2) return weighted[0];
  if (cost(weighted[0]!) === cost(weighted.at(-1)!)) return weighted[rng.int(0, weighted.length - 1)];
  const expensive = rng.chance(spend ? 0.78 : 0.15);
  const edge = cost(expensive ? weighted[0]! : weighted.at(-1)!);
  const group = weighted.filter(choice => cost(choice) === edge);
  return group[rng.int(0, group.length - 1)];
}

export function playStory(account: Account, world: GameWorld, state: StoryState, deadline: GameTime,
  pending: NonNullable<ReturnType<typeof nextStory>>, chapter: number, spend: boolean, rng: Rng) {
  const { at, entry, key } = pending;
  state.offered.add(key);
  const age = account.lifeEventAge!;
  const date = world.calendar.dateOf(at.day);
  // Some players read only a subset of the available stories or let a booking expire.
  if (!rng.chance(spend ? 0.86 : 0.68)) return;
  if (entry.kind === 'bundle') {
    // Refresh eligibility after any buy or sale earlier today.
    const window = bundleWindows(age, account, deadline, state.ids, world.calendar)
      .find(w => w.step === entry.window.step && bundleActive(w, at));
    if (!window) return;
    const choices = window.choices.flatMap(choice => {
      const decision = resolveBundleChoice(window, choice, at, deadline, account);
      return decision && (decision.cost === 0 || decision.cost <= account.cash) ? [decision] : [];
    });
    const decision = preferByCost(choices, item => item.cost, spend, rng);
    if (!decision || !applyBundleEffect(account, window.step, decision, at)) return;
    if (decision.selectionId && decision.action.selected) {
      remember(state, chapter, age, window.card.story, decision.selectionId, 'choice', date, decision.action.selected);
    }
    remember(state, chapter, age, window.card.story, decision.id, decision.action.kind ?? 'choice',
      window.weekendDate ?? date, decision.action.fact);
    return { to: decision.to, minutes: decision.minutes };
  }
  if (entry.kind === 'blind') {
    const window = entry.window;
    const choices = window.options.flatMap(choice => {
      const decision = resolveBlindDateChoice(window, choice, at, deadline, account.cash);
      return decision ? [{ choice, decision }] : [];
    });
    const selected = preferByCost(choices, item => item.decision.requiredCash, spend, rng);
    if (!selected) return;
    const { decision } = selected;
    const payment = { cost: decision.cost, at: decision.payAt };
    if (decision.cost > 0) {
      if (decision.payAt.day === at.day) payForBlindDate(account, payment);
      else state.pendingWeekendPay = payment;
    }
    remember(state, chapter, age, 'blind-date', decision.id, decision.kind, decision.date ?? date, decision.id);
    return { to: decision.to, minutes: decision.minutes };
  }
  const { window } = entry;
  const choices = CAREER_CHOICES.flatMap(choice => {
    const decision = resolveCareerChoice(window, choice, at, deadline);
    return decision ? [decision] : [];
  });
  if (!choices.length) return;
  const decision = choices[rng.int(0, choices.length - 1)]!;
  remember(state, chapter, age, 'career', decision.id, decision.kind, date, decision.id);
  return { to: decision.to, minutes: decision.minutes };
}

export function payForBlindDate(account: Account, payment: NonNullable<StoryState['pendingWeekendPay']>) {
  addFlow(account, { ...payment.at, kind: 'card', card: 'blind-date', amount: -payment.cost });
}

export function endAuditStories(account: Account, world: GameWorld, state: StoryState, chapter: number, deadline: GameTime) {
  const { age, calendar } = { age: account.lifeEventAge!, calendar: world.calendar };
  const { bundles, blind, career } = windows(account, world, state, deadline);
  for (const missed of missedBundleWindows(bundles, deadline)) {
    remember(state, chapter, age, missed.window.card.story, missed.id, 'result',
      missed.window.weekendDate ?? calendar.dateOf(missed.at.day), missed.text);
  }
  for (const window of blindDateMissedWindows(blind, deadline)) {
    remember(state, chapter, age, 'blind-date', blindDateFactId(window.step, 'missed'), 'result',
      window.weekendDate ?? calendar.dateOf(window.until.day), window.missed);
  }
  const missed = missedCareerHandover(career, deadline);
  if (missed) remember(state, chapter, age, 'career', missed.id, 'result', calendar.dateOf(missed.at.day), missed.id);
  if (age === 55) remember(state, chapter, age, 'career', 'career.retired', 'result', calendar.dateOf(deadline.day),
    '같은 직장에서 보낸 세월을 마치고 은퇴했다.');
}
