// 이어 하기 도구(tests/life-playthrough.mjs)의 건너뜀 감시가 실제로 멈추는지 본다.
import { describe, expect, it } from 'vitest';
import { SkipError, SkipMonitor, hudMinute } from './lib/playthrough-monitor.mjs';

// 2026-01-12(월)~01-16(금), 01-19(월) 여섯 거래일
const DATES = { 6: '2026-01-12', 7: '2026-01-13', 8: '2026-01-14', 9: '2026-01-15', 10: '2026-01-16', 11: '2026-01-19' };
const hud = (date, time) => {
  const [, m, d] = date.split('-').map(Number);
  return { time, date: `${m}월 ${d}일` };
};

function chapter() {
  const monitor = new SkipMonitor();
  monitor.beginChapter({ age: 29, dates: DATES, startDay: 6, lastDay: 11 });
  return monitor;
}

describe('건너뜀 감시', () => {
  it('20분씩 흐르는 하루는 통과한다', () => {
    const monitor = chapter();
    for (let m = 7 * 60; m <= 23 * 60; m += 20) {
      const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      monitor.sample(hud('2026-01-12', time));
    }
    expect(monitor.chapter.maxQuiet).toBe(20);
  });

  it('행동 없이 30분을 넘게 뛰면 바로 멈춘다', () => {
    const monitor = chapter();
    monitor.sample(hud('2026-01-12', '09:00'));
    monitor.sample(hud('2026-01-12', '09:30'));
    expect(() => monitor.sample(hud('2026-01-12', '10:01'))).toThrow(SkipError);
  });

  it('시간을 쓰는 행동 뒤의 이동은 행동 몫으로 기록한다', () => {
    const monitor = chapter();
    monitor.sample(hud('2026-01-12', '18:30'));
    monitor.action('pick:같이 먹는다');
    monitor.sample(hud('2026-01-12', '20:00'));
    expect(monitor.settle()).toMatchObject({ label: 'pick:같이 먹는다', minutes: 90 });
    expect(() => monitor.sample(hud('2026-01-12', '20:45'))).toThrow(/45분/);
  });

  it('행동 없이 다음 날로 넘어가거나 거래일을 건너뛰면 멈춘다', () => {
    const quiet = chapter();
    quiet.sample(hud('2026-01-12', '22:00'));
    expect(() => quiet.sample(hud('2026-01-13', '07:00'))).toThrow(/행동 없이 다음 거래일/);

    const slept = chapter();
    slept.sample(hud('2026-01-12', '22:00'));
    slept.action('sleep');
    expect(() => slept.sample(hud('2026-01-14', '07:00'))).toThrow(/거래일 1일이 빠졌다 \(7\)/);
  });

  it('주말을 건너는 잠은 빠진 거래일이 아니다', () => {
    const monitor = chapter();
    monitor.sample(hud('2026-01-16', '23:00'));
    monitor.action('sleep');
    expect(monitor.sample(hud('2026-01-19', '07:00'))).toEqual({ day: 11, minute: 420 });
  });

  it('자정 뒤 시각은 전날 밤으로 읽는다', () => {
    const monitor = chapter();
    expect(hudMinute('01:30')).toBe(25 * 60 + 30);
    monitor.sample(hud('2026-01-12', '23:50'));
    expect(monitor.sample(hud('2026-01-13', '00:10'))).toEqual({ day: 6, minute: 24 * 60 + 10 });
  });

  it('장 끝에 본 거래일 수가 달력과 다르면 멈춘다', () => {
    const monitor = chapter();
    for (const date of Object.values(DATES).slice(0, 5)) {
      monitor.action('sleep');
      monitor.sample(hud(date, '07:00'));
    }
    expect(() => monitor.endChapter()).toThrow(/6일 가운데 1일을 보지 못했다 \(11\)/);
    monitor.action('sleep');
    monitor.sample(hud('2026-01-19', '07:00'));
    expect(monitor.endChapter()).toMatchObject({ expected: 6, played: 6, missing: [] });
  });
});
