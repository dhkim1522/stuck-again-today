import { Fragment, useState } from 'react';
import type { LifeStoryCardDetails, LifeStoryChoice } from './lifeStoryCards.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { ConfirmationDialog } from './ConfirmationDialog.tsx';
import { LifeChoiceActions } from './LifeChoiceActions.tsx';
import { choiceWon, signedChoiceWon, tone } from './format.ts';
import { LifeChoiceDialog } from './LifeChoiceDialog.tsx';
import { phoneArtFamily } from './phoneArt.ts';
import { ActionButton, ActionRow } from './UiChrome.tsx';
import { isWalkArt, walkDayArt } from './walkArt.ts';

export function BlindDateCard({ card, pending, cash, feedback, after, onChoose, onDismiss }: {
  card: LifeStoryCardDetails;
  pending: boolean;
  cash: number;
  feedback?: string;
  /** 고른 뒤의 글(1안 비교 시안). 주면 같은 창이 이 글과 「확인」으로 바뀌고, 「확인」·닫기는 onDismiss다 */
  after?: string;
  onChoose: (choice: LifeStoryChoice) => void;
  onDismiss: () => void;
}) {
  const [confirmWalk, setConfirmWalk] = useState(false);
  // 고르기 전에 확인 창을 띄우는 선택(희망퇴직 신청 등). 취소하면 카드로 돌아온다.
  const [asking, setAsking] = useState<LifeStoryChoice>();
  const askingAction = asking === undefined ? undefined : card.actions.find(action => action.choice === asking && action.confirm);
  const walkAction = card.actions.find(action => action.confirmWalk);
  const confirming = !!walkAction && confirmWalk;
  const underfunded = card.actions.some(action => action.requiredCash > 0 && cash < action.requiredCash);
  const walkAvailable = card.actions.some(action => action.choice === 'walk');
  const title = confirming ? '같이 걸을까' : card.title;
  // 휴대폰·고지서 그림은 열린 시각으로 고른다(src/ui/phoneArt.ts). 카드가 열려 있는 동안 시계가 가도 연 때의 그림을 두고, 다른 그림으로 바뀔 때만 따라간다
  // 산책 그림(낮빛·밤 판)도 같다
  const [openedArt, setOpenedArt] = useState(card.art);
  // 차 대신 산책을 고르는 확인 창은 이 카드를 연 때의 산책 판이다
  const [openedWalkArt] = useState(() => card.walkArt ?? walkDayArt);
  if (openedArt !== card.art && !(phoneArtFamily(openedArt) && phoneArtFamily(openedArt) === phoneArtFamily(card.art))
    && !(isWalkArt(openedArt) && isWalkArt(card.art))) setOpenedArt(card.art);
  const art = confirming ? openedWalkArt : openedArt;
  const close = () => {
    if (pending) return;
    if (confirming) setConfirmWalk(false);
    else onDismiss();
  };
  const actions = after !== undefined ? (
    <ActionRow>
      <ActionButton variant="primary" onClick={onDismiss}>확인</ActionButton>
    </ActionRow>
  ) : card.actions.length > 0 && <LifeChoiceActions className="blind-date-options" choices={confirming ? [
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
    onClick: () => action.confirmWalk ? setConfirmWalk(true) : action.confirm ? setAsking(action.choice) : onChoose(action.choice),
    // 들어오는 돈(되팔기·용돈)은 생활 카드와 같이 부호와 색으로 읽힌다.
    ...(action.cost < 0 ? { detailTone: tone(-action.cost), detail: <>
      {signedChoiceWon(-action.cost)}
      {action.minutes > 0 && <> · <ChoiceDuration minutes={action.minutes} /></>}
    </> } : {
      detail: (action.requiredCash > 0 || action.minutes > 0) ? <>
        {action.requiredCash ? `${action.cost ? '' : '예정 '}${choiceWon(action.requiredCash)}` : '무료'}
        {action.minutes > 0 && <> · <ChoiceDuration minutes={action.minutes} /></>}
      </> : undefined,
    }),
  }))} />;

  return (
    <LifeChoiceDialog title={title} description={after ?? (confirming ? '밖에서 걷자는 말에 상대도 좋다고 했다.' : card.text)}
      afterChoice={after !== undefined} hasArt focusableContent focusKey={JSON.stringify([confirming, feedback, after !== undefined])}
      onDismiss={after !== undefined ? onDismiss : close} hideClose={pending} actions={actions}>
      {after === undefined && <>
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
      </>}
      {art && <img className="life-illustration" src={art} alt="" decoding="async" />}
      {after === undefined && !confirming && underfunded && <p className="t9 warn-t">{card.shortfall ? card.shortfall : card.id === 'offer'
        ? '소개팅 비용이 부족해요.'
        : card.id === 'lease-contract' ? '이사비가 부족해요.'
        : card.id === 'dinner-later' ? '저녁값이 부족해요. 안부는 전할 수 있어요.'
        : `찻값이 부족해요.${walkAvailable ? ' 산책을 제안할 수 있어요.' : ''}`}
      </p>}
      {askingAction?.confirm && (
        <ConfirmationDialog placement="stage" isolateKeyEvents idPrefix={`${card.id}-confirm`}
          title={askingAction.confirm.title} description={askingAction.confirm.text}
          busy={pending} focus={pending ? 'dialog' : 'cancel'}
          cancel={{ label: askingAction.confirm.cancel, onClick: () => setAsking(undefined) }}
          confirm={{ label: askingAction.confirm.confirm, onClick: () => { setAsking(undefined); onChoose(askingAction.choice); } }}
        />
      )}
    </LifeChoiceDialog>
  );
}
