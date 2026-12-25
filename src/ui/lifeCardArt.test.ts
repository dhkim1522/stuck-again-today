import { describe, expect, it } from 'vitest';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { LIFE_CARDS_V3 } from '../data/lifeCardsV3.ts';
import { lifeIllustrations } from '../data/lifeIllustrations.ts';
import { lifeCardArt } from './lifeCardArt.ts';
import { eventImageUrl } from './watercolor.ts';

describe('생활 카드 그림', () => {
  it('기존 카드는 지금 수채화를 그대로 쓴다', () => {
    for (const card of LIFE_CARDS) {
      const art = lifeIllustrations[card.id]!;
      expect(lifeCardArt(card), card.id).toEqual({ url: eventImageUrl(art.scene), alt: art.alt });
    }
  });
  it('새 판 카드는 빌려 쓰는 수채화가 있으면 그것을, 없으면 도트 그림으로 나온다', () => {
    const withArt = LIFE_CARDS_V3.filter(card => card.art);
    expect(withArt.length).toBe(24);
    for (const card of withArt) expect(lifeCardArt(card), card.id).toEqual({ url: eventImageUrl(card.art!.scene), alt: card.art!.alt });
    for (const card of LIFE_CARDS_V3.filter(card => !card.art)) expect(lifeCardArt(card), card.id).toBeUndefined();
  });
});
