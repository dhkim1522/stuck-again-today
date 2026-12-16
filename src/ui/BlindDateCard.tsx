import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import parkArt from '../assets/weekend/park.png';
import { useBackStep } from './backstep.ts';
import type { LifeStoryCardDetails, LifeStoryChoice } from './lifeStoryCards.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { keepTabInside } from './dialogFocus.ts';
import { LifeChoiceActions } from './LifeChoiceActions.tsx';
import { won } from './format.ts';
import { Panel, PanelHeader } from './UiChrome.tsx';

export function BlindDateCard({ card, pending, cash, feedback, onChoose, onDismiss }: {
  card: LifeStoryCardDetails;
  pending: boolean;
  cash: number;
  feedback?: string;
  onChoose: (choice: LifeStoryChoice) => void;
  onDismiss: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [confirmWalk, setConfirmWalk] = useState(false);
  const walkAction = card.actions.find(action => action.confirmWalk);
  const confirming = !!walkAction && confirmWalk;
  const underfunded = card.actions.some(action => action.requiredCash > 0 && cash < action.requiredCash);
  const walkAvailable = card.actions.some(action => action.choice === 'walk');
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
  }, [confirming, feedback]);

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
          <p className="t9 txt">{confirming ? '밖에서 걷자는 말에 상대도 좋다고 했다.' : card.text}</p>
          {!confirming && card.details && <dl className="life-card-details">
            {card.details.map(({ label, value, emphasis }) => (
              <Fragment key={label}>
                <dt className="t9">{label}</dt>
                <dd className={emphasis ? 't11b life-card-detail-emphasis' : 't9'}>{value}</dd>
              </Fragment>
            ))}
          </dl>}
          {!confirming && card.status && <p className="t9 txt warn-t">{card.status}</p>}
          {feedback && <p className="t9 txt warn-t" role="alert">{feedback}</p>}
          {art && <img className="life-illustration" src={art} alt="" decoding="async" />}
          {!confirming && underfunded && <p className="t9 warn-t">{card.id === 'offer'
            ? '소개팅 비용이 부족해요.'
            : card.id === 'lease-contract' ? '이사비가 부족해요.'
            : card.id === 'dinner-later' ? '저녁값이 부족해요. 안부는 전할 수 있어요.'
            : `찻값이 부족해요.${walkAvailable ? ' 산책을 제안할 수 있어요.' : ''}`}
          </p>}
        </div>
        {card.actions.length > 0 && <LifeChoiceActions className="blind-date-options" choices={confirming ? [
          {
            key: 'walk',
            label: '같이 걷는다',
            variant: 'primary',
            disabled: pending,
            onClick: () => onChoose(walkAction.choice),
            detail: <>무료 · <ChoiceDuration minutes={walkAction.minutes} /></>,
          },
          { key: 'previous', label: '이전', disabled: pending, onClick: close },
        ] : card.actions.map(action => ({
          key: String(action.choice),
          label: action.label,
          disabled: pending || action.disabled || (action.requiredCash > 0 && cash < action.requiredCash),
          onClick: () => action.confirmWalk ? setConfirmWalk(true) : onChoose(action.choice),
          detail: (action.requiredCash > 0 || action.minutes > 0) ? <>
            {action.requiredCash ? `${action.cost ? '' : '예정 '}${won(action.requiredCash)}원` : '무료'}
            {action.minutes > 0 && <> · <ChoiceDuration minutes={action.minutes} /></>}
          </> : undefined,
        }))} />}
      </Panel>
    </div>
  );
}
