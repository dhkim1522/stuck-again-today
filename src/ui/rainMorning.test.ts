import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { placeAt, type TodayConditions } from '../engine/conditions.ts';
import { pickScene } from '../engine/scenes.ts';
import { hasOwnVariantArt, pixelDesignAsset } from './sceneRedesign.ts';

// 비 오는 아침 방 (2.1 그림 D3·D4). 게임(App.tsx variantScene)처럼 투룸이면 도트 판이나 따로 그린 원화가 있을 때 이름 뒤에 Two를 붙인다
const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}
const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};

function cond(minute: number, season: SeasonId, weather: WeatherId, special: string[] = []): TodayConditions {
  const p = placeAt(minute);
  return {
    date: '2026-11-16', day: 1, minute, weekday: 1, place: p.id, placeName: p.name, timeOfDay: 'morning', session: 'closed',
    season, weather, special, events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal',
  };
}

function homeAsset(minute: number, season: SeasonId, weather: WeatherId, two: boolean, special: string[] = []) {
  const rule = pickScene({ ...cond(minute, season, weather, special), place: 'home', placeName: '집' }, undefined, two ? { home: 'tworoom' } : {});
  const base = rule!.scene;
  const scene = two && (drawn[`${base}Two`] || hasOwnVariantArt(base, 'Two')) ? `${base}Two` : base;
  return { scene, asset: pixelDesignAsset(scene) };
}

const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const WAKE = 7 * 60 + 10;

describe('비 오는 아침 방', () => {
  it('비 오는 날 07:00~07:30은 비 오는 방 원화다 (은행 기간 가을도 같다. 겨울은 잎 진 창밖의 K1·K2)', () => {
    for (const season of SEASONS) {
      for (const two of [false, true]) {
        const winter = season === 'winter' ? 'Winter' : '';
        expect(homeAsset(WAKE, season, 'rain', two).asset, `${season} ${two}`).toBe(winter ? `wakeMorningRainWinter${two ? 'Two' : ''}` : two ? 'wakeMorningTwoRain' : 'wakeMorningRain');
      }
    }
    expect(homeAsset(WAKE, 'autumn', 'rain', false, ['ginkgo'])).toEqual({ scene: 'wakeMorningRainAutumn', asset: 'wakeMorningRain' });
    expect(homeAsset(WAKE, 'autumn', 'rain', true, ['ginkgo']).asset).toBe('wakeMorningTwoRain');
    // 은행 기간이 지난 11월 가을비(지적받은 35세 11-15 카드)와 겨울비에도 맑은 방이 나오지 않는다
    // 은행잎 철이 지난 가을비는 가을비 줄(wakeMorningRainAutumn)이 이기고, 같은 비 오는 방 원화로 이어진다
    expect(homeAsset(WAKE, 'autumn', 'rain', false)).toEqual({ scene: 'wakeMorningRainAutumn', asset: 'wakeMorningRain' });
    expect(homeAsset(WAKE, 'winter', 'rain', false).scene).toBe('wakeMorningRainWinter');
  });

  it('맑음·흐림·눈 아침과 다른 시간대는 그대로다 (겨울은 해 뜨기 전 새벽 방 H5·H6, 파일이 빠지면 지금 방)', () => {
    const dawn = (asset: string, now: string) => (fs.existsSync(path.join(__dirname, '..', 'assets', 'redesign', 'scenes', `${asset}.png`)) ? asset : now);
    for (const season of SEASONS) {
      const winter = season === 'winter';
      for (const weather of ['clear', 'cloudy'] as const) {
        expect(homeAsset(WAKE, season, weather, false).asset, `${season} ${weather}`).toBe(winter ? dawn('wakeMorningWinter', 'wakeMorning') : 'wakeMorning');
        expect(homeAsset(WAKE, season, weather, true).asset, `${season} ${weather} two`).toBe(winter ? dawn('wakeMorningWinterTwo', 'wakeMorningTwo') : 'wakeMorningTwo');
      }
    }
    expect(homeAsset(WAKE, 'winter', 'snow', false)).toEqual({ scene: 'wakeMorningSnowWinter', asset: dawn('wakeMorningWinter', 'wakeMorning') });
    expect(homeAsset(WAKE, 'winter', 'snow', true)).toEqual({ scene: 'wakeMorningSnowWinterTwo', asset: dawn('wakeMorningWinterTwo', 'wakeMorningTwo') });
    expect(homeAsset(WAKE, 'spring', 'snow', false)).toEqual({ scene: 'wakeMorningSnow', asset: 'wakeMorning' });
    expect(homeAsset(7 * 60 + 30, 'summer', 'rain', false).asset).toBe('homeDayCloudy');
    expect(homeAsset(21 * 60, 'summer', 'rain', false).asset).toBe('homeNight');
    expect(homeAsset(21 * 60, 'autumn', 'rain', true).asset).toBe('homeNightTwo');
  });

  it('잠들기 연출의 아침 컷 이름도 비 오는 방으로 이어진다', () => {
    expect(pixelDesignAsset('wakeMorningRain')).toBe('wakeMorningRain');
    expect(hasOwnVariantArt('wakeMorningRain', 'Two')).toBe(true);
    expect(pixelDesignAsset('wakeMorningRainTwo')).toBe('wakeMorningTwoRain');
    // 원룸 그림만 있는 장면은 투룸 이름을 붙이지 않는다
    expect(hasOwnVariantArt('specialBankrupt', 'Two')).toBe(false);
    expect(hasOwnVariantArt('specialJackpot', 'Two')).toBe(false);
  });
});
