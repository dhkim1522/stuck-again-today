// 1회차 재주행 가6: 집 안에서 벌어지는 저녁 카드는 직장인이 집에 닿은 뒤에 보이고, 서버 재생은 예전 시각의 선택도 받는다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LIFE_CARD_TIMES } from '../data/lifeCardTimes.ts';
import { BLIND_DATE_STORY_PLACES, HOME_STORY_CARDS, LIFE_CARD_HOME_TIME_PLACES } from '../data/storyPlaces.ts';
import { EARLY_RETIREMENT_CARDS } from '../data/stories/earlyRetirement.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import type { TodayConditions } from '../engine/conditions.ts';
import { deskScenes, OFFICE_STALL_SCENE, pickScene } from '../engine/scenes.ts';
import { bundleFactIds, bundleWindows, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';
import { fittedPlace } from './hudPlace.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame } = await import('./game.ts');
const { chooseBundleCard } = await import('./lifeStoryBundle.ts');
const { cardAtOfficeDesk, lifeCardPlace, lifeStoryCardCandidates, nextLifeStoryMinute, storyCardAwayFromHome } = await import('./lifeStoryCards.ts');

interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());
const SEED = '0000000000000000000000000000002a';

function scenario(markets: readonly ChapterMarket[]) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const age = 35;
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const initial = { ...createChapterProgress('place-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [] };
  const inputs: LifeInput[] = [];
  const problems = vi.fn();
  playingSession(game, initial, problems, async (_: unknown, progress, _finishing?: boolean, input?: LifeInput) => {
    if (input) inputs.push(structuredClone(input));
    return { ok: true, progress } as const;
  });
  function at(time: GameTime) {
    if (game.account.at.day < time.day) {
      game.account.at = { day: time.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(time.day) - 1;
    }
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  const window = (step: BundleStep) => bundleWindows(age, game.account, game.life!.deadline, bundleFactIds(game.life!.facts),
    world.calendar, undefined, game.clock.game).find(item => item.step === step)!;
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const input of inputs) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  const shown = (time: GameTime) => lifeStoryCardCandidates(game, time).map(card => card.id);
  return { at, game, problems, replay, shown, window };
}

describe('집 안의 저녁 카드는 집에 닿은 뒤에 보인다(가6)', () => {
  it('새 판 직장인: 18시대 퇴근길에는 「갱신 봉투」가 없고 19:00 집에서 열린다. 시계도 19:00에 멈춘다', async () => {
    const { at, game, problems, replay, shown, window } = scenario(seededLifeMarketsV3(SEED));
    const renewal = window('household-renewal');
    expect(renewal.from.minute).toBe(18 * 60);
    const day = renewal.from.day;
    at({ day, minute: 17 * 60 });
    expect(nextLifeStoryMinute(game, { day, minute: 17 * 60 })).toBe(19 * 60);
    for (const minute of [18 * 60, 18 * 60 + 40]) {
      at({ day, minute });
      expect(shown({ day, minute })).not.toContain('household-renewal');
    }
    at({ day, minute: 19 * 60 });
    expect(shown({ day, minute: 19 * 60 })).toContain('household-renewal');
    await game.persist!();
    await expect(chooseBundleCard(game, 'household-renewal', 'keep')).resolves.toBeDefined();
    expect(problems).not.toHaveBeenCalled();
    expect(replay().stories).toContain('household-renewal:keep');
  });

  it('예전에 18시대에 고른 저장도 서버 재생이 그대로 받는다', async () => {
    const { at, game, problems, replay, window } = scenario(seededLifeMarketsV3(SEED));
    const renewal = window('household-renewal');
    at({ day: renewal.from.day, minute: 18 * 60 + 10 });
    await game.persist!();
    await expect(chooseBundleCard(game, 'household-renewal', 'inspect')).resolves.toBeDefined();
    expect(problems).not.toHaveBeenCalled();
    expect(replay().stories).toContain('household-renewal:inspect');
  });

  it('예전 판(life-v2)은 그대로 18:00 퇴근길에 뜬다', () => {
    const { at, game, shown, window } = scenario(seededLifeMarketsV2(SEED));
    const renewal = window('household-renewal');
    at(renewal.from);
    expect(storyCardAwayFromHome(game, 'household-renewal', renewal.from)).toBe(false);
    expect(shown(renewal.from)).toContain('household-renewal');
  });

  it('직장이 없으면 18:00에도 집이라 바로 뜬다', () => {
    const { at, game, shown, window } = scenario(seededLifeMarketsV3(SEED));
    const renewal = window('household-renewal');
    game.account.retired = true;
    at(renewal.from);
    expect(shown(renewal.from)).toContain('household-renewal');
  });

  it('집 카드 목록과 소개팅 장소는 있는 카드이고 시계 옆 장소 칸에 들어간다', async () => {
    const { BUNDLE_CARDS } = await import('../data/lifeStoryBundle.ts');
    for (const id of HOME_STORY_CARDS) expect(BUNDLE_CARDS[id as keyof typeof BUNDLE_CARDS], id).toBeDefined();
    expect(BLIND_DATE_STORY_PLACES['retirement-walk']).toEqual({ label: '동네', street: true });
    for (const place of Object.values(BLIND_DATE_STORY_PLACES)) expect(fittedPlace(place.label)).toBeTruthy();
  });
});

describe('생활 카드의 자리는 카드의 때를 따른다(#47 남은 문제)', () => {
  const street = { label: '동네', street: true };
  it('재직하지 않는 판: 밖·끼니·저녁 약속·늦은 점심·지하철 카드는 「동네」 골목, 집 카드는 「집」', () => {
    const { game } = scenario(seededLifeMarketsV3(SEED));
    game.account.retired = true;
    for (const id of ['umbrella', 'beef', 'meetup', 'weekday-lunch', 'seat-offer', 'senior-gate']) {
      expect(lifeCardPlace(game, id, 'home'), id).toEqual(street);
    }
    expect(lifeCardPlace(game, 'chicken', 'home')).toEqual({ label: '집' });
    // 때가 적히지 않은 카드(문자·입금처럼 어디서 받아도 되는 소식)는 시간표 그대로
    expect(lifeCardPlace(game, 'bonus', 'home')).toBeUndefined();
  });

  it('재직 판: 19:00 뒤 집 시간의 바깥 카드만 「동네」. 회사·점심·퇴근길은 시간표의 장소 그대로', () => {
    const { game } = scenario(seededLifeMarketsV3(SEED));
    expect(lifeCardPlace(game, 'meetup', 'home')).toEqual(street);
    expect(lifeCardPlace(game, 'umbrella', 'home')).toEqual(street);
    for (const place of ['office', 'commuteHome', 'commute']) {
      for (const id of ['umbrella', 'beef', 'meetup', 'friend-moving', 'tip']) expect(lifeCardPlace(game, id, place), `${id} ${place}`).toBeUndefined();
    }
  });

  it('예전 판(life-v2)은 카드가 열려도 시간표 그대로', () => {
    const { game } = scenario(seededLifeMarketsV2(SEED));
    game.account.retired = true;
    expect(lifeCardPlace(game, 'umbrella', 'home')).toBeUndefined();
  });

  it('표의 갈래는 있는 때이고 이름은 시계 옆 칸에 들어간다', () => {
    const times = new Set(Object.values(LIFE_CARD_TIMES).map(entry => entry.time));
    for (const [time, places] of Object.entries(LIFE_CARD_HOME_TIME_PLACES)) {
      expect(times.has(time as never), time).toBe(true);
      for (const place of [places!.employed, places!.jobless]) if (place) expect(fittedPlace(place.label)).toBeTruthy();
    }
  });
});

describe('회사에서 열린 카드는 책상 자리에서 뜬다(희망퇴직 공고 14:13)', () => {
  const office = (minute: number, season: TodayConditions['season'], weather: TodayConditions['weather']): TodayConditions => ({
    date: '2064-03-04', day: 1, minute, weekday: 3, place: 'office', placeName: '회사', timeOfDay: 'day', session: 'regular',
    season, weather, special: [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal',
  });

  it('화장실 칸 시각에도 카드가 열려 있으면 그날 날씨의 책상 장면이고 장소 이름이 없다(「회사」)', async () => {
    const { SHOWN_SCENES } = await import('./sceneRedesign.ts');
    for (const minute of [10 * 60 + 45, 14 * 60 + 13]) {
      for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
        for (const weather of ['clear', 'cloudy', 'rain', 'snow'] as const) {
          const where = `${minute} ${season} ${weather}`;
          // 맑은 날 10:40~11:00은 아침 빛 사무실이 이기고, 그 밖에는 화장실 칸이 나온다
          if (minute > 14 * 60 || weather !== 'clear') expect(pickScene(office(minute, season, weather), SHOWN_SCENES)?.label, where).toBe('화장실');
          const desk = pickScene(office(minute, season, weather), deskScenes(SHOWN_SCENES));
          expect(desk?.scene, where).not.toBe(OFFICE_STALL_SCENE);
          expect(desk?.scene, where).toMatch(/Office/);
          expect(desk?.label, where).toBeUndefined();
        }
      }
    }
    expect(deskScenes(SHOWN_SCENES)).toBe(deskScenes(SHOWN_SCENES));
  });

  it('새 판: 회사에 열린 이야기·생활 카드는 책상 자리, 「두 시의 순위」는 화장실 칸 그대로', () => {
    const { game } = scenario(seededLifeMarketsV3(SEED));
    expect(cardAtOfficeDesk(game, 'office', 'retire-offer-notice')).toBe(true);
    expect(cardAtOfficeDesk(game, 'office', 'retire-offer-rumor')).toBe(true);
    expect(cardAtOfficeDesk(game, 'office', 'fire-alarm')).toBe(true);
    expect(cardAtOfficeDesk(game, 'office', 'lunch-bet-mid')).toBe(false);
    expect(cardAtOfficeDesk(game, 'office', undefined)).toBe(false);
    expect(cardAtOfficeDesk(game, 'home', 'retire-offer-notice')).toBe(false);
    expect(cardAtOfficeDesk(game, 'commuteHome', 'retire-offer-notice')).toBe(false);
  });

  it('예전 판(life-v2)은 그 시각의 장면 그대로다', () => {
    const { game } = scenario(seededLifeMarketsV2(SEED));
    expect(cardAtOfficeDesk(game, 'office', 'retire-offer-notice')).toBe(false);
  });

  it('희망퇴직 공고는 14:00부터 열려 화장실 칸 시각(14:10~14:30)에 걸친다', async () => {
    const { SHOWN_SCENES } = await import('./sceneRedesign.ts');
    const notice = EARLY_RETIREMENT_CARDS['retire-offer-notice'];
    expect(notice.minute).toBe(14 * 60);
    expect(pickScene(office(notice.minute + 13, 'spring', 'clear'), SHOWN_SCENES)?.scene).toBe(OFFICE_STALL_SCENE);
  });
});
