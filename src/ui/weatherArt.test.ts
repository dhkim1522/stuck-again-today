import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { PlaceId, SeasonId, WeatherId } from '../data/conditions.ts';
import { DUSK, SCENES, STORE_MINUTES } from '../data/scenes.ts';
import type { TodayConditions } from '../engine/conditions.ts';
import { pickScene, pickStreetScene, skyAt, storeCounterScene } from '../engine/scenes.ts';
import { hasVariantArt, pixelDesignAsset, sceneTint, SHOWN_SCENES, weatherArea } from './sceneRedesign.ts';
import { SKY_ART } from './skyArt.ts';

// 창밖의 시각·날씨·계절이 바로 앞뒤 장면과 이어지는가: 편의점(T1~T6), 출근길 전철(P1~P6)과 차 안, 밤의 집 특별 장면(M1~M3, J1, B1), 다시 산 아침(R1·R2), 겨울 비 아침 방(K1·K2).
// 게임(App.tsx variantScene)처럼 투룸은 이름 뒤 Two, 차는 Car를 도트 판이나 원화가 있을 때만 붙인다
const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}
const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};

function cond(minute: number, season: SeasonId, weather: WeatherId, place: PlaceId, account: TodayConditions['account'] = 'normal', special: string[] = []): TodayConditions {
  return {
    date: '2064-04-16', day: 1, minute, weekday: 3, place, placeName: '', timeOfDay: 'day', session: 'regular',
    season, weather, special, events: { today: [], ongoing: [] }, fearGreed: 50, account,
  };
}
const h = (hh: number, mm = 0) => hh * 60 + mm;
const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
/** 눈은 겨울에만 온다 */
const weathersOf = (season: SeasonId): WeatherId[] => (season === 'winter' ? ['clear', 'cloudy', 'rain', 'snow'] : ['clear', 'cloudy', 'rain']);

function shown(minute: number, season: SeasonId, weather: WeatherId, place: PlaceId, opts: { car?: boolean; two?: boolean; account?: TodayConditions['account']; special?: string[]; moment?: string } = {}) {
  const variants = { ...(opts.car ? { commute: 'car' as const } : {}), ...(opts.two ? { home: 'tworoom' as const } : {}) };
  const rule = pickScene(cond(minute, season, weather, place, opts.account, opts.special), SHOWN_SCENES, variants, opts.moment)!;
  const tail = place === 'home' ? (opts.two ? 'Two' : '') : opts.car ? 'Car' : '';
  const scene = tail && (drawn[`${rule.scene}${tail}`] || hasVariantArt(rule.scene, tail, place)) ? `${rule.scene}${tail}` : rule.scene;
  return { scene, moment: !!rule.moment, label: rule.label, asset: pixelDesignAsset(scene) };
}

