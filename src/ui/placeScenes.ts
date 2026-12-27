// 결과가 나오는 장소 그림(src/data/resultPlaces.ts)의 날씨·계절 판 고르기.
// 공원·지하철 출구·건널목은 맑음/흐림 × 겨울 아님/겨울 네 판, 벚꽃길은 맑음/흐림 두 판이 따로 그려져 있다(docs/art/v2-1/place-scenes.md).
// 비·눈 오는 날도 흐림 판을 쓴다. 그림에 빛·날씨를 덧입히지 않는다(src/ui/sceneRedesign.ts).

import type { PlaceSceneBase } from '../data/resultPlaces';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { seasonOf, weatherBookOf } from '../engine/conditions.ts';
import { pickStreetScene } from '../engine/scenes.ts';
import { conditionsFor } from '../engine/player.ts';
import { now, type Game } from './game.ts';

const WEATHER_AND_SEASON: ReadonlySet<PlaceSceneBase> = new Set(['placePark', 'placeExit', 'placeCrossing']);
const WEATHER_ONLY: ReadonlySet<PlaceSceneBase> = new Set(['placeBlossom']);

/** 날씨·계절로 고른 장소 그림 이름 */
export function placeSceneFor(base: PlaceSceneBase, weather: WeatherId, season: SeasonId): string {
  if (base === 'placeStationNight') {
    const wet = weather === 'rain' || weather === 'snow';
    return `placeStation${wet ? 'Rain' : ''}Night${season === 'winter' ? 'Winter' : ''}`;
  }
  const cloudy = weather !== 'clear';
  if (WEATHER_AND_SEASON.has(base)) return `${base}${cloudy ? 'Cloudy' : ''}${season === 'winter' ? 'Winter' : ''}`;
  if (WEATHER_ONLY.has(base)) return cloudy ? `${base}Cloudy` : base;
  return base;
}

/** 그날 날씨·계절에 맞는 장소 그림 이름. 변형이 없는 장소는 base 그대로. */
export function placeSceneName(game: Game, base: PlaceSceneBase): string {
  if (base === 'dayAlley') return pickStreetScene(conditionsFor(game.account, game.world, now(game)))?.scene ?? base;
  const date = game.world.calendar.dateOf(now(game).day);
  return placeSceneFor(base, weatherBookOf(game.world).on(date), seasonOf(date));
}
