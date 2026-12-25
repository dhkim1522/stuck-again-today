// 생활 카드 그림 찾기. 카드마다 그린 그림(assets/events/cards/<카드 이름>.webp)이 붙으면 그것부터,
// 없으면 빌려 쓰는 수채화 장면, 그것도 없으면 undefined(카드는 pic의 도트 그림으로 나온다).

import type { LifeCard } from '../data/lifeCards.ts';
import type { LifeCardV3 } from '../data/lifeCardsV3.ts';
import { lifeIllustrations } from '../data/lifeIllustrations.ts';
import { eventImageUrl } from './watercolor.ts';

const ownArt = import.meta.glob<string>('../assets/events/cards/*.webp', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

export interface LifeCardArt {
  url: string;
  alt: string;
}

export function lifeCardArt(card: LifeCard): LifeCardArt | undefined {
  const borrowed = lifeIllustrations[card.id] ?? (card as LifeCardV3).art;
  const own = ownArt[`../assets/events/cards/${card.id}.webp`];
  const alt = borrowed?.alt ?? (card as LifeCardV3).draw;
  if (own && alt) return { url: own, alt };
  const url = borrowed && eventImageUrl(borrowed.scene);
  return url && borrowed ? { url, alt: borrowed.alt } : undefined;
}
