import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const { checkGuides, nextGuide } = await import('./guide.ts');
const { GUIDE } = await import('../data/guide.ts');
const { dreamReset, sync } = await import('../engine/player.ts');

describe('처음 안내', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));
  const g = G.start('물개');
  const d0 = g.clock.game.day;

  it('같은 때 둘이면 order 순서로, 한 번 본 것은 다시 뜨지 않는다', () => {
    const t = { day: d0, minute: 7 * 60 + 5 };
    checkGuides(g, t, { open: true, anim: false });
    expect(nextGuide(g)?.id).toBe('first-morning');
    G.seeGuide(g, 'first-morning');
    expect(nextGuide(g)?.id).toBe('first-phone');
    G.seeGuide(g, 'first-phone');
    expect(nextGuide(g)?.id).toBe('first-icons');
    G.seeGuide(g, 'first-icons');
    checkGuides(g, t, { open: true, anim: false });
    expect(nextGuide(g)).toBeUndefined();
  });
  it('기상 연출 중에는 아침 안내를 미룬다, 첫날이 아니면 뜨지 않는다(아이콘 안내는 예전부터 하던 사람에게도 한 번)', () => {
    const h = G.start('둘');
    checkGuides(h, { day: h.clock.game.day, minute: 7 * 60 }, { open: false, anim: true });
    expect(nextGuide(h)).toBeUndefined();
    checkGuides(h, { day: h.clock.game.day + 1, minute: 7 * 60 + 5 }, { open: false, anim: false });
    expect(nextGuide(h)?.id).toBe('first-icons');
    G.seeGuide(h, 'first-icons');
    checkGuides(h, { day: h.clock.game.day + 1, minute: 7 * 60 + 5 }, { open: false, anim: false });
    expect(nextGuide(h)).toBeUndefined();
  });
  it('자정 넘김, 크게 안내는 띄우지 않음, 순간 안내', () => {
    checkGuides(g, { day: d0, minute: 24 * 60 + 10 }, { open: false, anim: false });
    expect(g.guidePending).toContain('first-late');
    g.guide.opens = 3;
    checkGuides(g, { day: d0, minute: 24 * 60 + 10 }, { open: false, anim: false });
    expect(g.guidePending).not.toContain('first-bigmode');
    G.fireGuide(g, 'first-buy');
    G.fireGuide(g, 'first-buy');
    expect(g.guidePending.filter((x) => x === 'first-buy').length).toBe(1);
  });
  it('꿈이었다 뒤에도 본 안내는 다시 보이지 않는다', () => {
    const t = { day: d0 + 1, minute: 9 * 60 };
    sync(g.account, G.world, t);
    dreamReset(g.account, G.world, t);
    g.guidePending = [];
    checkGuides(g, { day: g.account.startDay, minute: 7 * 60 + 5 }, { open: true, anim: false });
    expect(g.guidePending).not.toContain('first-morning');
    expect(g.guidePending).not.toContain('first-phone');
  });
  it('안내 이름표는 모두 GUIDE에 있다', () => {
    const ids = GUIDE.map((x) => x.id);
    for (const id of ['first-morning', 'first-phone', 'first-icons', 'first-rumor', 'first-buy', 'first-official', 'first-limit', 'first-life', 'first-close', 'first-late', 'first-back', 'first-payday', 'first-minus']) expect(ids).toContain(id);
  });
});
