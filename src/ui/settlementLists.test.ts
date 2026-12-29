import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';
import { dailyRecord, sync } from '../engine/player.ts';

vi.mock('../edition.ts', async original => ({
  ...await original<typeof import('../edition.ts')>(), chapterEdition: true,
}));
vi.mock('./calls.ts', () => ({
  dayCalls: () => [{ stock: 'hanbit-semi', firstRumor: true, label: '소문 후', rate: 0.02 }],
}));
vi.mock('./shareCard.ts', () => ({ drawStatementIcon() {} }));
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { newGame } = await import('./game.ts');
const { SettleModal } = await import('./Settle.tsx');

function lists(count: number) {
  const game = newGame('결산', TIME.playerStartDate);
  const t = { day: game.account.startDay, minute: TIME.afterClose };
  sync(game.account, game.world, t);
  const rec = dailyRecord(game.account, t.day)!;
  rec.holdings = ['hanbit-semi', 'woozu-elec', 'mirae-chips', 'saenggak-circuit']
    .slice(0, count).map((stock, i) => ({ stock, qty: 2, close: i ? 90 : 110, change: i ? -0.1 : 0.1 }));
  for (const { stock } of rec.holdings) {
    game.account.ledger.push({ day: t.day, minute: 750, kind: 'sell', stock, qty: 3, amount: 9600, pnl: -400 });
  }
  const html = renderToStaticMarkup(createElement(SettleModal, { game, t, rec, covered: false, onClose() {} }));
  const groups = html.split(/class="summary-details[^"]*"/).slice(1);
  return groups.map(group => group.split('</button>'));
}

it('첫 소문 한 종목도 보유와 매도 모두 합계로 접히고 개별 값은 상세에 남는다', () => {
  const [held, sold] = lists(1);
  expect(held?.[0]).toContain('aria-expanded="false"');
  expect(held?.[0]).toContain('class="up">합계 +10.0%');
  expect(held?.[1]).toContain('한빛반도체');
  expect(sold?.[0]).toContain('aria-expanded="false"');
  expect(sold?.[0]).toContain('<strong>매도</strong>');
  expect(sold?.[0]).toContain('class="down">합계 -400원');
  expect(sold?.[0]).not.toContain('한빛반도체');
  expect(sold?.[1]).toMatch(/한빛반도체.*3주.*-400원.*-4.0%/);
});

it('첫 소문과 네 번째 매도까지 모두 합산하고 양쪽 목록에 남긴다', () => {
  const [held, sold] = lists(4);
  expect(held?.[0]).toContain('class="down">합계 -5.0%');
  expect(sold?.[0]).toContain('합계 -1,600원');
  for (const name of ['한빛반도체', '우주전자', '미래칩스', '생각회로']) {
    expect(held?.[1]).toContain(name);
    expect(sold?.[1]).toContain(name);
  }
});
