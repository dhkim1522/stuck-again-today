// 2.1 새 이야기(life-v3 판 전용)의 공통 바탕과 각 편의 갈래를 확인한다.
import { describe, expect, it } from 'vitest';
import { INTERLUDE_ART } from '../data/chapterInterludeClips.ts';
import { recoveryLifeMarkets, seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { STORY_CARD_VARIANTS, STORY_CARDS, STORY_CLEAR_DATES, STORY_CLIPS, STORY_RAIN_DATES } from '../data/stories/index.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { WeatherBook } from './conditions.ts';
import type { BundleCard } from '../data/lifeStoryBundle.ts';
import { RUNNING_DATING_FACTS, RUNNING_FRIEND } from '../data/romanceStoryCopy.ts';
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

  it('회사에 다니는 판과 아닌 판은 퇴근길 골목과 반차 병원 글이 갈린다', () => {
    const at = (markets: typeof seededLifeMarketsV3 extends (seed: string) => infer R ? R : never, age: 45 | 55, step: string, employed: boolean) => {
      const chapter = LIFE_AGES.indexOf(age);
      const { world, entryDay } = openChapterMarket(markets[chapter]!);
      const deadline = chapterDeadline(world.calendar, entryDay);
      const base = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay };
      const date = world.calendar.dateOf(entryDay);
      const account = employed ? base : {
        ...base, employment: {
          version: 1 as const, applications: [], completedTradingDays: 0,
          history: [{ mode: 'unemployed' as const, age, at: { day: entryDay, minute: 0 }, date }],
        },
      };
      const ids = step === 'photo-last-commute' ? ['photo-outing:solo'] : step === 'lease-retirement' ? ['lease-contract:stay'] : [];
      return bundleWindows(age, account, deadline, ids, world.calendar, undefined, { day: entryDay, minute: 0 })
        .find(window => window.step === step)?.card;
    };
    const v3 = seededLifeMarketsV3(SEED);
    const v2 = seededLifeMarketsV2(SEED);
    expect(at(v3, 55, 'photo-last-commute', true)?.title).toBe('퇴근길의 골목');
    expect(at(v3, 55, 'photo-last-commute', true)?.text).toContain('퇴근길');
    expect(at(v3, 55, 'photo-last-commute', false)?.title).toBe('익숙한 골목');
    expect(at(v2, 55, 'photo-last-commute', true)?.title).toBe('마지막 출근길의 골목');
    const fact = (markets: typeof v3, employed: boolean) => (at(markets, 45, 'family-hospital-visit', employed)
      ?.choices as Record<string, { fact?: string }> | undefined)?.accompany?.fact;
    expect(fact(v3, true)).toBe('반차를 내고 누나와 병원에 다녀왔다.');
    expect(fact(v3, false)).toBe('누나와 병원에 다녀왔다.');
    expect(fact(v2, true)).toBe('가족과 병원에 다녀왔다.');
    expect(at(v3, 55, 'lease-retirement', true)?.title).toBe('집에서 맞을 아침');
    expect(at(v3, 55, 'lease-retirement', false)?.title).toBe('창가의 자리');
    expect(at(v3, 55, 'lease-retirement', false)?.text).toBe('아침이면 볕이 드는 창가다. 쌓인 물건을 옮기면 의자 하나쯤 놓을 수 있겠다.');
    expect(at(v2, 55, 'lease-retirement', false)?.text).toMatch(/^아침에 볕이 드는 창가를 바라본다/);
  });

  it('45세 공원 벤치 카드는 지안과 사귀는 새 판에서만 연인에게 하는 말로 바뀐다', () => {
    const card = (markets: ReturnType<typeof seededLifeMarketsV3>, ids: string[]) => {
      const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(45)]!);
      const account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay };
      return bundleWindows(45, account, chapterDeadline(world.calendar, entryDay), ids, world.calendar, undefined, { day: entryDay, minute: 0 })
        .find(window => window.step === 'running-midlife')?.card;
    };
    const met = ['running-second-run:yes'];
    const dating = [...met, RUNNING_DATING_FACTS[0]];
    const send = (value: ReturnType<typeof card>) => (value?.choices as Record<string, { label: string }> | undefined)?.send?.label;
    expect(send(card(seededLifeMarketsV3(SEED), dating))).toBe('알려 준다');
    expect(send(card(seededLifeMarketsV3(SEED), [...met, RUNNING_FRIEND]))).toBe('안부를 전한다');
    expect(send(card(seededLifeMarketsV2(SEED), dating))).toBe('안부를 전한다');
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

  it('편의점 시간대(18:35~18:50)에 여는 카드는 장소를 두고, 다음 날 메시지 판은 장소를 비운다', () => {
    const cards = STORY_CARDS as Readonly<Record<string, BundleCard>>;
    const unplaced = Object.entries(cards)
      .filter(([, card]) => card.minute >= 18 * 60 + 35 && card.minute <= 18 * 60 + 50 && !card.place)
      .map(([step]) => step);
    expect(unplaced).toEqual([]);
    for (const step of ['returned-left', 'returned-settle']) {
      expect(cards[step]!.place, step).toEqual({ label: '경비실', street: true });
      expect('place' in cards[step]!.nextDay!, step).toBe(true);
      expect(cards[step]!.nextDay!.place, step).toBeUndefined();
    }
    expect(cards['returned-left-45']!.place).toEqual({ label: '우편함', street: true });
    expect(cards['returned-left-45']!.nextDay!.place).toBeUndefined();
    expect(cards['returned-again']!.place?.label).toBe('골목');
    expect(cards['returned-again-45']!.place?.label).toBe('골목');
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
