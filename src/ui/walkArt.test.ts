import { describe, expect, it } from 'vitest';
import parkArt from '../assets/weekend/park.png';
import { BLIND_DATE_CARDS, BLIND_DATE_CLOSING_VISITS, BLIND_DATE_WEEKENDS } from '../data/blindDateCards.ts';
import { isWalkArt, walkArtAt, walkArtFor, walkDayArt, walkEveningArt, walkWinterArt } from './walkArt.ts';

const h = (hh: number, mm = 0) => hh * 60 + mm;

describe('소개팅 상대와 걷는 그림', () => {
  it('해 뜬 뒤~노을 끝 전은 낮빛 판, 노을 끝 뒤·해 뜨기 전·자정 뒤는 밤 판이다', () => {
    // 희망퇴직으로 나간 판의 5월 오전 산책
    expect(walkArtAt(h(9), 'spring')).toBe(walkDayArt);
    // 재직 판의 12월 저녁 산책(19:00)
    expect(walkArtAt(h(19), 'winter')).toBe(walkEveningArt);
    // 노을 끝(봄·가을 18:40, 여름 19:40, 겨울 17:40)에서 바뀐다
    expect(walkArtAt(h(18, 39), 'spring')).toBe(walkDayArt);
    expect(walkArtAt(h(18, 40), 'spring')).toBe(walkEveningArt);
    expect(walkArtAt(h(19, 39), 'summer')).toBe(walkDayArt);
    expect(walkArtAt(h(17, 40), 'winter')).toBe(walkEveningArt);
    expect(walkArtAt(h(7, 29), 'winter')).toBe(walkEveningArt);
    expect(walkArtAt(h(7, 30), 'winter')).toBe(walkDayArt);
    expect(walkArtAt(h(25), 'summer')).toBe(walkEveningArt);
  });

  it('새 판 겨울밤에만 외투를 입은 상대가 보인다', () => {
    expect(walkArtAt(h(17, 39), 'winter', true)).toBe(walkDayArt);
    expect(walkArtAt(h(17, 40), 'winter', true)).toBe(walkWinterArt);
    expect(walkArtFor(walkDayArt, h(19), 'winter', true)).toBe(walkWinterArt);
    expect(isWalkArt(walkWinterArt)).toBe(true);
    expect(walkArtAt(h(19), 'spring', true)).toBe(walkEveningArt);
  });

  it('산책 카드(은퇴 앞 산책, 같이 동네 한 바퀴, 가게 앞까지, 주말 산책)만 산책 그림이고 다른 그림은 그대로다', () => {
    const walkCards = Object.entries(BLIND_DATE_CARDS).filter(([, card]) => isWalkArt(card.art)).map(([id]) => id);
    expect(walkCards).toEqual(['retirement', 'retirement-walk']);
    expect(isWalkArt(BLIND_DATE_CLOSING_VISITS.walk.art)).toBe(true);
    expect(isWalkArt(BLIND_DATE_CLOSING_VISITS.alone.art)).toBe(false);
    expect(isWalkArt(BLIND_DATE_WEEKENDS['weekend-walk'].art)).toBe(true);
    expect(isWalkArt(BLIND_DATE_WEEKENDS['reunion-weekend'].art)).toBe(true);
    expect(isWalkArt(BLIND_DATE_WEEKENDS.weekend.art)).toBe(false);
    expect(walkArtFor(parkArt, h(22), 'winter')).toBe(parkArt);
    expect(walkArtFor(walkDayArt, h(22), 'winter')).toBe(walkEveningArt);
  });
});
