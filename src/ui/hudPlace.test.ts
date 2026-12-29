import { describe, expect, it } from 'vitest';
import { PLACES, SLEEP_PLACE } from '../data/conditions.ts';
import { EMPLOYMENT_OPENINGS, FIRST_EMPLOYER, SCOUT_EMPLOYERS } from '../data/employment.ts';
import { BUNDLE_CARDS, type BundleCard } from '../data/lifeStoryBundle.ts';
import { LIFE_RESULT_PLACES, storyChoiceResultPlace } from '../data/resultPlaces.ts';
import { SCENES } from '../data/scenes.ts';
import { fittedPlace, HUD_PLACE_MAX, shortPlace } from './hudPlace.ts';

/** 시계 옆에 뜰 수 있는 모든 장소·회사 이름 (장면표 label, 시간표, 이야기 카드 장소, 회사) */
function hudPlaceNames(): string[] {
  const names = new Set(Object.values(LIFE_RESULT_PLACES).map(place => place.label));
  for (const [id, pick] of [['shareholder-meeting', 'attend'], ['returned-rain-partner', 'hold']] as const) {
    names.add(storyChoiceResultPlace(id, pick)!.label);
  }
  for (const card of Object.values(BUNDLE_CARDS) as BundleCard[]) {
    if (card.place) names.add(card.place.label);
    for (const variant of card.variants ?? []) if (variant.place) names.add(variant.place.label);
    if (card.nextDay?.place) names.add(card.nextDay.place.label);
  }
  for (const rule of SCENES) if (rule.label) names.add(rule.label);
  for (const place of PLACES) names.add(place.name);
  names.add(SLEEP_PLACE.name);
  for (const employer of [FIRST_EMPLOYER, ...EMPLOYMENT_OPENINGS, ...SCOUT_EMPLOYERS]) names.add(employer.name);
  return [...names];
}

describe('시계 옆 장소 이름', () => {
  it('게임에 있는 장소·회사 이름은 모두 중간에서 잘리지 않고 4자 안에 들어간다', () => {
    const names = hudPlaceNames();
    expect(names.length).toBeGreaterThan(20);
    // 새 이름이 4자를 넘고 띄어쓰기를 빼도 길면 hudPlace.ts의 SHORT_PLACE에 짧은 이름을 더한다
    expect(names.filter(name => !fittedPlace(name))).toEqual([]);
    for (const name of names) expect([...shortPlace(name)].length).toBeLessThanOrEqual(HUD_PLACE_MAX);
  });

  it('긴 회사 이름은 띄어쓰기를 빼고, 그래도 길면 짧은 이름을 쓴다', () => {
    expect(shortPlace('한빛 유통')).toBe('한빛유통');
    expect(shortPlace('나드리 물류')).toBe('나드리');
    expect(shortPlace('나림 서비스')).toBe('나림');
    expect(shortPlace('출근길 지하철')).toBe('출근길');
    expect(shortPlace('역 앞')).toBe('역 앞');
    expect(shortPlace('물류센터')).toBe('물류센터');
  });

  it('표에 없는 긴 이름도 글자 중간에서 자르지 않는다', () => {
    expect(shortPlace('새로 생긴 큰 가게')).toBe('새로');
    expect(shortPlace('아주긴이름의장소')).toBe('아주긴이름의장소');
  });
});
