// 뒤로 가기 (브라우저·안드로이드): 폰·수첩·설정이 열려 있으면 게임 페이지를 떠나지 않고 한 단계씩 닫는다.
// 주문 화면 → 종목 화면 → 목록 → 폰 닫기. 열린 것이 있는 동안만 방문 기록에 한 칸을 얹어 두고,
// 뒤로 가기로 그 칸이 빠지면 가장 깊은 단계를 닫은 뒤 아직 열린 것이 있으면 다시 한 칸을 얹는다.

import { useEffect, useLayoutEffect, useRef } from 'react';

interface Step {
  /** 깊이: 클수록 먼저 닫는다 (폰·수첩·설정 1, 종목 화면 2, 주문 화면 3) */
  level: number;
  close: () => void | boolean;
}

/** 뒤로 가기 단계가 쓰는 방문 기록. history.back()은 나중에 popstate로 끝난다 */
export interface BackHistory {
  readonly state: unknown;
  pushState(data: unknown, unused: string): void;
  back(): void;
}

export function createBackSteps(history: BackHistory) {
  const steps: Step[] = [];
  let pushed = false;
  /** 화면에서 닫아 얹어 둔 칸을 우리가 빼는 중: 그 popstate가 오기 전에는 방문 기록을 건드리지 않는다.
   *  그 사이에 새 칸을 얹으면 브라우저가 이미 시작한 뒤로 가기에 새 칸이 함께 빠져
   *  다음 닫기가 게임 앞의 페이지로 나간다 (결산 닫기, handoff/features/settle-close-back.md). */
  let returning = false;

  function sync(): void {
    if (returning) return;
    if (steps.length && !pushed) {
      history.pushState({ ...(history.state ?? {}), inGame: true }, '');
      pushed = true;
    } else if (!steps.length && pushed) {
      pushed = false;
      returning = true;
      history.back();
    }
  }

  function popstate(): void {
    if (returning) {
      returning = false;
      // 칸을 빼는 사이에 새로 열린 창이 있으면 이제 한 칸을 얹는다
      sync();
      return;
    }
    pushed = false;
    if (!steps.length) return;
    const top = steps.reduce((a, b) => (b.level >= a.level ? b : a));
    steps.splice(steps.indexOf(top), 1);
    // 저장 중 닫기를 보류한 창에는 다음 뒤로 가기도 연결한다.
    if (top.close() === false) steps.push(top);
    sync();
  }

  function register(level: number, close: () => void | boolean): () => void {
    const step: Step = { level, close };
    steps.push(step);
    sync();
    return () => {
      const i = steps.indexOf(step);
      if (i < 0) return; // 뒤로 가기로 이미 닫혔다
      steps.splice(i, 1);
      // 같은 순간에 여럿이 닫히면(폰을 닫으면 종목 화면도) 한 번만 정리한다
      queueMicrotask(sync);
    };
  }

  return { register, popstate };
}

const backSteps = typeof window !== 'undefined' ? createBackSteps(window.history) : undefined;
if (backSteps) window.addEventListener('popstate', backSteps.popstate);

/** active인 동안 뒤로 가기가 close를 부르게 한다. 겹친 창은 새 초점과 같은 커밋에 등록할 수 있다. */
export function useBackStep(active: boolean, level: number, close: () => void | boolean, beforePaint = false): void {
  const ref = useRef(close);
  ref.current = close;
  const register = () => {
    if (!active || !backSteps) return;
    return backSteps.register(level, () => ref.current());
  };
  useLayoutEffect(() => {
    if (beforePaint) return register();
  }, [active, level, beforePaint]);
  useEffect(() => {
    if (!beforePaint) return register();
  }, [active, level, beforePaint]);
}
