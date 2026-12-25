import { describe, expect, it } from 'vitest';
import messagesArt from '../assets/events/lifeMessages.jpg';
import messagesHomeArt from '../assets/events/lifeMessagesHome.webp';
import messagesMorningArt from '../assets/events/lifeMessagesMorning.webp';
import messagesMorningWinterArt from '../assets/events/lifeMessagesMorningWinter.webp';
import messagesOfficeArt from '../assets/events/lifeMessagesOffice.webp';
import billsArt from '../assets/events/lifeBills.jpg';
import billsMorningArt from '../assets/events/lifeBillsMorningWarm.webp';
import billsMorningWinterArt from '../assets/events/lifeBillsMorningWinter.webp';
import blankBillsArt from '../assets/events/lifeBillsMorning.webp';
import parkArt from '../assets/weekend/park.png';
import type { SeasonId } from '../data/conditions.ts';
import { phoneArtAt, phoneArtFamily } from './phoneArt.ts';

const h = (hh: number, mm = 0) => hh * 60 + mm;

describe('휴대폰·고지서 그림 고르기', () => {
  it('월말 표 카드(sheets)는 사무실 책상의 월말 표(O1)가 오기 전에는 고지서 카드와 같은 그림이다', () => {
    const sheetsArrived = import.meta.glob('../assets/events/lifeSheetsOffice.*', { eager: true });
    if (Object.keys(sheetsArrived).length) return;
    for (const [place, minute] of [['office', h(10)], ['office', h(14)], ['home', h(9)], ['home', h(21)]] as const) {
      expect(phoneArtAt(billsArt, place, minute, 'summer', true), `${place} ${minute}`).toBe(phoneArtAt(billsArt, place, minute, 'summer'));
    }
  });
  it('사무실은 17:30 전까지 사무실 책상(N2), 그 뒤와 퇴근길·밤은 저녁 휴대폰이다', () => {
    for (const minute of [h(8), h(9), h(14), h(17, 29)]) expect(phoneArtAt(messagesArt, 'office', minute, 'spring'), `${minute}`).toBe(messagesOfficeArt);
    expect(phoneArtAt(messagesArt, 'office', h(17, 30), 'spring')).toBe(messagesArt);
    expect(phoneArtAt(messagesArt, 'commuteHome', h(18, 10), 'summer')).toBe(messagesArt);
    expect(phoneArtAt(messagesArt, 'home', h(22, 10), 'summer')).toBe(messagesArt);
    expect(phoneArtAt(messagesArt, 'home', h(25), 'summer')).toBe(messagesArt);
    expect(phoneArtAt(messagesArt, 'home', h(4, 59), 'summer')).toBe(messagesArt);
  });

  it('집·출근길은 해 뜬 뒤(SUNRISE, 겨울 07:30)부터 그 계절 노을 전까지 아침 식탁(N1)이다. 무직·은퇴로 낮에 집이어도 같다', () => {
    const dusk: Record<SeasonId, number> = { spring: h(17, 50), summer: h(18, 40), autumn: h(17, 50), winter: h(16, 50) };
    const sunrise: Record<SeasonId, number> = { spring: h(5), summer: h(5), autumn: h(5), winter: h(7, 30) };
    for (const season of Object.keys(dusk) as SeasonId[]) {
      expect(phoneArtAt(messagesArt, 'home', sunrise[season] - 1, season), `${season} 해 뜨기 전`).toBe(messagesArt);
      for (const minute of [sunrise[season], h(8, 5), h(14), dusk[season] - 1]) {
        expect(phoneArtAt(messagesArt, 'home', minute, season), `${season} ${minute}`).toBe(season === 'winter' ? messagesMorningWinterArt : messagesMorningArt);
      }
      expect(phoneArtAt(messagesArt, 'home', dusk[season], season), `${season} 노을`).toBe(messagesArt);
    }
    expect(phoneArtAt(messagesArt, 'commute', h(7, 40), 'winter')).toBe(messagesMorningWinterArt);
    expect(phoneArtAt(messagesArt, 'commute', h(7, 40), 'autumn')).toBe(messagesMorningArt);
    // 겨울 07:00 월급 카드처럼 해 뜨기 전 아침 집은 밤 판이다 (장면도 밤 하늘)
    expect(phoneArtAt(messagesArt, 'home', h(7), 'winter')).toBe(messagesArt);
    expect(phoneArtAt(messagesArt, 'home', h(7), 'spring')).toBe(messagesMorningArt);
  });

  it('고지서는 해 뜬 뒤~11:00에 아침 책상(N3, 겨울은 07:30부터 N3-5), 그 밖은 지금 그림이다. 백지 고지서(N3-2)는 쓰지 않는다', () => {
    expect(phoneArtAt(billsArt, 'home', h(5), 'spring')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'home', h(7, 29), 'winter')).toBe(billsArt);
    expect(phoneArtAt(billsArt, 'home', h(7, 30), 'winter')).toBe(billsMorningWinterArt);
    expect(phoneArtAt(billsArt, 'home', h(10, 59), 'winter')).toBe(billsMorningWinterArt);
    expect(billsMorningArt).not.toBe(blankBillsArt);
    expect(phoneArtAt(billsArt, 'office', h(10, 59), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'office', h(11), 'summer')).toBe(billsArt);
    expect(phoneArtAt(billsArt, 'home', h(21), 'autumn')).toBe(billsArt);
    expect(phoneArtAt(billsArt, 'home', h(4, 30), 'autumn')).toBe(billsArt);
  });

  it('고른 판끼리는 같은 갈래이고, 다른 그림(은퇴 뒤 집 휴대폰 등)은 바꾸지 않는다', () => {
    expect(phoneArtAt(messagesOfficeArt, 'home', h(22), 'spring')).toBe(messagesArt);
    expect(phoneArtAt(billsMorningArt, 'home', h(22), 'spring')).toBe(billsArt);
    expect(phoneArtFamily(messagesMorningArt)).toBe('messages');
    expect(phoneArtFamily(billsMorningArt)).toBe('bills');
    expect(phoneArtFamily(billsMorningWinterArt)).toBe('bills');
    expect(phoneArtFamily(messagesMorningWinterArt)).toBe('messages');
    expect(phoneArtAt(messagesMorningWinterArt, 'home', h(22), 'winter')).toBe(messagesArt);
    for (const url of [messagesHomeArt, parkArt]) {
      expect(phoneArtFamily(url)).toBeUndefined();
      expect(phoneArtAt(url, 'office', h(10), 'spring')).toBe(url);
    }
  });
});
