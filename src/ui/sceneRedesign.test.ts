import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { placeAt, type TodayConditions } from '../engine/conditions.ts';
import { pickScene } from '../engine/scenes.ts';
import { SCENES } from '../data/scenes.ts';
import { hasVariantArt, pixelDesignAsset, SHOWN_SCENES } from './sceneRedesign.ts';
import { resolveSkyAsset, skyArtFor } from './skyArt.ts';

/** 원화 파일이 has에 있는 것뿐일 때 그 장면에 깔리는 원화 (받는 중인 원화가 들어온 뒤를 본다) */
const assetWith = (scene: string, has: (name: string) => boolean) => resolveSkyAsset(skyArtFor(scene)!.asset, has);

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

/**
 * 상한가 날 그 시각에 화면에 깔리는 원화. 게임(App.tsx)처럼 원화가 있는 줄(SHOWN_SCENES)에서 고른다.
 * rules에 SCENES를 주면 받는 중인 원화(art 칸)가 모두 들어온 뒤를 본다
 */
function upperDayAsset(minute: number, season: SeasonId, weather: WeatherId, car: boolean, rules = SHOWN_SCENES) {
  const rule = pickScene(cond(minute, season, weather), rules, car ? { commute: 'car' } : {}, 'upperDay');
  const name = car && rule!.place !== 'home' && (drawn[`${rule!.scene}Car`] || hasVariantArt(rule!.scene, 'Car', rule!.place)) ? `${rule!.scene}Car` : rule!.scene;
  return { scene: name, moment: !!rule?.moment, asset: pixelDesignAsset(name) };
}

const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const COMMUTE = 18 * 60 + 24;
/** 봄·가을 퇴근길의 노을이 끝난 뒤(편의점 18:35~18:50 다음). 여름 퇴근길은 19:00까지 밤이 오지 않는다 (src/data/scenes.ts DUSK) */
const COMMUTE_NIGHT = 18 * 60 + 52;
const HOME = 21 * 60;

