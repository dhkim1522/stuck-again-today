// 배속 (사용자 결정 2026-11-17: 1·2·4배를 메인 화면에서 바로, 설정에서 뺐다). 위쪽 시계 바로 아래.
// 고른 배속은 저장되고, 창을 닫아 둔 동안에도 그 배속으로 흐른다(기획서 3장). 테스트 탭으로 더 빠르게 감는 중이면 셋 다 꺼진 모양.
// 모양은 설정의 고르기(.seg)와 같은 식구: 어두운 판 위에 단추 셋, 고른 것은 밝은 바탕. 왼쪽에 빨리 감기 그림(2배·4배면 노랗게).
// 그 오른쪽에 다음 소식까지 감기 ▶▶| (사용자 결정 2026-11-17, fastForward.ts): 08:00~20:00 전에만, 감는 동안은 눌린 모양.

import { useLayoutEffect, useRef } from 'react';
import { paintRows } from './art.tsx';
import { SPEEDS, setSpeed, type Game } from './game.ts';
import { track } from './metrics.ts';

/** 빨리 감기 ▶▶ (24×16 도트 원화) */
const FF = [
  '........................',
  '........................',
  '....cc.......cc.........',
  '....ccc......ccc........',
  '....cccc.....cccc.......',
  '....ccccc....ccccc......',
  '....cccccc...cccccc.....',
  '....ccccccc..ccccccc....',
  '....ccccccc..ccccccc....',
  '....cccccc...cccccc.....',
  '....ccccc....ccccc......',
  '....cccc.....cccc.......',
  '....ccc......ccc........',
  '....cc.......cc.........',
  '........................',
  '........................',
];
/** 다음 소식까지 감기 ▶▶| (같은 24×16칸, 세모 둘 뒤에 막대) */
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
  const ref = useRef<HTMLCanvasElement>(null);
  const fast = speed > 1;
  useLayoutEffect(() => paintRows(ref.current!, FF, { c: fast ? '#edc786' : '#b3bcd6' }), [fast]);
  return (
    <div className="speed px6" role="group" aria-label="배속">
      <canvas ref={ref} width={24} height={16} aria-hidden="true" />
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
      {skip && <SkipButton on={skip.on} onPress={skip.onPress} />}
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
