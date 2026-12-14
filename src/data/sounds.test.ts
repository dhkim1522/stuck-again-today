// 효과음 데이터가 말이 되는지만 본다. 실제 크기·딸깍은 src/tools/soundcheck.ts로 잰다.

import { describe, expect, it } from 'vitest';
import { MASTER_VOLUME, SOUNDS } from './sounds.ts';

const sceneSeconds = new Map([['driveStart', 3], ['driveRain', 3], ['gallop', 4]]);

describe('효과음 데이터', () => {
  it('전체 음량은 작게', () => {
    expect(MASTER_VOLUME).toBeGreaterThan(0);
    expect(MASTER_VOLUME).toBeLessThanOrEqual(0.3);
  });

  for (const [id, def] of Object.entries(SOUNDS)) {
    it(`${id}: 음마다 길이·크기·높이가 들을 수 있는 범위`, () => {
      expect(def.tones.length).toBeGreaterThan(0);
      for (const t of def.tones) {
        expect(t.at).toBeGreaterThanOrEqual(0);
        expect(t.dur).toBeGreaterThan(0.02);
        expect(t.vol).toBeGreaterThan(0);
        expect(t.vol).toBeLessThanOrEqual(1);
        if (t.release !== undefined) {
          expect(t.release).toBeGreaterThan(0);
          const attack = t.attack ?? Math.min(0.015, Math.max(0.004, t.dur / 10));
          expect(attack + t.release).toBeLessThanOrEqual(t.dur);
        }
        if (t.noiseFilter) {
          expect(t.wave).toBe('noise');
          expect(t.noiseFilter.freq).toBeGreaterThan(0);
          expect(t.noiseFilter.q).toBeGreaterThan(0);
        }
        if (t.wave !== 'noise') {
          expect(t.freq).toBeGreaterThanOrEqual(40);
          expect(t.freq).toBeLessThanOrEqual(8000);
          if (t.to !== undefined) {
            expect(t.to).toBeGreaterThanOrEqual(40);
            expect(t.to).toBeLessThanOrEqual(8000);
          }
        }
      }
    });

    it(`${id}: 예정된 시간 안에 끝난다`, () => {
      const end = Math.max(...def.tones.map((t) => t.at + t.dur));
      const period = 'period' in def ? def.period : undefined;
      const expected = sceneSeconds.get(id);
      if (period) expect(end).toBeLessThan(period);
      else if (expected) expect(end).toBeCloseTo(expected);
      else expect(end).toBeLessThanOrEqual(2);
    });
  }
});
