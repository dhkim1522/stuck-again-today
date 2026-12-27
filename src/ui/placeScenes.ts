// 결과가 나오는 장소 그림(src/data/resultPlaces.ts)의 날씨·계절·시각 판 고르기.
// 공원·지하철 출구·건널목은 맑음/흐림 × 겨울 아님/겨울 네 판, 벚꽃길은 맑음/흐림 두 판이 따로 그려져 있다(docs/art/v2-1/place-scenes.md).
// 비·눈 오는 날 낮에는 흐림 판을 쓴다. 그림에 빛·날씨를 덧입히지 않는다(src/ui/sceneRedesign.ts).
// 밤(하늘 규칙 skyAt이 'night')의 공원은 밤 공원 판을 쓴다. 비·눈은 비 오는 밤, 겨울은 겨울 밤 판.
// 역 앞은 밤이면 밤 역 앞 판, 맑은 낮이면 역 앞 낮 그림(겨울은 겨울판)이다. 흐림·비·눈 오는 낮은 지하철 출구 판으로 대신한다.

import type { PlaceSceneBase } from '../data/resultPlaces';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { seasonOf, weatherBookOf } from '../engine/conditions.ts';
import { pickStreetScene, skyAt } from '../engine/scenes.ts';
import { conditionsFor } from '../engine/player.ts';
import { now, type Game } from './game.ts';

const WEATHER_AND_SEASON: ReadonlySet<PlaceSceneBase> = new Set(['placePark', 'placeExit', 'placeCrossing']);
const WEATHER_ONLY: ReadonlySet<PlaceSceneBase> = new Set(['placeBlossom']);

/** 날씨·계절·시각(그날 0시부터 분, 기본 오전 10시)으로 고른 장소 그림 이름 */
export function placeSceneFor(base: PlaceSceneBase, weather: WeatherId, season: SeasonId, minute = 600): string {
  const wet = weather === 'rain' || weather === 'snow';
  const winter = season === 'winter';
  const night = skyAt(season, weather, minute) === 'night';
  if (base === 'placeStationNight' || (base === 'placeStationDay' && night)) {
    return `placeStation${wet ? 'Rain' : ''}Night${winter ? 'Winter' : ''}`;
  }
  const cloudy = weather !== 'clear';
  if (base === 'placeStationDay') return cloudy ? placeSceneFor('placeExit', weather, season, minute) : winter ? 'placeStationDayWinter' : base;
  if (base === 'placePark' && night) return wet ? 'placeParkRainNight' : winter ? 'placeParkNightWinter' : 'placeParkNight';
  if (WEATHER_AND_SEASON.has(base)) return `${base}${cloudy ? 'Cloudy' : ''}${winter ? 'Winter' : ''}`;
  if (WEATHER_ONLY.has(base)) return cloudy ? `${base}Cloudy` : base;
  return base;
}

/** 지금 날씨·계절·시각에 맞는 장소 그림 이름. 변형이 없는 장소는 base 그대로. */
export function placeSceneName(game: Game, base: PlaceSceneBase): string {
  if (base === 'dayAlley') return pickStreetScene(conditionsFor(game.account, game.world, now(game)))?.scene ?? base;
  const at = now(game);
  const date = game.world.calendar.dateOf(at.day);
  return placeSceneFor(base, weatherBookOf(game.world).on(date), seasonOf(date), at.minute);
}
