import { useLayoutEffect, useRef } from 'react';
import { useBackStep } from './backstep.ts';
import { blindDateCardDetails, type BlindDateCard as CardId } from './blindDate.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { keepTabInside } from './dialogFocus.ts';
import { won } from './format.ts';
import { ActionButton, ActionRow, Panel, PanelHeader } from './UiChrome.tsx';

export function BlindDateCard({ id, pending, cash, onChoose, onDismiss }: {
  id: CardId;
  pending: boolean;
  cash: number;
  onChoose: (accept: boolean) => void;
  onDismiss: () => void;
}) {
  const card = blindDateCardDetails(id);
  const panel = useRef<HTMLDivElement>(null);
  const affordable = !card.cost || cash >= card.cost;
  useBackStep(true, 4, () => { if (!pending) onDismiss(); });
  useLayoutEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, [id]);

  return (
    <div className="event-layer life">
      <div className="scrim" />
      <Panel ref={panel} className="modal card-modal scene-event-card has-life-art" role="dialog" aria-modal="true"
        aria-label={`생활: ${card.title}`} tabIndex={-1} onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            if (!pending) onDismiss();
          } else keepTabInside(event.currentTarget, event.nativeEvent);
        }}>
        <PanelHeader title="생활" icon="wallet" closeLabel="생활 카드 닫기" onClose={pending ? undefined : onDismiss} />
        <div className="scene-event-content">
          <h1 className="t14 title">{card.title}</h1>
          <p className="t9 txt">{card.text}</p>
          {card.art && <img className="life-illustration" src={card.art} alt="" decoding="async" />}
          {!affordable && <p className="t9 warn-t">현금이 부족해요.</p>}
        </div>
        <ActionRow>
          <ActionButton variant="primary" disabled={pending || !affordable} onClick={() => onChoose(true)}>
            {card.yes}
            {card.cost && <span className="life-choice-cost">{won(card.cost)}원 · <ChoiceDuration minutes={card.minutes} /></span>}
          </ActionButton>
          <ActionButton disabled={pending} onClick={() => onChoose(false)}>{card.no}</ActionButton>
        </ActionRow>
      </Panel>
    </div>
  );
}
