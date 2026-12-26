import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LIFE_CARD_SHORTFALL, lifeChoicesShort } from './lifeCardShortfall.ts';

vi.mock('./pixel.ts', () => ({ drawLifeIcon() {} }));
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { LifeCardModal } = await import('./LifeCard.tsx');

describe('생활 카드는 잔액보다 많이 나가는 선택지를 막는다(가7)', () => {
  it('가진 현금보다 많이 나가는 선택지만 막는다', () => {
    const fund = [{ cash: -500000 }, { cash: 0 }];
    expect(lifeChoicesShort(fund, 500000)).toEqual([false, false]);
    expect(lifeChoicesShort(fund, 499999)).toEqual([true, false]);
    expect(lifeChoicesShort(fund, -120000)).toEqual([true, false]);
  });

  it('어느 쪽이든 돈이 나가는 카드는 가장 덜 나가는 선택지를 남긴다', () => {
    const washer = [{ cash: -700000 }, { cash: -200000 }];
    expect(lifeChoicesShort(washer, 300000)).toEqual([true, false]);
    expect(lifeChoicesShort(washer, -50000)).toEqual([true, false]);
    expect(lifeChoicesShort([{ cash: -9000 }, { cash: -9000 }], 0)).toEqual([false, false]);
  });

  const shown = { key: '40:travel-fund', card: 'travel-fund', day: 40, minute: 750, pending: true };
  const render = (cash?: number) => renderToStaticMarkup(createElement(LifeCardModal, {
    t: { day: 40, minute: 760 }, shown, artAt: { place: 'home', minute: 760, season: 'spring', newStory: true }, cash, onChoose: () => {}, onClose: () => {},
  }));

  it('현금이 음수인 날 여행 계 「낸다」는 막히고 부족 문구가 붙는다', () => {
    const html = render(-120000);
    expect(html).toContain(LIFE_CARD_SHORTFALL);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?낸다/);
    expect(html.match(/disabled=""/g)).toHaveLength(1);
  });

  it('현금이 넉넉하거나 잔액을 주지 않으면(옛 판) 그대로다', () => {
    for (const html of [render(2000000), render(undefined)]) {
      expect(html).not.toContain(LIFE_CARD_SHORTFALL);
      expect(html).not.toContain('disabled=""');
    }
  });
});
