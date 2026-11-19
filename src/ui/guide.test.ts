import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const { pendingWorldNotice } = await import('./guide.ts');
const { GUIDE, FIRST_DAY } = await import('../data/guide.ts');
const { sync, buy } = await import('../engine/player.ts');
const F = await import('./firstDay.ts');

/** 따라 하기가 고르는 화면 (아무것도 안 떠 있는 장면) */
const scene = (x: Partial<import('./firstDay.ts').Screen> = {}): import('./firstDay.ts').Screen => ({
  blocked: false,
  canWork: false,
  canSleep: false,
  settle: false,
  open: false,
  tab: 'mine',
  view: 'list',
  hold: false,
  speed: true,
  ...x,
});

describe('새 세상 알림', () => {
  it('기존 저장이 갱신된 때만 한 번 보여 준다', () => {
    const g = G.start('물개', false);
    expect(pendingWorldNotice(g)).toBeUndefined();
    g.guide.renewed = G.WORLD;
    expect(pendingWorldNotice(g)?.tag).toBe('새 세상');
    G.markWorldNoticeShown(g);
    expect(pendingWorldNotice(g)).toBeUndefined();
  });

  it('기존 저장에 남은 도움말 기록은 새 알림에 영향을 주지 않는다', () => {
    const g = G.start('둘', false);
    g.guide.seen.push('first-icons', 'first-friends', 'first-credit');
    expect(pendingWorldNotice(g)).toBeUndefined();
    g.guide.renewed = G.WORLD;
    expect(pendingWorldNotice(g)?.id).toBe('new-world');
    expect(GUIDE.map((line) => line.id)).toEqual(['new-world']);
  });
});

