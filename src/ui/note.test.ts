import { describe, expect, it, vi } from 'vitest';

// 브라우저 대신: 주소와 저장소, 기기의 움직임 설정만 흉내 낸다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {} }));
const G = await import('./game.ts');
const { hasNewDiary, openingTab, seeNoteTab } = await import('./note.ts');
const { onMotionChange, reducedMotion, setReducedMotion } = await import('./motion.ts');
const { sync } = await import('../engine/player.ts');

describe('수첩: 칸과 일기 빨간 점', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 16, 10, 0));
  const g = G.start('물개');
  const d0 = g.clock.game.day;

  it('처음에는 살림, 결산이 없으면 빨간 점도 없다', () => {
    expect(hasNewDiary(g)).toBe(false);
    expect(openingTab(g)).toBe('home');
  });

  it('20시 결산이 나오면 새 일기: 수첩을 열면 일기부터, 일기를 보면 점이 꺼진다', () => {
    sync(g.account, G.world, { day: d0, minute: 20 * 60 + 5 });
    expect(hasNewDiary(g)).toBe(true);
    expect(openingTab(g)).toBe('diary');
    seeNoteTab(g, 'diary');
    expect(hasNewDiary(g)).toBe(false);
  });

  it('새 일기가 없으면 마지막에 본 칸', () => {
    seeNoteTab(g, 'dex');
    expect(openingTab(g)).toBe('dex');
    // 다른 칸을 보는 동안 다음 날 결산이 나와도 점은 켜진다
    sync(g.account, G.world, { day: d0 + 1, minute: 20 * 60 + 5 });
    expect(hasNewDiary(g)).toBe(true);
    expect(openingTab(g)).toBe('diary');
  });
});

describe('움직임 줄이기', () => {
  it('고른 적이 없으면 기기 설정을 따르고, 고르면 그 값 (이 브라우저에 기억)', () => {
    expect(reducedMotion()).toBe(true); // 기기가 줄이기
    let calls = 0;
    const off = onMotionChange(() => calls++);
    setReducedMotion(false);
    expect(reducedMotion()).toBe(false);
    expect(store.get('stuck-again-today:motion')).toBe('off');
    setReducedMotion(true);
    expect(reducedMotion()).toBe(true);
    expect(calls).toBe(2);
    off();
  });
});
