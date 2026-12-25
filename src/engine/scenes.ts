// 장면 고르기: 오늘의 조건 → 장면 목록(src/data/scenes.ts)에서 하나. 그림은 다루지 않고 이름만 고른다.

import { SCENES, type SceneRule } from '../data/scenes.ts';
import type { TodayConditions } from './conditions.ts';

/** 고른 갈림길이 바꾼 판 (집, 출퇴근) */
export interface SceneVariants {
  home?: string;
  commute?: string;
}

function variantOf(place: string, v: SceneVariants): string | undefined {
  return place === 'home' ? v.home : place === 'commute' || place === 'commuteHome' ? v.commute : undefined;
}

function matches(r: SceneRule, c: TodayConditions, v: SceneVariants, moment?: string): boolean {
  if (r.place !== c.place) return false;
  if (r.moment && (!moment || !(r.moment as string[]).includes(moment))) return false;
  if (r.variant && r.variant !== variantOf(c.place, v)) return false;
  if (r.baseOnly && variantOf(c.place, v)) return false;
  if (r.minutes && !r.minutes.some(([from, to]) => c.minute >= from && c.minute < to)) return false;
  if (r.timeOfDay && !r.timeOfDay.includes(c.timeOfDay)) return false;
  if (r.season && !r.season.includes(c.season)) return false;
  if (r.weather && !r.weather.includes(c.weather)) return false;
  if (r.account && !r.account.includes(c.account)) return false;
  if (r.special && !r.special.some((s) => c.special.includes(s))) return false;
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
