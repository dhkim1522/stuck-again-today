import { useEffect, useRef, useState } from 'react';
import { Icon } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { won } from './format.ts';
import { reducedMotion } from './motion.ts';
import { ActionButton } from './UiChrome.tsx';
import './onboard.css';
import './life-choice.css';

export function PlaceResult({ text, cash, onClose }: { text: string; cash: number; onClose: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const done = useRef(onClose);
  done.current = onClose;
  const close = () => {
    if (leaving) return;
    if (reducedMotion()) onClose();
    else setLeaving(true);
  };
  useBackStep(true, 1, close);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => done.current(), 180);
    return () => clearTimeout(timer);
  }, [leaving]);
  const payment = cash < 0 ? `−${won(-cash)}원` : '';
  return (
    <div className={`opening place-scene${leaving ? ' place-scene-out' : ''}`}>
      <ActionButton variant="bare" className="place-result" autoFocus
        aria-label={`${text} ${payment} 결과 닫기`} onClick={close}>
        <span className="place-result-copy">
          {payment && <strong className="choice-amount">{payment}</strong>}
          <span className="cap px6 t11">
            <span className="ln on">{text.replace(/([.!?][”’]?)\s+/, '$1\n')}</span>
            <span className="place-result-next"><Icon name="chevron-down" size={20} /></span>
          </span>
        </span>
      </ActionButton>
    </div>
  );
}
