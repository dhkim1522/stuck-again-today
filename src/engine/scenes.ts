// 장면 고르기: 오늘의 조건 → 장면 목록(src/data/scenes.ts)에서 하나. 그림은 다루지 않고 이름만 고른다.

import { DUSK, SCENES, STORE_COUNTER, STORE_MINUTES, SUNRISE, type SceneRule, type SkyId } from '../data/scenes.ts';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import type { TodayConditions } from './conditions.ts';

/**
 * 그 순간의 하늘. 해 뜨기 전(SUNRISE)과 그 계절 노을이 끝난 뒤(자정 뒤 24시 넘은 분 포함)는 밤, 맑은 날의 노을 시각(DUSK)은 노을, 그 밖은 낮이다.
 * 흐림·비·눈은 노을 없이 노을이 끝날 때까지 낮이다. 집·골목·차 안이 이 하나로 낮·노을·밤을 가른다
 */
export function skyAt(season: SeasonId, weather: WeatherId, minute: number): SkyId {
  const [duskFrom, duskTo] = DUSK[season];
  if (minute < SUNRISE[season] || minute >= duskTo) return 'night';
  return weather === 'clear' && minute >= duskFrom ? 'dusk' : 'day';
}

/** 고른 갈림길이 바꾼 판 (집, 출퇴근) */
export interface SceneVariants {
  home?: string;
  commute?: string;
}

function variantOf(place: string, v: SceneVariants): string | undefined {
  return place === 'home' ? v.home : place === 'commute' || place === 'commuteHome' ? v.commute : undefined;
}

function matches(r: SceneRule, c: TodayConditions, v: SceneVariants, moment?: string): boolean {
  if (r.place !== c.place || (r.newStoryOnly && !c.newStory)) return false;
  if (r.moment && (!moment || !(r.moment as string[]).includes(moment))) return false;
  if (r.variant && r.variant !== variantOf(c.place, v)) return false;
  if (r.baseOnly && variantOf(c.place, v)) return false;
  if (r.minutes && !r.minutes.some(([from, to]) => c.minute >= from && c.minute < to)) return false;
  if (r.timeOfDay && !r.timeOfDay.includes(c.timeOfDay)) return false;
  if (r.season && !r.season.includes(c.season)) return false;
  if (r.weather && !r.weather.includes(c.weather)) return false;
  if (r.account && !r.account.includes(c.account)) return false;
  if (r.special && !r.special.some((s) => c.special.includes(s))) return false;
  if (r.sky && !r.sky.includes(skyAt(c.season, c.weather, c.minute))) return false;
  return true;
}

/** 조건이 몇 개 붙었나 (많을수록 구체적). 특별 장면(moment) 줄은 조건 수와 상관없이 늘 먼저다 */
function detail(r: SceneRule): number {
  const n = (['minutes', 'timeOfDay', 'season', 'weather', 'account', 'special', 'variant'] as const).filter((k) => r[k]).length;
  return r.moment ? 100 + n : n;
}

/** 맞는 장면 중 가장 구체적인 것(특별 장면이 맞으면 그것). 같으면 목록에서 먼저 나온 것. 잠든 동안(bedroom)은 장면이 없다 */
/** moment: 지금 보여 줄 수 있는 특별한 때 (특별 장면은 이것과 맞을 때만) */
export function pickScene(c: TodayConditions, rules: SceneRule[] = SCENES, variants: SceneVariants = {}, moment?: string): SceneRule | undefined {
  let best: SceneRule | undefined;
  for (const r of rules) if (matches(r, c, variants, moment) && (!best || detail(r) > detail(best))) best = r;
  return best;
}

/** 화장실 칸 장면. 사무실 시간표 가운데 10:40~11:00, 14:10~14:30에 책상 대신 나온다 */
export const OFFICE_STALL_SCENE = 'officeStall';
const deskScenesOf = new WeakMap<readonly SceneRule[], SceneRule[]>();

/**
 * 사무실 자리에서 벌어지는 카드가 열려 있는 동안의 장면 후보: 화장실 칸(officeStall)을 뺀 것.
 * 그 시각에도 배경은 그날 날씨의 책상 자리이고 시계 옆 장소는 「회사」다
 */
export function deskScenes(rules: readonly SceneRule[]): SceneRule[] {
  let desk = deskScenesOf.get(rules);
  if (!desk) deskScenesOf.set(rules, desk = rules.filter(rule => rule.scene !== OFFICE_STALL_SCENE));
  return desk;
}

/** 거리 카드의 골목 후보: 퇴근길 줄 가운데 특별 장면과 편의점(시각을 정한 가게 안)을 뺀 것. 낮·노을·밤 골목이 모두 들어 있다 */
const STREET_SCENES = SCENES.filter(rule => rule.place === 'commuteHome' && !rule.moment && rule.label !== '편의점');

/**
 * 거리 카드(src/data/lifeStoryBundle.ts의 place.street)가 열린 동안의 골목. 퇴근길과 같은 하늘 규칙(skyAt)으로
 * 아침·낮·노을·밤 골목 가운데 그 순간의 것이다. 차 안 판과 특별 장면은 쓰지 않는다
 */
export function pickStreetScene(c: TodayConditions): SceneRule | undefined {
  return pickScene({ ...c, place: 'commuteHome' }, STREET_SCENES);
}

/**
 * 그 순간의 편의점 계산대 판 이름 (퇴근길 편의점 줄과 같은 표 STORE_COUNTER). 67세 가게 알바(src/ui/ShiftScene.tsx)처럼
 * 18:35~18:50 밖의 시각에도 유리문 밖을 그 계절·날씨·하늘에 맞춘다. stuck이면 물린 날 판(…Bad)
 */
export function storeCounterScene(season: SeasonId, weather: WeatherId, minute: number, stuck = false): string {
  const sky = skyAt(season, weather, minute);
  // 맑은 날 노을 판(Dusk)이 낮 하늘도 받는 것은 여름 18:35~18:40 때문이다. 그보다 이른 낮에는 맑아도 낮 판(Day)이다
  const lookWeather = weather === 'clear' && sky === 'day' && minute < STORE_MINUTES[0] ? 'cloudy' : weather;
  const [seasonTag, , looks] = STORE_COUNTER.find(([, seasons]) => seasons.includes(season))!;
  const look = looks.find(([, w, skies]) => w.includes(lookWeather) && (!skies || skies.includes(sky)));
  return `storeCounter${seasonTag}${look?.[0] ?? ''}${stuck ? 'Bad' : ''}`;
}
