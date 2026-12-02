import { TIME } from '../data/time.ts';
import { NEW_LIFE_CARDS } from '../data/newLifeStoryCopy.ts';
import { blindDateWindows, resolveBlindDateChoice } from './blindDateWindows.ts';
import { CAREER_CHOICES, careerWindow, resolveCareerChoice } from './careerStory.ts';
import { compareTime, type GameTime } from './clock.ts';
import { bundleWindows, isBundleChoice, resolveBundleChoice } from './lifeStoryBundle.ts';
import { isFirstWeekCard, nextFirstWeekCard, sync, type Account, type GameWorld } from './player.ts';

export type DailyStop = { at: GameTime; kind: 'settlement' } | { at: GameTime; kind: 'card' | 'story' | 'news'; id: string };

export function followedStock(account: Account, stock?: string) {
  return !!stock && (account.watch.includes(stock) || (account.holdings[stock]?.qty ?? 0) > 0);
}

/** Called by the player and the verifier with accounts synced to the departure time. */
export function nextDailyStop(account: Account, world: GameWorld, from: GameTime, deadline: GameTime,
  facts: readonly string[], includeNewStories = true): DailyStop | undefined {
  const age = account.lifeEventAge;
  if (age === undefined || compareTime(from, deadline) >= 0 || from.minute >= TIME.afterClose) return;
  const day = from.day;
  let best: DailyStop = { at: { day, minute: Math.min(TIME.afterClose, deadline.day === day ? deadline.minute : Infinity) }, kind: 'settlement' };
  function consider(minute: number, kind: 'card' | 'story' | 'news', id: string) {
    if (minute >= from.minute && minute < best.at.minute) best = { at: { day, minute }, kind, id };
  }
  function activeAt(window: { from: GameTime; until: GameTime }, promised = false) {
    if (!promised && compareTime(from, window.from) >= 0) return;
    const at = compareTime(from, window.from) < 0 ? window.from : from;
    return at.day === day && compareTime(at, window.until) < 0 && at.minute < best.at.minute ? at : undefined;
  }

  const career = careerWindow(age, account.startDay, deadline, facts, world.calendar);
  const careerAt = career && activeAt(career, career.step === 'career-handover');
  if (career && careerAt && CAREER_CHOICES.some(choice => resolveCareerChoice(career, choice, careerAt, deadline)))
    consider(careerAt.minute, 'story', career.step);
  for (const w of blindDateWindows(age, account.startDay, deadline, facts, world.calendar)) {
    const at = activeAt(w, w.promised);
    if (at && !w.weekendDate && w.step !== 'weekend' &&
      w.options.some(choice => resolveBlindDateChoice(w, choice, at, deadline, account.cash)))
      consider(at.minute, 'story', w.step);
  }
  for (const w of bundleWindows(age, account, deadline, facts, world.calendar)) {
    if (w.weekendDate || (!includeNewStories && Object.hasOwn(NEW_LIFE_CARDS, w.step))) continue;
    const at = activeAt(w, !!w.card.appointment);
    if (at && Object.keys(w.card.choices).some(choice => {
      const decision = isBundleChoice(w.step, choice) && resolveBundleChoice(w, choice, at, deadline, account);
      return decision && (decision.cost === 0 || account.cash >= decision.cost);
    }))
      consider(at.minute, 'story', w.step);
  }

  // Inspect the regular account scheduler on a disposable copy, including delayed first-week choices.
  const preview = structuredClone(account);
  sync(preview, world, best.at);
  const first = nextFirstWeekCard(preview, best.at);
  if (first) consider(Math.max(from.minute, TIME.preOpen, first.day === day ? first.minute : 0), 'card', first.key);
  for (const card of preview.cards) {
    if (card.day === day && card.pending && !isFirstWeekCard(preview, card))
      consider(Math.max(from.minute, card.minute), 'card', card.key);
  }
  const date = world.calendar.dateOf(day);
  for (const news of world.day(day).news) {
    if (news.date === date && news.minute > from.minute && followedStock(account, news.stock))
      consider(news.minute, 'news', news.id);
  }
  return best;
}
