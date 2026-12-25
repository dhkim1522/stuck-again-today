// 생활 카드 찾기. 기존 카드(lifeCards.ts)를 먼저 찾고, 새 판(life-v3)의 카드(lifeCardsV3.ts)를 다음에 찾는다.
// 두 목록의 id는 겹치지 않는다(content.test.ts). 저장의 카드 기록은 id만 담으므로 어느 판이든 이 함수로 찾는다.
import { LIFE_CARDS, type LifeCard } from './lifeCards.ts';
import { LEGACY_CARD_RANGES, LIFE_CARDS_V3, type LifeCardV3 } from './lifeCardsV3.ts';

const V3_BY_ID = new Map<string, LifeCardV3>(LIFE_CARDS_V3.map(card => [card.id, card]));

/** 새 판에서 글만 바꿔 읽는 기존 카드(LEGACY_CARD_RANGES의 copy) */
const V3_COPY = new Map<string, LifeCard>(LEGACY_CARD_RANGES.flatMap(range => {
  const card = LIFE_CARDS.find(item => item.id === range.id);
  if (!range.copy || !card?.choices) return [];
  const { text, after } = range.copy;
  return [[range.id, { ...card, text, choices: [{ ...card.choices[0], after: after[0] }, { ...card.choices[1], after: after[1] }] }]];
}));

/** newStory: 새 판(life-v3)의 화면이면 그 판에서만 바꾼 글을 읽는다. 돈·시간·조건은 판과 상관없이 같다 */
export function lifeCardById(id: string, newStory = false): LifeCard | undefined {
  return (newStory ? V3_COPY.get(id) : undefined) ?? LIFE_CARDS.find(card => card.id === id) ?? V3_BY_ID.get(id);
}

/** 새 판의 카드면 그 정의(나이·뒤 카드·그림)를 돌려준다 */
export function lifeCardV3(id: string): LifeCardV3 | undefined {
  return V3_BY_ID.get(id);
}