describe('퇴근길 편의점 (18:35~18:50)', () => {
  // [계절, 날씨, 18:35, 18:45]. 맑은 날은 노을(T2-2), 노을이 끝나면 밤(T1-1). 흐린 날은 노을 없이 낮(T3-1)에서 밤으로. 비 오는 밤만 원본 storeCounter
  const TABLE: [SeasonId, WeatherId, string, string][] = [
    ['spring', 'clear', 'storeCounterDusk', 'storeCounterNight'],
    ['spring', 'cloudy', 'storeCounterDay', 'storeCounterNight'],
    ['spring', 'rain', 'storeCounterDayRain', 'storeCounter'],
    ['autumn', 'clear', 'storeCounterDusk', 'storeCounterNight'],
    ['autumn', 'cloudy', 'storeCounterDay', 'storeCounterNight'],
    ['autumn', 'rain', 'storeCounterDayRain', 'storeCounter'],
    // 여름 노을은 18:40부터지만 맑은 날 18:35~18:40도 노을 판으로 본다. 흐리거나 비 오는 여름은 19:40까지 낮
    ['summer', 'clear', 'storeCounterDusk', 'storeCounterDusk'],
    ['summer', 'cloudy', 'storeCounterDay', 'storeCounterDay'],
    ['summer', 'rain', 'storeCounterDayRain', 'storeCounterDayRain'],
    ['winter', 'clear', 'storeCounterNightWinter', 'storeCounterNightWinter'],
    ['winter', 'cloudy', 'storeCounterNightWinter', 'storeCounterNightWinter'],
    ['winter', 'snow', 'storeCounterNightWinter', 'storeCounterNightWinter'],
    ['winter', 'rain', 'storeCounterRainWinter', 'storeCounterRainWinter'],
  ];

  it('계절·날씨·시각마다 기대한 계산대 그림이고, 물린 날(Bad)과 차를 산 사람도 같은 그림이다', () => {
    expect(STORE_MINUTES).toEqual([h(18, 35), h(18, 50)]);
    for (const [season, weather, early, late] of TABLE) {
      for (const [minute, asset] of [[h(18, 35), early], [h(18, 39), early], [h(18, 45), late], [h(18, 49), late]] as const) {
        for (const account of ['normal', 'stuck'] as const) {
          for (const car of [false, true]) {
            const got = shown(minute, season, weather, 'commuteHome', { account, car });
            const at = `${season} ${weather} ${minute} ${account} ${car}`;
            expect(got.label, at).toBe('편의점');
            expect(got.asset, at).toBe(asset);
            expect(got.scene.endsWith('Bad'), at).toBe(account === 'stuck');
          }
        }
      }
    }
  });

  it('창밖 하늘은 같은 시각의 골목(앞뒤 장면)과 같다. 맑은 여름 18:35~18:40만 노을로 당겨 본다', () => {
    const skyOfStore = (asset: string) => (/Dusk/.test(asset) ? 'dusk' : /Day/.test(asset) ? 'day' : 'night');
    for (const season of SEASONS) {
      for (const weather of weathersOf(season)) {
        for (const minute of [h(18, 35), h(18, 39), h(18, 40), h(18, 49)]) {
          const asset = shown(minute, season, weather, 'commuteHome').asset!;
          const sky = skyAt(season, weather, minute);
          const want = season === 'summer' && weather === 'clear' && sky === 'day' ? 'dusk' : sky;
          expect(skyOfStore(asset), `${season} ${weather} ${minute}`).toBe(want);
          // 편의점을 빼고 고른 같은 시각의 골목도 그 하늘이다
          const street = pickStreetScene(cond(minute, season, weather, 'commuteHome'))!.scene;
          const streetSky = /^dusk/.test(street) ? 'dusk' : /^(?:day|morning)/.test(street) ? 'day' : 'night';
          expect(streetSky, `${season} ${weather} ${minute} ${street}`).toBe(sky);
        }
      }
    }
    // 노을 경계 바로 앞뒤: 봄·가을 맑은 날 18:40에 노을이 끝난다
    expect(DUSK.spring[1]).toBe(h(18, 40));
    expect(shown(h(18, 39), 'spring', 'clear', 'commuteHome').asset).toBe('storeCounterDusk');
    expect(shown(h(18, 40), 'spring', 'clear', 'commuteHome').asset).toBe('storeCounterNight');
  });

  it('67세 가게 알바(src/ui/ShiftScene.tsx)도 같은 표로 고르고, 퇴근길 편의점 줄과 같은 이름이다', () => {
    for (const season of SEASONS) {
      for (const weather of weathersOf(season)) {
        for (let minute = STORE_MINUTES[0]; minute < STORE_MINUTES[1]; minute++) {
          for (const stuck of [false, true]) {
            const rule = pickScene(cond(minute, season, weather, 'commuteHome', stuck ? 'stuck' : 'normal'), SHOWN_SCENES)!;
            expect(storeCounterScene(season, weather, minute, stuck), `${season} ${weather} ${minute}`).toBe(rule.scene);
          }
        }
        // 알바는 퇴근길 시간 밖에도 열린다. 그 시각의 하늘 판이다
        expect(pixelDesignAsset(storeCounterScene(season, weather, h(14)))).toMatch(season === 'winter' ? /^storeCounter(?:NightWinter|RainWinter)$/ : /^storeCounterDay/);
        expect(pixelDesignAsset(storeCounterScene(season, weather, h(22)))).toMatch(/^storeCounter(?:Night|NightWinter|RainWinter)?$/);
      }
    }
  });
});

