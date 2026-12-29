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
  it('사무실에서 여는 고지서 그림은 시각과 상관없이 창이 없는 사무실 책상의 표(O1)다. 월말 표 카드와 진짜 고지서 카드가 같다', () => {
    const sheets = '/art/lifeSheetsOffice.webp';
    for (const minute of [h(8), h(10, 59), h(14), h(17, 29), h(17, 30), h(17, 59)]) {
      for (const season of ['spring', 'winter'] as const) expect(phoneArtAt(billsArt, 'office', minute, season), `${season} ${minute}`).toBe(sheets);
    }
    // 사무실이 아니면 해 뜬 뒤~노을 끝 전은 낮빛 책상(N3-4), 그 밖은 밤 책상이다
    expect(phoneArtAt(billsArt, 'home', h(10), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'home', h(15), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'commute', h(7, 40), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'commuteHome', h(18, 10), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'home', h(21), 'summer')).toBe(billsArt);
    // 같은 갈래라 이야기 카드는 연 때의 그림을 그대로 둔다
    expect(phoneArtFamily(sheets)).toBe('bills');
  });

  it('사무실 책상의 표(O1) 설명은 진짜 고지서 카드에도 맞게 보이는 것만 적는다', () => {
    const gas = LIFE_CARDS.find(card => lifeIllustrations[card.id]?.scene === 'lifeBills')!;
    expect(lifeCardArt(gas, { place: 'office', minute: h(14), season: 'summer' })).toEqual({ url: '/art/lifeSheetsOffice.webp', alt: timedIllustrations.lifeSheetsOffice });
    expect(timedIllustrations.lifeSheetsOffice).not.toMatch(/고지서|월말|명세서/);
  });

  it('월말 표 카드 다섯 장은 고지서 그림을 빌려 쓰는 사무실 단계 카드다', () => {
    const ids = Object.entries(CAREER_CARDS).filter(([, card]) => card.art === billsArt).map(([id]) => id);
    expect(ids).toEqual(['career-month-end', 'career-coworker', 'career-revise', 'career-offer', 'career-handover']);
    for (const id of ids) expect(isCareerStep(id), id).toBe(true);
    for (const [id, card] of Object.entries(CAREER_CURRENT_OWNER_CARDS)) if (card.art === billsArt) expect(isCareerStep(id), id).toBe(true);
  });

  it('명세서 그림 카드는 사무실이면 사무실 책상(O2), 사무실이 아니면 해 뜬 뒤~노을 끝 전에 낮 책상(O3, 겨울 O4), 그 밖은 밤 책상(겨울 O5)이고 설명도 그 그림 것이다', () => {
    const finance = [...LIFE_CARDS, ...LIFE_CARDS_V3].filter(card => (lifeIllustrations[card.id] ?? (card as { art?: { scene: string } }).art)?.scene === 'lifeFinance');
    expect(finance.map(card => card.id).sort()).toEqual(['annual-leave-pay', 'bonus', 'overtime-pay', 'tax-refund']);
    for (const card of finance) {
      const now = lifeCardArt(card);
      expect(lifeCardArt(card, { place: 'office', minute: h(14), season: 'winter' }), card.id).toEqual({ url: '/art/lifeFinanceOffice.webp', alt: timedIllustrations.lifeFinanceOffice });
      const winterNight = { url: '/art/lifeFinanceWinter.webp', alt: timedIllustrations.lifeFinanceWinter };
      const office = { url: '/art/lifeFinanceOffice.webp', alt: timedIllustrations.lifeFinanceOffice };
      expect(lifeCardArt(card, { place: 'office', minute: h(17, 30), season: 'winter' }), card.id).toEqual(office);
      expect(lifeCardArt(card, { place: 'office', minute: h(8), season: 'summer' }), card.id).toEqual(office);
      // 겨울 출근길 07:30~08:00은 해가 뜬 뒤라 낮 책상의 겨울 판(O4)이다
      expect(lifeCardArt(card, { place: 'commute', minute: h(7, 40), season: 'winter' }), card.id).toEqual({ url: '/art/lifeFinanceMorningWinter.webp', alt: timedIllustrations.lifeFinanceMorningWinter });
      expect(lifeCardArt(card, { place: 'home', minute: h(7, 40), season: 'winter' }), card.id).toEqual({ url: '/art/lifeFinanceMorningWinter.webp', alt: timedIllustrations.lifeFinanceMorningWinter });
      expect(lifeCardArt(card, { place: 'home', minute: h(7, 10), season: 'winter' }), card.id).toEqual(winterNight);
      // 겨울 노을(16:50~17:40) 동안은 낮 책상이고 노을이 끝나면 밤 책상이다
      expect(lifeCardArt(card, { place: 'home', minute: h(16, 50), season: 'winter' }), card.id).toEqual({ url: '/art/lifeFinanceMorningWinter.webp', alt: timedIllustrations.lifeFinanceMorningWinter });
      expect(lifeCardArt(card, { place: 'home', minute: h(17, 40), season: 'winter' }), card.id).toEqual(winterNight);
      // 겨울 퇴근길 18:10은 노을이 끝난 뒤라 밤 책상이다
      expect(lifeCardArt(card, { place: 'commuteHome', minute: h(18, 10), season: 'winter' }), card.id).toEqual(winterNight);
      expect(lifeCardArt(card, { place: 'home', minute: h(19, 39), season: 'summer' }), card.id).toEqual({ url: '/art/lifeFinanceMorning.webp', alt: timedIllustrations.lifeFinanceMorning });
      expect(lifeCardArt(card, { place: 'home', minute: h(19, 40), season: 'summer' }), card.id).toEqual(now);
      expect(lifeCardArt(card, { place: 'home', minute: h(21), season: 'summer' }), card.id).toEqual(now);
      // 여름 퇴근길 18:10은 노을 끝 전이라 낮 책상(O3)이다
      expect(lifeCardArt(card, { place: 'commuteHome', minute: h(18, 10), season: 'summer' }), card.id).toEqual({ url: '/art/lifeFinanceMorning.webp', alt: timedIllustrations.lifeFinanceMorning });
    }
    // 고지서 그림 카드도 같은 함수로 고른다. 겨울 밤 책상은 O6다
    const other = LIFE_CARDS.find(card => lifeIllustrations[card.id]?.scene === 'lifeBills')!;
    expect(lifeCardArt(other, { place: 'home', minute: h(21), season: 'winter' })).toEqual({ url: '/art/lifeBillsWinter.webp', alt: timedIllustrations.lifeBillsWinter });
    expect(lifeCardArt(other, { place: 'home', minute: h(21), season: 'summer' })).toEqual(lifeCardArt(other));
    expect(phoneArtAt(billsArt, 'home', h(21), 'winter')).toBe('/art/lifeBillsWinter.webp');
  });
});
