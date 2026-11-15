// 움직임 줄이기 (2026-11-15, 사용자 결정: 설정 항목 없이 기기 설정만). 기기 설정(prefers-reduced-motion)을 따라
// 등장 연출 없이 바로 뜨고, 장면은 1초에 한 장. CSS는 <html>의 reduce-motion 꼬리표로 줄인다(style.css 등).

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';

const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

/** 지금 움직임을 줄이나 */
export function reducedMotion(): boolean {
  return media?.matches ?? false;
}

function changed(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('reduce-motion', reducedMotion());
}

media?.addEventListener?.('change', changed);
changed();

/** 폰 시트·수첩·설정이 열고 닫히는 길이 (style.css의 --sheet-move와 같게) */
export const SHEET_MS = 280;

/**
 * 닫을 때 움직임이 끝난 뒤에 실제로 닫는다. [닫는 중인가, 닫기]를 돌려준다.
 * 움직임을 줄이면 바로 닫는다. 닫는 중에 다른 까닭으로 사라지면(폰을 열었다 등) 늦은 닫기는 부르지 않는다.
 * reset이 바뀌면(같은 자리에 다음 소식이 들어오면) 닫는 중을 거두고 새로 연 것으로 친다.
 */
export function useLeave(onClose: () => void, reset?: unknown): [boolean, () => void] {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(onClose);
  done.current = onClose;
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    stop();
    setLeaving(false);
  }, [reset]);
  const close = () => {
    if (timer.current) return;
    if (reducedMotion()) return done.current();
    setLeaving(true);
    timer.current = setTimeout(() => done.current(), SHEET_MS);
  };
  return [leaving, close];
}

/** 바깥(위쪽 아이콘)에서 같은 길로 닫을 수 있게 닫기를 ref에 건네 둔다. 사라지면 비운다 */
export function useCloser(ref: MutableRefObject<(() => void) | null> | undefined, close: () => void): void {
  useLayoutEffect(() => {
    if (!ref) return;
    ref.current = close;
    return () => {
      if (ref.current === close) ref.current = null;
    };
  });
}
