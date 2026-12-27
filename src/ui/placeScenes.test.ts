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

  it('벚꽃길은 흐림 판만 있고 겨울 판이 없다', () => {
    expect(placeSceneFor('placeBlossom', 'clear', 'spring')).toBe('placeBlossom');
    expect(placeSceneFor('placeBlossom', 'clear', 'winter')).toBe('placeBlossom');
    expect(placeSceneFor('placeBlossom', 'rain', 'spring')).toBe('placeBlossomCloudy');
    expect(placeSceneFor('placeBlossom', 'snow', 'winter')).toBe('placeBlossomCloudy');
  });

  it('판이 없는 장소는 날씨·계절과 상관없이 그대로다', () => {
    for (const base of ['placeCafe', 'placeFuneral', 'placeRestaurant'] as const)
      for (const weather of WEATHERS) for (const season of SEASONS) expect(placeSceneFor(base, weather, season)).toBe(base);
  });

  it('고를 수 있는 모든 그림 파일이 있다', () => {
    const names = new Set(PLACE_SCENES.flatMap(base => WEATHERS.flatMap(weather => SEASONS.map(season => placeSceneFor(base, weather, season)))));
    expect(names.size).toBe(PLACE_SCENES.length + 4 * 3 + 1);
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
