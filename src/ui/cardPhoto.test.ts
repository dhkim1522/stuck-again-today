import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const P = await import('./cardPhoto.ts');
const M = await import('./moments.ts');
const { eventArtFor } = await import('../data/eventArt.ts');
const { CARD_CAR, CARD_DEFAULT } = await import('../data/scenes.ts');
const { sync } = await import('../engine/player.ts');
const { stockOf } = await import('./market.ts');

describe('결산 카드의 붙인 사진', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 7, 10, 0));
  const g = G.start('물개');
  const end = { day: g.clock.game.day + 12, minute: 23 * 60 };
  sync(g.account, G.world, end);
  const days = g.account.days;

  it('자르는 자리: 장면 목록의 card, Two·Car 판은 붙이기 전 이름, 없으면 기본', () => {
    expect(P.cardCrop('specialBigLoss')).toEqual([27, 162]);
    expect(P.cardCrop('specialLimitUpWinterCar')).toEqual([14, 106]);
    expect(P.cardCrop('nightRainWinterBad')).toEqual(CARD_DEFAULT);
    expect(P.cardCrop('없는장면')).toEqual(CARD_DEFAULT);
  });

  it('차 안 퇴근길(이름 끝 Car)은 붙이기 전 줄에 card가 없으면 CARD_CAR, 있으면 그 값', () => {
    expect(P.cardCrop('nightClearCar')).toEqual(CARD_CAR);
    expect(P.cardCrop('nightRainWinterBadCar')).toEqual(CARD_CAR);
    expect(P.cardCrop('specialLimitUpDuskCar')).toEqual([14, 106]);
  });

  it('가진 종목도 특별 장면도 없으면 그날 저녁의 퇴근길 장면', () => {
    expect(days.length).toBeGreaterThan(5);
    for (const rec of days) {
      const p = P.cardPhoto(g, rec);
      expect(p.kind).toBe('dot');
      expect(p.scene).toMatch(/^night/);
      expect(['퇴근길', '비 오는 퇴근길', '눈 오는 퇴근길']).toContain(p.cap);
      // 날씨와 사진 설명이 맞는다
      if (p.cap === '비 오는 퇴근길') expect(p.scene).toMatch(/Rain/);
      if (p.cap === '눈 오는 퇴근길') expect(p.scene).toMatch(/Snow/);
    }
  });

  it('그날 가진 종목에 그림 있는 소문·공식 발표가 있으면 그 수채화 (종목 이름 + 사건 이름). 시장 전체 사건은 안 붙인다', () => {
    let tried = 0;
    for (const rec of days) {
      const news = G.world.day(rec.day).news.filter((x) => x.stock && (x.tag === '소문' || x.tag === '공식 발표') && x.minute <= 20 * 60 && eventArtFor(x.template, x.stage));
      if (!news.length) {
        // 가진 종목이 없으면 시장 사건이 있어도 수채화가 아니다
        expect(P.cardPhoto(g, { ...rec, holdings: [] }).kind).toBe('dot');
        continue;
      }
      const a = news[0]!;
      const fake = { ...rec, holdings: [{ stock: a.stock!, qty: 1, close: 1, change: 0.05 }] };
      const p = P.cardPhoto(g, fake);
      expect(p.kind).toBe('wc');
      expect(p.cap.startsWith(stockOf(a.stock!).name)).toBe(true);
      expect(p.cap).not.toContain('○○');
      tried++;
    }
    expect(tried).toBeGreaterThan(0);
  });

  it('둘 이상이면 등락이 큰 종목 것', () => {
    for (const rec of days) {
      const ids = [...new Set(G.world.day(rec.day).news.filter((x) => x.stock && (x.tag === '소문' || x.tag === '공식 발표') && x.minute <= 20 * 60 && eventArtFor(x.template, x.stage)).map((x) => x.stock!))];
      if (ids.length < 2) continue;
      const fake = { ...rec, holdings: [{ stock: ids[0]!, qty: 1, close: 1, change: 0.01 }, { stock: ids[1]!, qty: 1, close: 1, change: -0.2 }] };
      expect(P.heldEvent(fake)?.stock).toBe(ids[1]);
      return;
    }
  });

  it('특별 장면이 나온 날은 그 그림 (가진 종목의 사건이 없을 때), 남긴 폰 값과 설명까지', () => {
    const rec = days[days.length - 1]!;
    M.markMoment(g, 'bigLoss', rec.day, { scene: 'specialBigLoss', opt: { amount: '-412,000', rows: [['hanbit-semi', '-12%']] } });
    const p = P.cardPhoto(g, { ...rec, pnl: -380_500, pnlRate: -0.0712, holdings: [] });
    // 폰의 계좌 손익·등락은 장면이 나온 때가 아니라 그날 결산 값 (today-basis.test.ts), 종목 줄은 남긴 그대로
    expect(p).toMatchObject({ kind: 'dot', scene: 'specialBigLoss', x: 27, y: 162, cap: '밤, 천장', opt: { amount: '-380,500', rows: [['hanbit-semi', '-12%']] } });
    // 같은 날 두 번째 특별 장면은 처음 것을 덮지 않는다
    M.markMoment(g, 'payday', rec.day, { scene: 'specialPayday' });
    expect(g.momentShots![rec.day]!.scene).toBe('specialBigLoss');
    // 그림이 없으면 퇴근길로
    expect(P.cardPhoto(g, { ...rec, holdings: [] }, { dot: (s) => !s.startsWith('special'), wc: () => true }).scene).toMatch(/^night/);
  });

  it('남겨 두는 특별 장면은 최근 30일만', () => {
    for (let d = 0; d < 40; d++) M.markMoment(g, 'payday', 1000 + d, { scene: 'specialPayday' });
    const keys = Object.keys(g.momentShots!).map(Number);
    expect(keys.length).toBe(30);
    expect(Math.min(...keys)).toBe(1010);
  });
});

