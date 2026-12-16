import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPhoneTab, savePhoneTab } from './phoneMode.ts';

afterEach(() => vi.unstubAllGlobals());

describe('주식 탭 기억', () => {
  it('같은 브라우저에서 판별로 마지막 탭을 읽는다', () => {
    const preferences = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => preferences.get(key) ?? null,
      setItem: (key: string, value: string) => preferences.set(key, value),
    });

    savePhoneTab('first', 'news');
    savePhoneTab('second', 'mine');
    savePhoneTab('first', 'discover');

    expect(loadPhoneTab('first')).toBe('discover');
    expect(loadPhoneTab('second')).toBe('mine');
    expect(loadPhoneTab('new-run')).toBeUndefined();
  });

  it('알 수 없는 탭이나 저장 공간 오류가 있으면 기본값을 사용하게 한다', () => {
    vi.stubGlobal('localStorage', { getItem: () => 'unknown' });
    expect(loadPhoneTab('first')).toBeUndefined();

    const unavailable = () => { throw new Error('storage unavailable'); };
    vi.stubGlobal('localStorage', { getItem: unavailable, setItem: unavailable });
    expect(loadPhoneTab('first')).toBeUndefined();
    expect(() => savePhoneTab('first', 'news')).not.toThrow();
  });
});
