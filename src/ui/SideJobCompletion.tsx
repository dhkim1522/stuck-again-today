import { useId, useLayoutEffect, useRef } from 'react';
import driverIcon from '../assets/evening/driver.svg';
import shopIcon from '../assets/evening/shop.svg';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import type { SideJobKind } from '../data/sideJobs.ts';
import { formatMinute } from '../engine/clock.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { signedWon } from './format.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './side-job-completion.css';

const jobs = {
  designatedDrive: { title: DESIGNATED_DRIVER.receiptTitle, icon: driverIcon },
  shopShift: { title: RECOVERY_COPY.shopShift.receiptTitle, icon: shopIcon },
} as const;

export function SideJobIcon({ kind, className = 'side-job-icon' }: { kind: SideJobKind; className?: string }) {
  return <span className={className} aria-hidden="true"><img src={jobs[kind].icon} alt="" /></span>;
}

export function activityDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder}분`;
  return remainder ? `${hours}시간 ${remainder}분` : `${hours}시간`;
}

export function SideJobCompletion({ kind, amount, minutes, minute, pending = false, onConfirm }: {
  kind: SideJobKind;
  amount: number;
  minutes: number;
  minute: number;
  pending?: boolean;
  onConfirm: () => void;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const confirm = () => { if (!pending) onConfirm(); };
  useBackStep(true, 5, () => {
    confirm();
    return false;
  }, true);
  useLayoutEffect(() => {
    (pending ? panel.current : confirmButton.current)?.focus({ preventScroll: true });
  }, [pending]);

  return <div className="side-job-completion-shade">
    <Panel framed={false} className="side-job-completion" ref={panel} role="dialog" aria-modal="true"
      aria-labelledby={id} aria-describedby={`${id}-pay ${id}-time`} aria-busy={pending} data-side-job={kind}
      tabIndex={-1} onKeyDown={event => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          confirm();
        } else keepTabInside(event.currentTarget, event.nativeEvent);
      }}>
      <h2 id={id}>{jobs[kind].title}</h2>
      <div className="side-job-completion-summary">
        <SideJobIcon kind={kind} />
        <strong id={`${id}-pay`} className="side-job-completion-pay">{signedWon(amount)}</strong>
      </div>
      <p id={`${id}-time`} className="side-job-completion-time">{activityDuration(minutes)} · {formatMinute(minute)} 종료</p>
      <ActionButton ref={confirmButton} variant="primary" disabled={pending} onClick={confirm}>확인</ActionButton>
    </Panel>
  </div>;
}
