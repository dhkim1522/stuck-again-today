import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE } from '../data/lifeCards.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { addFlow } from '../engine/account/state.ts';
import { chooseCard, dailyRecord, loadAccount, saveAccount, sync } from '../engine/player.ts';
import { purchaseWardrobeItem } from '../engine/wardrobePurchase.ts';

vi.mock('../edition.ts', async importOriginal => ({
  ...await importOriginal<typeof import('../edition.ts')>(),
  chapterEdition: true,
}));
vi.mock('./shareCard.ts', () => ({ drawStatementIcon() {} }));
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { newGame } = await import('./game.ts');
const { SettleModal } = await import('./Settle.tsx');

function firstDinner() {
  const game = newGame('결산 검수', TIME.playerStartDate);
  const day = game.account.startDay;
  game.account.firstDayDinner = true;
  const dinner = { day, minute: COWORKER_DINNER_MINUTE };
  sync(game.account, game.world, dinner);
  const card = game.account.cards.find(c => c.card === COWORKER_DINNER_ID)!;
  return { game, dinner, card };
}

function settlement(game: ReturnType<typeof newGame>, t = { day: game.account.startDay, minute: TIME.afterClose }) {
  game.account = loadAccount(saveAccount(game.account));
  const rec = dailyRecord(game.account, game.account.startDay)!;
  return renderToStaticMarkup(createElement(SettleModal, { game, t, rec, covered: false, onClose() {} }));
}

it('첫날 저녁 참석은 예전 저장의 실제 지출을 같은 사건 줄에 표시한다', () => {
  const { game, dinner, card } = firstDinner();
  expect(chooseCard(game.account, card.key, 0, dinner)).toBe(true);
  const entry = game.account.ledger.find(e => e.card === card.card)!;
  game.account.cash += -24_500 - entry.amount;
  game.account.flow += -24_500 - entry.amount;
  entry.amount = -24_500;
  delete game.account.firstDayDinner;
  sync(game.account, game.world, { ...dinner, minute: TIME.afterClose });

  const html = settlement(game);
  expect(html).toMatch(/오늘 있었던 일<\/span>.*동기와 저녁을 먹었다<\/span><span[^>]*>-24,500원<\/span>/);
  expect(html).not.toContain('동기가 저녁을 먹자고 했다');
});

it.each([[1200, '20:00'], [1228, '20:28']])('마감 시각부터 고른 저녁의 실제 시각과 비용을 장 마감 합계 아래에서 읽을 수 있다 (%i)', (minute, label) => {
  const { game, dinner, card } = firstDinner();
  const at = { day: dinner.day, minute };
  sync(game.account, game.world, at);
  const closed = dailyRecord(game.account, dinner.day)!;
  expect(chooseCard(game.account, card.key, 0, at)).toBe(true);
  expect(game.account.cash).toBe(closed.cash - 28_000);
  const html = settlement(game, at);
  expect(html).toContain('20:00 장 마감');
  expect(html).toContain(`${label} · -28,000원`);
  expect(html).toContain(closed.cash.toLocaleString('ko-KR') + '원');
  expect(html).not.toContain('생활 지출');
});

it('첫 아침과 마감 전 옷값을 포함하며 마감 시각부터 산 옷값과 첫 아침 생활비는 제외한다', () => {
  const game = newGame('결산 검수', TIME.playerStartDate);
  const day = game.account.startDay;
  game.account.firstDayDinner = true;
  expect(purchaseWardrobeItem(game.account, game.world, { day, minute: MONEY.morningMinute }, 35, [], 'sage-sweatshirt').ok).toBe(true);
  expect(purchaseWardrobeItem(game.account, game.world, { day, minute: TIME.afterClose - 1 }, 35, [], 'burgundy-coach').ok).toBe(true);
  expect(purchaseWardrobeItem(game.account, game.world, { day, minute: TIME.afterClose }, 35, [], 'beige-cap').ok).toBe(true);
  const at = { day, minute: TIME.afterClose + 1 };
  expect(purchaseWardrobeItem(game.account, game.world, at, 45, [], 'khaki-wide-pants').ok).toBe(true);
  const closed = dailyRecord(game.account, day)!;
  expect(closed.cash).toBe(MONEY.startCash - MONEY.livingPerDay - 94_000);
  expect(game.account.cash).toBe(closed.cash - 47_000);
  expect(settlement(game, at)).toMatch(/생활 지출<\/span><span[^>]*>-94,000원<\/span>/);
});

it('20시 정각 결산 전에 자동으로 낸 생활 카드 비용을 포함한다', () => {
  const { game, dinner } = firstDinner();
  const at = { day: dinner.day, minute: TIME.afterClose };
  // 정각의 자동 카드 장부는 같은 시각의 결산 기록보다 먼저 적힌다.
  addFlow(game.account, { ...at, kind: 'card', card: 'phone', amount: -180_000, note: '수리비' });
  sync(game.account, game.world, at);
  expect(settlement(game, at)).toMatch(/생활 지출<\/span><span[^>]*>-180,000원<\/span>/);
});

it('직접 거절한 저녁은 비용을 붙이지 않고 결과를 표시한다', () => {
  const { game, dinner, card } = firstDinner();
  expect(chooseCard(game.account, card.key, 1, dinner)).toBe(true);
  sync(game.account, game.world, { ...dinner, minute: TIME.afterClose });

  expect(settlement(game)).toMatch(/오늘 있었던 일<\/span>.*저녁은 집에서 먹었다<\/span><\/div>/);
});

it('고르지 않거나 다음 날 자동 만료된 저녁은 실제 선택으로 표시하지 않는다', () => {
  const { game, dinner } = firstDinner();
  sync(game.account, game.world, { ...dinner, minute: TIME.afterClose });

  const pending = settlement(game);
  const nextMorning = { day: dinner.day + 1, minute: TIME.preOpen };
  sync(game.account, game.world, nextMorning);
  expect(game.account.cards.find(c => c.card === COWORKER_DINNER_ID)).toMatchObject({ choice: 1, missed: true });
  for (const html of [pending, settlement(game, nextMorning)]) {
    expect(html).not.toMatch(/동기와 저녁을 먹었다|저녁은 집에서 먹었다|동기가 저녁을 먹자고 했다/);
  }
});

it('전날 총자산이 0 이하인 결산(파산 정리)은 손익률을 숨기고, 0보다 크면 실제 비율을 보인다', () => {
  const { game } = firstDinner();
  sync(game.account, game.world, { day: game.account.startDay, minute: TIME.afterClose });
  const rec = dailyRecord(game.account, game.account.startDay)!;
  const render = (before: number, pnl: number) => renderToStaticMarkup(createElement(SettleModal, { game,
    t: { day: rec.day, minute: TIME.afterClose }, rec: { ...rec, before, pnl, pnlRate: before > 0 ? pnl / before : 0 },
    covered: false, onClose() {} }));
  const pnlBlock = (html: string) => html.match(/settle-pnl-label.*?<\/div>/)![0];
  expect(pnlBlock(render(-393_502, -243_170))).not.toContain('%');
  expect(pnlBlock(render(0, -243_170))).not.toContain('%');
  expect(pnlBlock(render(4_000_000, -243_170))).toContain('-6.1%');
});
