import { TIME } from '../data/time.ts';
import { LUNCH_BET_RULES } from '../data/stories/lunchBet.ts';
import { LUNCH_MID_STOP, LUNCH_OFFER_STOP, lunchBetOn } from './lunchBet.ts';
import { SOLD_STOCK_MATE_RULES } from '../data/stories/soldStockMate.ts';
import { SOLD_MATE_LUNCH_STOP, SOLD_MATE_REPORT_STOP, soldMateOpened } from './soldStockMate.ts';
import { SHAREHOLDER_STORY, SHAREHOLDER_TEMPLATE } from '../data/shareholderStory.ts';
import { NEW_LIFE_CARDS } from '../data/newLifeStoryCopy.ts';
import { blindDateWindows, resolveBlindDateChoice } from './blindDateWindows.ts';
import { CAREER_CHOICES, careerWindow, resolveCareerChoice } from './careerStory.ts';
import { compareTime, type GameTime } from './clock.ts';
import { employmentView } from './employment.ts';
import { bundleWindows, resolveBundleChoice } from './lifeStoryBundle.ts';
import { CURRENT_LIFE_STORY_SET, type LifeStorySet } from './lifeVerification.ts';
import { isRomanceBundle } from './romanceRelationships.ts';
import { chapterDayNews } from './shareholderStory.ts';
import { isNewStoryMarket } from './storyConditions.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { isFirstWeekCard, nextFirstWeekCard, pendingCards, sync, type Account, type GameWorld } from './player.ts';

export type DailyStop = { at: GameTime; kind: 'settlement' } | { at: GameTime; kind: 'card' | 'story' | 'news'; id: string };

export function followedStock(account: Account, stock?: string) {
  return !!stock && (account.watch.includes(stock) || (account.holdings[stock]?.qty ?? 0) > 0);
}

/** Called by the player and the verifier with accounts synced to the departure time. */
export function nextDailyStop(account: Account, world: GameWorld, from: GameTime, deadline: GameTime,
  facts: readonly string[], storySet: LifeStorySet = CURRENT_LIFE_STORY_SET): DailyStop | undefined {
  const age = account.lifeEventAge;
  if (age === undefined || compareTime(from, deadline) >= 0 || from.minute >= TIME.afterClose) return;
  const day = from.day;
  let best: DailyStop = { at: { day, minute: Math.min(TIME.afterClose, deadline.day === day ? deadline.minute : Infinity) }, kind: 'settlement' };
  function consider(minute: number, kind: 'card' | 'story' | 'news', id: string) {
    if (minute >= from.minute && minute < best.at.minute) best = { at: { day, minute }, kind, id };
  }

  const date = world.calendar.dateOf(day);
  const marketNews = storySet >= 3 ? chapterDayNews(world, day) : world.day(day).news;
  for (const news of marketNews) {
    if (news.template === SHAREHOLDER_TEMPLATE && news.date === date && news.minute > from.minute)
      consider(news.minute, 'news', news.id);
  }

  for (const story of storyArrivals(account, world, from, deadline, facts, storySet, best.at.minute, true))
    consider(story.minute, 'story', story.id);

  for (const application of account.employment?.applications ?? []) {
    const at = application.readyAt;
    if (application.age !== age || at.day !== day || compareTime(at, from) <= 0 || compareTime(at, best.at) >= 0) continue;
    const preview = employmentView(account, world, at, deadline);
    const event = preview.events.find(candidate => candidate.id === application.id);
    if (event) consider(at.minute, 'story', `employment:${event.kind}:${event.id}`);
    else if (preview.applications.some(candidate => candidate.id === application.id && candidate.status === 'rejected')) {
      consider(at.minute, 'story', `employment:rejected:${application.id}`);
    }
  }

  // Inspect the regular account scheduler on a disposable copy, including delayed first-week choices.
  const preview = structuredClone(account);
  sync(preview, world, best.at);
  const first = nextFirstWeekCard(preview, best.at);
  if (first) consider(Math.max(from.minute, TIME.preOpen, first.day === day ? first.minute : 0), 'card', first.key);
  for (const card of pendingCards(preview)) {
    if (card.day === day && card.pending && !isFirstWeekCard(preview, card))
      consider(Math.max(from.minute, card.minute), 'card', card.key);
  }
  // 이야기 1 「점심 내기」: 12:10 제안(그날 열리는지는 위 사본으로 본다)과 고른 날의 14:00 순위
  if (storySet >= 5) {
    if (!lunchBetOn(account, day) && lunchBetOn(preview, day)) consider(LUNCH_BET_RULES.offerMinute, 'story', LUNCH_OFFER_STOP);
    if (lunchBetOn(account, day)?.pick && from.minute < LUNCH_BET_RULES.midMinute) {
      consider(LUNCH_BET_RULES.midMinute, 'story', LUNCH_MID_STOP);
    }
    // 판 종목을 동기가 산다: 12:20 점심 줄, 15:40 동기의 성적(그날 열리는지는 위 사본으로 본다)
    if (!soldMateOpened(account, 'lunch', day) && soldMateOpened(preview, 'lunch', day))
      consider(SOLD_STOCK_MATE_RULES.lunchMinute, 'story', SOLD_MATE_LUNCH_STOP);
    if (!soldMateOpened(account, 'report', day) && soldMateOpened(preview, 'report', day))
      consider(SOLD_STOCK_MATE_RULES.reportMinute, 'story', SOLD_MATE_REPORT_STOP);
  }
  for (const news of marketNews) {
    if (news.date === date && news.minute > from.minute && followedStock(account, news.stock))
      consider(news.minute, 'news', news.id);
  }
  return best;
}

