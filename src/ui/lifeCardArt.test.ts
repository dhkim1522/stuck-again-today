import { describe, expect, it } from 'vitest';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { LIFE_CARDS_V3 } from '../data/lifeCardsV3.ts';
import { lifeIllustrations } from '../data/lifeIllustrations.ts';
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
    expect(withArt.length).toBe(24);
    for (const card of LIFE_CARDS_V3) {
      const own = ownArt[`../assets/events/cards/${card.id}.webp`];
      if (own) expect(lifeCardArt(card), card.id).toEqual({ url: own, alt: card.draw });
      else if (card.art) expect(lifeCardArt(card), card.id).toEqual({ url: eventImageUrl(card.art.scene), alt: card.art.alt });
      else expect(lifeCardArt(card), card.id).toBeUndefined();
    }
  });
  it('명세서 그림의 사무실 낮(O2)·집의 낮(O3) 원화가 오기 전에는 연 때와 상관없이 지금 그림과 설명이다', () => {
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