describe('출근길 전철과 차 안 (07:30~07:45)', () => {
  const walk = (season: SeasonId, weather: WeatherId, special: string[] = []) => shown(h(7, 35), season, weather, 'commute', { special });
  const car = (season: SeasonId, weather: WeatherId, special: string[] = []) => shown(h(7, 35), season, weather, 'commute', { car: true, special });

  it('걸어서 가면 계절·날씨의 전철 창밖이다 (원본 새벽노을은 봄·가을 맑은 아침만)', () => {
    const want = (season: SeasonId, weather: WeatherId) => {
      if (season === 'winter') return weather === 'rain' ? 'morningSubwayRainWinter' : weather === 'clear' ? 'morningSubwayClearWinter' : 'morningSubwayCloudyWinter';
      if (weather === 'rain') return 'morningSubwayRain';
      if (weather === 'cloudy') return 'morningSubwayCloudy';
      return season === 'summer' ? 'morningSubwayClearSummer' : 'morningSubway';
    };
    for (const season of SEASONS) {
      for (const weather of weathersOf(season)) {
        expect(walk(season, weather).asset, `${season} ${weather}`).toBe(want(season, weather));
      }
    }
    // 은행잎 철의 가을도 같은 그림이다(잎은 덧그린다)
    for (const weather of ['clear', 'cloudy', 'rain'] as const) {
      expect(walk('autumn', weather, ['ginkgo']).asset, weather).toBe(want('autumn', weather));
    }
  });

  it('차를 샀으면 그 날씨의 낮 차 안이다 (겨울 07:30은 해가 떠 있다. 원본 강변 다리는 봄·가을 맑은 아침만)', () => {
    const want = (season: SeasonId, weather: WeatherId) => {
      if (season === 'winter') return weather === 'rain' ? 'carDayRainWinter' : weather === 'clear' ? 'carDayWinter' : 'carDayCloudyWinter';
      if (weather === 'rain') return 'carDayRain';
      if (weather === 'cloudy') return 'carDayCloudy';
      return season === 'summer' ? 'carDay' : 'morningSubwayCar';
    };
    for (const season of SEASONS) {
      for (const weather of weathersOf(season)) {
        expect(car(season, weather).asset, `${season} ${weather}`).toBe(want(season, weather));
        expect(skyAt(season, weather, h(7, 35)), season).toBe('day');
      }
    }
    for (const weather of ['clear', 'cloudy', 'rain'] as const) {
      expect(car('autumn', weather, ['ginkgo']).asset, weather).toBe(want('autumn', weather));
    }
    // 07:45~08:00 손잡이 장면(subwayGrip)의 차 안도 같은 날씨 판이다
    for (const season of SEASONS) {
      for (const weather of weathersOf(season)) {
        expect(shown(h(7, 50), season, weather, 'commute', { car: true }).asset, `grip ${season} ${weather}`).toBe(want(season, weather));
      }
    }
  });
});

describe('밤 그림인 집 특별 장면은 하늘이 밤일 때만', () => {
  const MOMENTS: [moment: string, (season: SeasonId, weather: WeatherId) => string][] = [
    ['bigLoss', () => 'specialBigLoss'],
    ['bigWin', (s, w) => (s === 'winter' || w === 'snow' ? 'specialJackpotWinter' : 'specialJackpot')],
    ['upperDay', (s, w) => (s === 'winter' || w === 'snow' ? 'specialJackpotWinter' : 'specialJackpot')],
    ['marginCall', (s, w) => (s === 'winter' ? (w === 'rain' ? 'specialMarginCallRainWinter' : 'specialMarginCallWinter') : w === 'rain' ? 'specialMarginCall' : 'specialMarginCallClear')],
    ['bankrupt', (s) => (s === 'winter' ? 'specialBankruptWinter' : 'specialBankrupt')],
  ];

  it('밤에는 계절·날씨의 특별 장면 그림, 해가 남은 시각에는 그 시각의 평소 방이다', () => {
    for (const [moment, want] of MOMENTS) {
      for (const season of SEASONS) {
        for (const weather of weathersOf(season)) {
          const at = `${moment} ${season} ${weather}`;
          const night = shown(h(21), season, weather, 'home', { moment });
          expect(night, at).toMatchObject({ moment: true, asset: want(season, weather) });
          // 낮 14:00과 노을: 평소 방. 규칙이 맞지 않으면 moment 줄이 아니라 본 것으로 세지 않는다(App.tsx markMoment)
          const day = shown(h(14), season, weather, 'home', { moment });
          expect(day.moment, `${at} 14:00`).toBe(false);
          expect(day.scene, `${at} 14:00`).toMatch(/^homeDay/);
          const [, duskEnd] = DUSK[season];
          if (weather === 'clear') {
            const dusk = shown(duskEnd - 5, season, weather, 'home', { moment });
            expect(dusk.moment, `${at} 노을`).toBe(false);
            expect(dusk.scene, `${at} 노을`).toMatch(/^homeDusk/);
          }
          expect(shown(duskEnd, season, weather, 'home', { moment }).moment, `${at} 노을 끝`).toBe(true);
        }
      }
    }
    // 여름 집에 오는 19:00은 아직 노을이라 평소 방이고, 노을이 끝난 19:45에 치킨 그림이 나온다
    expect(shown(h(19), 'summer', 'clear', 'home', { moment: 'bigWin' })).toMatchObject({ moment: false, asset: 'homeDusk' });
    expect(shown(h(19, 45), 'summer', 'clear', 'home', { moment: 'bigWin' })).toMatchObject({ moment: true, asset: 'specialJackpot' });
  });

  it('겨울 특별 장면 판은 원화가 겨울이라 푸른 빛을 덧입히지 않고, 눈·비는 창 안에만 덧그린다', () => {
    for (const [scene, asset, area] of [
      ['specialJackpotSnow', 'specialJackpotWinter', 'window'], ['specialJackpotRainWinter', 'specialJackpotWinter', 'window'], ['specialJackpotWinter', 'specialJackpotWinter', undefined],
      ['specialMarginCallSnow', 'specialMarginCallWinter', 'window'], ['specialMarginCallWinter', 'specialMarginCallWinter', undefined],
      ['specialMarginCallRainWinter', 'specialMarginCallRainWinter', undefined], ['specialMarginCall', 'specialMarginCall', undefined],
      ['specialBankruptSnow', 'specialBankruptWinter', 'window'], ['specialBankruptRainWinter', 'specialBankruptWinter', 'window'], ['specialBankruptRain', 'specialBankrupt', 'window'],
    ] as const) {
      expect(pixelDesignAsset(scene), scene).toBe(asset);
      expect(sceneTint(scene, asset), scene).toBeUndefined();
      const got = weatherArea(scene, asset);
      expect(got === undefined ? undefined : got === 'screen' ? 'screen' : 'window', scene).toBe(area);
    }
  });

  it('다시 산 아침: 봄·여름·가을 맑음은 원본, 흐림은 R2-1, 겨울은 해 뜨기 전 R1-1이다', () => {
    for (const season of SEASONS) {
      for (const weather of ['clear', 'cloudy'] as const) {
        const want = season === 'winter' ? 'specialRebuyWinter' : weather === 'cloudy' ? 'specialRebuyCloudy' : 'specialRebuy';
        expect(shown(h(7, 10), season, weather, 'home', { moment: 'rebuy' }), `${season} ${weather}`).toMatchObject({ moment: true, asset: want });
      }
    }
  });

  it('결산 카드 사진(src/ui/shareCard.ts)이 찾는 도트 장면 이름이 등록돼 있다 (월급날과 같다)', () => {
    for (const scene of ['specialJackpotWinter', 'specialJackpotSnow', 'specialJackpotRainWinter',
      'specialMarginCallClear', 'specialMarginCallWinter', 'specialMarginCallSnow', 'specialMarginCallRainWinter']) {
      expect(drawn[scene], scene).toBeTruthy();
      const rule = SCENES.find((r) => r.scene === scene)!;
      expect(rule.card, scene).toBeTruthy();
      expect(rule.cardCap, scene).toBe(scene.startsWith('specialJackpot') ? '치킨 시킨 밤' : '컵라면 저녁');
    }
  });
});

