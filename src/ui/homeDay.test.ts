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
// 겨울 방(2.1 그림 H1~H6, src/ui/skyArt.ts)은 파일이 빠지면 지금 그림이다
const SCENE_DIR = path.join(__dirname, '..', 'assets', 'redesign', 'scenes');
const orNow = (asset: string, now: string) => (fs.existsSync(path.join(SCENE_DIR, `${asset}.png`)) ? asset : now);

describe('집에 있는 낮', () => {
  it('07:30부터 낮 방, 맑은 날은 노을 전까지(봄·가을 17:50, 여름 18:40, 겨울 16:50) 낮 방이고 그 앞은 아침 방, 노을이 끝나면 밤 방이다', () => {
    const duskFrom = { spring: h(17, 50), summer: h(18, 40), autumn: h(17, 50), winter: h(16, 50) } as const;
    const duskTo = { spring: h(18, 40), summer: h(19, 40), autumn: h(18, 40), winter: h(17, 40) } as const;
    for (const season of [...WARM, 'winter'] as SeasonId[]) {
      const winter = season === 'winter';
      const day = winter ? 'homeDayWinter' : 'homeDay';
      const wake = winter ? orNow('wakeMorningWinter', 'wakeMorning') : 'wakeMorning';
      const dusk = winter ? orNow('homeDuskWinter', 'homeDusk') : 'homeDusk';
      const night = winter ? orNow('homeNightWinter', 'homeNight') : 'homeNight';
      expect(homeAsset(h(7, 10), season, 'clear').asset).toBe(wake);
      for (const minute of [h(7, 30), h(10), h(14), duskFrom[season] - 1]) expect(homeAsset(minute, season, 'clear').asset, `${season} ${minute}`).toBe(day);
      for (const minute of [duskFrom[season], duskTo[season] - 1]) expect(homeAsset(minute, season, 'clear').asset, `${season} 노을 ${minute}`).toBe(dusk);
      expect(homeAsset(duskTo[season], season, 'clear').asset, `${season} 밤`).toBe(night);
      expect(homeAsset(h(23), season, 'clear').asset).toBe(night);
    }
    expect(homeAsset(h(17, 40), 'winter', 'clear')).toEqual({ scene: 'homeNightWinter', asset: orNow('homeNightWinter', 'homeNight') });
    expect(homeAsset(h(17), 'winter', 'clear')).toEqual({ scene: 'homeDuskWinter', asset: orNow('homeDuskWinter', 'homeDusk') });
  });

  it('흐림·비·눈에는 노을이 없고 흐린 낮 방(겨울과 눈은 D13 겨울 흐린 방)이 노을이 끝날 때까지 이어진 뒤 밤 방이다', () => {
    const duskTo = { spring: h(18, 40), summer: h(19, 40), autumn: h(18, 40), winter: h(17, 40) } as const;
    for (const season of [...WARM, 'winter'] as SeasonId[]) {
      for (const weather of ['cloudy', 'rain', 'snow'] as WeatherId[]) {
        for (const minute of [h(17, 50), h(18, 40) - 1, duskTo[season] - 1]) {
          if (minute >= duskTo[season]) continue;
          const cloudy = season === 'winter' || weather === 'snow' ? 'homeDayCloudyWinter' : 'homeDayCloudy';
          expect(homeAsset(minute, season, weather).asset, `${season} ${weather} ${minute}`).toBe(cloudy);
        }
        const night = season === 'winter' ? orNow('homeNightWinter', 'homeNight') : 'homeNight';
        expect(homeAsset(duskTo[season], season, weather).asset, `${season} ${weather} 밤`).toBe(weather === 'snow' ? orNow('homeNightWinter', 'homeNight') : night);
      }
    }
  });

  it('맑으면 해 드는 방(겨울은 잎 없는 겨울 창), 흐림·비·눈은 흐린 방(겨울과 눈은 D13·D14)이고 비·눈은 이름으로 창 안에 날씨를 그린다. 투룸은 투룸 낮 방이다', () => {
    for (const season of [...WARM, 'winter'] as SeasonId[]) {
      const winter = season === 'winter';
      const day = winter ? 'homeDayWinter' : 'homeDay';
      const cloudy = winter ? 'homeDayCloudyWinter' : 'homeDayCloudy';
      const rain = winter ? 'homeDayRainWinter' : 'homeDayRain';
      expect(homeAsset(h(14), season, 'clear')).toEqual({ scene: day, asset: day });
      expect(homeAsset(h(14), season, 'cloudy')).toEqual({ scene: cloudy, asset: cloudy });
      expect(homeAsset(h(14), season, 'rain')).toEqual({ scene: rain, asset: cloudy });
      expect(homeAsset(h(14), season, 'snow')).toEqual({ scene: 'homeDaySnow', asset: 'homeDayCloudyWinter' });
      expect(homeAsset(h(14), season, 'clear', true)).toEqual({ scene: `${day}Two`, asset: `${day}Two` });
      expect(homeAsset(h(14), season, 'cloudy', true)).toEqual({ scene: `${cloudy}Two`, asset: `${cloudy}Two` });
      expect(homeAsset(h(14), season, 'rain', true)).toEqual({ scene: `${rain}Two`, asset: `${cloudy}Two` });
      expect(homeAsset(h(14), season, 'snow', true)).toEqual({ scene: 'homeDaySnowTwo', asset: 'homeDayCloudyWinterTwo' });
    }
    expect(homeAsset(h(18), 'spring', 'clear', true)).toEqual({ scene: 'homeDuskTwo', asset: 'homeDuskTwo' });
    expect(homeAsset(h(17), 'winter', 'clear', true)).toEqual({ scene: 'homeDuskWinterTwo', asset: orNow('homeDuskWinterTwo', 'homeDuskTwo') });
    // 밤 방 원화 이름은 낮 방을 잡지 않는다. 눈 오는 밤과 겨울 비 오는 밤은 겨울밤 방(H1·H2)에 창 안 날씨를 덧그린다
    expect(pixelDesignAsset('homeNightSnow')).toBe(orNow('homeNightWinter', 'homeNight'));
    expect(pixelDesignAsset('homeNightRainWinterTwo')).toBe(orNow('homeNightWinterTwo', 'homeNightTwo'));
    expect(pixelDesignAsset('homeNightRainSummerTwo')).toBe('homeNightTwo');
  });

  it('출근하는 사람도 집에 오는 19:00에 여름 노을이 남아 있으면 노을 방이다', () => {
    expect(homeAsset(h(19), 'summer', 'clear').asset).toBe('homeDusk');
    expect(homeAsset(h(19), 'summer', 'rain').asset).toBe('homeDayCloudy');
    expect(homeAsset(h(19), 'spring', 'clear').asset).toBe('homeNight');
  });

  it('밤 그림인 집 특별 장면은 하늘이 밤일 때만 나오고, 출근하는 사람의 평일 낮 장소는 그대로다', () => {
    expect(homeAsset(h(14), 'spring', 'clear', false, 'bigLoss').scene).toBe('homeDay');
    expect(homeAsset(h(21), 'spring', 'clear', false, 'bigLoss').scene).toBe('specialBigLoss');
    expect(homeAsset(h(14), 'winter', 'snow', false, 'marginCall')).toEqual({ scene: 'homeDaySnow', asset: 'homeDayCloudyWinter' });
    expect(homeAsset(h(21), 'winter', 'snow', false, 'marginCall').scene).toBe('specialMarginCallSnow');
    for (const minute of [h(7, 40), h(10), h(14), h(18, 10)]) {
      const rule = pickScene(cond(minute, 'spring', 'clear', false));
      expect(rule?.place, `${minute}`).not.toBe('home');
    }
    expect(SCENES.filter((r) => r.scene.startsWith('homeDay')).every((r) => r.place === 'home' && !r.moment)).toBe(true);
  });
});
