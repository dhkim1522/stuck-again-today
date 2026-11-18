// 처음 안내 한 줄. 시안: docs/pixel/flow.src.html "안내"(#guide)
// 위쪽 시계 바로 아래(폰이 열려 있으면 아래 탭 바로 위)에 뜨는 어두운 카드, 청록 테두리와 `처음` 딱지.
// 플레이어가 닫을 때까지 안내를 표시한다.

import { useEffect, useState } from 'react';
import type { GuideLine } from '../data/guide.ts';

export function GuideNote({ line, placement, onClose }: { line: GuideLine; placement: 'scene' | 'phone' | 'stock'; onClose: () => void }) {
  // 아래에서 네 단계로 올라오도록, 그린 다음 장에 켠다
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, [line.id]);
  return (
    <div className={`guide px6 guide-${placement}${on ? ' on' : ''}`}>
      <span className="gtag px6 t9" aria-hidden="true">{line.tag ?? '처음'}</span>
      <span className="t9 gtxt" role="status">{line.text}</span>
      <button type="button" className="gclose px6 t9" aria-label="처음 안내 닫기" onClick={onClose}>
        닫기
      </button>
    </div>
  );
}
