import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// 브라우저 대신: 주소와 저장소만 흉내 낸다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
});
const G = await import('./game.ts');

describe('게임 시계와 저장', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 14, 10, 0)); // 토요일 오전
  });
  afterAll(() => vi.useRealTimers());

  it('처음 시작은 다음 거래일 07:00, 그 뒤로 현실과 같은 속도로 흐른다', () => {
    const g = G.start('물개');
    expect(G.world.calendar.dateOf(g.clock.game.day)).toBe('2026-11-16');
    expect(G.now(g)).toEqual({ day: g.clock.game.day, minute: 7 * 60 });
    vi.advanceTimersByTime(90 * 60_000);
    expect(G.now(g).minute).toBeCloseTo(8 * 60 + 30);
  });

  it('창을 닫았다 열어도 시계와 계좌가 이어진다', () => {
    const g = G.load()!;
    expect(g.name).toBe('물개');
    G.tick(g);
    expect(g.account.ledger.some((e) => e.kind === 'living')).toBe(true);
    vi.advanceTimersByTime(60 * 60_000);
    expect(G.now(G.load()!).minute).toBeCloseTo(9 * 60 + 30);
  });

  it('2배속은 두 배로 흐르고, 바꾼 순간부터 적용된다', () => {
    const g = G.load()!;
    const before = G.now(g).minute;
    G.setSpeed(g, 2);
    vi.advanceTimersByTime(10 * 60_000);
    expect(G.now(G.load()!).minute).toBeCloseTo(before + 20);
  });

  it('잠자기는 다음 거래일 07:00으로, 그날 결산은 끝나 있다', () => {
    const g = G.load()!;
    const day = g.clock.game.day;
    vi.advanceTimersByTime(6 * 60 * 60_000); // 2배속 6시간 → 21시 넘음
    G.goToSleep(g);
    expect(G.now(g)).toEqual({ day: day + 1, minute: 7 * 60 });
    expect(g.account.days.some((d) => d.day === day)).toBe(true);
    expect(G.load()!.clock.game).toEqual({ day: day + 1, minute: 7 * 60 });
  });

  it('시험용: 시간 넘기기와 바로 가기 (지난 시각이면 다음 날)', () => {
    const g = G.load()!;
    const d = G.now(g).day;
    G.skipTo(g, 20 * 60);
    expect(G.now(g)).toEqual({ day: d, minute: 20 * 60 });
    G.skipTo(g, 8 * 60);
    expect(G.now(g)).toEqual({ day: d + 1, minute: 8 * 60 });
    G.skipMinutes(g, 90);
    expect(G.now(g)).toEqual({ day: d + 1, minute: 9 * 60 + 30 });
    G.skipToMorning(g);
    expect(G.now(g)).toEqual({ day: d + 2, minute: 7 * 60 });
    G.setSpeed(g, 60);
    vi.advanceTimersByTime(60_000);
    expect(G.now(g).minute).toBeCloseTo(8 * 60);
  });
});

describe('출근하기 (사용자 결정 2026-11-16)', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 17, 9, 0));
  });
  afterAll(() => vi.useRealTimers());

  it('07:00~08:00에만, 누르면 같은 날 08:00으로 (지난 뒤에는 그대로 흐른다)', () => {
    const g = G.start('출근');
    const day = g.clock.game.day;
    vi.advanceTimersByTime(12 * 60_000);
    expect(G.canGoToWork(G.now(g))).toBe(true);
    const from = G.goToWork(g);
    expect(from).toEqual({ day, minute: 7 * 60 + 12 });
    expect(G.now(g)).toEqual({ day, minute: 8 * 60 });
    expect(G.load()!.clock.game).toEqual({ day, minute: 8 * 60 });
    expect(G.canGoToWork(G.now(g))).toBe(false);
    vi.advanceTimersByTime(5 * 60_000);
    G.goToWork(g);
    expect(G.now(g)).toEqual({ day, minute: 8 * 60 + 5 });
  });
});