describe('겨울 비 오는 아침 방 (K1·K2)', () => {
  it('겨울 비 07:00~07:30은 잎 진 창밖의 비 오는 방이고 빗줄기는 창 안에 덧그린다. 다른 계절의 비 아침은 그대로다', () => {
    expect(shown(h(7, 10), 'winter', 'rain', 'home')).toMatchObject({ scene: 'wakeMorningRainWinter', asset: 'wakeMorningRainWinter' });
    expect(shown(h(7, 10), 'winter', 'rain', 'home', { two: true })).toMatchObject({ scene: 'wakeMorningRainWinterTwo', asset: 'wakeMorningRainWinterTwo' });
    for (const two of [false, true]) {
      const scene = two ? 'wakeMorningRainWinterTwo' : 'wakeMorningRainWinter';
      expect(sceneTint(scene, scene), scene).toBeUndefined();
      expect(Array.isArray(weatherArea(scene, scene)), scene).toBe(true);
    }
    for (const season of ['spring', 'summer', 'autumn'] as const) {
      expect(shown(h(7, 10), season, 'rain', 'home').asset, season).toBe('wakeMorningRain');
    }
  });
});

describe('덧그리는 판의 창', () => {
  it('눈·비를 창 안에 덧그리는 새 원화는 모두 창 영역이 있고, 빗줄기가 그려진 판에는 비를 덧그리지 않는다', () => {
    const fresh = ['T', 'P', 'M', 'J', 'B', 'K'].flatMap((key) => SKY_ART.filter((row) => row.original.startsWith(key)).map((row) => row.asset));
    expect(fresh.length).toBe(19);
    for (const asset of fresh) {
      const snow = weatherArea(`${asset}Snow`, asset);
      expect(Array.isArray(snow), asset).toBe(true);
    }
    for (const asset of ['storeCounter', 'storeCounterDayRain', 'storeCounterRainWinter', 'morningSubwayRain', 'morningSubwayRainWinter', 'specialMarginCallRainWinter']) {
      expect(weatherArea(`${asset}Rain`, asset), asset).toBeUndefined();
    }
    // 겨울 판 원화에는 푸른 빛을 덧입히지 않는다
    for (const row of SKY_ART.filter((r) => /^[TPMJBRK]\d/.test(r.original) && r.winter)) {
      expect(sceneTint(`${row.asset}Winter`, row.asset), row.asset).toBeUndefined();
    }
  });
});
