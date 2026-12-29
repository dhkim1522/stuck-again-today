import { describe, expect, it } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import type { TodayConditions } from './conditions.ts';
import { pickStreetScene } from './scenes.ts';

// 거리 카드(place.street)가 열린 동안의 골목 (2.1 그림 L1·L2, 설명서 docs/game-2.0/revamp/6-art-briefs.md)
function cond(minute: number, season: SeasonId, weather: WeatherId, special: string[] = []): TodayConditions {
  return {
    date: '2064-04-16', day: 1, minute, weekday: 3, place: 'home', placeName: '집', timeOfDay: 'day', session: 'regular',
    season, weather, special, events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal',
  };
}
const h = (hh: number, mm = 0) => hh * 60 + mm;
const scene = (minute: number, season: SeasonId, weather: WeatherId, special?: string[]) => pickStreetScene(cond(minute, season, weather, special))?.scene;

describe('거리 카드의 골목', () => {
  it('봄·여름·가을 맑은 날은 해 뜬 뒤 09:00 전까지 아침 골목(L1), 그 뒤 노을 전까지 낮 골목이다', () => {
    for (const season of ['spring', 'summer', 'autumn'] as SeasonId[]) {
      const tag = { spring: 'Spring', summer: 'Summer', autumn: '' }[season as 'spring' | 'summer' | 'autumn'];
      for (const minute of [h(5), h(7), h(8, 59)]) expect(scene(minute, season, 'clear'), `${season} ${minute}`).toBe(`morningAlley${tag}`);
      for (const minute of [h(9), h(11), h(14), h(17, 49)]) expect(scene(minute, season, 'clear'), `${season} ${minute}`).toBe(`dayAlley${tag}`);
      expect(scene(h(4, 59), season, 'clear'), `${season} 해 뜨기 전`).toMatch(/^night/);
    }
  });

  it('비 오는 낮은 09:00 전 L2, 그 뒤 L6이고 흐린 낮은 하루 내내 흐린 골목이다', () => {
    expect(scene(h(7), 'spring', 'rain')).toBe('morningAlleyRainSpring');
    expect(scene(h(9), 'spring', 'rain')).toBe('dayAlleyRainSpring');
    expect(scene(h(7), 'autumn', 'cloudy')).toBe('dayAlleyCloudy');
    expect(scene(h(15), 'summer', 'cloudy')).toBe('dayAlleyCloudySummer');
  });

  it('노을 동안 맑으면 노을 골목이고, 흐림·비·눈은 노을이 끝날 때까지 낮 골목이다', () => {
    expect(scene(h(17, 50), 'autumn', 'clear')).toBe('duskAlley');
    expect(scene(h(18, 39), 'autumn', 'cloudy')).toBe('dayAlleyCloudy');
    expect(scene(h(18, 40), 'autumn', 'clear')).toBe('nightClear');
    expect(scene(h(19, 39), 'summer', 'rain')).toBe('dayAlleyRainSummer');
    expect(scene(h(19, 40), 'summer', 'rain')).toBe('nightRainSummer');
  });

  it('겨울은 해 뜨기 전(07:30)과 노을 뒤(17:40)가 밤 골목이고 아침 골목(L1·L2) 없이 겨울 낮 골목이다', () => {
    expect(scene(h(7), 'winter', 'clear')).toBe('nightWinter');
    expect(scene(h(7, 29), 'winter', 'rain')).toBe('nightRainWinter');
    expect(scene(h(7, 30), 'winter', 'clear')).toBe('dayAlleyWinter');
    expect(scene(h(7, 30), 'winter', 'rain')).toBe('dayAlleyRainWinter');
    expect(scene(h(10, 59), 'winter', 'cloudy')).toBe('dayAlleyCloudyWinter');
    expect(scene(h(16, 50), 'winter', 'clear')).toBe('duskAlleyWinter');
    expect(scene(h(17, 40), 'winter', 'clear')).toBe('nightWinter');
  });

  it('눈 오는 낮은 눈 골목, 해가 지면 그날의 눈 밤 골목이다', () => {
    expect(scene(h(8), 'winter', 'snow')).toBe('dayAlleySnow');
    expect(scene(h(16, 59), 'winter', 'snow')).toBe('dayAlleySnow');
    expect(scene(h(19), 'winter', 'snow')).toBe('nightSnow');
  });

  it('특별일(은행잎·연말)과 물린 날은 낮 골목에도 같은 꼬리를 붙인다', () => {
    expect(scene(h(7), 'autumn', 'clear', ['ginkgo'])).toBe('morningAlleyAutumn');
    expect(scene(h(13), 'autumn', 'clear', ['ginkgo'])).toBe('dayAlleyAutumn');
    expect(scene(h(19), 'autumn', 'clear', ['ginkgo'])).toBe('nightAutumn');
    expect(scene(h(13), 'winter', 'clear', ['yearEnd'])).toBe('dayAlleyWinterXmas');
    expect(scene(h(13), 'winter', 'snow', ['yearEnd'])).toBe('dayAlleySnowXmas');
    expect(scene(h(23), 'winter', 'snow', ['yearEnd'])).toBe('nightSnowXmas');
    expect(pickStreetScene({ ...cond(h(13), 'spring', 'clear'), account: 'stuck' })?.scene).toBe('dayAlleySpringBad');
    // 자정 뒤(24시 넘은 분)는 아침이 아니다
    expect(scene(h(25), 'summer', 'clear')).toBe('nightSummer');
  });

  it('거리 카드는 편의점 시각에도 골목이다', () => {
    expect(scene(h(18, 38), 'spring', 'cloudy')).toBe('dayAlleyCloudySpring');
    expect(scene(h(18, 45), 'spring', 'clear')).toBe('nightSpring');
  });
});