describe('첫날 따라 하기', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 17, 9, 0));

  it('단계 이름은 FIRST_DAY와 같다', () => {
    const ids: string[] = ['work', 'phone', 'discover', 'pick', 'buy', 'qty', 'confirm', 'wait', 'clock', 'close', 'speed', 'settle', 'closeSleep', 'sleep'];
    expect(FIRST_DAY.map((s) => s.id)).toEqual(ids);
  });

  it('사기 전: 출근하기 → 폰 → 발견 → 종목 → 매수 → 수량 → 체결, 화면을 되돌리면 단계도 돌아간다', () => {
    const g = G.start('여섯');
    const d0 = g.clock.game.day;
    const morning = { day: d0, minute: 7 * 60 + 10 };
    expect(F.stepNow(g, morning, scene({ canWork: true }))).toBe('work');
    expect(F.stepNow(g, morning, scene())).toBeNull(); // 장이 열리기 전
    const t = { day: d0, minute: 8 * 60 + 5 };
    expect(F.stepNow(g, t, scene())).toBe('phone');
    expect(F.stepNow(g, t, scene({ open: true }))).toBe('discover');
    expect(F.stepNow(g, t, scene({ open: true, tab: 'discover' }))).toBe('pick');
    expect(F.stepNow(g, t, scene({ open: true, tab: 'discover', view: 'stock' }))).toBe('buy');
    expect(F.stepNow(g, t, scene({ open: true, view: 'qty0' }))).toBe('qty');
    expect(F.stepNow(g, t, scene({ open: true, view: 'qty' }))).toBe('confirm');
    // 주문 화면을 닫으면 매수로, 폰을 닫으면 폰 열기로
    expect(F.stepNow(g, t, scene({ open: true, view: 'stock' }))).toBe('buy');
    expect(F.stepNow(g, t, scene())).toBe('phone');
    // 다른 것이 떠 있으면 숨는다
    expect(F.stepNow(g, t, scene({ blocked: true }))).toBeNull();
    // 매수 전에 날이 지나면 다음 날 장이 열린 뒤 폰부터
    expect(F.stepNow(g, { day: d0 + 1, minute: 21 * 60 }, scene())).toBeNull();
    expect(F.stepNow(g, { day: d0 + 1, minute: 9 * 60 }, scene())).toBe('phone');
  });

  it('산 뒤: 기다리기(보유 카드) → 시계 → 배속 → 결산 → 잠자기, 잠들면 끝', () => {
    const g = G.start('일곱');
    const d0 = g.clock.game.day;
    const t = { day: d0, minute: 10 * 60 };
    sync(g.account, G.world, t);
    const id = Object.keys(G.world.day(d0).stocks)[0]!;
    expect(buy(g.account, G.world, t, id, 1).ok).toBe(true);
    expect(F.stepNow(g, t, scene({ open: true, view: 'other' }))).toBeNull(); // 체결 화면
    expect(F.stepNow(g, t, scene({ open: true, view: 'stock', hold: true }))).toBe('wait');
    F.passStep(g, 'wait');
    expect(F.stepNow(g, t, scene({ open: true, view: 'stock', hold: true, speed: false }))).toBe('clock');
    F.passStep(g, 'clock');
    // 배속 단추는 폰을 닫아야 보인다: 폰이 열려 있으면 닫기를 안내한다 (말없이 멈추지 않게)
    expect(F.stepNow(g, t, scene({ open: true, view: 'stock', hold: true, speed: false }))).toBe('close');
    expect(F.stepNow(g, t, scene({ open: true, tab: 'discover', speed: false }))).toBe('close');
    expect(F.stepNow(g, t, scene({ open: true, view: 'qty0', speed: false }))).toBeNull(); // 더 사는 중에는 말 없이
    expect(F.stepNow(g, t, scene())).toBe('speed');
    F.passStep(g, 'speed');
    expect(F.stepNow(g, t, scene())).toBeNull();
    const night = { day: d0, minute: 20 * 60 + 1 };
    expect(F.stepNow(g, night, scene({ settle: true }))).toBe('settle');
    F.passStep(g, 'settle');
    // 결산 뒤 폰이 열려 있으면 잠자기 단추가 안 보이니 닫기를 안내한다
    expect(F.stepNow(g, night, scene({ open: true, speed: false }))).toBe('closeSleep');
    expect(F.stepNow(g, night, scene({ canSleep: true }))).toBe('sleep');
    F.endFirstDay(g, d0);
    expect(F.firstDayOn(g)).toBe(false);
    expect(F.stepNow(g, night, scene({ canSleep: true }))).toBeNull();
  });

  it('산 뒤 미보유 종목에서는 기다리기를 건너뛰고, 결산 뒤에는 잠자기를 먼저 안내한다', () => {
    const g = G.start('여덟');
    const d0 = g.clock.game.day;
    const t = { day: d0, minute: 19 * 60 + 58 };
    sync(g.account, G.world, t);
    const id = Object.keys(G.world.day(d0).stocks)[0]!;
    expect(buy(g.account, G.world, t, id, 1).ok).toBe(true);
    const unheld = scene({ open: true, view: 'stock', hold: false });
    expect(F.stepNow(g, t, unheld)).toBe('clock');
    F.skipWaitIfGone(g, unheld);
    expect(g.guide.firstDay!.done).toContain('wait');
    const night = { day: d0, minute: 20 * 60 + 1 };
    expect(F.stepNow(g, night, scene({ settle: true }))).toBe('settle');
    F.passStep(g, 'settle');
    expect(F.stepNow(g, night, scene({ open: true, view: 'stock', speed: false }))).toBe('closeSleep');
    expect(F.stepNow(g, night, scene({ canSleep: true }))).toBe('sleep');
    F.endFirstDay(g, d0);
    expect(F.stepNow(g, { day: d0 + 1, minute: 7 * 60 }, scene())).toBeNull();
  });

  it('예전부터 하던 사람(따라 하기 없음)에게는 나오지 않는다', () => {
    const g = G.start('아홉', false);
    expect(F.stepNow(g, { day: 0, minute: 7 * 60 + 5 }, scene({ canWork: true }))).toBeNull();
  });
});
