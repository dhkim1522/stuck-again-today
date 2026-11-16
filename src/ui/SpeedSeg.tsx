// 배속 (사용자 결정 2026-11-17: 1·2·4배를 메인 화면에서 바로, 설정에서 뺐다). 위쪽 시계 바로 아래.
// 고른 배속은 저장되고, 창을 닫아 둔 동안에도 그 배속으로 흐른다(기획서 3장). 테스트 탭으로 더 빠르게 감는 중이면 셋 다 꺼진 모양.
// 모양은 설정의 고르기(.seg)와 같은 식구: 어두운 판 위에 단추 셋, 고른 것은 밝은 바탕. 왼쪽에 빨리 감기 그림(2배·4배면 노랗게).

import { useLayoutEffect, useRef } from 'react';
import { paintRows } from './art.tsx';
import { SPEEDS, setSpeed, type Game } from './game.ts';
import { track } from './metrics.ts';

/** 빨리 감기 ▶▶ (12×8칸을 2배로) */
const FF = ['x.....x.....', 'xx....xx....', 'xxx...xxx...', 'xxxx..xxxx..', 'xxxx..xxxx..', 'xxx...xxx...', 'xx....xx....', 'x.....x.....'];

export function SpeedSeg({ game, onChange }: { game: Game; onChange: () => void }) {
  const speed = game.clock.speed;
  const ref = useRef<HTMLCanvasElement>(null);
  const fast = speed > 1;
  useLayoutEffect(() => paintRows(ref.current!, FF, { x: fast ? '#fcd58e' : '#9d97d6' }), [fast]);
  return (
    <div className="speed px6" role="group" aria-label="배속">
      <canvas ref={ref} width={12} height={8} aria-hidden="true" />
      {SPEEDS.map((x) => (
        <button
          key={x}
          type="button"
          className="px6 t9"
          aria-pressed={speed === x}
          aria-label={`${x}배속`}
          onClick={() => {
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
  );
}
