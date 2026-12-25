// 생활 카드 그림 찾기. 카드마다 그린 그림(assets/events/cards/<카드 이름>.webp)이 붙으면 그것부터,
// 없으면 빌려 쓰는 수채화 장면(휴대폰·고지서·명세서 그림은 연 때와 곳의 판), 그것도 없으면 undefined(카드는 pic의 도트 그림으로 나온다).

import type { PlaceId, SeasonId } from '../data/conditions.ts';
import type { LifeCard } from '../data/lifeCards.ts';
import { LEGACY_CARD_RANGES, type LifeCardV3 } from '../data/lifeCardsV3.ts';
import { lifeIllustrations, timedIllustrations } from '../data/lifeIllustrations.ts';
import { phoneSceneAt } from './phoneArt.ts';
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

/** 카드를 연 때와 곳. 휴대폰·고지서·명세서 그림은 이야기 카드와 같은 함수(src/ui/phoneArt.ts의 phoneSceneAt)로 판을 고른다 */
export interface LifeCardMoment {
  place: PlaceId;
  minute: number;
  season: SeasonId;
  /** 새 판(life-v3)에서 연 카드. 기존 카드 가운데 새 판에서만 그림을 바꾼 것(LEGACY_CARD_RANGES의 art)은 그 그림이다 */
  newStory?: boolean;
}

const NEW_STORY_ART = new Map(LEGACY_CARD_RANGES.flatMap(range => range.art ? [[range.id, range.art] as const] : []));

export function lifeCardArt(card: LifeCard, at?: LifeCardMoment): LifeCardArt | undefined {
  const borrowed = (at?.newStory ? NEW_STORY_ART.get(card.id) : undefined) ?? lifeIllustrations[card.id] ?? (card as LifeCardV3).art;
  const own = ownArt[`../assets/events/cards/${card.id}.webp`];
  // 카드마다 그린 그림의 설명은 그 그림을 그린 기준인 draw다. 빌려 쓰는 장면의 설명은 그 장면 것이다
  const alt = (card as LifeCardV3).draw ?? borrowed?.alt;
  if (own && alt) return { url: own, alt };
  // 휴대폰·고지서·명세서 판(N1~N4, O2~O6)은 그림 파일이 있을 때만 고르고, 설명도 그 판 것이다. 지금 그림 그대로면 카드의 설명이다
  const timed = borrowed && at ? phoneSceneAt(borrowed.scene, at.place, at.minute, at.season) : undefined;
  const timedUrl = timed && timed !== borrowed?.scene ? eventImageUrl(timed) : undefined;
  if (timed && timedUrl) return { url: timedUrl, alt: timedIllustrations[timed] ?? borrowed!.alt };
  const url = borrowed && eventImageUrl(borrowed.scene);
  return url && borrowed ? { url, alt: borrowed.alt } : undefined;
}
