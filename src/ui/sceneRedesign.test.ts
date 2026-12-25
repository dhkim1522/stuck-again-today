import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { placeAt, type TodayConditions } from '../engine/conditions.ts';
import { pickScene } from '../engine/scenes.ts';
import { hasVariantArt, pixelDesignAsset } from './sceneRedesign.ts';

// 게임(App.tsx variantScene)처럼 차를 산 사람은 그 이름의 Car 판이 그려져 있을 때만 이름 뒤에 Car를 붙인다
const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}
const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};

function cond(minute: number, season: SeasonId, weather: WeatherId): TodayConditions {
  const p = placeAt(minute);
  return {
    date: '2026-06-16', day: 1, minute, weekday: 2, place: p.id, placeName: p.name, timeOfDay: 'night', session: 'closed',
    season, weather, special: [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'jackpot',
  };
}

/** 상한가 날 그 시각에 화면에 깔리는 원화 */
function upperDayAsset(minute: number, season: SeasonId, weather: WeatherId, car: boolean) {
  const rule = pickScene(cond(minute, season, weather), undefined, car ? { commute: 'car' } : {}, 'upperDay');
  const name = car && rule!.place !== 'home' && (drawn[`${rule!.scene}Car`] || hasVariantArt(rule!.scene, 'Car', rule!.place)) ? `${rule!.scene}Car` : rule!.scene;
  return { scene: name, moment: !!rule?.moment, asset: pixelDesignAsset(name) };
}

const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const COMMUTE = 18 * 60 + 24;
const HOME = 21 * 60;

describe('상한가 날의 원화', () => {
  it('맑거나 흐린 날 걸어서 퇴근하면 큰 달 골목이 나온다 (겨울은 같은 원화에 색만 덧입힌다)', () => {
    for (const season of SEASONS) {
      for (const weather of ['clear', 'cloudy'] as const) {
        const got = upperDayAsset(COMMUTE, season, weather, false);
        expect(got, `${season} ${weather}`).toEqual({
          scene: season === 'winter' ? 'specialLimitUpWinter' : 'specialLimitUp', moment: true, asset: 'specialLimitUp',
        });
      }
    }
  });

  it('비·눈 오는 날에는 맑은 달을 띄우지 않고 그날 날씨의 평소 골목이 나온다', () => {
    // 18:24는 겨울만 노을이 끝난 밤이고, 봄·여름·가을은 비 오는 낮이다 (src/data/scenes.ts DUSK)
    for (const season of SEASONS) {
      const rain = upperDayAsset(COMMUTE, season, 'rain', false);
      expect(rain.moment, season).toBe(false);
      expect(rain.scene, season).toMatch(season === 'winter' ? /^nightRain/ : /^dayAlleyRain/);
      expect(rain.asset, season).toBe(season === 'winter' ? 'nightRainWinter' : 'dayAlleyRain');
      const rainCar = upperDayAsset(COMMUTE, season, 'rain', true);
      expect(rainCar.asset, `${season} car`).toBe(season === 'winter' ? 'carNightRain' : 'carDayRain');
    }
    const snow = upperDayAsset(COMMUTE, 'winter', 'snow', false);
    expect(snow.moment).toBe(false);
    expect(snow.scene).toBe('nightSnow');
    expect(snow.asset).not.toBe('specialLimitUp');
  });

  it('차로 퇴근하면 맑은 날 차 안 그림이고 걷는 골목 원화를 쓰지 않는다', () => {
    for (const season of SEASONS) {
      const got = upperDayAsset(COMMUTE, season, 'clear', true);
      expect(got.scene, season).toMatch(/^specialLimitUp(?:Winter)?Car$/);
      expect(got.asset, season).toBe('nightClearCar');
    }
  });

  it('집에 오면 날씨·계절·차와 상관없이 치킨 그림이 이어진다', () => {
    for (const season of SEASONS) {
      for (const weather of ['clear', 'cloudy', 'rain', 'snow'] as const) {
        for (const car of [false, true]) {
          expect(upperDayAsset(HOME, season, weather, car), `${season} ${weather} ${car}`)
            .toEqual({ scene: 'specialJackpot', moment: true, asset: 'specialJackpot' });
        }
      }
    }
    expect(pixelDesignAsset('specialJackpotTwo')).toBe('specialJackpot');
  });

  it('대박 날(+7%)의 집과 다른 특별한 날의 퇴근길은 그대로다', () => {
    const at = (minute: number, moment: string) => pickScene(cond(minute, 'summer', 'clear'), undefined, {}, moment)?.scene;
    expect(at(HOME, 'bigWin')).toBe('specialJackpot');
    expect(at(HOME, 'bigLoss')).toBe('specialBigLoss');
    expect(at(HOME, 'marginCall')).toBe('specialMarginCall');
    expect(at(COMMUTE, 'payday')).toBe('specialPayday');
    expect(at(COMMUTE, 'bigWin')).toBe('dayAlleySummer');
    expect(at(19 * 60 - 5, 'bigWin')).toBe('duskAlleySummer');
  });
});
