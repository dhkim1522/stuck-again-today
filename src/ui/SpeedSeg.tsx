// 시계 아래에는 현재 배속과 다음 소식까지 감기를 둔다. 배속을 누르면 1·2·4배를 고를 수 있다.
// 고른 배속은 저장되어 창을 닫아 둔 동안에도 적용된다(기획서 3장).

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { paintRows } from './art.tsx';
import { SPEEDS, setSpeed, type Game } from './game.ts';
import { track } from './metrics.ts';

/** 다음 소식까지 감기 ▶▶| (24×16칸, 세모 둘 뒤에 막대) */
const SKIP = [
  '........................',
  '........................',
  '........................',
  '...cc.....cc.........cc.',
  '...cccc...cccc.......cc.',
  '...cccccc.cccccc.....cc.',
  '...ccccccccccccccc...cc.',
  '...ccccccccccccccccc.cc.',
  '...cccccccccccccccccccc.',
  '...ccccccccccccccccc.cc.',
  '...ccccccccccccccc...cc.',
  '...cccccc.cccccc.....cc.',
  '...cccc...cccc.......cc.',
  '...cc.....cc.........cc.',
  '........................',
  '........................',
];

/** skip: ▶▶| 단추 (감을 수 없는 때면 null: 단추를 그리지 않는다) */
export function SpeedSeg({ game, onChange, skip }: { game: Game; onChange: () => void; skip?: { on: boolean; onPress: () => void } | null }) {
  const speed = game.clock.speed;
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const controls = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !controls.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="speed" ref={controls} role="group" aria-label="시간 조절">
      <button
        ref={toggle}
        type="button"
        className="speed-toggle px6 t9"
        aria-label={`배속 선택, 현재 ${speed}배`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{speed}배</span>
        <i className="speed-chevron" aria-hidden="true" />
      </button>
      <div className="speed-options px6" id={menuId} role="group" aria-label="배속 선택" hidden={!open}>
        {SPEEDS.map((x) => (
          <button
            key={x}
            type="button"
            className="px6 t9"
            aria-pressed={speed === x}
            aria-label={`${x}배속`}
            onClick={() => {
              setOpen(false);
              toggle.current?.focus();
              if (speed === x) return;
              track('speed', { x });
              setSpeed(game, x);
              onChange();
            }}
          >
            {x}배
          </button>
        ))}
      </div>
      {skip && <SkipButton on={skip.on} onPress={() => {
        setOpen(false);
        skip.onPress();
      }} />}
    </div>
  );
}

function SkipButton({ on, onPress }: { on: boolean; onPress: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, SKIP, { c: on ? '#191f31' : '#b3bcd6' }), [on]);
  return (
    <button type="button" className="skip px6" aria-pressed={on} aria-label="다음 소식까지 감기" onClick={onPress}>
      <canvas ref={ref} width={24} height={16} aria-hidden="true" />
    </button>
  );
}
