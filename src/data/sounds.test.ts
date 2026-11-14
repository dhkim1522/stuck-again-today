// 효과음 데이터가 말이 되는지만 본다. 실제 크기·딸깍은 src/tools/soundcheck.ts로 잰다.

import { describe, expect, it } from 'vitest';
import { MASTER_VOLUME, SOUNDS } from './sounds.ts';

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

    it(`${id}: 길이가 알맞다 (음이 걸린 시간은 2초 안. 끝은 줄어들며 사라져 들리는 길이는 더 짧다. 알람은 한 바퀴 안에 끝남)`, () => {
      const end = Math.max(...def.tones.map((t) => t.at + t.dur));
      const period = 'period' in def ? def.period : undefined;
      if (period) expect(end).toBeLessThan(period);
      else expect(end).toBeLessThanOrEqual(2);
    });
  }
});
