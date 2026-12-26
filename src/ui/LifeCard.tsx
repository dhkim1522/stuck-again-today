// 생활 카드 모달. 시안: docs/pixel/life.src.html
// 그림을 불러오지 못하면 작은 도트 아이콘으로 대신한다. 선택지가 있으면 버튼 두 개,
// 직접 선택하면 App에서 확정한다. 미리보기·지난 선택은 결과를 조회한다.

import { useLayoutEffect, useRef, useState } from 'react';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { chapterEdition } from '../edition.ts';
import { cardText, type CardShown } from '../engine/player.ts';
import { signedChoiceWon, signedWon, tone } from './format.ts';
import { ChoiceDuration, durationPlacement } from './ChoiceDuration.tsx';
import { devFlags } from './game.ts';
import { LifeChoiceActions } from './LifeChoiceActions.tsx';
import { LifeChoiceDialog } from './LifeChoiceDialog.tsx';
import { stockOf } from './market.ts';
import { drawLifeIcon } from './pixel.ts';
import { useLeave } from './motion.ts';
import { ActionButton, ActionRow } from './UiChrome.tsx';
import { lifeCardArt, type LifeCardMoment } from './lifeCardArt.ts';
import { LIFE_CARD_SHORTFALL, lifeChoicesShort } from './lifeCardShortfall.ts';

function Money({ label, cash }: { label: string; cash: number }) {
  return (
    <div className="money px6">
      <span className="t9 sub">{label}</span>
      <span className={`t11 ${tone(cash)}`}>{signedWon(cash)}</span>
    </div>
  );
}

export function LifeCardModal({
  onChoose,
  t,
  shown,
  onClose,
  preview = false,
  dismissible = false,
  artAt,
  cash,
}: {
  onChoose: (i: 0 | 1) => void;
  t: GameTime;
  shown: CardShown;
  onClose: () => void;
  preview?: boolean;
  dismissible?: boolean;
  /** 카드를 연 때와 곳. 휴대폰·고지서·명세서 그림은 이것으로 판을 고르고, newStory(새 판 life-v3)면 그 판의 글과 그림을 읽는다(lifeCardById) */
  artAt?: LifeCardMoment;
  /** 보유 현금. 주면 그보다 많이 나가는 선택지를 막는다(lifeChoicesShort) */
  cash?: number;
}) {
  // 새 판 여부는 그림이 받는 artAt 하나로만 들어온다(글·그림이 서로 다른 판을 읽지 않게)
  const newStory = !!artAt?.newStory;
  const card = lifeCardById(shown.card, newStory)!;
  const { title, text } = cardText(shown, (id) => stockOf(id).name, newStory);
  // 고른 선택지 (고르는 카드). 이미 골랐던 카드면 그 결과부터
  const [previewPick, setPicked] = useState<number | null>(shown.pending ? null : (shown.choice ?? null));
  // 새 판에서 고른 뒤 App이 같은 카드를 고른 상태(pending 없음, choice)로 넘기면 그 선택의 뒷글을 보인다(1안 비교 시안)
  const picked = previewPick ?? (!shown.pending && shown.choice != null ? shown.choice : null);
  const [failedArt, setFailedArt] = useState<string>();
  // 그림은 카드를 연 때의 판을 열려 있는 동안 둔다
  const [art] = useState(() => lifeCardArt(card, artAt));
  const illustration = art?.url;
  const hasArt = !!illustration && illustration !== failedArt;
  const pic = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const context = pic.current?.getContext('2d');
    if (context) drawLifeIcon(context, card.pic);
  }, [card.pic, hasArt]);

  const choose = (i: 0 | 1) => {
    if (preview) setPicked(i);
    else onChoose(i);
  };
  const duration = durationPlacement(card.choices);
  const ch = picked != null ? card.choices?.[picked] : undefined;
  const fill = (s: string) => s.replaceAll('{stock}', shown.stock ? stockOf(shown.stock).name : '');
  const [leaving, close] = useLeave(onClose, shown);
  const showCosts = card.choices?.some((choice) => choice.cash !== 0);
  const short = card.choices && cash !== undefined && !preview ? lifeChoicesShort(card.choices, cash) : [];
  const underfunded = picked == null && short.some(Boolean);
  const actions = card.choices && picked == null ? (
    <LifeChoiceActions choices={card.choices.map((choice, i) => ({
      key: choice.label,
      label: choice.label,
      minutes: duration.perChoice ? choice.minutes : undefined,
      detail: showCosts && !/^[\d,]+(?:만)?\s*원$/.test(choice.label)
        ? signedChoiceWon(choice.cash, card.choices!.map(other => other.cash))
        : undefined,
      detailTone: tone(choice.cash) || 'sub',
      disabled: short[i],
      onClick: () => choose(i as 0 | 1),
    }))} />
  ) : (
    <ActionRow>
      <ActionButton variant="primary" onClick={close}>
        확인
      </ActionButton>
    </ActionRow>
  );

  return (
    <LifeChoiceDialog title={title} description={ch ? fill(ch.after) : text} afterChoice={!!ch}
      hasArt={hasArt} leaving={leaving} still={devFlags.includes('still')}
      onDismiss={dismissible ? close : undefined} focusableContent={chapterEdition} focusKey={ch ? 'after' : undefined}
      actions={actions} actionsInContent={!chapterEdition && !hasArt}
      beforeTitle={
      <div className="top">
        {!hasArt && <canvas ref={pic} className="pic px6" width={32} height={32} aria-hidden="true" />}
        <div className="meta choice-meta">
          <span className="t9 sub">
            {shown.day === t.day ? '오늘' : '그날'} {formatMinute(shown.minute)}
          </span>
          {picked == null && <ChoiceDuration minutes={duration.common} />}
        </div>
      </div>}>
      {hasArt && art && <img className="life-illustration" src={illustration} alt={art.alt} decoding="async" onError={() => setFailedArt(illustration)} />}
      {underfunded && <p className="t9 warn-t">{LIFE_CARD_SHORTFALL}</p>}
      {!card.choices && card.cash != null && <Money label={card.label ?? (card.cash < 0 ? '나간 돈' : '들어온 돈')} cash={card.cash} />}
      {ch && ch.cash !== 0 && <Money label={ch.cash < 0 ? '나간 돈' : '들어온 돈'} cash={ch.cash} />}
      {ch && ch.cash === 0 && ch.effect === 'watchTip' && shown.stock && (
        <div className="money px6">
          <span className="t9 sub">관심 종목에 추가했어요.</span>
          <span className="t11">{stockOf(shown.stock).name}</span>
        </div>
      )}
    </LifeChoiceDialog>
  );
}
