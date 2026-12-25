/** 창 안에서 Tab 순서가 한 바퀴 돌도록 양끝을 잇는다. */
export function keepTabInside(root: HTMLElement, e: KeyboardEvent): void {
  if (e.key !== 'Tab') return;
  const controls = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], select, [tabindex]')]
    .filter((el) => el.tabIndex >= 0 && !el.closest('[inert], :disabled') && el.getClientRects().length > 0);
  const current = controls.findIndex((el) => el === document.activeElement);
  if (current >= 0 && (e.shiftKey ? current > 0 : current < controls.length - 1)) return;
  e.preventDefault();
  e.stopPropagation();
  const target = controls[e.shiftKey ? controls.length - 1 : 0] ?? root;
  target.focus({ preventScroll: true });
  revealInside(root, target);
}

/** 창 안의 스크롤 목록만 움직여 초점 받은 칸을 보인다. 창 바깥 화면은 그대로 둔다. */
function revealInside(root: HTMLElement, target: HTMLElement): void {
  for (let box = target.parentElement; box && root.contains(box); box = box.parentElement) {
    if (box.scrollHeight <= box.clientHeight || !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) continue;
    const frame = box.getBoundingClientRect();
    const item = target.getBoundingClientRect();
    // 작은 화면에서는 무대 전체를 줄여 그리므로 화면 길이를 목록 안 길이로 되돌린다
    const scale = frame.height / box.offsetHeight || 1;
    if (item.top < frame.top) box.scrollTop -= (frame.top - item.top) / scale;
    else if (item.bottom > frame.bottom) box.scrollTop += Math.min(item.bottom - frame.bottom, item.top - frame.top) / scale;
  }
}
