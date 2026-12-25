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
  it('봄·여름·가을은 05:00부터 11:00 전까지 아침 골목이고, 맑음·흐림은 L1, 비는 L2다', () => {
    for (const season of ['spring', 'summer', 'autumn'] as SeasonId[]) {
      for (const minute of [h(5), h(7), h(10, 59)]) {
        expect(scene(minute, season, 'clear'), `${season} ${minute}`).toBe('morningAlley');
        expect(scene(minute, season, 'cloudy'), `${season} ${minute}`).toBe('morningAlley');
        expect(scene(minute, season, 'rain'), `${season} ${minute}`).toBe('morningAlleyRain');
      }
      expect(scene(h(11), season, 'clear'), `${season} 11:00`).not.toBe('morningAlley');
    }
  });

  it('겨울은 해 뜨기 전인 07:00에는 밤 골목이고 07:30부터 아침 골목이다', () => {
    expect(scene(h(7), 'winter', 'clear')).toBe('nightWinter');
    expect(scene(h(7, 29), 'winter', 'rain')).toBe('nightRainWinter');
    expect(scene(h(7, 30), 'winter', 'clear')).toBe('morningAlley');
    expect(scene(h(7, 30), 'winter', 'rain')).toBe('morningAlleyRain');
    expect(scene(h(10, 59), 'winter', 'cloudy')).toBe('morningAlley');
  });

  it('눈 오는 아침은 아침 골목 그림이 없어 지금처럼 그날의 밤 골목을 쓴다', () => {
    expect(scene(h(7), 'spring', 'snow')).toBe(scene(h(19), 'spring', 'snow'));
    expect(scene(h(8), 'winter', 'snow')).toBe('nightSnow');
  });

  it('특별일(은행잎·연말)이어도 아침에는 아침 골목, 저녁에는 지금처럼 그날의 밤 골목이다', () => {
    expect(scene(h(7), 'autumn', 'clear', ['ginkgo'])).toBe('morningAlley');
    expect(scene(h(19), 'autumn', 'clear', ['ginkgo'])).toBe('nightAutumn');
    expect(scene(h(19, 30), 'spring', 'rain')).toBe('nightRainSpring');
    expect(scene(h(23), 'winter', 'snow', ['yearEnd'])).toBe('nightSnowXmas');
    // 자정 뒤(24시 넘은 분)는 아침이 아니다
    expect(scene(h(25), 'summer', 'clear')).toBe('nightSummer');
  });
});
