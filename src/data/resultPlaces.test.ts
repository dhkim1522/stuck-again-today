import { describe, expect, it } from 'vitest';
import { lifeCardTimeFits } from '../engine/account/lifeCardTime.ts';
import { LIFE_CARDS } from './lifeCards.ts';
import { LIFE_CARDS_V3 } from './lifeCardsV3.ts';
import { BUNDLE_CARD_LIST } from './lifeStoryBundle.ts';
import { blindDateChoiceResultPlace, LIFE_RESULT_PLACES, lifeChoiceResultPlace, storyChoiceResultPlace } from './resultPlaces.ts';

describe('새 판의 결과 장소', () => {
  it('통화와 집안일 외에 시간이 드는 모든 생활 선택이 장소와 연결된다', () => {
    const here = new Set([
      'mom-sidedish:0', 'father-new-phone:0', 'father-emoji:1', 'kid-eleven:0', 'father-center:1',
      'new-washer-song:0', 'three-glasses:1', 'alumni-talk:0', 'friends-mother:1', 'sleep-order:0', 'own-voice-call:1',
    ]);
    const away: string[] = [];
    for (const card of [...LIFE_CARDS, ...LIFE_CARDS_V3]) {
      card.choices?.forEach((choice, i) => {
        const key = `${card.id}:${i}`;
        if (choice.minutes && !here.has(key)) away.push(key);
      });
    }
    expect(Object.keys(LIFE_RESULT_PLACES).sort()).toEqual(away.sort());
    expect(lifeChoiceResultPlace('weekday-lunch', 0)?.scene).toBe('placeDiner');
    expect(lifeChoiceResultPlace('weekday-lunch', 1)?.scene).toBe('placePark');
  });

  it('야외 생활 카드는 비·눈과 밤에 뜨지 않고 예식도 낮에만 열린다', () => {
    for (const id of ['park-exercise', 'exercise-youngest', 'weekday-lunch', 'paper-plane', 'janggi-coffee',
      'exit-three', 'crossing-flag', 'spring-one-tree', 'wrist-band', 'checkup-clean', 'kid-wedding']) {
      const card = LIFE_CARDS_V3.find(c => c.id === id)!;
      if (id !== 'kid-wedding') expect(card.when?.weather, id).toEqual(['clear', 'cloudy']);
      for (const employed of [false, true]) {
        for (const minute of [18 * 60, 19 * 60 + 20, 21 * 60]) expect(lifeCardTimeFits(id, minute, employed), id).toBe(false);
      }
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
