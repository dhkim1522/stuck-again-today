import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { SCENES } from '../data/scenes.ts';
import { placeAt, type TodayConditions } from '../engine/conditions.ts';
import { pickScene } from '../engine/scenes.ts';
import { hasOwnVariantArt, pixelDesignAsset } from './sceneRedesign.ts';

// 집에 있는 낮 (2.1 그림 D5~D8). 무직·은퇴면 게임(App.tsx)이 평일에도 장소를 집으로 둔다. 투룸은 variantScene처럼 이름 뒤에 Two를 붙인다
const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}
const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};

function cond(minute: number, season: SeasonId, weather: WeatherId, home = true): TodayConditions {
  const p = home ? { id: 'home' as const, name: '집' } : placeAt(minute);
  return {
    date: '2064-04-16', day: 1, minute, weekday: 3, place: p.id, placeName: p.name, timeOfDay: 'day', session: 'regular',
    season, weather, special: [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal',
  };
}

function homeAsset(minute: number, season: SeasonId, weather: WeatherId, two = false, moment?: string) {
  const rule = pickScene(cond(minute, season, weather), undefined, two ? { home: 'tworoom' } : {}, moment);
  const base = rule!.scene;
  const scene = two && (drawn[`${base}Two`] || hasOwnVariantArt(base, 'Two')) ? `${base}Two` : base;
  return { scene, asset: pixelDesignAsset(scene) };
}

const h = (hh: number, mm = 0) => hh * 60 + mm;
const WARM: SeasonId[] = ['spring', 'summer', 'autumn'];

describe('집에 있는 낮', () => {
  it('07:30부터 해 질 때까지(겨울 17:30, 그 밖 18:30) 낮 방, 그 앞은 아침 방, 그 뒤는 밤 방이다', () => {
    for (const season of WARM) {
      expect(homeAsset(h(7, 10), season, 'clear').asset).toBe('wakeMorning');
      for (const minute of [h(7, 30), h(10), h(14), h(17, 20), h(18, 29)]) expect(homeAsset(minute, season, 'clear').asset, `${season} ${minute}`).toBe('homeDay');
      expect(homeAsset(h(18, 30), season, 'clear').asset).toBe('homeNight');
      expect(homeAsset(h(19), season, 'clear').asset).toBe('homeNight');
    }
    for (const minute of [h(7, 30), h(10), h(14), h(17, 20)]) expect(homeAsset(minute, 'winter', 'clear').asset, `겨울 ${minute}`).toBe('homeDay');
    expect(homeAsset(h(17, 30), 'winter', 'clear')).toEqual({ scene: 'homeNightWinter', asset: 'homeNight' });
    expect(homeAsset(h(19), 'winter', 'clear')).toEqual({ scene: 'homeNightWinter', asset: 'homeNight' });
  });

  it('맑으면 해 드는 방, 흐림·비·눈은 흐린 방이고 비·눈은 이름으로 창 안에 날씨를 그린다. 투룸은 투룸 낮 방이다', () => {
    for (const season of [...WARM, 'winter'] as SeasonId[]) {
      expect(homeAsset(h(14), season, 'clear')).toEqual({ scene: 'homeDay', asset: 'homeDay' });
      expect(homeAsset(h(14), season, 'cloudy')).toEqual({ scene: 'homeDayCloudy', asset: 'homeDayCloudy' });
      expect(homeAsset(h(14), season, 'rain')).toEqual({ scene: 'homeDayRain', asset: 'homeDayCloudy' });
      expect(homeAsset(h(14), season, 'snow')).toEqual({ scene: 'homeDaySnow', asset: 'homeDayCloudy' });
      expect(homeAsset(h(14), season, 'clear', true)).toEqual({ scene: 'homeDayTwo', asset: 'homeDayTwo' });
      expect(homeAsset(h(14), season, 'cloudy', true)).toEqual({ scene: 'homeDayCloudyTwo', asset: 'homeDayCloudyTwo' });
      expect(homeAsset(h(14), season, 'rain', true)).toEqual({ scene: 'homeDayRainTwo', asset: 'homeDayCloudyTwo' });
      expect(homeAsset(h(14), season, 'snow', true)).toEqual({ scene: 'homeDaySnowTwo', asset: 'homeDayCloudyTwo' });
    }
    // 밤 방 원화 이름은 낮 방을 잡지 않는다
    expect(pixelDesignAsset('homeNightSnow')).toBe('homeNight');
    expect(pixelDesignAsset('homeNightRainSummerTwo')).toBe('homeNightTwo');
  });

  it('특별 장면은 낮에도 먼저고, 출근하는 사람의 평일 낮 장소는 그대로다', () => {
    expect(homeAsset(h(14), 'spring', 'clear', false, 'bigLoss').scene).toBe('specialBigLoss');
    expect(homeAsset(h(14), 'winter', 'snow', false, 'marginCall').scene).toBe('specialMarginCall');
    for (const minute of [h(7, 40), h(10), h(14), h(18, 10)]) {
      const rule = pickScene(cond(minute, 'spring', 'clear', false));
      expect(rule?.place, `${minute}`).not.toBe('home');
    }
    expect(SCENES.filter((r) => r.scene.startsWith('homeDay')).every((r) => r.place === 'home' && !r.moment)).toBe(true);
  });
});
