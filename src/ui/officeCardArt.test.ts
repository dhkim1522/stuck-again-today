import { describe, expect, it, vi } from 'vitest';
import billsArt from '../assets/events/lifeBills.jpg';
import billsMorningArt from '../assets/events/lifeBillsMorningWarm.webp';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { LIFE_CARDS_V3 } from '../data/lifeCardsV3.ts';
import { lifeIllustrations, timedIllustrations } from '../data/lifeIllustrations.ts';
import { CAREER_CARDS, CAREER_CURRENT_OWNER_CARDS } from '../data/careerStory.ts';
import { isCareerStep } from '../engine/careerStory.ts';

// 사무실 책상의 월말 표(O1), 명세서의 사무실 낮(O2)·집의 낮(O3, 겨울 O4)·밤(겨울 O5), 고지서 밤(겨울 O6) 원화 (2.1 그림, docs/game-2.0/revamp/6-art-briefs.md).
// 여기서는 주소를 /art/로 바꿔 어느 판이 골라졌는지 본다. 파일이 빠졌을 때의 동작은 lifeCardArt.test.ts가 본다
const ARRIVED = ['lifeSheetsOffice', 'lifeFinanceOffice', 'lifeFinanceMorning', 'lifeFinanceMorningWinter', 'lifeFinanceWinter', 'lifeBillsWinter'];
vi.mock('./watercolor.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('./watercolor.ts')>();
  return { ...real, eventImageUrl: (scene: string) => (ARRIVED.includes(scene) ? `/art/${scene}.webp` : real.eventImageUrl(scene)) };
});
const { phoneArtAt, phoneArtFamily } = await import('./phoneArt.ts');
const { lifeCardArt } = await import('./lifeCardArt.ts');

const h = (hh: number, mm = 0) => hh * 60 + mm;

describe('사무실에서 여는 월말 표·명세서 그림 (원화가 들어온 뒤)', () => {
  it('월말 표 카드는 사무실에서 해 뜬 뒤 17:30 전이면 사무실 책상의 월말 표(O1), 그 밖은 지금 고지서 그림이다', () => {
    const sheets = '/art/lifeSheetsOffice.webp';
    for (const minute of [h(8), h(10, 59), h(14), h(17, 29)]) expect(phoneArtAt(billsArt, 'office', minute, 'spring', true), `${minute}`).toBe(sheets);
    expect(phoneArtAt(billsArt, 'office', h(8), 'winter', true)).toBe(sheets);
    expect(phoneArtAt(billsArt, 'office', h(17, 30), 'spring', true)).toBe(billsArt);
    expect(phoneArtAt(billsArt, 'home', h(10), 'summer', true)).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'home', h(21), 'summer', true)).toBe(billsArt);
    // 진짜 고지서 카드는 사무실에서 열려도 월말 표가 되지 않는다
    expect(phoneArtAt(billsArt, 'office', h(10), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'office', h(14), 'summer')).toBe(billsArt);
    // 같은 갈래라 이야기 카드는 연 때의 그림을 그대로 둔다
    expect(phoneArtFamily(sheets)).toBe('bills');
  });

  it('월말 표 카드 다섯 장은 고지서 그림을 빌려 쓰는 사무실 단계 카드다', () => {
    const ids = Object.entries(CAREER_CARDS).filter(([, card]) => card.art === billsArt).map(([id]) => id);
    expect(ids).toEqual(['career-month-end', 'career-coworker', 'career-revise', 'career-offer', 'career-handover']);
    for (const id of ids) expect(isCareerStep(id), id).toBe(true);
    for (const [id, card] of Object.entries(CAREER_CURRENT_OWNER_CARDS)) if (card.art === billsArt) expect(isCareerStep(id), id).toBe(true);
  });

  it('명세서 그림 카드는 사무실 낮(해 뜬 뒤~17:30)에 사무실 책상(O2), 집에서 해 뜬 뒤~노을 전에 낮 책상(O3, 겨울 O4), 그 밖은 밤 책상(겨울 O5)이고 설명도 그 그림 것이다', () => {
    const finance = [...LIFE_CARDS, ...LIFE_CARDS_V3].filter(card => (lifeIllustrations[card.id] ?? (card as { art?: { scene: string } }).art)?.scene === 'lifeFinance');
    expect(finance.map(card => card.id).sort()).toEqual(['annual-leave-pay', 'bonus', 'overtime-pay', 'tax-refund']);
    for (const card of finance) {
      const now = lifeCardArt(card);
      expect(lifeCardArt(card, { place: 'office', minute: h(14), season: 'winter' }), card.id).toEqual({ url: '/art/lifeFinanceOffice.webp', alt: timedIllustrations.lifeFinanceOffice });
      const winterNight = { url: '/art/lifeFinanceWinter.webp', alt: timedIllustrations.lifeFinanceWinter };
      expect(lifeCardArt(card, { place: 'office', minute: h(17, 30), season: 'winter' }), card.id).toEqual(winterNight);
      expect(lifeCardArt(card, { place: 'home', minute: h(7, 40), season: 'winter' }), card.id).toEqual({ url: '/art/lifeFinanceMorningWinter.webp', alt: timedIllustrations.lifeFinanceMorningWinter });
      expect(lifeCardArt(card, { place: 'home', minute: h(7, 10), season: 'winter' }), card.id).toEqual(winterNight);
      expect(lifeCardArt(card, { place: 'home', minute: h(16, 50), season: 'winter' }), card.id).toEqual(winterNight);
      // 퇴근길에 여는 명세서도 밤 그림 규칙이다
      expect(lifeCardArt(card, { place: 'commuteHome', minute: h(18, 10), season: 'winter' }), card.id).toEqual(winterNight);
      expect(lifeCardArt(card, { place: 'home', minute: h(18, 39), season: 'summer' }), card.id).toEqual({ url: '/art/lifeFinanceMorning.webp', alt: timedIllustrations.lifeFinanceMorning });
      expect(lifeCardArt(card, { place: 'home', minute: h(21), season: 'summer' }), card.id).toEqual(now);
      expect(lifeCardArt(card, { place: 'commuteHome', minute: h(18, 10), season: 'summer' }), card.id).toEqual(now);
    }
    // 고지서 그림 카드도 같은 함수로 고른다. 겨울 밤 책상은 O6다
    const other = LIFE_CARDS.find(card => lifeIllustrations[card.id]?.scene === 'lifeBills')!;
    expect(lifeCardArt(other, { place: 'office', minute: h(14), season: 'winter' })).toEqual({ url: '/art/lifeBillsWinter.webp', alt: timedIllustrations.lifeBillsWinter });
    expect(lifeCardArt(other, { place: 'office', minute: h(14), season: 'summer' })).toEqual(lifeCardArt(other));
    expect(phoneArtAt(billsArt, 'home', h(21), 'winter')).toBe('/art/lifeBillsWinter.webp');
  });
});
