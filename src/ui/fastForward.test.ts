import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// 브라우저 대신: 주소와 저장소만 흉내 낸다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
});
const G = await import('./game.ts');
const F = await import('./fastForward.ts');
const { newsBetween } = await import('./news.ts');
const { loadAccount, saveAccount, sync } = await import('../engine/player.ts');
const { TIME } = await import('../data/time.ts');

/** 그날 at 시각에 세운 새 게임 (시계를 바로 그 시각으로) */
function gameAt(day: number, minute: number, name = '감기') {
  const g = G.start(name, false);
  g.clock = { game: { day, minute }, real: Date.now(), speed: 1 };
  G.tick(g);
  return g;
}

describe('다음 소식까지 감기', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 17, 10, 0));
  });
  afterAll(() => vi.useRealTimers());

  it('감을 수 있는 때는 08:00부터 결산(20:00) 전까지', () => {
    expect(F.canFastForward({ day: 0, minute: 7 * 60 + 59 })).toBe(false);
    expect(F.canFastForward({ day: 0, minute: 8 * 60 })).toBe(true);
    expect(F.canFastForward({ day: 0, minute: 19 * 60 + 59 })).toBe(true);
    expect(F.canFastForward({ day: 0, minute: 20 * 60 })).toBe(false);
  });

  it('멈출 자리는 다음 소식·생활 카드·20:00 결산 중 먼저 오는 것 (여러 날을 훑어 봄)', () => {
    const kinds = new Set<string>();
    for (let day = 0; day < 30; day++) {
      const g = gameAt(day, 8 * 60);
      let t = G.now(g);
      // 하루를 멈출 자리마다 이어서 감아 본다
      for (let k = 0; k < 40 && F.canFastForward(t); k++) {
        const s = F.nextStop(g, t)!;
        kinds.add(s.why);
        expect(s.at.day).toBe(t.day);
        expect(s.at.minute).toBeGreaterThan(t.minute);
        expect(s.at.minute).toBeLessThanOrEqual(TIME.afterClose);
        // 그사이(멈출 자리 바로 전까지)에는 소식이 없다
        expect(newsBetween(t, { day, minute: s.at.minute - 1 })).toEqual([]);
        if (s.why === 'news') expect(newsBetween(t, s.at).length).toBeGreaterThan(0);
        if (s.why === 'settle') expect(s.at.minute).toBe(TIME.afterClose);
        // 그사이 생활 카드도 없다 (카드면 바로 그 분에)
        const copy = loadAccount(saveAccount(g.account));
        sync(copy, G.world, s.at);
        const cards = copy.cards.filter((c) => c.day === day && c.minute > t.minute);
        expect(cards.every((c) => c.minute >= s.at.minute)).toBe(true);
        if (s.why === 'card') expect(cards.some((c) => c.minute === s.at.minute)).toBe(true);
        G.startFastForward(g, s.at, 0);
        t = G.endFastForward(g)!;
        expect(t).toEqual(s.at);
      }
      expect(t.minute).toBe(TIME.afterClose);
    }
    expect([...kinds].sort()).toEqual(['card', 'news', 'settle']);
  });

  it('소식이 결산 뒤에만 있으면 결산에서 멈춘다', () => {
    const g = gameAt(3, 19 * 60 + 59);
    expect(F.nextStop(g, G.now(g))).toEqual({ at: { day: 3, minute: TIME.afterClose }, why: 'settle' });
  });

  it('감는 동안 시계가 부드럽게 가고, 다 감으면 그 시각부터 평소 배속으로 (주가·정산은 평소와 같은 세상)', () => {
    const g = gameAt(5, 9 * 60);
    G.setSpeed(g, 2);
    const from = G.now(g);
    const to = { day: 5, minute: 13 * 60 };
    const ms = F.ffDuration(to.minute - from.minute);
    expect(ms).toBe(240 * F.FF_MS_PER_MINUTE);
    G.startFastForward(g, to, ms);
    vi.advanceTimersByTime(ms / 2);
    const mid = G.now(g);
    expect(mid.minute).toBe(11 * 60); // 가운데는 정확히 반 (처음과 끝만 천천히)
    expect(G.fastForwardDone(g)).toBe(false);
    // 감는 중에 저장하면 감긴 자리까지
    G.save(g);
    expect(JSON.parse(store.get('stuck-again-today')!).clock.game).toEqual(mid);
    vi.advanceTimersByTime(ms / 2);
    expect(G.fastForwardDone(g)).toBe(true);
    expect(G.endFastForward(g)).toEqual(to);
    expect(g.clock.speed).toBe(2);
    expect(g.account.at).toEqual(to);
    // 감은 계좌 = 같은 시각까지 평소대로 흐른 계좌
    const plain = loadAccount(saveAccount(gameAt(5, 9 * 60, '평소').account));
    sync(plain, G.world, to);
    expect(g.account.ledger.filter((e) => e.day === 5)).toEqual(plain.ledger.filter((e) => e.day === 5));
    expect(g.account.cards.filter((c) => c.day === 5)).toEqual(plain.cards.filter((c) => c.day === 5));
    vi.advanceTimersByTime(60_000);
    expect(G.now(g).minute).toBe(13 * 60 + 2);
  });

  it('시작 분에 소수가 있어도 끝까지 감으면 정확히 목적지에서 끝난다 (여러 배속)', () => {
    for (const [i, speed] of [1, 2, 4, 6].entries()) {
      const day = 8 + i;
      const g = gameAt(day, 9 * 60);
      g.clock = { ...g.clock, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
      G.setSpeed(g, speed);
      // 한 분의 일부만 흘러 시작 분이 소수가 된다
      vi.advanceTimersByTime(TIME.chapterMsPerGameMinuteAt1x * 0.37 / speed);
      const from = G.now(g);
      expect(from.minute % 1).not.toBe(0);
      const to = { day, minute: 13 * 60 };
      const ms = F.ffDuration(Math.ceil(to.minute - from.minute));
      G.startFastForward(g, to, ms);
      for (let step = 0; step < 10; step++) {
        vi.advanceTimersByTime(ms / 10);
        expect(G.now(g).minute).toBeLessThanOrEqual(to.minute);
      }
      expect(G.now(g)).toEqual(to);
      expect(G.fastForwardDone(g)).toBe(true);
      expect(G.endFastForward(g)).toEqual(to);
      expect(g.clock.speed).toBe(speed);
    }
  });

  it('화면 확인용으로 멈춘 감기는 끝까지 가도 끝난 것으로 치지 않는다', () => {
    const g = gameAt(12, 10 * 60);
    vi.advanceTimersByTime(37_000);
    const to = { day: 12, minute: 15 * 60 };
    G.startFastForward(g, to, 1000, 1);
    expect(G.now(g)).toEqual(to);
    expect(G.fastForwardDone(g)).toBe(false);
    G.startFastForward(g, to, 1000, 0.5);
    vi.advanceTimersByTime(5000);
    expect(G.fastForwardDone(g)).toBe(false);
    G.endFastForward(g);
  });

  it('감는 중에 멈추면(폰을 열거나 화면을 누름) 그 자리에서 평소 배속으로', () => {
    const g = gameAt(6, 10 * 60);
    G.startFastForward(g, { day: 6, minute: 16 * 60 }, 2000);
    vi.advanceTimersByTime(1000);
    const at = G.endFastForward(g)!;
    expect(at.minute).toBe(13 * 60);
    expect(g.ff).toBeUndefined();
    vi.advanceTimersByTime(60_000);
    expect(G.now(g).minute).toBe(13 * 60 + 1);
    // 배속을 누르거나 시험 도구로 넘겨도 감기는 끝난다
    G.startFastForward(g, { day: 6, minute: 16 * 60 }, 2000);
    G.setSpeed(g, 4);
    expect(g.ff).toBeUndefined();
  });

  it('감는 시간: 1분에 8ms, 0.6초 ~ 3초', () => {
    expect(F.ffDuration(10)).toBe(600);
    expect(F.ffDuration(100)).toBe(800);
    expect(F.ffDuration(12 * 60)).toBe(3000);
  });
});
