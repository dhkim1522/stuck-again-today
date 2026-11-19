// 시계 또는 증권 앱 탭 곁에 새 세상 알림과 생활 후속 이야기를 표시한다.

import { useEffect, useState } from 'react';
import type { GuideLine } from '../data/guide.ts';
import { Icon } from './art.tsx';
import { IconButton } from './UiChrome.tsx';

export function GuideNote({ line, placement, onClose, closeLabel = '도움말 닫기' }: {
  line: Pick<GuideLine, 'id' | 'text' | 'tag'>;
  placement: 'scene' | 'phone';
  onClose: () => void;
  closeLabel?: string;
}) {
  // 그린 다음 장에 등장 전환을 시작한다.
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, [line.id]);
  return (
    <div className={`guide guide-${placement}${on ? ' on' : ''}`}>
      {line.tag ? (
        <span className="gtag t9" aria-hidden="true">{line.tag}</span>
      ) : (
        <Icon name="info" size={22} className="guide-symbol" />
      )}
      <span className="t9 gtxt" role="status">{line.text}</span>
      <IconButton icon="x" className="gclose" label={closeLabel} onClick={onClose} />
    </div>
  );
}
