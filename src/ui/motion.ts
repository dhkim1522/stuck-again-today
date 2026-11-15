// 움직임 줄이기 (2026-11-15, 사용자 결정: 설정 항목 없이 기기 설정만). 기기 설정(prefers-reduced-motion)을 따라
// 등장 연출 없이 바로 뜨고, 장면은 1초에 한 장. CSS는 <html>의 reduce-motion 꼬리표로 줄인다(style.css 등).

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
