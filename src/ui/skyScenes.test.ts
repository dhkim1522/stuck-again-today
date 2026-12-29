import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { PlaceId, SeasonId, WeatherId } from '../data/conditions.ts';
import { DUSK, SUNRISE, type SkyId } from '../data/scenes.ts';
import type { TodayConditions } from '../engine/conditions.ts';
import { pickScene, pickStreetScene, skyAt } from '../engine/scenes.ts';
import { hasVariantArt, pixelDesignAsset, sceneTint, weatherArea } from './sceneRedesign.ts';
import { SKY_ART, arrivedSkyArt, missingSkyArt, resolveSkyAsset, skyArtFor } from './skyArt.ts';

// 집·골목·차 안이 같은 날짜·날씨·시각에 같은 하늘(낮·노을·밤)인가 (2.1 그림 L3~L11, V1~V6, D13·D14).
// 게임(App.tsx variantScene)처럼 투룸은 이름 뒤 Two, 차는 Car를 도트 판이나 원화가 있을 때만 붙인다
const dir = path.join(__dirname, '..', '..', 'docs', 'pixel');
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}
const drawn = (globalThis as { PXScenes?: Record<string, unknown> }).PXScenes ?? {};
const SCENE_DIR = path.join(__dirname, '..', 'assets', 'redesign', 'scenes');

function cond(minute: number, season: SeasonId, weather: WeatherId, place: PlaceId, account: TodayConditions['account'] = 'normal', special: string[] = []): TodayConditions {
  return {
    date: '2064-04-16', day: 1, minute, weekday: 3, place, placeName: '', timeOfDay: 'day', session: 'regular',
    season, weather, special, events: { today: [], ongoing: [] }, fearGreed: 50, account,
  };
}
const variant = (scene: string, tail: string, at: string) => (drawn[`${scene}${tail}`] || hasVariantArt(scene, tail, at) ? `${scene}${tail}` : scene);

/** 원화가 그린 하늘. 낮·노을·밤 판이 아닌 그림(아침 이불 속 등)은 undefined */
function skyOfAsset(asset: string | undefined): SkyId | undefined {
  if (!asset) return undefined;
  if (/^(?:night|homeNight|carNight)/.test(asset)) return 'night';
  if (/^(?:duskAlley|homeDusk|carDusk)/.test(asset)) return 'dusk';
  if (/^(?:dayAlley|morningAlley|homeDay|carDay)/.test(asset)) return 'day';
  return undefined;
}

const h = (hh: number, mm = 0) => hh * 60 + mm;
const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const WEATHERS: WeatherId[] = ['clear', 'cloudy', 'rain', 'snow'];
const MINUTES = Array.from({ length: (h(26) - h(5)) / 10 + 1 }, (_, i) => h(5) + i * 10);
// 편의점(18:35~18:50 퇴근길)은 하늘이 보이지 않는 가게 안이라 걷는 퇴근길에서 뺀다. 거리 카드는 편의점 시각에도 골목이다
const STORE = (minute: number) => minute >= h(18, 35) && minute < h(18, 50);

