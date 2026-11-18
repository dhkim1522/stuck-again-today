// 친구가 시작했을 때 둘 다 받는 주식 1주 (V3-3, 기획서 7장 "초대", 시안 docs/pixel/lottery.src.html #join #join-new).
// 생활 카드 틀: 선물 그림, `친구` 딱지와 시각, 제목, 본문, 받은 종목 카드(받은 때의 값), [확인] [종목 보기].
// 주식은 카드를 띄우기 전에 이미 계좌에 들어가 있다(App.tsx: receiveStock, 받은 날 값으로 산 것으로).

import { useLayoutEffect, useRef } from 'react';
import { FRIEND_NOTICES, fillNotice } from '../data/notices.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { Logo } from './art.tsx';
import { won } from './format.ts';
import { iGa } from './friends.ts';
import { devFlags } from './game.ts';
import { stockOf } from './market.ts';
import { useLeave } from './motion.ts';
import { drawLifeIcon } from './pixel.ts';
import type { JoinReward } from './social.ts';
import { PanelHeader } from './UiChrome.tsx';

/** 받은 보상과 받은 때 (카드에 쓰는 값) */
export interface JoinShown {
  j: JoinReward;
  /** 받은 때의 1주 값 */
  price: number;
  day: number;
  minute: number;
}

/** 카드 제목·본문, 위쪽 알림 한 줄 */
export function joinText(j: JoinReward): { title: string; body: string; alert: string } {
  const v = { name: j.friend.name, i: iGa(j.friend.name) };
  const c = j.side === 'inviter' ? FRIEND_NOTICES.join.inviter : FRIEND_NOTICES.join.invitee;
  return { title: fillNotice(c.title, v), body: fillNotice(c.body, v), alert: fillNotice(FRIEND_NOTICES.join.alert, v) };
}

export function JoinCard({ shown, t, onClose, onStock }: { shown: JoinShown; t: GameTime; onClose: () => void; onStock: (id: string) => void }) {
  const pic = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => drawLifeIcon(pic.current!.getContext('2d')!, 'gift'), []);
  const { title, body } = joinText(shown.j);
  const s = stockOf(shown.j.stock);
  const [leaving, close] = useLeave(onClose, shown);
  return (
    <div className={`event-layer life${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal card-modal scene-event-card ui-panel" role="dialog" aria-label={`친구: ${title}`} inert={leaving}>
        <PanelHeader title="친구" icon="messages" closeLabel="친구 알림 닫기" onClose={close} />
        <div className="scene-event-content">
          <div className="top">
            <canvas ref={pic} className="pic px6" width={32} height={32} aria-hidden="true" />
            <div className="meta col">
              <span className="t9 sub">
                {shown.day === t.day ? '' : '그날 '}
                {formatMinute(shown.minute)}
              </span>
            </div>
          </div>
          <h1 className="t14 title">{title}</h1>
          <p className="t9 txt">{body}</p>
          <div className="join-stock px6">
            <Logo stock={s} />
            <span className="nm">
              <span className="t11">{s.name}</span>
              <span className="t9 sub">1주</span>
            </span>
            <span className="t11">{won(shown.price)}원</span>
          </div>
          <div className="btns">
            <button type="button" className="btn ui-action t11" onClick={close}>
              확인
            </button>
            <button type="button" className="btn main ui-action t11b" onClick={() => onStock(s.id)}>
              종목 보기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
