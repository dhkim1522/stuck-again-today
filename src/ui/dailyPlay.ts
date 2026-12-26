import { REUNION_RELATIONSHIP_DATE, REUNION_RELATIONSHIP_MISSED } from '../data/romanceStoryCopy.ts';
import { SHAREHOLDER_TEMPLATE } from '../data/shareholderStory.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { pausesClock } from '../engine/clockRules.ts';
import { followedStock, nextDailyStop, type DailyStop } from '../engine/dailyStop.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import { sync } from '../engine/player.ts';
import { now, touch, type Game } from './game.ts';

/** 멈춘 자리에서 띄울 것: 도착한 이야기, 같은 분의 관련 기사 */
function arrival(game: Game, stop: DailyStop, from: GameTime): Game['dailyArrival'] {
  // Ties retain all directly relevant headlines in market order after an arriving story.
  const articles = stop.kind !== 'settlement' && stop.at.minute > from.minute
    ? chapterDayNews(game.world, from.day).filter(item => item.date === game.world.calendar.dateOf(from.day) &&
      item.minute === stop.at.minute && (item.template === SHAREHOLDER_TEMPLATE || followedStock(game.account, item.stock))).map(item => item.id)
    : [];
  return articles.length ? { ...stop, articles } : stop;
}

export function applyDailyStop(game: Game, expectedDay: number) {
  const real = Date.now();
  const from = now(game, real);
  const life = game.life;
  if (!life || from.day !== expectedDay || compareTime(from, game.account.at) < 0) return;
  sync(game.account, game.world, from);
  const stop = nextDailyStop(game.account, game.world, from, life.deadline, bundleFactIds(life.facts));
  if (!stop) return;
  sync(game.account, game.world, stop.at);
  game.clock = { ...game.clock, real, game: stop.at };
  game.dailyArrival = arrival(game, stop, from);
  touch(game, stop.at);
  const legacyReunionMissed = life.age === 35 && game.world.calendar.dateOf(from.day).slice(5) === REUNION_RELATIONSHIP_DATE &&
    life.facts.some(fact => fact.id === REUNION_RELATIONSHIP_MISSED && fact.date.slice(5) < REUNION_RELATIONSHIP_DATE);
  return { ok: true as const, stop, from, watch: [...game.account.watch], legacyReunionMissed };
}

/**
 * 지켜보기(새 판, ui/watch.ts): from(넘기기 시작한 때)에서 to까지 한 번에 넘긴다. 서버(verifiedLife.ts 'watch')와 같이
 * 그날 다음 멈춤(nextDailyStop)을 넘지 못한다. 그 전에 서는 것(화면을 눌러 멈춤, 급등락)은 언제나 된다.
 * 넘어가는 화면을 보여 주는 동안 계좌는 화면 시각까지 정산돼 있을 수 있다(game.ts tick). 그 정산은 서버가 from에서 to까지 하는 것과 같다.
 * 멈출 자리에 닿았으면 그 자리의 이야기·기사를 띄운다(applyDailyStop과 같게).
 */
export function applyWatch(game: Game, from: GameTime, to: GameTime) {
  const real = Date.now();
  const life = game.life;
  if (!life || !pausesClock(game.world.calendar) || to.day !== from.day || to.minute <= from.minute || to.minute > TIME.afterClose ||
    compareTime(from, now(game, real)) > 0 || compareTime(game.account.at, to) > 0) return;
  sync(game.account, game.world, from);
  const stop = nextDailyStop(game.account, game.world, from, life.deadline, bundleFactIds(life.facts));
  if (!stop || compareTime(to, stop.at) > 0) return;
  sync(game.account, game.world, to);
  game.clock = { ...game.clock, real, game: to };
  if (compareTime(to, stop.at) === 0 && stop.kind !== 'settlement') game.dailyArrival = arrival(game, stop, from);
  touch(game, to);
  const legacyReunionMissed = life.age === 35 && game.world.calendar.dateOf(from.day).slice(5) === REUNION_RELATIONSHIP_DATE &&
    life.facts.some(fact => fact.id === REUNION_RELATIONSHIP_MISSED && fact.date.slice(5) < REUNION_RELATIONSHIP_DATE);
  return { ok: true as const, from, to, watch: [...game.account.watch], legacyReunionMissed };
}
