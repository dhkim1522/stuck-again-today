// 2.1 새 이야기(life-v3 판 전용)의 공통 바탕과 각 편의 갈래를 확인한다.
import { describe, expect, it } from 'vitest';
import { INTERLUDE_ART } from '../data/chapterInterludeClips.ts';
import { recoveryLifeMarkets, seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { STORY_CARD_VARIANTS, STORY_CARDS, STORY_CLEAR_DATES, STORY_CLIPS, STORY_RAIN_DATES } from '../data/stories/index.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { WeatherBook } from './conditions.ts';
import type { BundleCard } from '../data/lifeStoryBundle.ts';
import { bundleWindows, isStoryStep } from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';
import { isNewStoryMarket, matchesStory } from './storyConditions.ts';

const SEED = '0123456789abcdef0123456789abcdef';

describe('이야기 조건', () => {
  const ids = ['returned-partner:none', 'returned-contact:yes', 'running-relationship:dating'];

  it('기록 하나, 앞부분 일치, 전부·하나라도·없음을 판정한다', () => {
    expect(matchesStory(undefined, ids)).toBe(true);
    expect(matchesStory('returned-contact:yes', ids)).toBe(true);
    expect(matchesStory('returned-contact:no', ids)).toBe(false);
    expect(matchesStory('returned-contact:*', ids)).toBe(true);
    expect(matchesStory('returned-cafe:*', ids)).toBe(false);
    expect(matchesStory({ all: ['returned-partner:none', 'returned-contact:*'] }, ids)).toBe(true);
    expect(matchesStory({ all: ['returned-partner:none', 'returned-cafe:*'] }, ids)).toBe(false);
    expect(matchesStory({ any: ['returned-cafe:*', 'running-relationship:dating'] }, ids)).toBe(true);
    expect(matchesStory({ none: ['returned-partner:none'] }, ids)).toBe(false);
    expect(matchesStory({ all: ['returned-contact:yes'], none: ['returned-again:go'] }, ids)).toBe(true);
    expect(matchesStory({ any: [] }, ids)).toBe(false);
  });

  it('life-v3 시장으로 시작한 판만 새 이야기 판으로 본다', () => {
    const calendarOf = (market: Parameters<typeof openChapterMarket>[0]) => openChapterMarket(market).world.calendar;
    expect(seededLifeMarketsV3(SEED).every(market => isNewStoryMarket(calendarOf(market)))).toBe(true);
    for (const market of [...seededLifeMarkets(SEED), ...seededLifeMarketsV2(SEED), ...recoveryLifeMarkets]) {
      expect(isNewStoryMarket(calendarOf(market))).toBe(false);
    }
  });
});

describe('공통 바탕', () => {
  it('컷 그림 키가 모두 있다', () => {
    for (const clip of STORY_CLIPS) expect(Object.hasOwn(INTERLUDE_ART, clip.art), clip.id).toBe(true);
  });

  it('예전 판에서는 새 이야기 카드가 열리지 않는다', () => {
    for (const markets of [seededLifeMarkets(SEED), seededLifeMarketsV2(SEED), recoveryLifeMarkets]) {
      markets.forEach((market, chapter) => {
        const { world, entryDay } = openChapterMarket(market);
        const deadline = chapterDeadline(world.calendar, entryDay);
        const account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay };
        for (let day = entryDay; day <= deadline.day; day++) {
          const windows = bundleWindows(LIFE_AGES[chapter]!, account, deadline, [], world.calendar, undefined, { day, minute: 1200 });
          expect(windows.filter(window => isStoryStep(window.step))).toEqual([]);
        }
      });
    }
    expect(Object.keys(STORY_CARDS).every(isStoryStep)).toBe(true);
  });

  it('다음 날 판 글이 있는 카드는 본문을 바꾸는 변형마다 다음 날 판 글도 따로 둔다', () => {
    const cards = STORY_CARDS as Readonly<Record<string, BundleCard>>;
    const missing = Object.entries(cards).flatMap(([step, card]) => card.nextDay?.text === undefined ? [] : [
      ...[...card.variants ?? [], ...STORY_CARD_VARIANTS[step] ?? []]
        .filter(variant => variant.text !== undefined && variant.nextDay?.text === undefined).map(() => step),
    ]);
    expect(missing).toEqual([]);
    for (const [step, card] of Object.entries(cards)) {
      if (!card.nextDay) continue;
      expect(card.nextDay.text ?? card.nextDay.title ?? card.nextDay.art ?? card.nextDay.place, step).toBeDefined();
      expect(card.nextDay.text ?? '', step).not.toMatch(/내일|어젯밤/);
    }
  });

  it('비로 정해 둔 날과 맑음으로 정해 둔 날은 겹치지 않는다', () => {
    expect(STORY_CLEAR_DATES.filter(date => STORY_RAIN_DATES.includes(date))).toEqual([]);
  });

  it('비로 정해 둔 날은 life-v3 판에서만 비가 오고, 다른 날의 날씨는 그대로다', () => {
    const v3 = seededLifeMarketsV3(SEED);
    v3.forEach((market, chapter) => {
      const { world, entryDay } = openChapterMarket(market);
      const deadline = chapterDeadline(world.calendar, entryDay);
      const book = new WeatherBook(world.seed, world.calendar);
      const plain = new WeatherBook(world.seed, { ...world.calendar, lifeMarketSeed: undefined } as typeof world.calendar);
      for (let day = entryDay; day <= deadline.day; day++) {
        const date = world.calendar.dateOf(day);
        if (STORY_RAIN_DATES.includes(date)) expect(book.on(date), `${LIFE_AGES[chapter]} ${date}`).toBe('rain');
        else if (STORY_CLEAR_DATES.includes(date)) expect(book.on(date), `${LIFE_AGES[chapter]} ${date}`).toBe('clear');
        else expect(book.on(date)).toBe(plain.on(date));
      }
    });
  });
});
