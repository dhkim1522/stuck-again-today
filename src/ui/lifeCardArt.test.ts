import { describe, expect, it } from 'vitest';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { FROM_35_NEW, LEGACY_CARD_RANGES, LIFE_CARDS_V3 } from '../data/lifeCardsV3.ts';
import { lifeIllustrations, timedIllustrations } from '../data/lifeIllustrations.ts';
import { lifeCardArt } from './lifeCardArt.ts';
import { eventImageUrl } from './watercolor.ts';

const ownArt = import.meta.glob<string>('../assets/events/cards/*.webp', { query: '?url&no-inline', import: 'default', eager: true });

describe('생활 카드 그림', () => {
  it('기존 카드는 지금 수채화를 그대로 쓴다', () => {
    for (const card of LIFE_CARDS) {
      const art = lifeIllustrations[card.id]!;
      expect(lifeCardArt(card), card.id).toEqual({ url: eventImageUrl(art.scene), alt: art.alt });
    }
  });
  it('새 판 카드는 자기 그림이 있으면 그것을 draw 설명과, 없으면 빌려 쓰는 수채화를, 그것도 없으면 도트 그림으로 나온다', () => {
    const withArt = LIFE_CARDS_V3.filter(card => card.art);
    // 35세 새 카드(#356)는 초안이 고른 빌려 쓰는 수채화를 그대로 쓴다.
    expect(withArt.length).toBe(24 + FROM_35_NEW.filter(card => card.art).length);
    for (const card of LIFE_CARDS_V3) {
      const own = ownArt[`../assets/events/cards/${card.id}.webp`];
      if (own) expect(lifeCardArt(card), card.id).toEqual({ url: own, alt: card.draw });
      else if (card.art) expect(lifeCardArt(card), card.id).toEqual({ url: eventImageUrl(card.art.scene), alt: card.art.alt });
      else expect(lifeCardArt(card), card.id).toBeUndefined();
    }
  });
  it('연락·안내로 받은 돈(보험 환급·여행 회비)은 휴대폰 화면이고, 구독료는 새 판에서만 휴대폰 화면이다(기존 판은 고지서 그대로)', () => {
    const messages = { url: eventImageUrl('lifeMessages'), alt: '책상 위 휴대폰에 열린 대화 화면' };
    for (const id of ['insurance-refund', 'travel-fund-back']) {
      const card = LIFE_CARDS_V3.find(item => item.id === id)!;
      expect(card.art?.scene, id).toBe('lifeMessages');
      if (!ownArt[`../assets/events/cards/${id}.webp`]) expect(lifeCardArt(card), id).toEqual(messages);
    }
    const subscriptions = LIFE_CARDS.find(card => card.id === 'subscriptions')!;
    const at = { place: 'home', minute: 21 * 60, season: 'summer' } as const;
    // 새 판 구독료는 휴대폰 그림이라, 집의 밤이면 저녁·밤 식탁(N4)이다
    expect(lifeCardArt(subscriptions, { ...at, newStory: true }))
      .toEqual({ url: eventImageUrl('lifeMessagesHomeNight'), alt: timedIllustrations.lifeMessagesHomeNight });
    // 퇴근길은 집 식탁 대신 골목 벤치다. 여름 18:10은 노을 끝 전이라 낮빛 판이고 사무실 책상 그림은 나오지 않는다
    expect(lifeCardArt(subscriptions, { ...at, place: 'commuteHome', minute: 18 * 60 + 10, newStory: true }))
      .toEqual({ url: eventImageUrl('lifeMessagesWayDay'), alt: timedIllustrations.lifeMessagesWayDay });
    expect(lifeCardArt(subscriptions, { ...at, place: 'office', minute: 18 * 60 + 10, newStory: true })).toEqual(messages);
    expect(lifeCardArt(subscriptions, at)).toEqual({ url: eventImageUrl('lifeBills'), alt: lifeIllustrations.subscriptions!.alt });
    expect(lifeCardArt(subscriptions)).toEqual(lifeCardArt(subscriptions, at));
    // 새 판에서만 그림을 바꾼 기존 카드는 지금 구독료 하나다. 다른 기존 카드는 새 판에서도 같은 그림이다
    expect(LEGACY_CARD_RANGES.filter(range => range.art).map(range => range.id)).toEqual(['subscriptions']);
    for (const card of LIFE_CARDS) if (card.id !== 'subscriptions') expect(lifeCardArt(card, { ...at, newStory: true }), card.id).toEqual(lifeCardArt(card, at));
  });
  it('명세서 그림의 사무실 낮(O2)·집의 낮(O3) 파일이 빠지면 연 때와 상관없이 지금 그림과 설명이다', () => {
    for (const card of [...LIFE_CARDS, ...LIFE_CARDS_V3]) {
      for (const at of [{ place: 'office', minute: 14 * 60, season: 'winter' }, { place: 'home', minute: 9 * 60, season: 'summer' }] as const) {
        const scene = at.place === 'office' ? 'lifeFinanceOffice' : 'lifeFinanceMorning';
        if (!eventImageUrl(scene)) expect(lifeCardArt(card, at), card.id).toEqual(lifeCardArt(card));
      }
    }
  });
  it('카드 그림 파일 이름은 모두 새 판 카드 이름이고, 그 카드에는 그림 설명(draw)이 있다', () => {
    const ids = new Set(LIFE_CARDS_V3.map(card => card.id));
    for (const path of Object.keys(ownArt)) {
      const id = path.match(/cards\/([^/]+)\.webp$/)![1]!;
      expect(ids.has(id), path).toBe(true);
      expect(LIFE_CARDS_V3.find(card => card.id === id)!.draw?.trim(), id).toBeTruthy();
    }
  });
});
