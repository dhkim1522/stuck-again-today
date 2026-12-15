// 생활 카드 모달. 시안: docs/pixel/life.src.html
// 그림을 불러오지 못하면 작은 도트 아이콘으로 대신한다. 선택지가 있으면 버튼 두 개,
// 직접 선택하면 App에서 확정한다. 미리보기·지난 선택은 결과를 조회한다.

import { useLayoutEffect, useRef, useState } from 'react';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { lifeIllustrations } from '../data/lifeIllustrations.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { chapterEdition } from '../edition.ts';
import { cardText, type CardShown } from '../engine/player.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { signedWon, tone } from './format.ts';
import { ChoiceDuration, durationPlacement } from './ChoiceDuration.tsx';
import { devFlags } from './game.ts';
import { LifeChoiceActions } from './LifeChoiceActions.tsx';
import { stockOf } from './market.ts';
import { drawLifeIcon } from './pixel.ts';
import { useLeave } from './motion.ts';
import { ActionButton, ActionRow, Panel, PanelHeader } from './UiChrome.tsx';
import { eventImageUrl } from './watercolor.ts';
import './event-layout.css';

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
}: {
  onChoose: (i: 0 | 1) => void;
  t: GameTime;
  shown: CardShown;
  onClose: () => void;
  preview?: boolean;
  dismissible?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const card = LIFE_CARDS.find((c) => c.id === shown.card)!;
  const { title, text } = cardText(shown, (id) => stockOf(id).name);
  // 고른 선택지 (고르는 카드). 이미 골랐던 카드면 그 결과부터
  const [picked, setPicked] = useState<number | null>(shown.pending ? null : (shown.choice ?? null));
  const [failedArt, setFailedArt] = useState<string>();
  const art = lifeIllustrations[card.id];
  const illustration = art && eventImageUrl(art.scene);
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
  useBackStep(dismissible && !leaving, 4, close);
  useLayoutEffect(() => {
    if (dismissible) panel.current?.focus({ preventScroll: true });
  }, [dismissible]);
  const showCosts = card.choices?.some((choice) => choice.cash !== 0);
  const actions = card.choices && picked == null ? (
    <LifeChoiceActions choices={card.choices.map((choice, i) => ({
      key: choice.label,
      label: choice.label,
      minutes: duration.perChoice ? choice.minutes : undefined,
      detail: showCosts && !/^[\d,]+(?:만)?\s*원$/.test(choice.label)
        ? signedWon(choice.cash)
        : undefined,
      detailTone: tone(choice.cash) || 'sub',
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
    <div className={`event-layer life${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <Panel ref={panel} className={`modal card-modal scene-event-card life-choice-dialog${hasArt ? ' has-life-art' : ''}`}
        role="dialog" aria-label={`생활: ${title}`} aria-modal={dismissible || undefined} tabIndex={dismissible ? -1 : 0}
        inert={leaving} onKeyDown={dismissible ? event => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
          } else keepTabInside(event.currentTarget, event.nativeEvent);
        } : undefined}>
        <PanelHeader title="생활" icon="wallet" closeLabel="생활 카드 닫기" onClose={dismissible ? close : undefined} />
        <div className="scene-event-content" tabIndex={chapterEdition ? 0 : undefined}>
          <div className="top">
            {!hasArt && <canvas ref={pic} className="pic px6" width={32} height={32} aria-hidden="true" />}
            <div className="meta choice-meta">
              <span className="t9 sub">
                {shown.day === t.day ? '오늘' : '그날'} {formatMinute(shown.minute)}
              </span>
              {picked == null && <ChoiceDuration minutes={duration.common} />}
            </div>
          </div>
          <h1 className="t14 title">{title}</h1>
          <p className={`t9 txt${ch ? ' swap' : ''}`} key={ch ? 'after' : 'text'}>
            {ch ? fill(ch.after) : text}
          </p>
          {hasArt && <img className="life-illustration" src={illustration} alt={art.alt} decoding="async" onError={() => setFailedArt(illustration)} />}
          {!card.choices && card.cash != null && <Money label={card.label ?? (card.cash < 0 ? '나간 돈' : '들어온 돈')} cash={card.cash} />}
          {ch && ch.cash !== 0 && <Money label={ch.cash < 0 ? '나간 돈' : '들어온 돈'} cash={ch.cash} />}
          {ch && ch.cash === 0 && ch.effect === 'watchTip' && shown.stock && (
            <div className="money px6">
              <span className="t9 sub">관심 종목에 추가했어요.</span>
              <span className="t11">{stockOf(shown.stock).name}</span>
            </div>
          )}
          {!chapterEdition && !hasArt && actions}
        </div>
        {(chapterEdition || hasArt) && actions}
      </Panel>
    </div>
  );
}
