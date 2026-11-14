// 처음 안내 한 줄. 시안: docs/pixel/flow.src.html "안내"(#guide)
// 폰 시트 윗가장자리 바로 위(폰이 열려 있으면 아래 탭 바로 위)에 뜨는 어두운 카드, 청록 테두리와 `처음` 딱지.
// 알림 한 줄(위쪽, 크림색, "보기")과 자리·색·딱지가 모두 다르다. 누르거나 7초 뒤에 닫힌다(아래 줄이 줄어든다).

import { useEffect, useState } from 'react';
import type { GuideLine } from '../data/guide.ts';

export function GuideNote({ line, open, lift, onClose }: { line: GuideLine; open: boolean; lift: boolean; onClose: () => void }) {
  // 아래에서 네 단계로 올라오도록, 그린 다음 장에 켠다
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, [line.id]);
  return (
    <button type="button" className={`guide px6${on ? ' on' : ''}${open ? ' over-tabs' : lift ? ' over-sleep' : ''}`} onClick={onClose} aria-live="polite">
      <span className="gtag px6 t9">처음</span>
      <span className="t9 gtxt">{line.text}</span>
      <i className="gbar" />
    </button>
  );
}
