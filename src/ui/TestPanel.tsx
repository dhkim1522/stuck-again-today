// 시험용 도구: 시간 넘기기, 정해진 때로 바로 가기, 빠르게 감기. 사용자 요청(2026-11-14): 기다리지 않고 시험하려고.
// game.ts의 TEST_TOOLS가 true일 때만 보인다(친구에게 공개하기 전에 끈다).

import { useState } from 'react';
import { formatMinute } from '../engine/clock.ts';
import { devFlags, now, setSpeed, skipMinutes, skipTo, skipToMorning, type Game } from './game.ts';

const JUMPS: [string, number][] = [
  ['08:00', 8 * 60],
  ['09:00', 9 * 60],
  ['12:00', 12 * 60],
  ['15:30', 15 * 60 + 30],
  ['19:59', 19 * 60 + 59],
  ['23:50', 23 * 60 + 50],
];
const SPEEDS = [1, 10, 60, 600];

export function TestButton({ game, onChange }: { game: Game; onChange: () => void }) {
  const [open, setOpen] = useState(() => devFlags.includes('tools'));
  const run = (f: () => void) => {
    f();
    onChange();
  };
  const fast = game.clock.speed > 2;
  return (
    <>
      <button type="button" className={`testbtn px6 t9${fast ? ' on' : ''}`} onClick={() => setOpen(true)}>
        시험{fast ? ` ${game.clock.speed}x` : ''}
      </button>
      {open && (
        <div className="event-layer test">
          <div className="scrim" onClick={() => setOpen(false)} />
          <div className="modal test-panel px10" role="dialog" aria-label="시험용 도구">
            <div className="top">
              <span className="tag px6 t9">시험</span>
              <span className="t9 sub">지금 {formatMinute(now(game).minute)}</span>
            </div>
            <span className="t9 sub">시간 넘기기</span>
            <div className="grid">
              {[
                ['+10분', 10],
                ['+1시간', 60],
                ['+3시간', 180],
              ].map(([label, m]) => (
                <button key={label} type="button" className="btn px6 t9" onClick={() => run(() => skipMinutes(game, m as number))}>
                  {label}
                </button>
              ))}
            </div>
            <span className="t9 sub">바로 가기 · 장 08:00 열림, 20:00 결산. 지났으면 다음 날</span>
            <div className="grid">
              {JUMPS.map(([label, m]) => (
                <button key={label} type="button" className="btn px6 t9" onClick={() => run(() => skipTo(game, m))}>
                  {label}
                </button>
              ))}
              <button type="button" className="btn px6 t9 wide" onClick={() => run(() => skipToMorning(game))}>
                다음 날 아침
              </button>
            </div>
            <span className="t9 sub">빠르게 감기 · 60x면 현실 1초에 게임 1분</span>
            <div className="grid four">
              {SPEEDS.map((x) => (
                <button key={x} type="button" className="btn px6 t9" aria-pressed={game.clock.speed === x} onClick={() => run(() => setSpeed(game, x))}>
                  {x}x
                </button>
              ))}
            </div>
            <button type="button" className="ok px6 t11b" onClick={() => setOpen(false)}>
              닫기
            </button>
          </div>
        </div>
      )}
    </>
  );
}
