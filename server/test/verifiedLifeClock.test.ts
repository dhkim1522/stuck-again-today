// 새 판(life-v3)의 멈추는 시계를 서버가 받아 주는 범위(src/engine/clockRules.ts, handoff/features/v2-1-clock-rules.md).
// 현실보다 늦은 입력은 받고, 앞선 입력은 거부한다. 예전 판(life-v1·life-v2)은 앞뒤 모두 10초 안이어야 한다.
import { describe, expect, it } from 'vitest';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { applyLifeInput, checkClock, freshLife, pausableClock, type VerifiedLife } from '../src/verifiedLife.ts';

const runSeed = '0123456789abcdef0123456789abcdef';
const HOUR = 3_600_000;
/** 새 판 1배속에서 게임 1분에 드는 현실 시간 */
const MINUTE = TIME.chapterMsPerGameMinuteAt1x;
const begin = 1_000_000;

function startRun(generator: 'seeded-v2' | 'seeded-v3') {
  const market = (generator === 'seeded-v3' ? seededLifeMarketsV3 : seededLifeMarketsV2)(runSeed)[0]!;
  const world = openChapterMarket(market).world;
  const fresh: VerifiedLife = { ...freshLife(1, undefined, market), runSeed, marketGenerator: generator };
  const run = applyLifeInput(fresh, { kind: 'start', speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x }, world, begin);
  return { run, world };
}

const later = (run: VerifiedLife, minutes: number) => ({ day: run.clock.day, minute: run.clock.minute + minutes });

describe('새 판의 멈추는 시계', () => {
  it('새 판만 멈추는 시계로 본다', () => {
    expect(pausableClock({ marketGenerator: 'seeded-v3' })).toBe(true);
    expect(pausableClock({ marketGenerator: 'seeded-v2' })).toBe(false);
    expect(pausableClock({ marketGenerator: undefined })).toBe(false);
  });

  it('하루 동안 닫아 두었다가 돌아와 보낸 입력은 받고, 받은 시각에 다시 맞춘다', () => {
    const { run, world } = startRun('seeded-v3');
    // 07:00에 닫고 24시간 뒤 07:20(현실 20분 흐른 셈)에 출근
    const input = { kind: 'work', at: later(run, 20) } as const;
    const received = begin + 24 * HOUR;
    checkClock(run, input, received);
    applyLifeInput(run, input, world, received);
    expect(run.clock).toEqual({ day: input.at.day, minute: TIME.preOpen });
    expect(run.real).toBe(received);
    // 멈춰 있던 시간을 쌓아 둘 수 없다: 받은 뒤 게임 5분이 지나면 시계도 5분(+10초 허용)까지만 앞설 수 있다
    expect(() => checkClock(run, { kind: 'speed', speed: 2, at: later(run, 30) }, received + 5 * MINUTE)).toThrow();
    checkClock(run, { kind: 'speed', speed: 2, at: later(run, 5) }, received + 5 * MINUTE);
    // 늦게 온 입력은 다시 받는다
    checkClock(run, { kind: 'speed', speed: 2, at: later(run, 1) }, received + 2 * HOUR);
  });

  it('현실보다 앞선 입력은 10초를 넘으면 거부한다', () => {
    const { run } = startRun('seeded-v3');
    const ahead = (minutes: number, real: number) => checkClock(run, { kind: 'speed', speed: 2, at: later(run, minutes) }, real);
    ahead(20, begin + 20 * MINUTE);
    ahead(20, begin + 10 * MINUTE);
    expect(() => ahead(20, begin + 9 * MINUTE)).toThrow();
    // 자동 진행이 현실 경과보다 더 흘렀다면(닫은 현실 30분에 게임 50분) 거부한다
    expect(() => ahead(50, begin + 30 * MINUTE)).toThrow();
  });

  it('부업 중에는 멈춘 시계와 끝낸 시각을 그대로 따른다', () => {
    const { run } = startRun('seeded-v3');
    // 시작하지 않은 부업을 끝낼 수는 없다
    expect(() => checkClock(run, { kind: 'finishSideJob', at: run.clock, elapsedMs: 1 }, begin + HOUR)).toThrow();
  });

  it('예전 판(life-v2)은 늦게 온 입력도 거부한다', () => {
    const { run } = startRun('seeded-v2');
    const input = { kind: 'work', at: later(run, 20) } as const;
    expect(() => checkClock(run, input, begin + 24 * HOUR)).toThrow();
    checkClock(run, input, begin + 20 * MINUTE);
    expect(() => checkClock(run, input, begin + 31 * MINUTE)).toThrow();
  });

  it('예전 판(life-v2)은 시각이 그대로인 입력 뒤에 기준을 옮기지 않는다', () => {
    const { run, world } = startRun('seeded-v2');
    const input = { kind: 'work', at: later(run, 20) } as const;
    applyLifeInput(run, input, world, begin + 25 * MINUTE);
    // 출근은 08:00으로 옮기므로 기준은 받은 시각이 아니라 07:20이 됐을 현실 시각에서 잡는다
    expect(run.real).toBe(begin + 20 * MINUTE);
  });
});
