import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../data/conditions.ts';
import { SCENES } from '../data/scenes.ts';
import { placeAt, type TodayConditions } from './conditions.ts';
import { pickScene } from './scenes.ts';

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
    expect(pickScene(cond(17 * 60))?.scene).toBe('duskOffice');
    expect(pickScene(cond(14 * 60 + 15))?.scene).toBe('officeStall');
    expect(pickScene(cond(18 * 60 + 30))?.scene).toBe('nightClear');
    expect(pickScene(cond(18 * 60 + 30, { weather: 'rain' }))?.scene).toBe('nightRain');
    expect(pickScene(cond(21 * 60))?.scene).toBe('homeNight');
    expect(pickScene(cond(25 * 60))?.scene).toBe('homeNight');
  });
  it('조건이 더 구체적으로 맞는 장면이 먼저다', () => {
    expect(pickScene(cond(18 * 60 + 30, { account: 'stuck' }))?.scene).toBe('nightClearBad');
    expect(pickScene(cond(18 * 60 + 30, { account: 'jackpot' }))?.scene).toBe('nightClear');
    expect(pickScene(cond(18 * 60 + 30, { weather: 'rain', account: 'stuck' }))?.scene).toBe('nightRainBad');
  });
  it('잠든 동안에는 장면이 없다', () => {
    expect(pickScene(cond(23 * 60, { place: 'bedroom' }))).toBeUndefined();
  });
  it('목록의 장면이 모두 docs/pixel에 그려져 있다', () => {
    const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
    const files = ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()];
    for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
    const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};
    for (const r of SCENES) expect(drawn[r.scene], r.scene).toBeDefined();
  });
  it('모든 장소에 기본 장면이 있다', () => {
    for (const p of PLACES) {
      const base = SCENES.filter((r) => r.place === p.id && !r.minutes && !r.timeOfDay && !r.season && !r.weather && !r.account && !r.special);
      expect(base.length, p.id).toBeGreaterThan(0);
    }
  });
});
