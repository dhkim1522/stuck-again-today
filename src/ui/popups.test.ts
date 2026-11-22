import { describe, expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';

// 브라우저 대신: 주소와 저장소만 흉내 낸다
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const { dueSettlement, nextCard, scheduledPopupOrder, unseenSettle, settleSeen } = await import('./popups.ts');
const { chooseCard, sync } = await import('../engine/player.ts');
const { todayPnl } = await import('./market.ts');
const { FIRST_WEEK_STORIES } = await import('../data/lifeCards.ts');

describe('저절로 뜨는 것: 생활 카드와 20시 결산', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));
  const g = G.start('물개');
  const d0 = g.clock.game.day;

  it('오늘 뜬 카드는 한 번 보면 다시 뜨지 않는다', () => {
    // 첫 카드가 뜨는 날까지 (시드 live)
    let t = { day: d0, minute: 23 * 60 };
    sync(g.account, G.world, t);
    let c = nextCard(g, t);
    for (let d = d0 + 1; !c && d < d0 + 60; d++) {
      t = { day: d, minute: 23 * 60 };
      sync(g.account, G.world, t);
      c = nextCard(g, t);
    }
    expect(c).toBeDefined();
    if (c!.pending) expect(chooseCard(g.account, c!.key, 0, t)).toBe(true);
    G.markSeen(g, `card:${c!.key}`);
    expect(nextCard(g, t)).toBeUndefined();
  });

  it('고르는 카드는 그날 고를 때까지 뜨고, 날이 지나면 다른 날 화면에 나오지 않는다', () => {
    // 고르는 카드가 뜨는 날을 찾는다 (시드 live)
    let t = { day: g.account.at.day + 1, minute: 23 * 60 };
    let c = undefined as ReturnType<typeof nextCard>;
    for (; t.day < d0 + 90; t = { day: t.day + 1, minute: 23 * 60 }) {
      sync(g.account, G.world, t);
      for (let k = 0; k < 5; k++) {
        const x = nextCard(g, t);
        if (!x || x.pending) {
          c = x;
          break;
        }
        G.markSeen(g, `card:${x.key}`);
      }
      if (c) break;
    }
    expect(c?.pending).toBe(true);
    const evening = { day: t.day, minute: 25 * 60 };
    sync(g.account, G.world, evening);
    expect(nextCard(g, evening)?.key).toBe(c!.key);
    const later = { day: t.day + 1, minute: 9 * 60 };
    sync(g.account, G.world, later);
    expect(nextCard(g, later)?.key).not.toBe(c!.key);
    expect(c!.pending).toBe(false);
    expect(c!.missed).toBe(true);
    expect(chooseCard(g.account, c!.key, 1, later)).toBe(false);
  });

  it('결산은 20시 뒤에 한 번, 본 뒤에 잠잘 수 있다', () => {
    const t = { day: g.account.at.day + 1, minute: 20 * 60 + 30 };
    sync(g.account, G.world, t);
    const rec = unseenSettle(g, t)!;
    expect(rec.day).toBe(t.day);
    expect(dueSettlement(g, { day: t.day, minute: TIME.afterClose - 1 })).toBeUndefined();
    expect(dueSettlement(g, { day: t.day, minute: TIME.afterClose })).toBe(rec);
    expect(dueSettlement(g, { day: t.day + 1, minute: TIME.wakeMinute }, rec)).toBe(rec);
    expect(settleSeen(g, t)).toBe(false);
    G.markSeen(g, `settle:${rec.day}`);
    expect(unseenSettle(g, t)).toBeUndefined();
    expect(settleSeen(g, t)).toBe(true);
    // 결산 뒤에도 오늘 손익은 결산의 값
    expect(todayPnl(g.account, t).rate).toBe(rec.pnlRate);
  });

  it('1월 15일에 밀린 동료 추천을 고르면 모니터 이야기는 다음 거래일에 열린다', () => {
    const player = G.startFirstDay('물개');
    const [tip, monitor] = FIRST_WEEK_STORIES;
    const monitorDay = { day: player.account.startDay + monitor.offset, minute: monitor.minute };
    expect(G.world.calendar.dateOf(monitorDay.day)).toBe('2026-01-15');
    sync(player.account, G.world, monitorDay);
    expect(player.account.cards).toContainEqual(expect.objectContaining({ card: monitor.card, ...monitorDay }));
    const first = nextCard(player, monitorDay)!;
    expect(first.card).toBe(tip.card);
    expect(chooseCard(player.account, first.key, 1, monitorDay)).toBe(true);
    expect(nextCard(player, monitorDay)).toBeUndefined();

    const nextDay = { ...monitorDay, day: monitorDay.day + 1 };
    sync(player.account, G.world, nextDay);
    expect(nextCard(player, nextDay)?.card).toBe(monitor.card);
  });
});

describe('동시에 대기 중인 자동 팝업', () => {
  const chapter = { paused: false, ordering: false, urgentStory: false };

  it('기존판은 이야기와 생활을 속보·결산보다 먼저 보여 준다', () => {
    expect(scheduledPopupOrder()).toEqual(['story', 'life', 'news', 'settlement']);
  });

  it('2.0은 결산을 먼저 보여 주고, 결산이 없으면 이야기를 속보·생활보다 먼저 보여 준다', () => {
    expect(scheduledPopupOrder(chapter)).toEqual(['settlement', 'story', 'news', 'life']);
    expect(scheduledPopupOrder({ ...chapter, urgentStory: true })).toEqual(scheduledPopupOrder(chapter));
  });

  it('2.0 일시 정지 상태는 예정 팝업을 열지 않는다', () => {
    expect(scheduledPopupOrder({ paused: true, ordering: true, urgentStory: true })).toEqual([]);
  });

  it('2.0 주문 중에는 정산·생활을 미루고 첫 속보 시도가 불발되면 다음 후보를 확인한다', () => {
    expect(scheduledPopupOrder({ ...chapter, ordering: true })).toEqual(['news', 'story', 'news']);
    expect(scheduledPopupOrder({ ...chapter, ordering: true, urgentStory: true })).toEqual(['story', 'news', 'story', 'news']);
  });
});
