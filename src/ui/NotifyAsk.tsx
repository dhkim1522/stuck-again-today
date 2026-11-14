// "알림 받을까요?" (V2-2): 처음 20:00 결산을 닫은 뒤 한 번 묻는다. 모양은 생활 카드를 빌렸다.

import { askNotify, declineNotify } from './notify.ts';
import { devFlags, type Game } from './game.ts';

export function NotifyAsk({ game, onClose }: { game: Game; onClose: () => void }) {
  return (
    <div className={`event-layer life${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal card-modal fork-modal px10" role="dialog" aria-label="알림 받을까요?">
        <div className="top">
          <span className="tag px6 t9">알림</span>
        </div>
        <h1 className="t14 title">알림 받을까요?</h1>
        <p className="t9 txt">게임을 켜 둔 채 다른 창을 보고 있을 때, 가진 종목의 소식과 20시 결산을 알려 드려요. 하루 네 개까지, 밤 11시부터 아침 7시까지는 보내지 않아요.</p>
        <div className="btns">
          <button
            type="button"
            className="btn main px6 t11b"
            onClick={() => {
              void askNotify(game).finally(onClose);
            }}
          >
            받을래요
          </button>
          <button
            type="button"
            className="btn px6 t11"
            onClick={() => {
              declineNotify(game);
              onClose();
            }}
          >
            안 받을래요
          </button>
        </div>
      </div>
    </div>
  );
}
