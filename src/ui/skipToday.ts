import { COWORKER_DINNER_ID } from '../data/lifeCards.ts';
import { compareTime, sleep, type GameTime } from '../engine/clock.ts';
import { isEmployed } from '../engine/employment.ts';
import { portfolio, sync } from '../engine/player.ts';
import { blindDateSkipWarning } from './blindDate.ts';
import { careerSkipWarning } from './careerStory.ts';
import { bundleSkipWarning } from './lifeStoryBundle.ts';
import { canGoToWork, now, type Game } from './game.ts';

export type SkipTodayResult =
  | { ok: false; warning: string }
  | { ok: true; from: GameTime; fromTotal: number; at: GameTime; deadline: boolean };

/** playingSession의 저장 초안에서만 진행한다. 경고만 돌려주면 초안은 반영하지 않는다. */
export function applySkipToday(game: Game, expectedDay: number, confirmed: boolean): SkipTodayResult | undefined {
  const life = game.life;
  const real = Date.now();
  const from = now(game, real);
  const { account, world } = game;
  if (!life || from.day !== expectedDay || !canGoToWork(from) ||
    compareTime(from, account.at) < 0 || compareTime(from, life.deadline) >= 0) return;

  const wake = sleep(from);
  const deadline = compareTime(wake, life.deadline) >= 0;
  const at = deadline ? { ...life.deadline } : wake;
  sync(account, world, from);
  const lastCommute = life.age === 55 && from.day === life.deadline.day && isEmployed(account);
  const fromTotal = portfolio(account, world, from).total;
  sync(account, world, at);

  if (!confirmed) {
    const todaysChoices = account.cards.filter(card => card.day === from.day && compareTime(card, at) <= 0 && (card.pending || card.missed));
    const warning = careerSkipWarning(game, from, at) ?? blindDateSkipWarning(game, from, at) ?? bundleSkipWarning(game, from, at) ?? (todaysChoices.some(card => card.card === COWORKER_DINNER_ID)
      ? '오늘 저녁에 동기와 약속이 있어요.'
      : todaysChoices.length > 0
        ? '오늘 직접 고를 수 있는 생활 이벤트가 있어요.'
        : lastCommute ? '오늘은 마지막 출근 날이에요.' : undefined);
    if (warning) return { ok: false, warning };
  }

  game.clock = { ...game.clock, game: at, real };
  game.weekendVisit = undefined;
  game.lastSeen = deadline ? { at, total: portfolio(account, world, at).total } : { at: from, total: fromTotal };
  return { ok: true, from, fromTotal, at, deadline };
}
