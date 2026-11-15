// "알림 받을까요?" (V2-2): 처음 20:00 결산을 닫은 뒤 한 번 묻는다. 모양은 생활 카드를 빌렸다.

import { NOTICES } from '../data/notices.ts';
import { askNotify, declineNotify } from './notify.ts';
import { devFlags, type Game } from './game.ts';
import { useLeave } from './motion.ts';

export function NotifyAsk({ game, onClose }: { game: Game; onClose: () => void }) {
  const [leaving, close] = useLeave(onClose);
  return (
    <div className={`event-layer life${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal card-modal fork-modal px10" role="dialog" aria-label={NOTICES.ask.title}>
        <div className="top">
          <span className="tag px6 t9">알림</span>
        </div>
        <h1 className="t14 title">{NOTICES.ask.title}</h1>
        <p className="t9 txt">{NOTICES.ask.body}</p>
        <div className="btns">
          <button
            type="button"
            className="btn main px6 t11b"
            onClick={() => {
              void askNotify(game).finally(() => close());
            }}
          >
            {NOTICES.ask.yes}
          </button>
          <button
            type="button"
            className="btn px6 t11"
            onClick={() => {
              declineNotify(game);
              close();
            }}
          >
            {NOTICES.ask.no}
          </button>
        </div>
      </div>
    </div>
  );
}
