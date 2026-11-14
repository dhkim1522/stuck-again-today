// 장면 고르기: 오늘의 조건 → 장면 목록(src/data/scenes.ts)에서 하나. 그림은 다루지 않고 이름만 고른다.

import { SCENES, type SceneRule } from '../data/scenes.ts';
import type { TodayConditions } from './conditions.ts';

function matches(r: SceneRule, c: TodayConditions): boolean {
  if (r.place !== c.place) return false;
  if (r.minutes && !r.minutes.some(([from, to]) => c.minute >= from && c.minute < to)) return false;
  if (r.timeOfDay && !r.timeOfDay.includes(c.timeOfDay)) return false;
  if (r.season && !r.season.includes(c.season)) return false;
  if (r.weather && !r.weather.includes(c.weather)) return false;
  if (r.account && !r.account.includes(c.account)) return false;
  if (r.special && !r.special.some((s) => c.special.includes(s))) return false;
  return true;
}

/** 조건이 몇 개 붙었나 (많을수록 구체적) */
function detail(r: SceneRule): number {
  return (['minutes', 'timeOfDay', 'season', 'weather', 'account', 'special'] as const).filter((k) => r[k]).length;
}

/** 맞는 장면 중 가장 구체적인 것. 같으면 목록에서 먼저 나온 것. 잠든 동안(bedroom)은 장면이 없다 */
export function pickScene(c: TodayConditions, rules: SceneRule[] = SCENES): SceneRule | undefined {
  let best: SceneRule | undefined;
  for (const r of rules) if (matches(r, c) && (!best || detail(r) > detail(best))) best = r;
  return best;
}
