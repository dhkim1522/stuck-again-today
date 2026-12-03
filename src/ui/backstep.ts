// 뒤로 가기 (브라우저·안드로이드): 폰·수첩·설정이 열려 있으면 게임 페이지를 떠나지 않고 한 단계씩 닫는다.
// 주문 화면 → 종목 화면 → 목록 → 폰 닫기. 열린 것이 있는 동안만 방문 기록에 한 칸을 얹어 두고,
// 뒤로 가기로 그 칸이 빠지면 가장 깊은 단계를 닫은 뒤 아직 열린 것이 있으면 다시 한 칸을 얹는다.

import { useEffect, useLayoutEffect, useRef } from 'react';

interface Step {
  /** 깊이: 클수록 먼저 닫는다 (폰·수첩·설정 1, 종목 화면 2, 주문 화면 3) */
  level: number;
  close: () => void | boolean;
}

const steps: Step[] = [];
let pushed = false;
/** 화면에서 닫아 얹어 둔 칸을 우리가 뺐다: 그때 오는 popstate는 건너뛴다 */
let skip = false;

function sync(): void {
  if (steps.length && !pushed) {
    history.pushState({ ...(history.state ?? {}), inGame: true }, '');
    pushed = true;
  } else if (!steps.length && pushed) {
    pushed = false;
    skip = true;
    history.back();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (skip) {
      skip = false;
      return;
    }
    pushed = false;
    if (!steps.length) return;
    const top = steps.reduce((a, b) => (b.level >= a.level ? b : a));
    steps.splice(steps.indexOf(top), 1);
    // 저장 중 닫기를 보류한 창에는 다음 뒤로 가기도 연결한다.
    if (top.close() === false) steps.push(top);
    sync();
  });
}

/** active인 동안 뒤로 가기가 close를 부르게 한다. 겹친 창은 새 초점과 같은 커밋에 등록할 수 있다. */
export function useBackStep(active: boolean, level: number, close: () => void | boolean, beforePaint = false): void {
  const ref = useRef(close);
  ref.current = close;
  const register = () => {
    if (!active) return;
    const step: Step = { level, close: () => ref.current() };
    steps.push(step);
    sync();
    return () => {
      const i = steps.indexOf(step);
      if (i < 0) return; // 뒤로 가기로 이미 닫혔다
      steps.splice(i, 1);
      // 같은 순간에 여럿이 닫히면(폰을 닫으면 종목 화면도) 한 번만 정리한다
      queueMicrotask(sync);
    };
  };
  useLayoutEffect(() => {
    if (beforePaint) return register();
  }, [active, level, beforePaint]);
  useEffect(() => {
    if (!beforePaint) return register();
  }, [active, level, beforePaint]);
}
