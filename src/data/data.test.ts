import { describe, expect, it } from 'vitest';
import { CHARACTERS } from './characters.ts';
import { SECTORS } from './sectors.ts';
import { STOCKS } from './stocks.ts';
import { roundToTick } from '../engine/ticks.ts';

describe('종목 데이터', () => {
  it('100개 이상', () => {
    expect(STOCKS.length).toBeGreaterThanOrEqual(100);
  });
  it('이름표와 이름이 겹치지 않는다', () => {
    expect(new Set(STOCKS.map((s) => s.id)).size).toBe(STOCKS.length);
    expect(new Set(STOCKS.map((s) => s.name)).size).toBe(STOCKS.length);
  });
  it('업종마다 여러 성격이 섞여 있다', () => {
    for (const sec of SECTORS) {
      const list = STOCKS.filter((s) => s.sector === sec.id);
      expect(list.length, sec.name).toBeGreaterThanOrEqual(8);
      expect(new Set(list.map((s) => s.character)).size, sec.name).toBeGreaterThanOrEqual(4);
    }
  });
  it('시작가가 호가 단위에 맞는다', () => {
    for (const s of STOCKS) expect(roundToTick(s.price), s.name).toBe(s.price);
  });
  it('성격이 목록에 있다', () => {
    for (const s of STOCKS) expect(CHARACTERS[s.character], s.name).toBeDefined();
  });
});
