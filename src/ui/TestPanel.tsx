// 설정의 테스트 탭: 시간 넘기기, 정해진 때로 바로 가기, 빠르게 감기. 사용자 요청(2026-11-14): 기다리지 않고 시험하려고.
// game.ts의 TEST_TOOLS가 true일 때만 탭이 있다(친구에게 공개하기 전에 끈다). 눌러도 설정은 열린 채.

import { formatMinute, type GameTime } from '../engine/clock.ts';
import { setSpeed, skipMinutes, skipTo, skipToMorning, type Game } from './game.ts';

const SKIPS: [string, number][] = [
  ['+10분', 10],
  ['+1시간', 60],
  ['+3시간', 180],
];
const JUMPS: [string, number][] = [
  ['08:00', 8 * 60],
  ['09:00', 9 * 60],
  ['12:00', 12 * 60],
  ['15:30', 15 * 60 + 30],
  ['19:59', 19 * 60 + 59],
  ['23:50', 23 * 60 + 50],
];
const SPEEDS = [1, 10, 60, 600];

export function TestPane({ game, t, onChange }: { game: Game; t: GameTime; onChange: () => void }) {
  const run = (f: () => void) => {
    f();
    onChange();
  };
  return (
    <section className="set-pane" role="tabpanel" aria-label="테스트">
      <div className="tnow">
        <span className="t11">지금 {formatMinute(t.minute)}</span>
        <span className="tag px6 t9">출시 때 빠짐</span>
      </div>
      <span className="t9 tlab">시간 넘기기</span>
      <div className="tgrid">
        {SKIPS.map(([label, m]) => (
          <button key={label} type="button" className="tb px6 t9" onClick={() => run(() => skipMinutes(game, m))}>
            {label}
          </button>
        ))}
      </div>
      <span className="t9 tlab">바로 가기</span>
      <div className="tgrid">
        {JUMPS.map(([label, m]) => (
          <button key={label} type="button" className="tb px6 t9" onClick={() => run(() => skipTo(game, m))}>
            {label}
          </button>
        ))}
        <button type="button" className="tb px6 t9 wide" onClick={() => run(() => skipToMorning(game))}>
          다음 날 아침
        </button>
      </div>
      <span className="t9 tlab">빠르게 감기</span>
      <div className="tgrid four">
        {SPEEDS.map((x) => (
          <button key={x} type="button" className="tb px6 t9" aria-pressed={game.clock.speed === x} onClick={() => run(() => setSpeed(game, x))}>
            {x}x
          </button>
        ))}
      </div>
    </section>
  );
}
