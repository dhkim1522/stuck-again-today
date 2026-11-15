import { describe, expect, it, vi } from 'vitest';

// 화면 확인용 주소 꼬리표: -art.<사건 id>.<단계>는 사건 id에 하이픈이 있어도 된다
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });

async function read(hash: string) {
  vi.stubGlobal('location', { hash });
  vi.resetModules();
  const G = await import('./game.ts');
  return { art: G.devArt, flags: G.devFlags };
}

describe('화면 확인 주소 꼬리표', () => {
  it('하이픈 든 사건 id를 한 덩어리로 읽고, 나머지 꼬리표는 그대로', async () => {
    expect(await read('#1410-d40-art.political-theme.deny-seen-still')).toEqual({ art: { tpl: 'political-theme', stage: 'deny' }, flags: ['d40', 'seen', 'still'] });
    expect(await read('#1410-d40-art.ceo-gaffe-still')).toEqual({ art: { tpl: 'ceo-gaffe', stage: undefined }, flags: ['d40', 'still'] });
    // earnings와 earnings-shock처럼 앞이 같으면 긴 쪽
    expect((await read('#1410-art.earnings-shock.announce')).art).toEqual({ tpl: 'earnings-shock', stage: 'announce' });
    expect(await read('#1410-d40-art.earnings.miss-still')).toEqual({ art: { tpl: 'earnings', stage: 'miss' }, flags: ['d40', 'still'] });
    expect(await read('#1410-open-hold-s0')).toEqual({ art: null, flags: ['open', 'hold', 's0'] });
  });
});

describe('처음 시작 화면의 골목', () => {
  it('눈 오는 날이면 눈 판, 겨울이면 겨울 판, 아니면 그대로', async () => {
    vi.stubGlobal('location', { hash: '' });
    vi.resetModules();
    const G = await import('./game.ts');
    expect(G.alleyScene('autumn', 'clear')).toBe('dayAlley');
    expect(G.alleyScene('winter', 'clear')).toBe('dayAlleyWinter');
    expect(G.alleyScene('winter', 'snow')).toBe('dayAlleySnow');
    expect(G.alleyScene('autumn', 'snow')).toBe('dayAlleySnow');
    expect(G.alleyScene('spring', 'clear')).toBe('dayAlleySpring');
    expect(G.alleyScene('spring', 'rain')).toBe('dayAlleySpring');
    expect(['dayAlley', 'dayAlleyWinter', 'dayAlleySnow', 'dayAlleySpring']).toContain(G.startScene());
    vi.stubGlobal('location', { hash: '#start-spring' });
    expect(G.startScene()).toBe('dayAlleySpring');
    vi.stubGlobal('location', { hash: '#start-snow' });
    expect(G.startScene()).toBe('dayAlleySnow');
    vi.stubGlobal('location', { hash: '#start-winter' });
    expect(G.startScene()).toBe('dayAlleyWinter');
  });
});
