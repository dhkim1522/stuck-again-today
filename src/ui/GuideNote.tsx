// 시계 또는 증권 앱의 탭 곁에서 플레이어가 닫을 때까지 안내를 표시한다.

import { useEffect, useState } from 'react';
import type { GuideLine } from '../data/guide.ts';
import { Icon } from './art.tsx';
import { IconButton } from './UiChrome.tsx';

export function GuideNote({ line, placement, onClose, closeLabel = '도움말 닫기' }: {
  line: Pick<GuideLine, 'id' | 'text' | 'tag'>;
  placement: 'scene' | 'phone' | 'stock';
  onClose: () => void;
  closeLabel?: string;
}) {
  // 그린 다음 장에 등장 전환을 시작한다.
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, [line.id]);
  const warning = line.id === 'first-credit';
  return (
    <div className={`guide guide-${placement}${warning ? ' guide-warning' : ''}${on ? ' on' : ''}`}>
      {line.tag ? (
        <span className="gtag t9" aria-hidden="true">{line.tag}</span>
      ) : (
        <Icon name={warning ? 'warning' : 'info'} size={22} className="guide-symbol" />
      )}
      <span className="t9 gtxt" role="status">{line.text}</span>
      <IconButton icon="x" className="gclose" label={closeLabel} onClick={onClose} />
    </div>
  );
}
