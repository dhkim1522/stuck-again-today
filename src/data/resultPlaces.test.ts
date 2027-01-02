import { describe, expect, it } from 'vitest';
import { lifeCardTimeFits } from '../engine/account/lifeCardTime.ts';
import { LIFE_CARDS } from './lifeCards.ts';
import { LIFE_CARDS_V3 } from './lifeCardsV3.ts';
import { BUNDLE_CARD_LIST } from './lifeStoryBundle.ts';
import { blindDateChoiceResultPlace, LIFE_RESULT_PLACES, lifeChoiceResultPlace, storyChoiceResultPlace } from './resultPlaces.ts';

describe('새 판의 결과 장소', () => {
  // 시간이 들어도 그 자리에서 끝나는 선택. 통화·집안일처럼 장면이 바뀌지 않으므로 장소를 잇지 않는다.
  const STAYS_HERE = new Set([
    'mom-sidedish:0', 'father-new-phone:0', 'father-emoji:1', 'kid-eleven:0', 'father-center:1',
    'new-washer-song:0', 'three-glasses:1', 'alumni-talk:0', 'friends-mother:1', 'sleep-order:0', 'own-voice-call:1',
    // 35세 새 카드(#356): 휴대폰·통화·자료 작업이거나, 카드 글이 이미 그 자리(양복점, 스크린 골프장)에 있다.
    'old-suit:0', 'old-suit:1', 'photo-cloud:0', 'dads-shoes:1', 'meeting-chart:0', 'meeting-chart:1',
    'school-snack:0', 'school-snack:1', 'golf-screen:0', 'golf-screen:1', 'dad-lunch:0',
    'stock-keyboard:0', 'stock-keyboard:1',
  ]);
  const lifeChoices = [...LIFE_CARDS, ...LIFE_CARDS_V3].flatMap(card =>
    (card.choices ?? []).map((choice, i) => ({ key: `${card.id}:${i}`, minutes: choice.minutes ?? 0 })));

  it('시간이 드는 생활 선택은 장소가 있거나 그 자리에서 끝나는 목록에 있다', () => {
    const away = lifeChoices.filter(c => c.minutes > 0 && !STAYS_HERE.has(c.key)).map(c => c.key);
    expect(Object.keys(LIFE_RESULT_PLACES).sort()).toEqual(away.sort());
    expect(lifeChoiceResultPlace('weekday-lunch', 0)?.scene).toBe('placeNoodleStall');
    expect(lifeChoiceResultPlace('weekday-lunch', 1)?.scene).toBe('placePark');
  });

  it('장소로 옮기는 선택은 시간이 들고, 그 자리 목록에는 시간이 드는 선택만 있다', () => {
    const minutes = new Map(lifeChoices.map(c => [c.key, c.minutes]));
    for (const key of Object.keys(LIFE_RESULT_PLACES)) expect(minutes.get(key), key).toBeGreaterThan(0);
    for (const key of STAYS_HERE) {
      expect(minutes.get(key), key).toBeGreaterThan(0);
      expect(LIFE_RESULT_PLACES[key], key).toBeUndefined();
    }
  });

  it('옆집 문을 두드리는 결과는 집 책상이 아니라 복도에서 나온다', () => {
    expect(lifeChoiceResultPlace('fire-alarm', 0)?.scene).toBe('placeHallway');
    expect(lifeChoiceResultPlace('fire-alarm', 1)?.scene).toBe('placeHallway');
  });

  it('야외 생활 카드는 비·눈과 밤에 뜨지 않고 예식도 낮에만 열린다', () => {
    for (const id of ['park-exercise', 'exercise-youngest', 'weekday-lunch', 'paper-plane', 'janggi-coffee',
      'exit-three', 'crossing-flag', 'spring-one-tree', 'wrist-band', 'checkup-clean', 'vending-two', 'kid-wedding', 'partner-bench']) {
      const card = LIFE_CARDS_V3.find(c => c.id === id)!;
      if (id !== 'kid-wedding') expect(card.when?.weather, id).toEqual(['clear', 'cloudy']);
      for (const employed of [false, true]) {
        for (const minute of [18 * 60, 19 * 60 + 20, 21 * 60]) expect(lifeCardTimeFits(id, minute, employed), id).toBe(false);
      }
    }
  });

  it('가게 안에서 결과를 읽는 카드는 그 가게로 잇는다', () => {
    const scene = (id: string, i: number) => lifeChoiceResultPlace(id, i)?.scene;
    for (const id of ['hair-dye', 'dye-cycle', 'silver-hair']) for (const i of [0, 1]) expect(scene(id, i), id).toBe('placeHairSalon');
    expect(scene('font-max', 0)).toBe('placeOptician');
    for (const i of [0, 1]) {
      expect(scene('molar-crack', i)).toBe('placeDentist');
      expect(scene('car-inspection', i)).toBe('placeCarInspection');
      expect(scene('lost-wallet', i)).toBe('placePoliceBox');
      expect(scene('first-birthday-party', i)).toBe('placeBirthdayHall');
      expect(scene('short-two-thousand', i)).toBe('placeMart');
      expect(scene('seat-offer', i)).toBe('placeSubway');
      expect(scene('job-blank', i)).toBe('placeStationDay');
    }
    expect(scene('two-servings', 0)).toBe('placeHotpotDiner');
    expect(scene('two-servings', 1)).toBe('placeNoodleStall');
    expect(scene('young-man', 0)).toBe('placeNoodleStall');
    expect(scene('retro-menu', 0)).toBe('placeMalaDiner');
    expect(scene('basil-pot', 1)).toBe('placeMart');
    expect(scene('christmas-cake', 0)).toBe('placeBakery');
    expect(scene('kid-twenty-one', 0)).toBe('placeSmallStage');
    expect(scene('partner-blue-number', 1)).toBe('placeRestaurant');
    expect(scene('partner-one-glasses', 0)).toBe('placeHotpotDiner');
    expect(scene('partner-one-glasses', 1)).toBe('placeMalaDiner');
    for (const i of [0, 1]) {
      expect(scene('partner-toothbrush', i)).toBe('placeMart');
      expect(scene('partner-bench', i)).toBe('placePark');
    }
    // 집에 두거나 편의점에서 사거나 응원만 하는 선택은 그 자리에서 끝난다
    for (const [id, i] of [['basil-pot', 0], ['christmas-cake', 1], ['font-max', 1], ['kid-twenty-one', 1]] as const)
      expect(lifeChoiceResultPlace(id, i), `${id}:${i}`).toBeUndefined();
  });

  it('가게·돌잔치·공연 카드는 재직 판의 근무 중에 뜨지 않고, 문을 연 시각에는 뜬다', () => {
    const shops = ['hair-dye', 'dye-cycle', 'silver-hair', 'font-max', 'molar-crack', 'car-inspection', 'lost-wallet',
      'first-birthday-party', 'kid-twenty-one', 'two-servings', 'young-man', 'retro-menu', 'short-two-thousand',
      'basil-pot', 'christmas-cake', 'job-blank', 'partner-toothbrush', 'partner-one-glasses'];
    for (const id of shops) {
      for (const minute of [10 * 60, 11 * 60, 15 * 60, 17 * 60]) expect(lifeCardTimeFits(id, minute, true), `${id} ${minute}`).toBe(false);
      expect([18 * 60 + 20, 19 * 60 + 20].some(m => lifeCardTimeFits(id, m, true)), id).toBe(true);
      expect([11 * 60, 12 * 60 + 20, 15 * 60, 18 * 60 + 20, 19 * 60 + 20].some(m => lifeCardTimeFits(id, m, false)), id).toBe(true);
    }
  });

  it('시간이 드는 이야기는 별도 주말 장면·제자리 활동을 제외하고 모두 장소를 갖는다', () => {
    const here: string[] = [];
    for (const [id, card] of Object.entries(BUNDLE_CARD_LIST)) {
      for (const [pick, action] of Object.entries(card.choices)) {
        const place = storyChoiceResultPlace(id, pick);
        if (place) expect(action.minutes, id).toBeGreaterThan(0);
        if (action.minutes && !action.place && !place) here.push(`${id}:${pick}`);
      }
    }
    expect(here.sort()).toEqual([
      'photo-old-place:look', 'lease-midlife:arrange', 'lease-retirement:tidy', 'lease-morning:remember', 'lease-morning:tea',
      'shareholder-reservation:read', 'shareholder-reading:read', 'passbook-open:ask', 'household-renewal:inspect',
      'family-hospital-visit:share', 'family-check-in:reply', 'retire-offer-meeting:take', 'retire-offer-meeting:leave',
      ...[29, 35, 45, 55].map(age => `three-days-start-${age}:call`),
      ...[35, 45, 55].map(age => `bridge-margin-night-${age}:more`),
    ].sort());
    expect(storyChoiceResultPlace('returned-confess', 'stay', '카페')?.scene).toBe('placeCafe');
    expect(storyChoiceResultPlace('returned-confess', 'break', '식당')?.scene).toBe('placeRestaurant');
  });

  it('소개팅에서 차와 산책은 각 장소를 쓰고 거절과 약속만 하는 선택은 제자리다', () => {
    for (const step of ['tea', 'reunion', 'closing-visit'] as const) {
      expect(blindDateChoiceResultPlace(step, true)?.scene).toBe('placeCafe');
      expect(blindDateChoiceResultPlace(step, 'walk')?.scene).toBe('dayAlley');
      expect(blindDateChoiceResultPlace(step, false)).toBeUndefined();
    }
    expect(blindDateChoiceResultPlace('retirement', 'walk')).toBeUndefined();
  });
});
