// "알림 받을까요?" (V2-2): 처음 20:00 결산을 닫은 뒤 한 번 묻는다. 모양은 생활 카드를 빌렸다.

import { NOTICES } from '../data/notices.ts';
import { askNotify, declineNotify } from './notify.ts';
import { devFlags, type Game } from './game.ts';
import { useLeave } from './motion.ts';
import { PanelHeader } from './UiChrome.tsx';

export function NotifyAsk({ game, onClose }: { game: Game; onClose: () => void }) {
  const [leaving, close] = useLeave(onClose);
  return (
    <div className={`event-layer life${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal card-modal scene-event-card fork-modal ui-panel" role="dialog" aria-label={NOTICES.ask.title} inert={leaving}>
        <PanelHeader title={NOTICES.ask.title} icon="info" />
        <div className="scene-event-content">
          <p className="t9 txt">{NOTICES.ask.body}</p>
          <div className="btns">
            <button
              type="button"
              className="btn main ui-action t11b"
              onClick={() => {
                void askNotify(game).finally(() => close());
              }}
            >
              {NOTICES.ask.yes}
            </button>
            <button
              type="button"
              className="btn ui-action t11"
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
    </div>
  );
}
