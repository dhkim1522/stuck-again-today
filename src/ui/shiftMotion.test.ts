import { describe, expect, test } from 'vitest';
import { SIDE_JOBS } from '../data/sideJobs.ts';
import { advance } from '../engine/clock.ts';
import { hourlyShiftFrame, shiftFrame } from './shiftMotion.ts';

const evening = { day: 2, minute: 20 * 60 };

describe('부업 장면의 시간', () => {
  test.each([
    { job: SIDE_JOBS.designatedDrive, gameMinutes: 30, pay: 20_000 },
    { job: SIDE_JOBS.shopShift, gameMinutes: 120, pay: 80_000 },
  ])('현실 30초 동안 게임 $gameMinutes분을 보인다', ({ job, gameMinutes, pay }) => {
    const receipt = { from: evening, to: advance(evening, job.minutes), minutes: job.minutes };
    expect(job).toMatchObject({ sceneMs: 30_000, minutes: gameMinutes, pay });
    expect(shiftFrame(-5, job.sceneMs, receipt)).toEqual({ done: false, index: 0, minute: evening.minute });
    expect(shiftFrame(15_000, job.sceneMs, receipt)).toEqual({ done: false, index: 180, minute: evening.minute + gameMinutes / 2 });
    expect(shiftFrame(29_999, job.sceneMs, receipt)).toEqual({ done: false, index: 359, minute: receipt.to.minute - 1 });
    expect(shiftFrame(30_000, job.sceneMs, receipt)).toEqual({ done: true, index: 360, minute: receipt.to.minute });
    expect(shiftFrame(85_000, job.sceneMs, receipt)).toEqual(shiftFrame(30_000, job.sceneMs, receipt));
  });

  test('수락 시각이 20시와 달라도 확정된 시계에서 시작한다', () => {
    const job = SIDE_JOBS.shopShift;
    const from = { ...evening, minute: 22 * 60 + 45 };
    const receipt = { from, to: advance(from, job.minutes), minutes: job.minutes };
    expect(shiftFrame(0, job.sceneMs, receipt).minute).toBe(1365);
    expect(shiftFrame(30_000, job.sceneMs, receipt).minute).toBe(1485);
  });

  test('시급 근무는 화면에 완성된 분만 보이고 자정에서 멈춘다', () => {
    const { minute } = evening;
    expect(hourlyShiftFrame(0, minute, 30_000)).toMatchObject({ minute, done: false });
    expect(hourlyShiftFrame(7_499, minute, 30_000)).toMatchObject({ minute: minute + 59, done: false });
    expect(hourlyShiftFrame(7_500, minute, 30_000)).toMatchObject({ minute: minute + 60, done: false });
    expect(hourlyShiftFrame(14_999, minute, 30_000)).toMatchObject({ minute: minute + 119, done: false });
    expect(hourlyShiftFrame(15_000, minute, 30_000)).toMatchObject({ minute: minute + 120, done: false });
    expect(hourlyShiftFrame(30_000, minute, 30_000)).toMatchObject({ minute: 1_440, done: true });
    expect(hourlyShiftFrame(30_000, minute + 1, 29_875)).toMatchObject({ minute: 1_440, done: true });
  });
});
