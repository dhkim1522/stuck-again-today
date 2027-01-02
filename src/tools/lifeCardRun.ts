// 인생 한 판의 생활 카드만 따라가는 실행기. 시험 고정값과 측정 스크립트가 함께 쓴다.
// 거래는 하지 않고, 매일 18시에 남은 선택 카드를 정해진 비율로 고르거나 놓친다.
import { HOLIDAYS } from '../data/holidays.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { carryLifeCardLog } from '../engine/account/lifeCardLog.ts';
import { chooseCard, pendingCards } from '../engine/account/lifeCards.ts';
import { chooseFork, pendingFork } from '../engine/account/milestones.ts';
import { chapterDeadline, LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { carryEmployment } from '../engine/employment.ts';
import { newAccount, sync, type Account, type CardShown, type GameWorld } from '../engine/player.ts';
import { Rng } from '../engine/rng.ts';

const CHOOSE_MINUTE = 18 * 60;

export interface CardRunOptions {
  /** 몇 번째 나이까지 (기본 다섯 나이 모두) */
  ages?: number;
  /** 고르지 않고 놓치는 비율 (기본 0.25) */
  miss?: number;
  /** 그날 아침 카드가 뜨기 전에 부른다. 사실을 더하거나 계좌를 바꿀 때 쓴다 */
  beforeDay?: (a: Account, world: GameWorld, day: number, age: number) => void;
  /** 갈림길(집·차)을 고르는 비율. 없으면 갈림길에 답하지 않는다(기존 판 고정값과 같다) */
  forkYes?: number;
  /** 나이를 넘길 때 「지금 사귀는 중」 */
  dating?: (before: Account) => boolean;
  /** 35세 생활 카드 20장(#356)의 표식을 새 판에 붙인다 (기본 true). false면 표식 없는 옛 판을 재생한다 */
  lifeCards35?: boolean;
}

export interface CardRunAge {
  age: number;
  days: number;
  startDay: number;
  cash: number;
  cards: CardShown[];
  account: Account;
  world: GameWorld;
}

export function runLifeCards(markets: ChapterMarket[], seed: string, options: CardRunOptions = {}): CardRunAge[] {
  const out: CardRunAge[] = [];
  const miss = options.miss ?? 0.25;
  let before: Account | undefined;
  for (let i = 0; i < (options.ages ?? LIFE_AGES.length); i++) {
    const age = LIFE_AGES[i]!;
    const { world } = openChapterMarket(markets[i]!, HOLIDAYS);
    const a = newAccount(world, markets[i]!.entryDate);
    a.lifeEventAge = age;
    const deadline = chapterDeadline(world.calendar, a.startDay);
    a.lifeEventDays = deadline.day - a.startDay + 1;
    if (before) {
      a.cash = a.base = before.cash;
      a.retired = age === 67;
      carryEmployment(before, a, world.calendar);
      a.watch = [...before.watch];
      a.forks = before.forks?.filter(f => !f.pending && f.choice).map(f => ({ ...f, day: a.startDay }));
      carryLifeCardLog(before, a, world.calendar, options.dating?.(before) ?? false);
    } else {
      a.firstDayDinner = a.firstWeekStories = true;
      a.soldStockMates = [];
      if (options.lifeCards35 ?? true) a.lifeCards35 = true;
    }
    const seen = new Map<string, CardShown>();
    const note = () => { for (const c of a.cards) seen.set(c.key, c); };
    for (let day = a.startDay; day <= deadline.day; day++) {
      options.beforeDay?.(a, world, day, age);
      sync(a, world, { day, minute: CHOOSE_MINUTE });
      note();
      for (const c of pendingCards(a)) {
        const r = Rng.of('life-card-run', seed, c.key).next();
        if (r < miss) continue;
        chooseCard(a, c.key, r < miss + (1 - miss) / 2 ? 0 : 1, { day, minute: CHOOSE_MINUTE });
      }
      const fork = options.forkYes === undefined ? undefined : pendingFork(a);
      if (fork) chooseFork(a, world, fork.id,
        Rng.of('life-card-run-fork', seed, fork.id, day).next() < options.forkYes! ? 'yes' : 'no', { day, minute: CHOOSE_MINUTE });
    }
    sync(a, world, deadline);
    note();
    out.push({ age, days: a.lifeEventDays, startDay: a.startDay, cash: a.cash, cards: [...seen.values()], account: a, world });
    before = a;
  }
  return out;
}

/** 시험 고정값용 한 줄 요약: 나이별 「날:카드:고른 번호|놓침」과 끝 현금 */
export function cardRunDigest(run: CardRunAge[]): string[] {
  return run.map(r => `${r.age}|${r.cash}|` + r.cards.map(c =>
    `${c.day - r.startDay}:${c.card}:${c.missed ? 'm' : c.choice ?? '-'}`).join(','));
}