describe('상한가 날의 원화', () => {
  it('맑거나 흐린 날 밤에 걸어서 퇴근하면 큰 달 골목이 나온다 (겨울밤 판 A1-6이 오기 전에는 같은 원화에 색만 덧입힌다)', () => {
    for (const season of ['spring', 'autumn', 'winter'] as SeasonId[]) {
      for (const weather of ['clear', 'cloudy'] as const) {
        const got = upperDayAsset(season === 'winter' ? COMMUTE : COMMUTE_NIGHT, season, weather, false);
        expect(got, `${season} ${weather}`).toEqual({
          scene: season === 'winter' ? 'specialLimitUpWinter' : 'specialLimitUp', moment: true, asset: 'specialLimitUp',
        });
      }
    }
    // A1-6이 들어오면 겨울밤은 잎 진 가지의 겨울 판
    expect(assetWith('specialLimitUpWinter', (name) => name === 'specialLimitUpWinter')).toBe('specialLimitUpWinter');
  });

  it('밤이 아닌 하늘(낮·흐린 날의 노을 시각)에는 달을 띄우지 않고 그 하늘의 평소 골목이 나온다', () => {
    for (const rules of [SHOWN_SCENES, SCENES]) {
      // 여름 18:24는 맑은 낮, 봄·가을 흐린 날 18:24는 노을 없는 낮 (src/data/scenes.ts skyAt)
      const summer = upperDayAsset(COMMUTE, 'summer', 'clear', false, rules);
      expect(summer.moment).toBe(false);
      expect(summer.scene).toMatch(/^dayAlley/);
      for (const season of ['spring', 'autumn'] as SeasonId[]) {
        const cloudy = upperDayAsset(COMMUTE, season, 'cloudy', false, rules);
        expect(cloudy.moment, season).toBe(false);
        expect(cloudy.scene, season).toMatch(/^dayAlleyCloudy/);
      }
    }
  });

  it('맑은 날 노을 시각은 노을 판(A1-5)이 들어온 뒤에만 특별 장면이고, 그 전에는 평소 노을 골목이다', () => {
    for (const season of ['spring', 'autumn'] as SeasonId[]) {
      const now = upperDayAsset(COMMUTE, season, 'clear', false);
      expect(now.moment, season).toBe(false);
      expect(now.scene, season).toMatch(/^duskAlley/);
      expect(now.asset, season).toBe('duskAlley');
      const later = upperDayAsset(COMMUTE, season, 'clear', false, SCENES);
      expect(later, season).toMatchObject({ scene: 'specialLimitUpDusk', moment: true });
      // 노을 판이 빠져도 같은 하늘(노을 골목)로 물러난다
      expect(later.asset).toBe(pixelDesignAsset('duskAlley'));
      // 차로 가면 노을 차 안
      expect(upperDayAsset(COMMUTE, season, 'clear', true, SCENES)).toMatchObject({ scene: 'specialLimitUpDuskCar', moment: true, asset: 'carDusk' });
      expect(upperDayAsset(COMMUTE, season, 'clear', true).asset).toBe('carDusk');
    }
    // 여름은 18:40부터 노을
    expect(upperDayAsset(18 * 60 + 52, 'summer', 'clear', false, SCENES).scene).toBe('specialLimitUpDusk');
    expect(upperDayAsset(18 * 60 + 52, 'summer', 'clear', false).moment).toBe(false);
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

  it('밤에 차로 퇴근하면 그 하늘의 밤 차 안(겨울은 겨울밤 차 V5, 그 밖은 맑은 밤 차 V1)이고 걷는 골목 원화를 쓰지 않는다', () => {
    for (const season of ['spring', 'autumn', 'winter'] as SeasonId[]) {
      const got = upperDayAsset(season === 'winter' ? COMMUTE : COMMUTE_NIGHT, season, 'clear', true);
      expect(got.scene, season).toMatch(/^specialLimitUp(?:Winter)?Car$/);
      expect(got.asset, season).toBe(season === 'winter' ? 'carNightWinter' : 'carNight');
      // 같은 시각의 평소 퇴근 차 안과 같은 그림이다
      expect(got.asset, season).toBe(upperDayAsset(season === 'winter' ? COMMUTE : COMMUTE_NIGHT, season, 'cloudy', true).asset);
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
    const at = (minute: number, moment: string) => pickScene(cond(minute, 'summer', 'clear'), SHOWN_SCENES, {}, moment)?.scene;
    expect(at(HOME, 'bigWin')).toBe('specialJackpot');
    expect(at(HOME, 'bigLoss')).toBe('specialBigLoss');
    expect(at(HOME, 'marginCall')).toBe('specialMarginCall');
    expect(at(COMMUTE, 'bigWin')).toBe('dayAlleySummer');
    expect(at(19 * 60 - 5, 'bigWin')).toBe('duskAlleySummer');
  });
});

describe('월급날의 원화 (집 책상, 밤)', () => {
  const pay = (minute: number, season: SeasonId, weather: WeatherId, rules = SHOWN_SCENES) => {
    const c = cond(minute, season, weather);
    return { place: c.place, rule: pickScene(c, rules, {}, 'payday') };
  };

  it('퇴근길은 평소 장면이다', () => {
    for (const season of SEASONS) {
      for (const weather of ['clear', 'cloudy', 'rain', 'snow'] as WeatherId[]) {
        const { place, rule } = pay(COMMUTE, season, weather, SCENES);
        expect(place).toBe('commuteHome');
        expect(rule?.moment, `${season} ${weather}`).toBeUndefined();
      }
    }
  });

  it('07:00 아침 방에는 월급 카드가 떠도 이 그림을 부르지 않는다', () => {
    for (const season of SEASONS) {
      for (const weather of ['clear', 'rain', 'snow'] as WeatherId[]) {
        const { place, rule } = pay(7 * 60, season, weather, SCENES);
        expect(place).toBe('home');
        expect(rule?.moment, `${season} ${weather}`).toBeUndefined();
      }
    }
  });

  it('비 오는 밤은 지금 원화, 비 안 오는 밤은 S1-1이 들어오기 전까지 평소 집 밤이다', () => {
    expect(pay(HOME, 'autumn', 'rain').rule).toMatchObject({ scene: 'specialPayday', moment: ['payday'] });
    expect(pay(HOME, 'winter', 'rain').rule?.scene).toBe('specialPaydayWinter');
    expect(pixelDesignAsset('specialPaydayWinter')).toBe('specialPayday');
    for (const [season, weather] of [['autumn', 'clear'], ['summer', 'cloudy'], ['winter', 'clear'], ['winter', 'snow']] as [SeasonId, WeatherId][]) {
      expect(pay(HOME, season, weather).rule?.moment, `${season} ${weather}`).toBeUndefined();
    }
    // 여름은 19:40까지 노을이라 집에 와도 밤이 된 뒤에 나온다
    expect(pay(19 * 60 + 20, 'summer', 'rain').rule?.moment).toBeUndefined();
    expect(pay(19 * 60 + 50, 'summer', 'rain').rule?.scene).toBe('specialPayday');
  });

  it('S1-1이 들어오면 맑은·흐린 밤은 그 그림, 눈 오는 밤은 같은 그림에 창 안 눈을 덧그린다', () => {
    expect(pay(HOME, 'autumn', 'clear', SCENES).rule?.scene).toBe('specialPaydayClear');
    expect(pay(HOME, 'winter', 'cloudy', SCENES).rule?.scene).toBe('specialPaydayClearWinter');
    expect(pay(HOME, 'winter', 'snow', SCENES).rule?.scene).toBe('specialPaydaySnow');
    const arrived = (name: string) => name === 'specialPaydayClear';
    for (const scene of ['specialPaydayClear', 'specialPaydayClearWinter', 'specialPaydaySnow']) {
      expect(assetWith(scene, arrived), scene).toBe('specialPaydayClear');
      // 그 전에는 비 오는 밤 원화로 물러난다 (이 줄들은 SHOWN_SCENES에 없어 게임에서는 고르지 않는다)
      expect(pixelDesignAsset(scene), scene).toBe('specialPayday');
    }
  });

  it('투룸도 책상만 보이는 같은 그림이다', () => {
    for (const scene of ['specialPayday', 'specialPaydayWinter', 'specialPaydayClear', 'specialPaydaySnow']) {
      expect(drawn[`${scene}Two`], scene).toBeUndefined();
      expect(hasVariantArt(scene, 'Two', 'home'), scene).toBe(false);
    }
  });

  it('상한가·큰 손실과 겹치면 지금 순서(specialMoment ORDER)대로 앞선 때의 그림이다', () => {
    // 같은 날 payday보다 upperDay·bigLoss가 앞선다(src/ui/moments.ts). 앞선 때가 그 시각에 줄이 없으면 평소 장면이다
    expect(pickScene(cond(HOME, 'autumn', 'rain'), SHOWN_SCENES, {}, 'upperDay')?.scene).toBe('specialJackpot');
    expect(pickScene(cond(HOME, 'autumn', 'rain'), SHOWN_SCENES, {}, 'bigLoss')?.scene).toBe('specialBigLoss');
  });
});
