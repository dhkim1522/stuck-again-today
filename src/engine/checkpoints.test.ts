import { describe, expect, it } from 'vitest';
import { dataFingerprint } from './checkpoints.ts';
import { createEventSource } from './events.ts';
import { World } from './world.ts';

const make = () => new World({ seed: '가', events: createEventSource() });

describe('미리 계산해 둔 아침 상태', () => {
  it('아침 상태에서 시작해도 첫날부터 계산한 것과 1분 단위까지 같다', () => {
    const full = make();
    const saved = JSON.parse(JSON.stringify([full.checkpoint(20), full.checkpoint(40)]));
    const late = make();
    late.addCheckpoints(saved);
    for (const n of [40, 41, 47, 25]) {
      const a = full.day(n);
      const b = late.day(n);
      expect(b.news.map((x) => x.id)).toEqual(a.news.map((x) => x.id));
      for (const id of Object.keys(a.stocks)) expect(Array.from(b.stocks[id]!.prices)).toEqual(Array.from(a.stocks[id]!.prices));
      expect(late.storyAt(n)).toEqual(full.storyAt(n));
    }
  });
  it('꼬리표: 시드가 다르면 다르고, 같으면 같다', () => {
    expect(dataFingerprint('가')).toBe(dataFingerprint('가'));
    expect(dataFingerprint('가')).not.toBe(dataFingerprint('나'));
  });
});
