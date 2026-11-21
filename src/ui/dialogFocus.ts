/** 창 안에서 Tab 순서가 한 바퀴 돌도록 양끝을 잇는다. */
export function keepTabInside(root: HTMLElement, e: KeyboardEvent): void {
  if (e.key !== 'Tab') return;
  const controls = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], select, [tabindex]')]
    .filter((el) => el.tabIndex >= 0 && !el.closest('[inert], :disabled') && el.getClientRects().length > 0);
  const current = controls.findIndex((el) => el === document.activeElement);
  if (current >= 0 && (e.shiftKey ? current > 0 : current < controls.length - 1)) return;
  e.preventDefault();
  e.stopPropagation();
  (controls[e.shiftKey ? controls.length - 1 : 0] ?? root).focus({ preventScroll: true });
}
