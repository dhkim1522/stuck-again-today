import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../data/conditions.ts';
import { SCENES } from '../data/scenes.ts';
import { placeAt, type TodayConditions } from './conditions.ts';
import { pickScene } from './scenes.ts';
import { pixelDesignAsset } from '../ui/sceneRedesign.ts';

function cond(minute: number, extra: Partial<TodayConditions> = {}): TodayConditions {
  const p = placeAt(minute);
  return {
    date: '2026-11-16',
    day: 1,
    minute,
    weekday: 1,
    place: p.id,
    placeName: p.name,
    timeOfDay: 'day',
    session: 'regular',
    season: 'autumn',
    weather: 'clear',
    special: [],
    events: { today: [], ongoing: [] },
    fearGreed: 50,
    account: 'normal',
    ...extra,
  };
}

describe('장면 고르기', () => {
  it('하루 시간표대로 장면이 바뀐다', () => {
    expect(pickScene(cond(7 * 60))?.scene).toBe('wakeMorning');
    expect(pickScene(cond(7 * 60 + 40))?.scene).toBe('morningSubway');
    expect(pickScene(cond(9 * 60))?.scene).toBe('morningOffice');
    expect(pickScene(cond(13 * 60))?.scene).toBe('dayOffice');
    // 사무실 저물녘 빛은 노을 표(가을 17:50~)의 맑은 노을 시각이다
    expect(pickScene(cond(17 * 60))?.scene).toBe('dayOffice');
    expect(pickScene(cond(17 * 60 + 55))?.scene).toBe('duskOffice');
    expect(pickScene(cond(14 * 60 + 15))?.scene).toBe('officeStall');
    // 가을 퇴근길: 노을(17:50~18:40)에는 노을 골목, 18:50 편의점 뒤는 밤 골목. 비는 노을이 끝날 때까지 낮 골목이다
    expect(pickScene(cond(18 * 60 + 30))?.scene).toBe('duskAlley');
    expect(pickScene(cond(18 * 60 + 55))?.scene).toBe('nightClear');
    expect(pickScene(cond(18 * 60 + 30, { weather: 'rain' }))?.scene).toBe('dayAlleyRain');
    expect(pickScene(cond(18 * 60 + 55, { weather: 'rain' }))?.scene).toBe('nightRain');
    // 은행잎 철이 지난 가을에도 비 오는 아침에는 창에 비가 내린다
    expect(pickScene(cond(7 * 60 + 10, { weather: 'rain' }))?.scene).toBe('wakeMorningRainAutumn');
    expect(pickScene(cond(7 * 60 + 10, { weather: 'rain', special: ['ginkgo'] }))?.scene).toBe('wakeMorningRainAutumn');
    expect(pickScene(cond(21 * 60))?.scene).toBe('homeNight');
    expect(pickScene(cond(25 * 60))?.scene).toBe('homeNight');
  });
  it('조건이 더 구체적으로 맞는 장면이 먼저다', () => {
    expect(pickScene(cond(18 * 60 + 55, { account: 'stuck' }))?.scene).toBe('nightClearBad');
    expect(pickScene(cond(18 * 60 + 55, { account: 'jackpot' }))?.scene).toBe('nightClear');
    expect(pickScene(cond(18 * 60 + 55, { weather: 'rain', account: 'stuck' }))?.scene).toBe('nightRainBad');
    expect(pickScene(cond(18 * 60 + 30, { account: 'stuck' }))?.scene).toBe('duskAlleyBad');
  });
  it('특별 장면 줄은 조건 수와 상관없이 늘 먼저다', () => {
    // 비 오고 물린 겨울 퇴근길(조건 셋)이어도 상한가 날 특별 장면(moment + 계절)이 나온다
    const c = cond(18 * 60 + 30, { season: 'winter', weather: 'cloudy', account: 'stuck' });
    expect(pickScene(c)?.scene).toBe('nightWinterBad');
    expect(pickScene(c, undefined, {}, 'upperDay')?.scene).toBe('specialLimitUpWinter');
    // 비 오는 겨울밤 집도 월급날 책상이 먼저다 (src/data/scenes.ts, 월급날은 집의 밤에 나온다)
    const home = cond(21 * 60, { season: 'winter', weather: 'rain', account: 'stuck' });
    expect(pickScene(home, undefined, {}, 'payday')?.scene).toBe('specialPaydayWinter');
    const rules = [
      { scene: 'busy', place: 'home' as const, minutes: [[0, 2000]] as [number, number][], weather: ['clear' as const], account: ['normal' as const] },
      { scene: 'loss', place: 'home' as const, moment: ['bigLoss' as const] },
    ];
    expect(pickScene(cond(21 * 60), rules, {}, 'bigLoss')?.scene).toBe('loss');
    expect(pickScene(cond(21 * 60), rules)?.scene).toBe('busy');
  });
  it('잠든 동안에는 장면이 없다', () => {
    expect(pickScene(cond(23 * 60, { place: 'bedroom' }))).toBeUndefined();
  });
  // 2.1부터 도트 판 없이 원화(src/assets/redesign/scenes)만 있는 장면도 있다(파산한 밤 등). 둘 다 없으면 빈 화면이다
  it('목록의 장면이 모두 docs/pixel에 그려져 있거나 원화가 있다', () => {
    const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
    const files = ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()];
    for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
    const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};
    for (const r of SCENES) expect(drawn[r.scene] ?? pixelDesignAsset(r.scene), r.scene).toBeDefined();
  });
  it('모든 장소에 기본 장면이 있다', () => {
    for (const p of PLACES) {
      const base = SCENES.filter((r) => r.place === p.id && !r.minutes && !r.timeOfDay && !r.season && !r.weather && !r.account && !r.special);
      expect(base.length, p.id).toBeGreaterThan(0);
    }
  });
});