describe('집·골목·차 안의 하늘', () => {
  it('skyAt: 해 뜨기 전과 노을 끝 뒤는 밤, 맑은 노을은 노을, 흐림·비·눈은 노을이 끝날 때까지 낮이다', () => {
    for (const season of SEASONS) {
      const [from, to] = DUSK[season];
      expect(skyAt(season, 'clear', SUNRISE[season] - 1)).toBe('night');
      expect(skyAt(season, 'clear', SUNRISE[season])).toBe('day');
      expect(skyAt(season, 'clear', from - 1)).toBe('day');
      expect(skyAt(season, 'clear', from)).toBe('dusk');
      expect(skyAt(season, 'clear', to - 1)).toBe('dusk');
      expect(skyAt(season, 'clear', to)).toBe('night');
      for (const weather of ['cloudy', 'rain', 'snow'] as WeatherId[]) {
        expect(skyAt(season, weather, from)).toBe('day');
        expect(skyAt(season, weather, to - 1)).toBe('day');
        expect(skyAt(season, weather, to)).toBe('night');
      }
      expect(skyAt(season, 'clear', h(25))).toBe('night');
    }
    expect(SUNRISE.winter).toBe(h(7, 30));
  });

  it('네 계절 × 네 날씨 × 05:00~26:00에서 퇴근길(걷기·차)·거리 카드·집(원룸·투룸)이 같은 하늘이다', () => {
    const wrong: string[] = [];
    for (const season of SEASONS) for (const weather of WEATHERS) for (const minute of MINUTES) {
      const sky = skyAt(season, weather, minute);
      const at = `${season} ${weather} ${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
      const check = (what: string, scene: string | undefined) => {
        const asset = scene && pixelDesignAsset(scene);
        if (skyOfAsset(asset) !== sky) wrong.push(`${at} ${what}: ${scene} → ${asset} (하늘 ${sky})`);
      };
      for (const account of ['normal', 'stuck'] as const) {
        const street = pickStreetScene(cond(minute, season, weather, 'home', account))?.scene;
        check(`거리 카드 ${account}`, street);
        if (!STORE(minute)) {
          const walk = pickScene(cond(minute, season, weather, 'commuteHome', account))?.scene;
          check(`걷는 퇴근길 ${account}`, walk);
          check(`차 퇴근길 ${account}`, walk && variant(walk, 'Car', 'commuteHome'));
        }
      }
      // 집은 07:30 아침 방(이불 속) 뒤부터 낮 방이다. 그 앞은 잠든 시간표 장면이다
      if (minute >= h(7, 30)) {
        const home = pickScene(cond(minute, season, weather, 'home'))?.scene;
        check('원룸', home);
        check('투룸', home && variant(home, 'Two', 'home'));
      }
    }
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  it('특별일(은행잎·연말)에도 거리와 퇴근길은 그날 하늘을 따른다', () => {
    const wrong: string[] = [];
    for (const [season, special] of [['autumn', 'ginkgo'], ['winter', 'yearEnd']] as [SeasonId, string][]) {
      for (const weather of WEATHERS) for (const minute of MINUTES) {
        const sky = skyAt(season, weather, minute);
        const street = pickStreetScene(cond(minute, season, weather, 'home', 'normal', [special]))?.scene;
        const walk = STORE(minute) ? undefined : pickScene(cond(minute, season, weather, 'commuteHome', 'normal', [special]))?.scene;
        for (const scene of [street, walk, walk && variant(walk, 'Car', 'commuteHome')]) {
          if (scene && skyOfAsset(pixelDesignAsset(scene)) !== sky) wrong.push(`${season} ${special} ${weather} ${minute} ${scene} → ${pixelDesignAsset(scene)}`);
        }
      }
    }
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  it('하늘 판 원화가 모두 들어 있고, 받는 중(pending)인 줄이 하나도 없다', () => {
    const has = (file: string) => fs.existsSync(path.join(SCENE_DIR, `${file}.png`));
    expect(missingSkyArt(has).map(row => row.original)).toEqual([]);
    expect(SKY_ART.filter(row => row.pending).map(row => row.original)).toEqual([]);
    expect(arrivedSkyArt(has).map(row => row.original)).toEqual([]);
  });

  it('겨울 방·사무실(H1~H7)은 겨울밤·겨울 노을·겨울 새벽·겨울 사무실 판이고, 파일이 빠지면 지금 그림에 지금 빛이다', () => {
    const now = (scene: string) => {
      const row = skyArtFor(scene);
      return row && fs.existsSync(path.join(SCENE_DIR, `${row.asset}.png`)) ? row.asset : row?.fallback;
    };
    const at = (minute: number, season: SeasonId, weather: WeatherId, place: PlaceId, two = false) => {
      const scene = pickScene(cond(minute, season, weather, place), undefined, two ? { home: 'tworoom' } : {})!.scene;
      const name = two ? variant(scene, 'Two', place) : scene;
      return { scene: name, row: skyArtFor(name)?.original, asset: pixelDesignAsset(name) };
    };
    // 겨울밤 방: 맑음·흐림·눈·비 모두 H1(투룸 H2). 비·눈은 이름으로 창 안에 덧그린다
    for (const weather of WEATHERS) {
      const one = at(h(21), 'winter', weather, 'home');
      expect(one.row, weather).toBe('H1-1');
      expect(one.asset, weather).toBe(now(one.scene));
      expect(at(h(21), 'winter', weather, 'home', true).row, weather).toBe('H2-1');
    }
    expect(at(h(21), 'winter', 'rain', 'home').scene).toBe('homeNightRainWinter');
    expect(at(h(21), 'winter', 'snow', 'home').scene).toBe('homeNightSnow');
    expect(at(h(21), 'spring', 'clear', 'home').row).toBeUndefined();
    // 겨울 맑은 노을 방(16:50~17:40)은 H3(투룸 H4)
    expect(at(h(17), 'winter', 'clear', 'home')).toMatchObject({ scene: 'homeDuskWinter', row: 'H3-1' });
    expect(at(h(17), 'winter', 'clear', 'home', true)).toMatchObject({ scene: 'homeDuskWinterTwo', row: 'H4-1' });
    expect(at(h(18), 'spring', 'clear', 'home').scene).toBe('homeDusk');
    // 겨울 07:00~07:30은 해 뜨기 전 새벽 방 H5(투룸 H6). 맑음·흐림·눈이고 비 오는 아침은 잎 진 창밖의 비 오는 아침 방 K1(투룸 K2)이다
    expect(SUNRISE.winter).toBe(h(7, 30));
    for (const weather of ['clear', 'cloudy', 'snow'] as WeatherId[]) {
      expect(at(h(7, 10), 'winter', weather, 'home').row, weather).toBe('H5-1');
      expect(at(h(7, 10), 'winter', weather, 'home', true).row, weather).toBe('H6-1');
    }
    expect(at(h(7, 10), 'winter', 'snow', 'home').scene).toBe('wakeMorningSnowWinter');
    expect(at(h(7, 10), 'winter', 'rain', 'home')).toMatchObject({ scene: 'wakeMorningRainWinter', row: 'K1-1' });
    expect(at(h(7, 10), 'winter', 'rain', 'home', true)).toMatchObject({ scene: 'wakeMorningRainWinterTwo', row: 'K2-1' });
    expect(at(h(7, 10), 'spring', 'snow', 'home').scene).toBe('wakeMorningSnow');
    expect(at(h(7, 10), 'spring', 'clear', 'home').row).toBeUndefined();
    // 겨울의 맑은 사무실은 아침·낮·책상 아래 폰 모두 H7. 아침 빛은 원화에도 남고, 겨울 빛은 원화에는 덧입히지 않는다(흐림·비·눈·노을·밤은 아래 W1~W6)
    for (const minute of [h(9), h(12), h(13, 40), h(15, 50), h(16, 40)]) {
      const office = at(minute, 'winter', 'clear', 'office');
      expect(office.row, `${minute} ${office.scene}`).toBe('H7-2');
      expect(office.asset).toBe(now(office.scene));
    }
    expect(at(h(13, 40), 'winter', 'clear', 'office').scene).toBe('deskSneakWinter');
    expect(at(h(13, 40), 'spring', 'clear', 'office').scene).toBe('deskSneak');
    expect(sceneTint('morningOfficeWinter', 'dayOfficeWinter')).toBe(sceneTint('morningOffice', 'dayOffice'));
    expect(sceneTint('duskOfficeWinter', 'dayOfficeWinter')).toBe(sceneTint('duskOffice', 'dayOffice'));
    expect(sceneTint('dayOfficeWinter', 'dayOfficeWinter')).toBeUndefined();
    expect(sceneTint('dayOfficeWinter', 'dayOffice')).toBe(sceneTint('dayOfficeSnow', 'dayOffice'));
    for (const asset of ['homeNightWinter', 'homeNightWinterTwo', 'homeDuskWinter', 'wakeMorningWinter', 'wakeMorningWinterTwo']) {
      expect(sceneTint(asset.replace(/Two$/, 'SnowTwo'), asset), asset).toBeUndefined();
    }
    // 노을 방은 파일이 빠져도 지금처럼 노을빛 그대로다
    expect(sceneTint('homeDuskWinter', 'homeDusk')).toBeUndefined();
  });

  it('비 오는 밤이면 네 계절 모두 방 창에 비가 온다', () => {
    // 봄·가을 비 오는 밤에 방 창밖만 맑은 밤으로 나왔다(같은 시각 골목·편의점에는 비). 원룸·투룸, 은행잎 철을 함께 본다
    const room = (minute: number, season: SeasonId, weather: WeatherId, two: boolean, special: string[] = [], moment?: string) => {
      const scene = pickScene(cond(minute, season, weather, 'home', 'normal', special), undefined, two ? { home: 'tworoom' } : {}, moment)!.scene;
      const name = two ? variant(scene, 'Two', 'home') : scene;
      return { name, asset: pixelDesignAsset(name)! };
    };
    const nights = [h(20), h(22), h(25)];
    const cases: [SeasonId, string[]][] = [['spring', []], ['summer', []], ['autumn', []], ['autumn', ['ginkgo']], ['winter', []]];
    for (const [season, special] of cases) {
      for (const two of [false, true]) {
        for (const minute of nights) {
          const label = `${season} ${special.join('')} ${two ? '투룸' : '원룸'} ${minute}`;
          const { name, asset } = room(minute, season, 'rain', two, special);
          expect(name, label).toMatch(/^homeNight.*Rain/);
          expect(asset, label).toMatch(two ? /^homeNight(?:Winter)?Two$/ : /^homeNight(?:Winter)?$/);
          // 빗줄기는 화면 전체가 아니라 그 방의 창 안에만 내린다
          expect(Array.isArray(weatherArea(name, asset)), label).toBe(true);
          // 맑은 밤은 지금처럼 계절 판이다(창에 비 없음)
          const clear = room(minute, season, 'clear', two, special);
          expect(clear.name, label).not.toMatch(/Rain/);
          expect(clear.asset, label).toBe(asset);
        }
      }
    }
    // 봄비에는 꽃잎 대신 비만, 은행잎 철의 비에는 은행잎이 함께 떨어진다(이름의 Autumn)
    expect(room(h(22), 'spring', 'rain', false).name).toBe('homeNightRainSpring');
    expect(room(h(22), 'autumn', 'rain', false, ['ginkgo']).name).toBe('homeNightRainAutumn');
    expect(room(h(22), 'autumn', 'rain', true).name).toBe('homeNightRainTwo');
    // 같은 방을 쓰는 특별 장면(파산한 밤)은 이미 비 판이 있어 그대로 이긴다
    expect(room(h(22), 'spring', 'rain', false, [], 'bankrupt').name).toBe('specialBankruptRain');
    expect(room(h(22), 'autumn', 'rain', false, ['ginkgo'], 'bankrupt').name).toBe('specialBankruptRain');
    // 낮·아침 방은 지금 그대로다
    expect(room(h(7), 'spring', 'rain', false).name).toBe('wakeMorningRainSpring');
    expect(room(h(12), 'autumn', 'rain', false).name).toBe('homeDayRain');
  });


  it('날씨별 사무실(W1~W6): 흐림·비·눈인 날은 하루 내내 흐린 창이고, 아침·저물녘 햇빛은 맑은 날 노을 표 시각에만 덧입힌다', () => {
    const OFFICE_DAY: Record<string, string> = { 'W1-1': 'cloudy', 'W2-2': 'rain', 'W3-2': 'cloudy snow', 'W4-2': 'rain' };
    const SUN_TINTS = new Set([sceneTint('morningOffice', 'dayOffice'), sceneTint('duskOffice', 'dayOffice')]);
    for (const season of SEASONS) {
      for (const weather of WEATHERS) {
        if (weather === 'snow' && season !== 'winter') continue;
        // 은행잎 철(ginkgo)의 가을 줄도 날씨 줄을 이기지 못한다
        for (const special of season === 'autumn' ? [[], ['ginkgo']] : [[]]) {
          for (let minute = h(8); minute < h(18); minute += 5) {
            const rule = pickScene({ ...cond(minute, season, weather, 'office'), special })!;
            const row = skyArtFor(rule.scene)?.original;
            const asset = pixelDesignAsset(rule.scene)!;
            const where = `${season} ${weather} ${special.join('')} ${minute} ${rule.scene}`;
            const sky = skyAt(season, weather, minute);
            if (rule.scene === 'officeStall') continue;
            expect(asset, where).toBeDefined();
            if (sky === 'night') {
              // 사무실이 밤인 때는 겨울 노을이 끝난 뒤(17:40~18:00)뿐이다. 날씨를 가리지 않고 W6
              expect(season, where).toBe('winter');
              expect(row, where).toBe('W6-2');
            } else if (sky === 'dusk') {
              expect(rule.scene, where).toMatch(/^duskOffice/);
              if (season === 'winter') expect(row, where).toBe('W5-2');
            } else if (weather !== 'clear') {
              // 흐림·비·눈: 맑은 창(계절 판·은행잎 판·H7)이 아니라 날씨 판이고, 햇빛 색을 얹지 않는다
              expect(OFFICE_DAY[row ?? ''] ?? '', where).toContain(weather);
              expect(row === 'W3-2' || row === 'W4-2', where).toBe(season === 'winter');
              expect(SUN_TINTS.has(sceneTint(rule.scene, asset)), where).toBe(false);
            } else {
              expect(row && OFFICE_DAY[row], where).toBeFalsy();
              expect(rule.scene, where).not.toMatch(/^duskOffice/);
            }
          }
        }
      }
    }
    // 저물녘 빛은 노을 표 시각이다: 봄·가을 17:50부터, 겨울 16:50~17:40, 여름은 사무실에 노을이 없다
    const scene = (minute: number, season: SeasonId, weather: WeatherId = 'clear') => pickScene(cond(minute, season, weather, 'office'))!.scene;
    expect(scene(h(16, 40), 'spring')).toBe('dayOfficeSpring');
    expect(scene(DUSK.spring[0], 'spring')).toBe('duskOfficeSpring');
    expect(scene(h(17, 55), 'summer')).toBe('dayOfficeSummer');
    expect(scene(DUSK.winter[0], 'winter')).toBe('duskOfficeWinter');
    expect(scene(DUSK.winter[1], 'winter')).toBe('nightOfficeWinter');
    expect(scene(DUSK.winter[1], 'winter', 'rain')).toBe('nightOfficeRainWinter');
    expect(scene(DUSK.winter[1], 'winter', 'snow')).toBe('nightOfficeSnowWinter');
    // 아침 빛은 08:00~11:00로 어느 계절이나 해 뜬 뒤다(SUNRISE 05:00, 겨울 07:30)
    for (const season of SEASONS) expect(SUNRISE[season]).toBeLessThanOrEqual(h(8));
    expect(scene(h(9), 'spring', 'cloudy')).toBe('dayOfficeCloudy');
    expect(scene(h(9), 'winter', 'snow')).toBe('dayOfficeSnow');
    // 책상 아래 폰도 같은 날씨 판이다. 화장실 칸은 날씨와 상관없이 그대로 나온다
    expect(scene(h(13, 40), 'summer', 'rain')).toBe('deskSneakRain');
    expect(scene(h(15, 50), 'autumn', 'cloudy')).toBe('deskSneakCloudy');
    expect(scene(h(13, 40), 'winter', 'rain')).toBe('deskSneakRainWinter');
    expect(skyArtFor('deskSneakSnow')?.original).toBe('W3-2');
    for (const weather of WEATHERS) expect(scene(h(14, 15), 'winter', weather), weather).toBe('officeStall');
    expect(scene(h(14, 15), 'spring', 'rain')).toBe('officeStall');
    // 비 판은 빗줄기가 그려진 원화라 비를 덧그리지 않는다(파일이 빠져 물러난 지금 사무실에는 창 안에 덧그린다). 노을·밤 판에는 저물녘 빛을 빼고, 물러난 그림에는 지금 빛이다
    expect(sceneTint('duskOfficeWinter', 'duskOfficeWinter')).toBeUndefined();
    expect(sceneTint('nightOfficeWinter', 'nightOfficeWinter')).toBeUndefined();
    expect(sceneTint('nightOfficeWinter', 'dayOffice')).toBe(sceneTint('duskOffice', 'dayOffice'));
    expect(sceneTint('dayOfficeCloudyWinter', 'dayOffice')).toBe(sceneTint('dayOfficeWinter', 'dayOffice'));
    expect(sceneTint('dayOfficeCloudyWinter', 'dayOfficeCloudyWinter')).toBeUndefined();
    // 원화가 없으면 겨울 판은 H7, 그것도 없으면 지금 사무실로 물러난다
    for (const asset of ['dayOfficeCloudy', 'dayOfficeRain', 'dayOfficeCloudyWinter', 'dayOfficeRainWinter', 'duskOfficeWinter', 'nightOfficeWinter']) {
      const row = SKY_ART.find(item => item.asset === asset)!;
      expect(pixelDesignAsset(asset), asset).toBe(fs.existsSync(path.join(SCENE_DIR, `${asset}.png`)) ? asset : pixelDesignAsset(row.fallback));
    }
    expect(pixelDesignAsset('dayOffice')).toBe('dayOffice');
  });
  it('원화가 없으면 같은 하늘에 가까운 그림으로 물러나고, 겨울밤 차는 맑은 밤 차, 흐린 낮 차는 맑은 낮 차다', () => {
    const only = (...names: string[]) => (asset: string) => names.includes(asset);
    expect(resolveSkyAsset('carNightWinter', only('carNight', 'nightClearCar'))).toBe('carNight');
    expect(resolveSkyAsset('carDayCloudy', only('carDay', 'carDayRain', 'nightClearCar'))).toBe('carDay');
    expect(resolveSkyAsset('dayAlleyRainWinter', only('dayAlleyRain'))).toBe('dayAlleyRain');
    expect(resolveSkyAsset('dayAlleyCloudyWinter', only('dayAlley'))).toBe('dayAlley');
    expect(resolveSkyAsset('homeDayCloudyWinterTwo', only('homeDayCloudyTwo'))).toBe('homeDayCloudyTwo');
    expect(resolveSkyAsset('carDay', only())).toBeUndefined();
    // 모든 fallback은 표의 다른 줄이거나 기존 원화이고, 돌고 돌지 않는다
    for (const row of SKY_ART) expect(resolveSkyAsset(row.asset, () => false), row.asset).toBeUndefined();
  });

  it('차 안은 하늘 판 원화가 있을 때 Car를 붙이고, 비 오는 밤은 비가 그려진 원화, 쓰지 않는 nightRainCar는 고르지 않는다', () => {
    expect(hasVariantArt('dayAlleySpring', 'Car', 'commuteHome')).toBe(true);
    expect(hasVariantArt('duskAlley', 'Car', 'commuteHome')).toBe(true);
    expect(hasVariantArt('morningSubway', 'Car', 'commute')).toBe(false);
    expect(hasVariantArt('dayAlley', '', 'commuteHome')).toBe(false);
    expect(pixelDesignAsset('nightRainCar')).toBe('carNightRain');
    // 겨울 비 오는 밤 차는 빗줄기가 그려진 겨울 판(V11), 눈 오는 낮 차는 흐린 겨울 낮 차(V9)다
    expect(pixelDesignAsset('nightRainWinterBadCar')).toBe('carNightRainWinter');
    expect(pixelDesignAsset('nightClearCar')).toBe('carNight');
    expect(pixelDesignAsset('nightSnowXmasCar')).toBe('carNightWinter');
    expect(pixelDesignAsset('dayAlleySnowCar')).toBe('carDayCloudyWinter');
    expect(skyArtFor('nightRainCar')?.file).toBe('nightClearCar');
    const all = fs.readdirSync(SCENE_DIR);
    expect(all).toContain('nightRainCar.png');
    for (const scene of ['nightRainCar', 'nightRainSpringCar', 'nightRainBadCar']) expect(pixelDesignAsset(scene)).not.toBe('nightRainCar');
  });
});
