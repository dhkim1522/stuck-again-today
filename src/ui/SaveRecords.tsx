import { useLayoutEffect, useRef } from 'react';
import { formatMinute } from '../engine/clock.ts';
import { useBackStep } from './backstep.ts';
import { summaryOf } from './cloud.ts';
import { keepTabInside } from './dialogFocus.ts';
import { dateLabel, won } from './format.ts';
import { devFlags } from './game.ts';
import { PanelHeader } from './UiChrome.tsx';

function RecordCard({ label, data }: { label: string; data: string }) {
  const record = summaryOf(data);
  return (
    <section className="cf-record px6" aria-label={label}>
      <h3 className="t11">{label}</h3>
      {record ? (
        <>
          <span className="t9 sub">
            {dateLabel(record.date)} · {formatMinute(record.minute)}
          </span>
          <div className="kv">
            <span className="t9 sub">총자산</span>
            <span className="t14 big">
              {record.total == null ? '—' : <>{won(record.total)}<small>원</small></>}
            </span>
          </div>
        </>
      ) : <span className="t9 sub">기록을 읽을 수 없어요</span>}
    </section>
  );
}

export function SaveRecords({ mine, theirs, onClose }: { mine: string; theirs: string; onClose: () => void }) {
  const dismiss = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => dismiss.current?.focus({ preventScroll: true }), []);
  useBackStep(true, 6, onClose);

  return (
    <div className={`event-layer ac-layer cloud-layer${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={onClose} />
      <div
        className="modal ac-modal cloud-records console-dialog ui-panel"
        role="dialog"
        aria-modal="true"
        aria-label="저장 기록"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          } else {
            keepTabInside(e.currentTarget, e.nativeEvent);
          }
        }}
      >
        <PanelHeader title="저장 기록" icon="notebook" closeLabel="저장 기록 닫기" onClose={onClose} />
        <div className="console-dialog-content">
          <RecordCard label="현재 플레이 기록" data={mine} />
          <RecordCard label="계정 기록" data={theirs} />
          <button type="button" className="btn ui-action t11" ref={dismiss} onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  );
}
