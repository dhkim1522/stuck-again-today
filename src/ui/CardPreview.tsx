// 결산 카드 미리보기 (V3-1, 시안 docs/pixel/share.src.html #preview·#dpreview). 결산 모달과 수첩 일기에서 같은 창.
// 이벤트 모달 틀: 카드 딱지 + 날짜, 카드 그림(1080×1350을 322×403으로 줄여 보임), [닫기][보내기].
// 닫으면 연 곳(결산·수첩)이 그대로 남아 있다. 덮개를 눌러도 닫힌다.

import { useEffect, useMemo, useRef } from 'react';
import type { DayRecord } from '../engine/player.ts';
import { Icon } from './art.tsx';
import { dateLabel } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { track } from './metrics.ts';
import { useLeave } from './motion.ts';
import { canShareFiles, cardAlt, cardData, cardFileName, CARD_H, CARD_W, drawCard, sendCard } from './shareCard.ts';
import { PanelHeader } from './UiChrome.tsx';

export function CardPreview({ game, rec, from, onClose }: { game: Game; rec: DayRecord; from: 'settle' | 'diary'; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const data = useMemo(() => cardData(game, rec), [game, rec]);
  // 그림 파일은 미리 만들어 둔다 (누르는 순간 공유 시트를 열어야 브라우저가 막지 않는다)
  const file = useRef<Promise<File | null>>(Promise.resolve(null));
  useEffect(() => {
    const c = ref.current!;
    file.current = drawCard(c, data).then(
      () => new Promise<File | null>((res) => c.toBlob((b) => res(b ? new File([b], cardFileName(data.date), { type: 'image/png' }) : null), 'image/png')),
    );
  }, [data]);
  const [leaving, close] = useLeave(onClose, rec);
  const share = canShareFiles();
  const send = async () => {
    const f = await file.current;
    if (!f) return;
    const how = await sendCard(f);
    if (how !== 'cancelled') track('card', { how, from });
  };
  return (
    <div className={`event-layer card-pv${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={close} />
      <div className="modal pv-modal console-dialog ui-panel" role="dialog" aria-label="결산 카드 미리보기" inert={leaving}>
        <PanelHeader title="결산 카드 미리보기" icon="image" closeLabel="결산 카드 닫기" onClose={close} />
        <div className="console-dialog-content">
          <div className="top">
            <span className="t9 sub">{dateLabel(rec.date)}요일</span>
          </div>
          <canvas ref={ref} className="pvc" width={CARD_W} height={CARD_H} role="img" aria-label={cardAlt(data)} />
          <div className="btns ic">
            <button type="button" className="btn ui-action t11" onClick={close}>
              닫기
            </button>
            <button type="button" className="btn main ui-action t11b" onClick={() => void send()}>
              <Icon name={share ? 'share' : 'download'} />
              {share ? '공유하기' : '이미지 저장'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
