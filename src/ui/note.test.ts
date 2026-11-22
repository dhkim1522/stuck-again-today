import { describe, expect, it, vi } from 'vitest';
import { chapterDeadline } from '../engine/chapterLife.ts';

// 브라우저 대신: 주소와 저장소, 기기의 움직임 설정만 흉내 낸다
const store = new Map<string, string>([['stuck-again-today:motion', 'off']]); // 예전 설정 항목에서 고른 값
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {} }));
const G = await import('./game.ts');
const { hasNewDiary, NOTE_TABS, openingTab, seeNoteTab } = await import('./note.ts');
const { reducedMotion } = await import('./motion.ts');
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

it.each(['goal', 'diary', 'dex'] as const)('2.0은 과거 %s 칸과 새 결산이 있어도 수첩을 자산 내역으로 연다', tab => {
  const g = G.start('생애 수첩');
  const day = g.account.startDay;
  g.life = { chapter: 1, age: 29, startCash: g.account.cash, deadline: chapterDeadline(g.world.calendar, day), facts: [], commit: vi.fn() };
  g.note = { tab, diary: -1 };
  sync(g.account, G.world, { day, minute: 20 * 60 + 5 });
  expect(g.account.days).toHaveLength(1);
  expect(openingTab(g)).toBe('home');
  expect(hasNewDiary(g)).toBe(false);
  seeNoteTab(g, 'home');
  expect(g.note).toEqual({ tab, diary: -1 });
  g.note = undefined;
  seeNoteTab(g, 'home');
  expect(g.note).toBeUndefined();
});

describe('설정이 수첩 밖으로 (2026-11-15)', () => {
  it('예전 저장의 마지막 칸이 설정이면 가계부로 연다', () => {
    const h = G.start('둘');
    h.note = { tab: 'set' as never, diary: -1 };
    expect(openingTab(h)).toBe('home');
  });

  it('칸 넷: 가계부·목표·일기·도감 (친구는 친구 화면으로, 2026-11-16). 목표 칸을 보고 닫으면 다음에도 목표', () => {
    expect(NOTE_TABS).toEqual(['home', 'goal', 'diary', 'dex']);
    const h = G.start('셋');
    seeNoteTab(h, 'goal');
    expect(openingTab(h)).toBe('goal');
  });

  it('설정은 마지막에 본 탭으로 연다 (처음은 게임)', async () => {
    const { keepSetTab, lastSetTab, SET_TABS } = await import('./settings.ts');
    expect(lastSetTab()).toBe('game');
    keepSetTab('sound');
    expect(lastSetTab()).toBe('sound');
    expect(SET_TABS.includes('test')).toBe(G.TEST_TOOLS);
  });
});

describe('움직임 줄이기 (기기 설정만, 2026-11-15)', () => {
  it('기기 설정을 따르고, 예전에 고른 값은 읽지 않는다', () => {
    expect(reducedMotion()).toBe(true); // 기기는 줄이기, 예전에 고른 값은 끔
  });
});
