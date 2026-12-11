import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import parkArt from '../assets/weekend/park.png';
import { useBackStep } from './backstep.ts';
import type { LifeStoryCardDetails, LifeStoryChoice } from './lifeStoryCards.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { keepTabInside } from './dialogFocus.ts';
import { won } from './format.ts';
import { ActionButton, ActionRow, Panel, PanelHeader } from './UiChrome.tsx';

export function BlindDateCard({ card, pending, cash, onChoose, onDismiss }: {
  card: LifeStoryCardDetails;
  pending: boolean;
  cash: number;
  onChoose: (choice: LifeStoryChoice) => void;
  onDismiss: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [confirmWalk, setConfirmWalk] = useState(false);
  const walkAction = card.actions.find(action => action.confirmWalk);
  const confirming = !!walkAction && confirmWalk;
  const underfunded = card.actions.some(action => action.requiredCash > 0 && cash < action.requiredCash);
  const walkAvailable = card.actions.some(action => action.choice === 'walk');
  const mainChoice = card.actions.find(action => !action.requiredCash || cash >= action.requiredCash)?.choice;
  const title = confirming ? '같이 걸을까' : card.title;
  const art = confirming ? parkArt : card.art;
  const close = () => {
    if (pending) return;
    if (confirming) setConfirmWalk(false);
    else onDismiss();
  };
  useBackStep(true, 4, close);
  useLayoutEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, [confirming]);

  return (
    <div className="event-layer life">
      <div className="scrim" />
      <Panel ref={panel} className="modal card-modal scene-event-card life-choice-dialog has-life-art" role="dialog" aria-modal="true"
        aria-label={`생활: ${title}`} tabIndex={-1} onKeyDown={event => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
          } else keepTabInside(event.currentTarget, event.nativeEvent);
        }}>
        <PanelHeader title="생활" icon="wallet" closeLabel="생활 카드 닫기" onClose={pending ? undefined : close} />
        <div className="scene-event-content" tabIndex={0}>
          <h1 className="t14 title">{title}</h1>
          <p className="t9 txt">{confirming ? '밖에서 걷자고 하니 상대도 좋다고 한다. 같이 걸을까요?' : card.text}</p>
          {!confirming && card.details && <dl className="life-card-details">
            {card.details.map(({ label, value, emphasis }) => (
              <Fragment key={label}>
                <dt className="t9">{label}</dt>
                <dd className={emphasis ? 't11b life-card-detail-emphasis' : 't9'}>{value}</dd>
              </Fragment>
            ))}
          </dl>}
          {!confirming && card.status && <p className="t9 txt warn-t">{card.status}</p>}
          {art && <img className="life-illustration" src={art} alt="" decoding="async" />}
          {!confirming && underfunded && <p className="t9 warn-t">{card.id === 'offer'
            ? '지금 가진 돈으로는 소개팅 비용을 내기 어렵다.'
            : card.id === 'lease-contract' ? '지금 가진 현금으로는 이사비를 내기 어려워요.'
            : card.id === 'dinner-later' ? '지금 가진 현금으로는 저녁 비용을 내기 어려워요. 안부는 전할 수 있어요.'
            : `지금 가진 돈으로는 차를 마시기 어렵다.${walkAvailable ? ' 밖에서 걸을 수 있을지 물어볼까?' : ''}`}
          </p>}
        </div>
        <ActionRow className={`blind-date-options${!confirming && card.actions.length > 2 ? ' blind-date-options-grid' : ''}`}>
          {confirming ? <>
            <ActionButton variant="primary" disabled={pending} onClick={() => onChoose(walkAction.choice)}>
              같이 걷는다
              <span className="life-choice-cost">무료 · <ChoiceDuration minutes={walkAction.minutes} /></span>
            </ActionButton>
            <ActionButton disabled={pending} onClick={close}>이전</ActionButton>
          </> : card.actions.map(action => (
            <ActionButton key={String(action.choice)} variant={action.choice === mainChoice ? 'primary' : 'secondary'}
              disabled={pending || (action.requiredCash > 0 && cash < action.requiredCash)}
              onClick={() => action.confirmWalk ? setConfirmWalk(true) : onChoose(action.choice)}>
              {action.label}
              {(action.requiredCash > 0 || action.minutes > 0) && <span className="life-choice-cost">
                {action.requiredCash ? `${action.cost ? '' : '예정 '}${won(action.requiredCash)}원` : '무료'}
                {action.minutes > 0 && <> · <ChoiceDuration minutes={action.minutes} /></>}
              </span>}
            </ActionButton>
          ))}
        </ActionRow>
      </Panel>
    </div>
  );
}
