import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets } from '../data/lifeMarkets.ts';
import { PLACE_SCENES } from '../data/resultPlaces.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { seasonOf, weatherBookOf } from '../engine/conditions.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });

const { newGame } = await import('./game.ts');
const { placeSceneFor, placeSceneName } = await import('./placeScenes.ts');

const WEATHERS: WeatherId[] = ['clear', 'cloudy', 'rain', 'snow'];
const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const art = (name: string) => path.resolve(__dirname, '../assets/redesign/scenes', `${name}.png`);

describe('결과 장소 그림의 날씨·계절 판', () => {
  it('공원·지하철 출구·건널목은 흐림(비·눈 포함)과 겨울을 따로 고른다', () => {
    for (const base of ['placePark', 'placeExit', 'placeCrossing'] as const) {
      expect(placeSceneFor(base, 'clear', 'summer')).toBe(base);
      expect(placeSceneFor(base, 'cloudy', 'spring')).toBe(`${base}Cloudy`);
      expect(placeSceneFor(base, 'rain', 'autumn')).toBe(`${base}Cloudy`);
      expect(placeSceneFor(base, 'clear', 'winter')).toBe(`${base}Winter`);
      expect(placeSceneFor(base, 'snow', 'winter')).toBe(`${base}CloudyWinter`);
      expect(placeSceneFor(base, 'cloudy', 'winter')).toBe(`${base}CloudyWinter`);
    }
  });

  it('밤의 역 앞은 비와 겨울을 따로 고른다', () => {
    expect(placeSceneFor('placeStationNight', 'cloudy', 'autumn')).toBe('placeStationNight');
    expect(placeSceneFor('placeStationNight', 'rain', 'spring')).toBe('placeStationRainNight');
    expect(placeSceneFor('placeStationNight', 'clear', 'winter')).toBe('placeStationNightWinter');
    expect(placeSceneFor('placeStationNight', 'rain', 'winter')).toBe('placeStationRainNightWinter');
  });

  it('저녁·밤의 공원은 밤 그림을 쓰고, 비·눈 오는 밤은 비 오는 밤 공원이다', () => {
    const night = 23 * 60;
    expect(placeSceneFor('placePark', 'clear', 'summer', night)).toBe('placeParkNight');
    expect(placeSceneFor('placePark', 'cloudy', 'autumn', night)).toBe('placeParkNight');
    expect(placeSceneFor('placePark', 'clear', 'winter', night)).toBe('placeParkNightWinter');
    expect(placeSceneFor('placePark', 'cloudy', 'winter', night)).toBe('placeParkNightWinter');
    expect(placeSceneFor('placePark', 'rain', 'spring', night)).toBe('placeParkRainNight');
    expect(placeSceneFor('placePark', 'snow', 'winter', night)).toBe('placeParkRainNight');
  });

  it('낮과 밤의 경계는 하늘(skyAt)을 따른다', () => {
    // 여름 해는 19:40에 진다. 겨울은 17:40에 지고 7:30에 뜬다
    expect(placeSceneFor('placePark', 'clear', 'summer', 19 * 60 + 39)).toBe('placePark');
    expect(placeSceneFor('placePark', 'clear', 'summer', 19 * 60 + 40)).toBe('placeParkNight');
    expect(placeSceneFor('placePark', 'clear', 'winter', 18 * 60 + 20)).toBe('placeParkNightWinter');
    expect(placeSceneFor('placePark', 'clear', 'winter', 7 * 60)).toBe('placeParkNightWinter');
    expect(placeSceneFor('placePark', 'clear', 'winter', 12 * 60)).toBe('placeParkWinter');
  });

  it('맑은 낮의 역 앞은 역 앞 낮 그림(겨울은 겨울판), 흐림·비·눈은 지하철 출구 판, 밤에는 밤의 역 앞이다', () => {
    expect(placeSceneFor('placeStationDay', 'clear', 'spring')).toBe('placeStationDay');
    expect(placeSceneFor('placeStationDay', 'cloudy', 'summer')).toBe('placeExitCloudy');
    expect(placeSceneFor('placeStationDay', 'rain', 'autumn')).toBe('placeExitCloudy');
    expect(placeSceneFor('placeStationDay', 'clear', 'winter')).toBe('placeStationDayWinter');
    expect(placeSceneFor('placeStationDay', 'snow', 'winter')).toBe('placeExitCloudyWinter');
    const night = 23 * 60;
    expect(placeSceneFor('placeStationDay', 'clear', 'autumn', night)).toBe('placeStationNight');
    expect(placeSceneFor('placeStationDay', 'rain', 'spring', night)).toBe('placeStationRainNight');
    expect(placeSceneFor('placeStationDay', 'clear', 'winter', night)).toBe('placeStationNightWinter');
    expect(placeSceneFor('placeStationDay', 'snow', 'winter', night)).toBe('placeStationRainNightWinter');
  });

  it('벚꽃길은 흐림 판만 있고 겨울 판이 없다', () => {
    expect(placeSceneFor('placeBlossom', 'clear', 'spring')).toBe('placeBlossom');
    expect(placeSceneFor('placeBlossom', 'clear', 'winter')).toBe('placeBlossom');
    expect(placeSceneFor('placeBlossom', 'rain', 'spring')).toBe('placeBlossomCloudy');
    expect(placeSceneFor('placeBlossom', 'snow', 'winter')).toBe('placeBlossomCloudy');
  });

  it('판이 없는 장소는 날씨·계절과 상관없이 그대로다', () => {
    for (const base of ['placeCafe', 'placeFuneral', 'placeRestaurant', 'placeHairSalon', 'placeDentist', 'placeMart', 'placeBakery'] as const)
      for (const weather of WEATHERS) for (const season of SEASONS) for (const minute of [600, 23 * 60]) expect(placeSceneFor(base, weather, season, minute)).toBe(base);
  });

  it('고를 수 있는 모든 그림 파일이 있다', () => {
    const names = new Set(PLACE_SCENES.flatMap(base => WEATHERS.flatMap(weather => SEASONS.flatMap(season => [600, 23 * 60].map(minute => placeSceneFor(base, weather, season, minute))))));
    // 날씨·계절 판 4×3, 흐린 벚꽃길 1, 밤 공원 맑음·겨울 2, 겨울 맑은 낮의 역 앞 1. 흐리거나 비·눈 오는 낮의 역 앞은 지하철 출구 판과 같은 그림이다
    expect(names.size).toBe(PLACE_SCENES.length + 4 * 3 + 1 + 2 + 1);
    for (const name of names) expect(fs.existsSync(art(name)), name).toBe(true);
  });

  it('게임의 지금 날짜의 날씨·계절로 고른다', () => {
    const market = lifeMarkets[0]!;
    const { world } = openChapterMarket(market, HOLIDAYS);
    const game = newGame('검수', market.entryDate, world);
    const book = weatherBookOf(world);
    const at = (day: number) => ({ ...game, clock: { ...game.clock, paused: true as const, game: { day, minute: 600 } } });
    const seen = new Set<string>();
    for (let day = world.calendar.indexOf(market.entryDate); day < world.calendar.indexOf(market.entryDate) + 400; day++) {
      const date = world.calendar.dateOf(day);
      const picked = placeSceneName(at(day), 'placePark');
      expect(picked).toBe(placeSceneFor('placePark', book.on(date), seasonOf(date)));
      seen.add(picked);
    }
    expect(seen).toEqual(new Set(['placePark', 'placeParkCloudy', 'placeParkWinter', 'placeParkCloudyWinter']));
  });
});