describe('상한가 날 하늘에 맞춘 특별 장면과 결산 사진', async () => {
  const { pickScene } = await import('../engine/scenes.ts');
  const { SHOWN_SCENES } = await import('./sceneRedesign.ts');
  const { todayConditions } = await import('../engine/conditions.ts');
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 7, 10, 0));
  const g = G.start('물개');
  sync(g.account, G.world, { day: g.clock.game.day + 3, minute: 23 * 60 });
  // 봄의 평일 40일 (그날 결산은 첫 결산을 날짜만 바꿔 쓴다)
  const base = g.account.days[0]!;
  const days = Array.from({ length: 400 }, (_, i) => base.day + i)
    .map((day) => ({ day, c: todayConditions(G.world, { day, minute: 21 * 60 }, { account: { today: 0, recent: 0 }, playerStartDay: g.account.startDay }) }))
    .filter(({ c }) => c.season === 'spring' && c.weekday >= 1 && c.weekday <= 5)
    .slice(0, 40)
    .map(({ day, c }) => ({ ...base, day, date: c.date }));
  /** 게임(App.tsx)처럼 그 시각에 고른 줄이 특별 장면일 때만 그날의 사진으로 남긴다 */
  const show = (day: number, minute: number, moment: 'upperDay' | 'payday') => {
    const c = todayConditions(G.world, { day, minute }, { account: { today: 0.3, recent: 0.3 }, playerStartDay: g.account.startDay });
    const rule = pickScene(c, SHOWN_SCENES, {}, moment);
    if (rule?.moment) M.markMoment(g, moment, day, { scene: rule.scene });
    return { weather: c.weather, rule };
  };

  it('봄 맑은 날 노을 시각(18:12)은 노을 속 큰 달 골목(A1-5)이고, 그날의 결산 사진이 된다', () => {
    let tried = 0;
    for (const rec of days) {
      g.momentShots = {};
      const { weather, rule } = show(rec.day, 18 * 60 + 12, 'upperDay');
      if (weather !== 'clear') continue;
      expect(rule, rec.date).toMatchObject({ scene: 'specialLimitUpDusk', moment: ['upperDay'] });
      const p = P.cardPhoto(g, { ...rec, holdings: [] });
      expect(p, rec.date).toMatchObject({ scene: 'specialLimitUpDusk', x: 14, y: 106 });
      tried++;
    }
    expect(tried).toBeGreaterThan(0);
  });

  it('노을이 끝난 밤(18:52)이면 큰 달 골목이 그날의 결산 사진이 된다. 비 오는 날은 평소 비 골목과 비 오는 퇴근길', () => {
    const seen = new Set<string>();
    for (const rec of days) {
      g.momentShots = {};
      const { weather, rule } = show(rec.day, 18 * 60 + 52, 'upperDay');
      const p = P.cardPhoto(g, { ...rec, holdings: [] });
      if (weather === 'clear' || weather === 'cloudy') {
        expect(rule?.scene, rec.date).toBe('specialLimitUp');
        expect(p, rec.date).toMatchObject({ scene: 'specialLimitUp', x: 14, y: 106 });
      } else {
        expect(rule?.moment, rec.date).toBeUndefined();
        expect(p.scene, rec.date).not.toMatch(/^special/);
        if (weather === 'rain') expect(p.cap).toBe('비 오는 퇴근길');
      }
      seen.add(weather === 'cloudy' ? 'clear' : weather);
    }
    expect(seen.has('clear')).toBe(true);
  });

  it('월급날 집의 밤은 책상 그림이 사진이 되고 설명은 월급 들어온 밤이다. 비 오는 밤은 비 창 책상, 그 밖은 S1-1 (07:00·퇴근길에는 남기지 않는다)', () => {
    let rainy = 0;
    for (const rec of days) {
      g.momentShots = {};
      show(rec.day, 7 * 60, 'payday');
      show(rec.day, 18 * 60 + 20, 'payday');
      expect(g.momentShots[rec.day], rec.date).toBeUndefined();
      const { weather } = show(rec.day, 21 * 60, 'payday');
      const p = P.cardPhoto(g, { ...rec, holdings: [] });
      if (weather === 'rain') {
        expect(p, rec.date).toMatchObject({ scene: 'specialPayday', x: 27, y: 146, cap: '월급 들어온 밤' });
        rainy++;
      } else expect(p.scene, rec.date).toMatch(/^specialPayday(?:Clear|Snow)/);
    }
    expect(rainy).toBeGreaterThan(0);
  });
});
