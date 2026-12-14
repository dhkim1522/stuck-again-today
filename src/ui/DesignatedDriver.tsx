import { useId, useLayoutEffect, useRef } from 'react';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { formatMinute } from '../engine/clock.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { signedWon } from './format.ts';
import type { ChoiceReceipt } from './game.ts';
import { ActionButton, ActionRow, Panel } from './UiChrome.tsx';
import './designated-driver.css';

export function DesignatedDriverReceipt({ receipt, pending, onConfirm }: {
  receipt: ChoiceReceipt; pending: boolean; onConfirm: () => void;
}) {
  const title = useId();
  const panel = useRef<HTMLDivElement>(null);
  useBackStep(true, 5, () => {
    if (!pending) onConfirm();
    return false;
  }, true);
  useLayoutEffect(() => panel.current?.focus({ preventScroll: true }), []);
  return (
    <div className="event-layer designated-drive-result">
      <div className="scrim" />
      <Panel className="modal" ref={panel} role="dialog" aria-modal="true" aria-labelledby={title}
        tabIndex={-1} aria-busy={pending} onKeyDown={event => keepTabInside(event.currentTarget, event.nativeEvent)}>
        <div className="body">
          <h2 className="title t14" id={title}>{DESIGNATED_DRIVER.receiptTitle}</h2>
          <p className="txt t11">{DESIGNATED_DRIVER.receiptText}</p>
          <div className="designated-drive-totals">
            <strong className="t14">{signedWon(receipt.cash)}</strong>
            <span className="t11">{receipt.minutes}분 · {formatMinute(receipt.to.minute)} 도착</span>
          </div>
          <ActionRow>
            <ActionButton variant="primary" disabled={pending} onClick={onConfirm}>확인</ActionButton>
          </ActionRow>
        </div>
      </Panel>
    </div>
  );
}
