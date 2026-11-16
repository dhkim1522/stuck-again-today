// 시트를 아래로 끌어 닫기 (폰·수첩·설정). 손잡이(맨 윗줄)를 잡고 내리면 시트가 손가락을 따라 내려오고,
// 놓았을 때 충분히 내렸거나 빠르게 튕겼으면 닫고, 아니면 부드럽게 제자리로 돌아간다(UI_RULES 움직임: steps 금지).

import { useEffect, useRef, type RefObject } from 'react';
import { SHEET_MS } from './motion.ts';

/** 이만큼(px, 화면 기준) 넘게 내리면 닫는다 */
const CLOSE_AT = 96;
/** 이보다 빠르게(px/ms) 아래로 튕기면 짧게 내려도 닫는다 */
const FLICK = 0.6;
/** 이만큼 움직이기 전에는 끌기로 치지 않는다(손잡이 단추를 누르는 것과 가른다) */
const SLOP = 6;

/**
 * handle을 잡고 끌면 target이 따라 내려온다. 놓았을 때 닫을 만큼이면 onClose(how):
 * - 'sheet': 폰 시트처럼 닫힌 자리가 CSS로 정해진 것. 끈 자리에서 CSS 움직임이 이어서 내려간다
 * - 'drop': 수첩·설정처럼 따로 닫는 움직임이 있는 것. 끈 자리에서 더 내려가며 옅어진 뒤 닫는다
 * extra(덮개)는 끄는 만큼 옅어진다. on이 거짓이면 끌리지 않는다(닫힌 폰).
 */
export function useDragClose(handle: RefObject<HTMLElement | null>, target: RefObject<HTMLElement | null>, mode: 'sheet' | 'drop', onClose: () => void, extra?: RefObject<HTMLElement | null>, on = true): void {
  const close = useRef(onClose);
  close.current = onClose;
  const enabled = useRef(on);
  enabled.current = on;
  useEffect(() => {
    const h = handle.current;
    if (!h) return;
    let id: number | null = null;
    let y0 = 0;
    let dy = 0;
    let dragging = false;
    let last = { y: 0, at: 0 };
    let v = 0;
    const scale = () => {
      const st = document.getElementById('stage');
      return st ? st.getBoundingClientRect().height / st.offsetHeight || 1 : 1;
    };
    const set = (el: HTMLElement | null | undefined, tr: string, op?: string, tx?: string) => {
      if (!el) return;
      el.style.transition = tx ?? 'none';
      // 여는 움직임(animation)이 남아 있으면 인라인 자리를 덮어 버리니 끈다
      el.style.animation = 'none';
      el.style.transform = tr;
      if (op != null) el.style.opacity = op;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || id != null || !enabled.current) return;
      id = e.pointerId;
      y0 = e.clientY;
      dy = 0;
      dragging = false;
      last = { y: e.clientY, at: e.timeStamp };
      v = 0;
      // 손가락이 손잡이 밖으로 나가도 따라가게 창 전체에서 듣는다
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const d = (e.clientY - y0) / scale();
      if (!dragging) {
        if (d < SLOP) return;
        dragging = true;
      }
      dy = Math.max(0, d);
      const dt = e.timeStamp - last.at;
      if (dt > 0) v = (e.clientY - last.y) / scale() / dt;
      last = { y: e.clientY, at: e.timeStamp };
      set(target.current, `translateY(${dy}px)`);
      if (extra?.current) extra.current.style.opacity = String(Math.max(0.2, 1 - dy / 400));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!dragging) return;
      // 끈 뒤에 오는 누름(click)은 어디에도 닿지 않게 (손잡이 단추가 폰을 다시 열거나 칸이 바뀌지 않게)
      const eat = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 300);
      const el = target.current;
      const ease = `var(--ease-out)`;
      if (dy > CLOSE_AT || (v > FLICK && dy > SLOP * 2)) {
        if (mode === 'sheet') {
          // 인라인 자리를 걷으면 CSS(닫힌 자리)로 이어서 움직인다
          if (el) {
            el.style.transition = '';
            el.style.transform = '';
          }
          if (extra?.current) extra.current.style.opacity = '';
          close.current();
        } else {
          set(el, `translateY(${dy + 160}px)`, '0', `transform ${SHEET_MS}ms ${ease}, opacity ${SHEET_MS}ms ${ease}`);
          if (extra?.current) {
            extra.current.style.transition = `opacity ${SHEET_MS}ms ${ease}`;
            extra.current.style.opacity = '0';
          }
          setTimeout(() => close.current(), SHEET_MS);
        }
      } else {
        set(el, '', undefined, `transform ${SHEET_MS}ms ${ease}`);
        setTimeout(() => {
          if (el) el.style.transition = '';
        }, SHEET_MS);
        if (extra?.current) {
          extra.current.style.transition = `opacity ${SHEET_MS}ms ${ease}`;
          extra.current.style.opacity = '';
        }
      }
      dragging = false;
    };
    h.addEventListener('pointerdown', down);
    return () => {
      h.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [handle, target, mode, extra]);
}
