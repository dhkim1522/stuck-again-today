import { describe, expect, it } from 'vitest';
import { createBackSteps } from './backstep.ts';

/** 접속 전 페이지 → 게임 문서. history.back()은 브라우저가 나중에 끝내고 popstate를 보낸다.
 *  크롬에서 본 대로 back()을 부른 뒤 끝나기 전에 얹은 칸은 그 뒤로 가기에 함께 빠진다. */
function browser() {
  const GAME = 1;
  const entries: unknown[] = ['접속 전 페이지', null];
  let index = GAME;
  let left = false;
  const traversals: (() => void)[] = [];
  const history = {
    get state() { return entries[index]; },
    pushState(data: unknown) {
      entries.splice(index + 1, Infinity, data);
      index++;
    },
    back() {
      const from = index;
      traversals.push(() => {
        entries.length = Math.min(entries.length, from + 1);
        index = from - 1;
        if (index < GAME) left = true;
        else steps.popstate();
      });
    },
  };
  const steps = createBackSteps(history);
  /** 미세 작업(닫기 정리)을 돌리고 쌓인 뒤로 가기를 끝낸다 */
  const settle = async () => {
    for (let round = 0; round < 5; round++) {
      await Promise.resolve();
      while (traversals.length) traversals.shift()!();
    }
  };
  /** 플레이어가 브라우저·안드로이드 뒤로 가기를 누른다 */
  const pressBack = async () => {
    history.back();
    await settle();
  };
  return {
    steps, settle, pressBack, traversals,
    get page() { return left ? 'before' : index === GAME ? 'game' : 'game+'; },
  };
}

function openWindow(b: ReturnType<typeof browser>, level: number, onClose: () => void | boolean = () => {}) {
  const w = { open: true, closes: 0, off: () => {} };
  w.off = b.steps.register(level, () => {
    w.closes++;
    const result = onClose();
    if (result !== false) w.open = false;
    return result;
  });
  return w;
}

describe('뒤로 가기 단계', () => {
  it('창이 닫히는 뒤로 가기가 끝나기 전에 결산이 열려도 결산을 닫으면 게임에 남는다', async () => {
    const b = browser();
    const card = openWindow(b, 4);
    await b.settle();
    expect(b.page).toBe('game+');
    // 20시를 넘겨 생활 카드를 고르자 카드가 닫히고 같은 순간 결산이 열린다
    card.off();
    await Promise.resolve();
    expect(b.traversals).toHaveLength(1);
    const settlement = openWindow(b, 5);
    await b.settle();
    expect(b.page).toBe('game+');
    // 결산의 닫기 단추
    settlement.off();
    await b.settle();
    expect(b.page).toBe('game');
    // 얹은 칸이 남지 않았다: 한 번 더 뒤로 가면 게임을 떠난다
    await b.pressBack();
    expect(b.page).toBe('before');
  });

  it('같은 경합 뒤에 결산을 뒤로 가기로 닫아도 게임에 남고, 그다음 뒤로 가기에서야 게임을 떠난다', async () => {
    const b = browser();
    const card = openWindow(b, 4);
    await b.settle();
    card.off();
    await Promise.resolve();
    const settlement = openWindow(b, 5);
    await b.settle();
    await b.pressBack();
    expect(settlement.closes).toBe(1);
    expect(b.page).toBe('game');
    await b.pressBack();
    expect(b.page).toBe('before');
  });

  it('뒤로 가기가 끝나기 전에 열린 창이 다시 닫히면 칸을 얹지 않는다', async () => {
    const b = browser();
    const card = openWindow(b, 4);
    await b.settle();
    card.off();
    await Promise.resolve();
    const brief = openWindow(b, 5);
    brief.off();
    await b.settle();
    expect(b.page).toBe('game');
    // 얹은 칸이 남지 않았다: 한 번 더 뒤로 가면 게임을 떠난다
    await b.pressBack();
    expect(b.page).toBe('before');
  });

  it('주문 → 종목 → 목록 → 폰을 한 단계씩 닫는다', async () => {
    const b = browser();
    let view: 'list' | 'stock' = 'stock';
    const phone = openWindow(b, 1);
    const stock = openWindow(b, 2, () => { view = 'list'; });
    const order = openWindow(b, 3);
    await b.settle();
    await b.pressBack();
    expect([order.open, stock.open, phone.open]).toEqual([false, true, true]);
    expect(b.page).toBe('game+');
    await b.pressBack();
    expect([stock.open, phone.open, view]).toEqual([false, true, 'list']);
    expect(b.page).toBe('game+');
    await b.pressBack();
    expect(phone.open).toBe(false);
    expect(b.page).toBe('game');
    // 얹은 칸이 남지 않았다: 한 번 더 뒤로 가면 게임을 떠난다
    await b.pressBack();
    expect(b.page).toBe('before');
  });

  it('저장 중 닫기를 보류한 창은 다음 뒤로 가기도 받는다', async () => {
    const b = browser();
    let saving = true;
    const pending = openWindow(b, 5, () => (saving ? false : undefined));
    await b.settle();
    await b.pressBack();
    expect(pending.closes).toBe(1);
    expect(pending.open).toBe(true);
    expect(b.page).toBe('game+');
    saving = false;
    await b.pressBack();
    expect(pending.closes).toBe(2);
    expect(pending.open).toBe(false);
    expect(b.page).toBe('game');
  });

  it('여러 창이 같은 순간에 닫히면 한 번만 정리한다', async () => {
    const b = browser();
    const phone = openWindow(b, 1);
    const stock = openWindow(b, 2);
    await b.settle();
    phone.off();
    stock.off();
    await Promise.resolve();
    expect(b.traversals).toHaveLength(1);
    await b.settle();
    expect(b.page).toBe('game');
    // 얹은 칸이 남지 않았다: 한 번 더 뒤로 가면 게임을 떠난다
    await b.pressBack();
    expect(b.page).toBe('before');
  });

  it('한 창이 닫히며 같은 순간 다른 창이 열리면 방문 기록을 그대로 둔다', async () => {
    const b = browser();
    const first = openWindow(b, 4);
    await b.settle();
    first.off();
    const next = openWindow(b, 4);
    await b.settle();
    expect(b.traversals).toHaveLength(0);
    expect(b.page).toBe('game+');
    await b.pressBack();
    expect(next.closes).toBe(1);
    expect(b.page).toBe('game');
  });

  it('아무것도 열리지 않았으면 뒤로 가기가 게임 앞 페이지로 간다', async () => {
    const b = browser();
    await b.pressBack();
    expect(b.page).toBe('before');
  });
});
