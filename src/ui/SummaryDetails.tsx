import { useId, useState, type ReactNode } from 'react';
import { Icon } from './art.tsx';
import { DisclosureButton } from './UiChrome.tsx';
import './summaryDetails.css';

/** 접으면 이름과 요약 한 줄, 펼치면 내용. oneLine이면 요약이 길어도 줄을 바꾸지 않고 말줄임한다. */
export function SummaryDetails({ label, summary, oneLine = false, children }: {
  label: string; summary: ReactNode; oneLine?: boolean; children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <div className={oneLine ? 'summary-details one-line' : 'summary-details'}>
    <DisclosureButton expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <span className="summary-line">
        <span className="summary-pair"><strong>{label}</strong><span>{summary}</span></span>
        <span className="summary-arrow" aria-hidden="true"><Icon name="chevron-down" size={16} /></span>
      </span>
    </DisclosureButton>
    <div id={id} hidden={!open} className="summary-content">{children}</div>
  </div>;
}
