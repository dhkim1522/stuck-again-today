import { describe, expect, it } from 'vitest';
import { seededLifeMarkets, seededLifeMarketsV2 } from '../../data/lifeMarkets.ts';
import { cardRunDigest, runLifeCards } from '../../tools/lifeCardRun.ts';
import { LEGACY_CARD_RUNS as fixture } from './lifeCardsLegacy.fixture.ts';

// 고정값은 새 생활 카드를 연결하기 전 커밋(bcf9567)에서 같은 실행기로 뽑았다.
// life-v1·life-v2 판의 카드 목록·순서·날짜·고른 결과와 끝 현금이 한 글자도 바뀌면 안 된다.
describe('기존 판의 생활 카드', () => {
  it('life-v1 다섯 나이가 연결 전과 같다', () => {
    const seed = '0123456789abcdef0123456789abcdef';
    expect(cardRunDigest(runLifeCards(seededLifeMarkets(seed), seed))).toEqual(fixture.v1);
  });

  it('life-v2 다섯 나이가 연결 전과 같다', () => {
    const seed = 'fedcba9876543210fedcba9876543210';
    expect(cardRunDigest(runLifeCards(seededLifeMarketsV2(seed), seed))).toEqual(fixture.v2);
  });
});
