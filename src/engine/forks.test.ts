import { describe, expect, it } from 'vitest';
import { MILESTONES } from '../data/milestones.ts';
import { MONEY } from '../data/money.ts';
import { createEventSource } from './events.ts';
import { chooseFork, dreamReset, livingCosts, newAccount, pendingFork, sceneVariants, stageName, sync } from './player.ts';
import { World } from './world.ts';

const world = new World({ seed: '가', events: createEventSource() }) as never as Parameters<typeof sync>[1];
const tworoom = MILESTONES.find((m) => m.id === 'move-tworoom')!;

describe('자산 단계와 갈림길', () => {
  it('총자산이 처음 단계를 넘은 날 아침에 갈림길이 뜨고, 고를 때까지 남는다', () => {
    const a = newAccount(world, '2026-11-16');
    const d0 = a.startDay;
    sync(a, world, { day: d0, minute: 12 * 60 });
    expect(pendingFork(a)).toBeUndefined();
    a.cash += tworoom.at; // 갑자기 부자가 됐다
    sync(a, world, { day: d0 + 1, minute: 8 * 60 });
    expect(pendingFork(a)?.id).toBe('move-tworoom');
    sync(a, world, { day: d0 + 2, minute: 8 * 60 });
    expect(a.forks!.filter((f) => f.id === 'move-tworoom').length).toBe(1); // 하나만
    expect(stageName(a, world, { day: d0 + 2, minute: 8 * 60 })).toBe(tworoom.name);
  });

  it('"아직"이면 정한 날 뒤 아침에 다시 묻는다', () => {
    const a = newAccount(world, '2026-11-16');
    const d0 = a.startDay;
    a.cash += tworoom.at;
    sync(a, world, { day: d0 + 1, minute: 8 * 60 });
    expect(chooseFork(a, world, 'move-tworoom', 'no', { day: d0 + 1, minute: 8 * 60 })).toBe(true);
    expect(pendingFork(a)).toBeUndefined();
    sync(a, world, { day: d0 + 10, minute: 8 * 60 });
    expect(pendingFork(a)).toBeUndefined();
    sync(a, world, { day: d0 + 30, minute: 8 * 60 }); // 30거래일 > 30일
    expect(pendingFork(a)?.id).toBe('move-tworoom');
  });

  it('"예"면 돈이 나가고, 월세가 오르고, 집 장면이 바뀐다. 꿈이었다면 처음으로', () => {
    const a = newAccount(world, '2026-11-16');
    const d0 = a.startDay;
    a.cash += tworoom.at;
    const t = { day: d0 + 1, minute: 8 * 60 };
    sync(a, world, t);
    const before = a.cash;
    chooseFork(a, world, 'move-tworoom', 'yes', t);
    expect(a.cash).toBe(before + (tworoom.yes.cash ?? 0));
    expect(livingCosts(a).rent).toBe(MONEY.rent + (tworoom.yes.rent ?? 0));
    expect(sceneVariants(a).home).toBe('tworoom');
    // 자산이 줄어도 고른 것은 그대로, 다시 묻지 않는다
    a.cash -= tworoom.at;
    sync(a, world, { day: d0 + 40, minute: 8 * 60 });
    expect(livingCosts(a).rent).toBe(MONEY.rent + (tworoom.yes.rent ?? 0));
    expect(pendingFork(a)).toBeUndefined();
    dreamReset(a, world, { day: d0 + 40, minute: 9 * 60 });
    expect(livingCosts(a).rent).toBe(MONEY.rent);
    expect(sceneVariants(a).home).toBeUndefined();
  });

  it('꺼 둔 갈림길(on: false)은 뜨지 않는다', () => {
    const a = newAccount(world, '2026-11-16');
    a.cash += 100_000_000;
    sync(a, world, { day: a.startDay + 1, minute: 8 * 60 });
    const off = MILESTONES.filter((m) => !m.on).map((m) => m.id);
    for (const f of a.forks ?? []) expect(off).not.toContain(f.id);
  });
});
