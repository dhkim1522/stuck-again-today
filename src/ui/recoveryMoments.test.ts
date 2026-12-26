import { describe, expect, it, vi } from 'vitest';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import type { RecoveryEvent } from '../engine/recovery.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const M = await import('./moments.ts');
const { pickScene } = await import('../engine/scenes.ts');
const { placeAt } = await import('../engine/conditions.ts');
const { pixelDesignAsset } = await import('./sceneRedesign.ts');

const AGE = 41;
const NIGHT = 20 * 60 + 40;
const MORNING = 7 * 60 + 10;

/** 재기 판의 계좌처럼 이 장(나이)과 재기 기록을 넣은 게임 */
function recoveryGame(events: Partial<RecoveryEvent>[]) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));
  const g = G.start('재기');
  vi.useRealTimers();
  g.account.lifeEventAge = AGE;
  g.account.recovery = {
    phase: 'repaying', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: events.some((e) => e.kind === 'rebuy'),
    events: events.map((e) => ({ kind: 'grace', age: AGE, date: '', minute: NIGHT, amount: 1, ...e }) as RecoveryEvent),
  };
  return g;
}

function cond(minute: number, weather: WeatherId, season: SeasonId = 'autumn') {
  const p = placeAt(minute);
  return {
    date: '', day: 1, minute, weekday: 2, place: p.id, placeName: p.name, timeOfDay: minute < 12 * 60 ? 'morning' as const : 'night' as const,
    session: 'closed' as const, season, weather, special: [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal' as const,
  };
}

describe('파산한 밤', () => {
  const g = recoveryGame([]);
  const d = g.clock.game.day + 3;
  const date = G.world.calendar.dateOf(d);
  g.account.recovery!.events = [{ kind: 'bankrupt', age: AGE, date, minute: 20 * 60 + 5, amount: 1_000_000, before: 3_000_000, liquidated: 0, adjusted: 2_000_000 }];

  it('저장된 파산 기록의 그날 밤, 결산을 확인한 뒤로만 나온다', () => {
    expect(M.specialMoment(g, { day: d, minute: 20 * 60 })).not.toBe('bankrupt');
    expect(M.specialMoment(g, { day: d, minute: NIGHT })).toBe('bankrupt');
    expect(M.specialMoment(g, { day: d, minute: 23 * 60 + 50 })).toBe('bankrupt');
    expect(M.specialMoment(g, { day: d + 1, minute: NIGHT })).toBeUndefined();
    expect(M.specialMoment(g, { day: d + 1, minute: MORNING })).toBeUndefined();
  });

  it('기록만으로 다시 정해지므로 다시 열어도 같은 장면이고, 쉬는 날에 걸리지 않는다', () => {
    const reopened = { ...g, account: structuredClone(g.account), moments: { bankrupt: d - 2 } };
    expect(M.specialMoment(reopened, { day: d, minute: NIGHT })).toBe('bankrupt');
  });

  it('다른 장(나이)의 기록으로는 나오지 않는다', () => {
    const other = { ...g, account: { ...g.account, lifeEventAge: AGE + 1 } };
    expect(M.specialMoment(other, { day: d, minute: NIGHT })).toBeUndefined();
  });

  it('원룸 밤의 불 꺼진 책상이고, 비·눈 오는 밤에는 같은 그림의 창에 날씨만 얹는다 (겨울은 겨울밤 판 B1-1)', () => {
    const at = (weather: WeatherId, variants = {}, season: SeasonId = 'autumn') => {
      const rule = pickScene(cond(NIGHT, weather, season), undefined, variants, 'bankrupt');
      return { scene: rule?.scene, moment: !!rule?.moment, asset: rule && pixelDesignAsset(rule.scene) };
    };
    expect(at('clear')).toEqual({ scene: 'specialBankrupt', moment: true, asset: 'specialBankrupt' });
    expect(at('cloudy')).toEqual({ scene: 'specialBankrupt', moment: true, asset: 'specialBankrupt' });
    expect(at('rain')).toEqual({ scene: 'specialBankruptRain', moment: true, asset: 'specialBankrupt' });
    expect(at('snow', {}, 'winter')).toEqual({ scene: 'specialBankruptSnow', moment: true, asset: 'specialBankruptWinter' });
    expect(at('clear', {}, 'winter')).toEqual({ scene: 'specialBankruptWinter', moment: true, asset: 'specialBankruptWinter' });
    expect(at('cloudy', {}, 'winter')).toEqual({ scene: 'specialBankruptWinter', moment: true, asset: 'specialBankruptWinter' });
    expect(at('rain', {}, 'winter')).toEqual({ scene: 'specialBankruptRainWinter', moment: true, asset: 'specialBankruptWinter' });
    // 밤 그림이라 해가 남은 시각(여름 19:30 노을)에는 평소 방이다
    const dusk = pickScene(cond(19 * 60 + 30, 'clear', 'summer'), undefined, {}, 'bankrupt');
    expect(dusk).toMatchObject({ scene: 'homeDusk' });
    expect(dusk?.moment).toBeUndefined();
    // 투룸으로 이사했으면 그 집의 평소 밤 (원룸 책상을 보이지 않는다)
    for (const weather of ['clear', 'rain', 'snow'] as const) {
      const two = at(weather, { home: 'tworoom' });
      expect(two.moment, weather).toBe(false);
      expect(two.scene, weather).toMatch(/^homeNight/);
    }
  });
});

describe('처음 다시 산 뒤의 아침', () => {
  const g = recoveryGame([]);
  const d = g.clock.game.day + 3;
  g.account.recovery!.events = [
    { kind: 'bankrupt', age: AGE, date: G.world.calendar.dateOf(d - 2), minute: NIGHT, amount: 1, before: 1, liquidated: 0, adjusted: 0 },
    { kind: 'recovered', age: AGE, date: G.world.calendar.dateOf(d - 1), minute: NIGHT, amount: 1 },
    { kind: 'rebuy', age: AGE, date: G.world.calendar.dateOf(d), minute: 10 * 60, amount: 500_000 },
  ];

  it('산 날에는 아침이 지났으니 나오지 않고, 다음 날 아침(장이 열리기 전)에 나온다', () => {
    expect(M.specialMoment(g, { day: d, minute: 19 * 60 })).toBeUndefined();
    expect(M.specialMoment(g, { day: d + 1, minute: MORNING })).toBe('rebuy');
    expect(M.specialMoment(g, { day: d + 1, minute: 8 * 60 })).toBeUndefined();
  });

  it('한 번 나오면 그날 아침만 계속이고, 그 뒤로는 다시 나오지 않는다', () => {
    const seen = { ...g, moments: { rebuy: d + 1 } };
    expect(M.specialMoment(seen, { day: d + 1, minute: 7 * 60 + 25 })).toBe('rebuy');
    expect(M.specialMoment(seen, { day: d + 2, minute: MORNING })).toBeUndefined();
    expect(M.specialMoment(seen, { day: d + 20, minute: MORNING })).toBeUndefined();
    // 보지 못한 아침(비·눈, 투룸)은 장면을 세지 않으니 다음 아침에 다시 기다린다
    expect(M.specialMoment(g, { day: d + 4, minute: MORNING })).toBe('rebuy');
  });

  it('폰이 보이지 않는 방 그림이라 폰 값을 넘기지 않는다', () => {
    expect(M.momentPhone(g, { day: d - 2, minute: NIGHT }, 'bankrupt')).toEqual({});
    expect(M.momentPhone(g, { day: d + 1, minute: MORNING }, 'rebuy')).toEqual({});
  });

  it('맑거나 흐린 원룸 아침에만 다시 산 날의 책상이고, 비·눈과 투룸은 평소 아침이다', () => {
    const at = (weather: WeatherId, minute = MORNING, variants = {}, season: SeasonId = 'autumn') => {
      const rule = pickScene(cond(minute, weather, season), undefined, variants, 'rebuy');
      return { scene: rule?.scene, moment: !!rule?.moment, asset: rule && pixelDesignAsset(rule.scene) };
    };
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      // 봄·여름·가을 맑은 아침은 원본, 흐린 아침은 R2-1이고 겨울은 해 뜨기 전 아침 R1-1이다
      for (const weather of ['clear', 'cloudy'] as const) {
        const scene = season === 'winter' ? 'specialRebuyWinter' : weather === 'cloudy' ? 'specialRebuyCloudy' : 'specialRebuy';
        expect(at(weather, MORNING, {}, season), `${season} ${weather}`).toEqual({ scene, moment: true, asset: scene });
      }
      for (const weather of ['rain', 'snow'] as const) {
        const got = at(weather, MORNING, {}, season);
        expect(got.moment, `${season} ${weather}`).toBe(false);
        expect(got.scene, `${season} ${weather}`).toMatch(/^wakeMorning/);
      }
    }
    const two = at('clear', MORNING, { home: 'tworoom' });
    expect(two.moment).toBe(false);
    expect(two.scene).toMatch(/^wakeMorning/);
    // 07:30 뒤 출근길은 평소 장면
    expect(at('clear', 7 * 60 + 40).moment).toBe(false);
  });
});