/**
 * 그날 from 뒤에 열려 고를 수 있는 이야기 카드(일, 소개팅, 인생 이야기). before 분 전까지만 본다.
 * current면 약속한 창은 이미 열려 있어도 지금 시각으로 낸다(낮의 멈춤). 아니면 앞으로 열리는 카드만 낸다(밤의 잠자기).
 */
function storyArrivals(account: Account & { ownedWardrobe?: readonly WardrobeShopItemId[] }, world: GameWorld, from: GameTime, deadline: GameTime, facts: readonly string[],
  storySet: LifeStorySet, before: number, current: boolean): { minute: number; id: string }[] {
  const age = account.lifeEventAge!;
  const day = from.day;
  const found: { minute: number; id: string }[] = [];
  function activeAt(window: { from: GameTime; until: GameTime }, promised = false) {
    if (!(current && promised) && compareTime(from, window.from) >= 0) return;
    const at = compareTime(from, window.from) < 0 ? window.from : from;
    return at.day === day && compareTime(at, window.until) < 0 && at.minute < before ? at : undefined;
  }
  const career = careerWindow(age, account.startDay, deadline, facts, world.calendar, account);
  const careerAt = career && activeAt(career, career.step === 'career-handover');
  if (career && careerAt && CAREER_CHOICES.some(choice => resolveCareerChoice(career, choice, careerAt, deadline)))
    found.push({ minute: careerAt.minute, id: career.step });
  for (const w of blindDateWindows(age, account.startDay, deadline, facts, world.calendar, account)) {
    const at = activeAt(w, w.promised);
    if (at && !w.weekendDate && w.step !== 'weekend' &&
      w.options.some(choice => resolveBlindDateChoice(w, choice, at, deadline, account.cash)))
      found.push({ minute: at.minute, id: w.step });
  }
  for (const w of bundleWindows(age, account, deadline, facts, world.calendar, storySet)) {
    if (w.weekendDate || (storySet < 2 && Object.hasOwn(NEW_LIFE_CARDS, w.step)) ||
        (storySet < 3 && w.card.story === SHAREHOLDER_STORY) ||
        (storySet < 4 && isRomanceBundle(w.card.story))) continue;
    const at = activeAt(w, !!w.card.appointment);
    if (at && w.choices.some(choice => {
      const decision = resolveBundleChoice(w, choice, at, deadline, account);
      return decision && (decision.cost === 0 || account.cash >= decision.cost);
    }))
      found.push({ minute: at.minute, id: w.step });
  }
  return found;
}

/**
 * 새 판(life-v3)의 잠자기: 그날 밤에 열릴 이야기 카드가 남아 있으면 아침 대신 그 카드 시각까지만 간다.
 * 속보·생활 카드는 기다리지 않는다. 플레이어와 검증 서버가 잠자기 직전 시각으로 맞춘 계좌로 부른다.
 */
export function nightStoryStop(account: Account & { ownedWardrobe?: readonly WardrobeShopItemId[] }, world: GameWorld, from: GameTime, deadline: GameTime,
  facts: readonly string[]): { at: GameTime; id: string } | undefined {
  if (account.lifeEventAge === undefined || !isNewStoryMarket(world.calendar) || from.minute < TIME.afterClose ||
      compareTime(from, deadline) >= 0) return;
  const next = storyArrivals(account, world, from, deadline, facts, CURRENT_LIFE_STORY_SET, TIME.forcedSleepMinute, false)
    .filter(story => story.minute > from.minute)
    .sort((a, b) => a.minute - b.minute)[0];
  return next && { at: { day: from.day, minute: next.minute }, id: next.id };
}
