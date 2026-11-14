// 처음 안내 한 줄. 알림 한 줄(소식)과 헷갈리지 않게 딱지 "처음"과 다른 바탕. 누르거나 7초 뒤에 닫힌다.
// 모양은 임시다: 디자이너 시안이 오면 그대로 옮긴다.

import type { GuideLine } from '../data/guide.ts';

export function GuideNote({ line, onClose }: { line: GuideLine; onClose: () => void }) {
  return (
    <button type="button" className="guide px6" onClick={onClose} aria-label={`안내: ${line.text} (누르면 닫혀요)`}>
      <span className="tag px6 t9">처음</span>
      <span className="t9 tx">{line.text}</span>
    </button>
  );
}
