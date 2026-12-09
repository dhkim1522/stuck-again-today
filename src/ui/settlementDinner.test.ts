import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE } from '../data/lifeCards.ts';
import { TIME } from '../data/time.ts';
import { chooseCard, dailyRecord, loadAccount, saveAccount, sync } from '../engine/player.ts';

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
