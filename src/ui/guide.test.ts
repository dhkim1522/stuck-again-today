import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const { checkGuides, nextGuide, urgentGuide } = await import('./guide.ts');
const { GUIDE, FIRST_DAY } = await import('../data/guide.ts');
const { dreamReset, sync, buy } = await import('../engine/player.ts');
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

describe('처음 안내', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));

  it('따라 하기 중에는 아이콘·배속 안내를 미루고, 끝난 다음 날 아침에 아이콘(수첩·설정 → 친구) 순서로', () => {
    const g = G.start('물개');
    const d0 = g.clock.game.day;
    checkGuides(g, { day: d0, minute: 7 * 60 + 5 }, { open: false, anim: false, speed: true });
    expect(nextGuide(g)).toBeUndefined();
    F.passStep(g, 'speed');
    F.endFirstDay(g, d0);
    checkGuides(g, { day: d0, minute: 23 * 60 }, { open: false, anim: false, speed: true });
    expect(nextGuide(g)).toBeUndefined();
    checkGuides(g, { day: d0 + 1, minute: 7 * 60 + 5 }, { open: false, anim: false, speed: true });
    expect(nextGuide(g)?.id).toBe('first-icons');
    G.seeGuide(g, 'first-icons');
    expect(nextGuide(g)?.id).toBe('first-friends');
    G.seeGuide(g, 'first-friends');
    checkGuides(g, { day: d0 + 1, minute: 7 * 60 + 5 }, { open: false, anim: false, speed: true });
    expect(nextGuide(g)).toBeUndefined();
  });

  it('따라 하기를 건너뛰었거나 예전부터 하던 사람: 배속 단추가 보일 때 배속 안내 한 번, 연출 중에는 미룬다', () => {
    const h = G.start('둘', false);
    h.guide.seen.push('first-icons', 'first-friends');
    checkGuides(h, { day: h.clock.game.day, minute: 7 * 60 }, { open: false, anim: true, speed: false });
    expect(nextGuide(h)).toBeUndefined();
    checkGuides(h, { day: h.clock.game.day, minute: 9 * 60 }, { open: true, anim: false, speed: false });
    expect(nextGuide(h)).toBeUndefined();
    checkGuides(h, { day: h.clock.game.day, minute: 9 * 60 }, { open: false, anim: false, speed: true });
    expect(nextGuide(h)?.id).toBe('first-speed');
  });

  it('세상이 새로 열린 알림이 가장 먼저', () => {
    const h = G.start('셋', false);
    h.guide.renewed = G.WORLD;
    checkGuides(h, { day: 0, minute: 7 * 60 }, { open: false, anim: false, speed: true });
    expect(nextGuide(h)?.id).toBe('new-world');
    expect(nextGuide(h)?.tag).toBe('새 세상');
    G.seeGuide(h, 'new-world');
    checkGuides(h, { day: 0, minute: 7 * 60 }, { open: false, anim: false, speed: true });
    expect(nextGuide(h)?.id).toBe('first-speed');
  });

  it('자정 넘김, 순간 안내는 한 번만 기다린다', () => {
    const g = G.start('넷', false);
    const d0 = g.clock.game.day;
    checkGuides(g, { day: d0, minute: 24 * 60 + 10 }, { open: false, anim: false });
    expect(g.guidePending).toContain('first-late');
    G.fireGuide(g, 'first-life');
    G.fireGuide(g, 'first-life');
    expect(g.guidePending.filter((x) => x === 'first-life').length).toBe(1);
  });

  it('꿈이었다 뒤에도 본 안내는 다시 보이지 않는다', () => {
    const g = G.start('다섯', false);
    G.seeGuide(g, 'first-icons');
    const t = { day: g.clock.game.day + 1, minute: 9 * 60 };
    sync(g.account, G.world, t);
    dreamReset(g.account, G.world, t);
    g.guidePending = [];
    checkGuides(g, { day: g.account.startDay, minute: 7 * 60 + 5 }, { open: true, anim: false });
    expect(g.guidePending).not.toContain('first-icons');
  });

  it('신용 위험 안내는 기다리는 다른 안내보다 먼저, 떠 있는 안내도 밀어내고 밀린 것은 다시 기다린다', () => {
    const g = G.start('신용', false);
    G.fireGuide(g, 'first-rumor');
    expect(nextGuide(g)?.id).toBe('first-rumor');
    G.seeGuide(g, 'first-rumor');
    expect(urgentGuide(g, 'first-rumor')).toBeUndefined();
    G.fireGuide(g, 'first-life');
    G.fireGuide(g, 'first-credit');
    expect(nextGuide(g)?.id).toBe('first-credit');
    expect(urgentGuide(g, 'first-rumor')?.id).toBe('first-credit');
    G.requeueGuide(g, 'first-rumor');
    G.seeGuide(g, 'first-credit');
    expect(urgentGuide(g, 'first-credit')).toBeUndefined();
    expect(nextGuide(g)?.id).toBe('first-rumor');
  });

  it('안내 이름표는 모두 GUIDE에 있고, 따라 하기와 겹치는 넷은 빠졌다', () => {
    const ids = GUIDE.map((x) => x.id);
    for (const id of ['new-world', 'first-speed', 'first-icons', 'first-friends', 'first-rumor', 'first-official', 'first-limit', 'first-life', 'first-late', 'first-back', 'first-payday', 'first-minus']) expect(ids).toContain(id);
    for (const id of ['first-morning', 'first-phone', 'first-buy', 'first-close']) expect(ids).not.toContain(id);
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

  it('산 뒤 종목 화면을 떠났으면 기다리기는 건너뛰고, 결산을 먼저 봤으면 배속만 남긴다', () => {
    const g = G.start('여덟');
    const d0 = g.clock.game.day;
    const t = { day: d0, minute: 19 * 60 + 58 };
    sync(g.account, G.world, t);
    const id = Object.keys(G.world.day(d0).stocks)[0]!;
    expect(buy(g.account, G.world, t, id, 1).ok).toBe(true);
    F.skipWaitIfGone(g, scene());
    expect(g.guide.firstDay!.done).toContain('wait');
    const night = { day: d0, minute: 20 * 60 + 1 };
    expect(F.stepNow(g, night, scene({ settle: true }))).toBe('settle');
    F.passStep(g, 'settle');
    expect(F.stepNow(g, night, scene({ canSleep: true }))).toBe('speed');
    F.passStep(g, 'speed');
    expect(F.stepNow(g, night, scene({ canSleep: true }))).toBe('sleep');
  });

  it('예전부터 하던 사람(따라 하기 없음)에게는 나오지 않는다', () => {
    const g = G.start('아홉', false);
    expect(F.stepNow(g, { day: 0, minute: 7 * 60 + 5 }, scene({ canWork: true }))).toBeNull();
  });
});
