// 움직임 줄이기 (수첩 설정, 2026-11-15). 고른 적이 없으면 기기 설정(prefers-reduced-motion)을 따르고,
// 켜면 기기 설정으로 줄이던 움직임을 똑같이 줄인다: 등장 연출 없이 바로 뜨고, 장면은 1초에 한 장.
// CSS는 <html>의 reduce-motion 꼬리표로 줄인다(style.css 등). 이 브라우저에만 기억한다.

const KEY = 'stuck-again-today:motion';
const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const listeners = new Set<() => void>();

/** 고른 값. null이면 기기 설정을 따른다 */
let picked: boolean | null = (() => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'on' ? true : v === 'off' ? false : null;
  } catch {
    return null;
  }
})();

/** 지금 움직임을 줄이나 */
export function reducedMotion(): boolean {
  return picked ?? media?.matches ?? false;
}

export function setReducedMotion(v: boolean): void {
  picked = v;
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    // 기억하지 못해도 이번 판에는 적용된다
  }
  changed();
}

export function onMotionChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

function changed(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('reduce-motion', reducedMotion());
  listeners.forEach((f) => f());
}

media?.addEventListener?.('change', () => picked == null && changed());
changed();
