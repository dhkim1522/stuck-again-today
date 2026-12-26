// 돌아왔을 때와 주말 요약. 지난 소식은 요약에서 선택하고 한 건씩 넘겨 본다.

import { useLayoutEffect, useRef, useState } from 'react';
import { eventArtFor } from '../data/eventArt.ts';
import { WEEKEND_PLACES } from '../data/weekend.ts';
import { RACE_HORSES } from '../data/weekendRace.ts';
import { chapterEdition } from '../edition.ts';
import { WEEKDAY_NAMES, dateToEpochDay, weekday } from '../engine/calendar.ts';
import { compareTime, formatMinute, type GameTime } from '../engine/clock.ts';
import { backDate, backSummary, totalNow, type Away } from './back.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import './back.css';
import { ArticleRow } from './ArticleRow.tsx';
import { EventModal, WcCut } from './EventModal.tsx';
import { dateLabel, newsTag, pct, signedWon, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { newsWhen, type NewsEntry } from './news.ts';
import { ActionButton, ActionRow, Panel, PanelHeader, StatusBadge } from './UiChrome.tsx';

const LIFE_TAG = { background: '#2e6b58', color: 'var(--ink)' };

/** 화면 확인용: 주소에 -weekend를 붙이면 전 거래일 23:40에 잠든 주말 요약으로 본다 (예: #0930-d5-back-weekend-summary-still) */
function devAway(game: Game, t: GameTime, away: Away): Away {
  if (away.race || !devFlags.includes('weekend')) return away;
  const from = { day: t.day - 1, minute: 23 * 60 + 40 };
  return { from, fromTotal: totalNow(game, from), weekend: true };
}

export function BackView({ game, t, away, covered, raceResumedAt, onRead, onDone }: {
  game: Game;
  t: GameTime;
  away: Away;
  covered: boolean;
  raceResumedAt?: GameTime;
  onRead: (entry: NewsEntry) => void;
  onDone: () => void;
}) {
  // 들어온 순간의 요약을 그대로 둔다 (보는 동안 시계가 흘러도 바뀌지 않게)
  const [sum] = useState(() => backSummary(game, devAway(game, t, away), t));
  const [cardIndex, setCardIndex] = useState(-1);
  const [article, setArticle] = useState<NewsEntry | null>(null);
  const card = sum.cards[cardIndex];
  const art = card && eventArtFor(card.item.template, card.item.stage);
  const viewing = !!art;
  const hasNext = viewing && cardIndex + 1 < sum.cards.length;
  const action = useRef<HTMLButtonElement>(null);
  const articleTrigger = useRef<HTMLButtonElement>(null);
  useBackStep(!covered, 4, onDone, chapterEdition);
  useBackStep(viewing && !covered, 5, () => setCardIndex(-1), chapterEdition);
  useLayoutEffect(() => {
    if (!covered) action.current?.focus({ preventScroll: true });
  }, [viewing, hasNext, covered]);
  const read = (entry: NewsEntry, trigger: HTMLButtonElement) => {
    articleTrigger.current = trigger;
    onRead(entry);
    setArticle(entry);
  };

  const { ongoing } = sum;
  const ongoingEntry = ongoing?.entry;
  const diff = sum.after - sum.before;
  const summaryTitle = sum.weekdayClosure ? '휴장 요약' : sum.weekend ? '주말 요약' : '그동안';
  const activity = sum.weekendPlace ? WEEKEND_PLACES[sum.weekendPlace] : undefined;
  const winner = RACE_HORSES.find(horse => horse.number === sum.race?.order[0]);
  const picked = RACE_HORSES.find(horse => horse.number === sum.race?.choice.horse);
  const dateAndTime = (at: GameTime) => `${dateLabel(backDate(at, game.world))} ${formatMinute(at.minute)}`;
  return (
    <div className={`view back${devFlags.includes('still') ? ' still' : ''}`} inert={covered} onKeyDown={(e) => {
      if (!article) keepTabInside(e.currentTarget, e.nativeEvent);
    }}>
      <div className={sum.race ? 'dim back-race-dim' : 'dim'} />
      {card && art ? (
        <Panel className="card" role="dialog" aria-modal="true" aria-label="지난 소식">
          <PanelHeader title="지난 소식" icon="news" closeLabel="지난 소식 닫기" onClose={() => setCardIndex(-1)} />
          <WcCut key={card.item.id} scene={art.scene} alt={art.alt} />
          <span className="cap">
            <span className="m">
              {chapterEdition
                ? <StatusBadge label={card.item.tag} />
                : <span className={`tag px6 t9${newsTag(card.item.tag)}`}>{card.item.tag}</span>}
              <span className="t9 sub">
                {WEEKDAY_NAMES[weekday(dateToEpochDay(card.item.date))]} {newsWhen(card)}
              </span>
            </span>
            <span className="t11b">{card.item.title}</span>
          </span>
          <span className="prog" role="img" aria-label={`${sum.cards.length}건 중 ${cardIndex + 1}번째`}>
            {sum.cards.map((c, k) => (
              <i key={c.item.id} className={k <= cardIndex ? 'on' : ''} />
            ))}
          </span>
          <ActionRow className="back-card-actions">
            <ActionButton variant={hasNext ? 'secondary' : 'primary'} textSize="regular" ref={action} onClick={() => setCardIndex(-1)}>
              요약으로
            </ActionButton>
            {hasNext && (
              <ActionButton variant="primary" onClick={() => setCardIndex(cardIndex + 1)}>
                다음 소식
              </ActionButton>
            )}
          </ActionRow>
        </Panel>
      ) : (
        <Panel className="sum" role="dialog" aria-modal="true" aria-label={sum.race || sum.weekdayClosure ? summaryTitle : '그동안 있었던 일'} inert={!!article}>
          <PanelHeader title={summaryTitle} icon="notebook" closeLabel="복귀 요약 닫기" onClose={onDone} />
          <span className="m">
            <span className="t9 sub">{sum.when}</span>
          </span>
          <div className="back-body" role="region" aria-label="복귀 요약 본문" tabIndex={0}>
            {sum.race && winner && (
              <div className="box px6 back-race-result">
                <div className="back-race-heading">
                  <strong className="t11b">경마장</strong>
                  <span className="t9 sub">{sum.race.choice.horse === null ? '관전' : sum.race.choice.horse === winner.number ? '적중' : '낙첨'}</span>
                </div>
                <dl className="back-race-lines">
                  <div><dt>1등 말</dt><dd>{winner.number}번 {winner.name}</dd></div>
                  {picked && picked.number !== winner.number && (
                    <div><dt>고른 말</dt><dd>{picked.number}번 {picked.name} · {sum.race.order.indexOf(picked.number) + 1}위</dd></div>
                  )}
                  <div><dt>경주 순손익</dt><dd className={tone(sum.race.net)}>{signedWon(sum.race.net)}</dd></div>
                </dl>
              </div>
            )}
            {sum.weekend ? (
              <div className="col">
                <span className="t9 sub">{sum.race ? '주말 생활 지출' : sum.weekdayClosure ? '휴장일에 나간 돈' : '주말에 나간 돈'}</span>
                <span className={`t14 big ${tone(sum.spent)}`}>
                  {sum.spent < 0 ? '-' : ''}
                  {won(Math.abs(sum.spent))}
                  <small>원</small>
                </span>
                {sum.spentDetail && <span className="t11 sub">{sum.spentDetail}</span>}
              </div>
            ) : (
              <div className="col">
                <span className="t9 sub">내 자산</span>
                <span className={`t14 big ${tone(Math.round(diff))}`}>
                  {diff > 0 ? '+' : diff < 0 ? '-' : ''}
                  {won(Math.abs(diff))}
                  <small>원</small>
                </span>
                <span className={`t11 ${tone(Math.round(diff))}`}>
                  {won(sum.before)}원 → {won(sum.after)}원
                </span>
              </div>
            )}
            {sum.race && (
              <div className="box px6">
                <dl className="back-race-lines">
                  <div><dt>{raceResumedAt ? '경주 뒤 첫 거래일' : '다음 거래일'}</dt><dd>{dateAndTime(t)}</dd></div>
                  {compareTime(game.account.at, t) <= 0 && (
                    <div><dt>{raceResumedAt ? '그날 아침 현금' : '아침 현금 잔액'}</dt><dd className={sum.cash < 0 ? 'down' : undefined}>{won(sum.cash)}원</dd></div>
                  )}
                  {raceResumedAt && <div><dt>게임을 다시 연 시각</dt><dd>{dateAndTime(raceResumedAt)}</dd></div>}
                </dl>
              </div>
            )}
            {activity && !sum.race && (
              <div className="box px6">
                <span className="t9 sub">{activity.title}</span>
                <span className="t11">{sum.weekendResult ?? activity.result}</span>
              </div>
            )}
            {sum.weekend
              ? sum.watch.length > 0 && (
                  <div className="box px6">
                    <span className="t9 sub">{sum.weekdayClosure ? '내 종목 관련 휴장일 소식' : '내 종목 관련 주말 소식'}</span>
                    {sum.watch.map(({ entry, stock, why }) => (
                      <ArticleRow key={stock} id={entry.item.id} title={why} context={stockOf(stock).name}
                        onClick={event => read(entry, event.currentTarget)} />
                    ))}
                  </div>
                )
              : sum.movers.length > 0 && (
                  <div className="box px6">
                    <span className="t9 sub">크게 움직인 내 종목</span>
                    {sum.movers.map((m) => (
                      <div key={m.stock} className="r">
                        <span className="t11 nm">{stockOf(m.stock).name}</span>
                        <span className={`t11 ${tone(m.change)}`}>
                          {m.pnl !== undefined && `${m.pnl > 0 ? '+' : m.pnl < 0 ? '-' : ''}${won(Math.abs(m.pnl))}원 · `}
                          {pct(m.change)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
            {sum.passed.length > 0 && (
              <div className="box px6">
                <span className="t9 sub">고르지 못한 일</span>
                {sum.passed.map((text, k) => (
                  <div key={k} className="r">
                    <StatusBadge label="생활" tone="life" />
                    <span className="t9 back-headline">{text}</span>
                  </div>
                ))}
              </div>
            )}
            {sum.happened.length > 0 && (
              <div className="box px6">
                <span className="t9 sub">그동안 있었던 일</span>
                {sum.happened.map((h, k) => h.kind === 'news' ? (
                  <ArticleRow key={h.entry.item.id} id={h.entry.item.id} title={h.entry.item.title} tag={h.entry.item.tag}
                    onClick={event => read(h.entry, event.currentTarget)} />
                ) : (
                  <div key={k} className="r">
                    {chapterEdition
                      ? <StatusBadge label={h.tag} tone="life" />
                      : <span className="tag px6 t9" style={LIFE_TAG}>{h.tag}</span>}
                    <span className="t9 back-headline">{h.text}</span>
                  </div>
                ))}
              </div>
            )}
            {ongoing && (
              <div className="box px6">
                <span className="t9 sub">이어지는 소식</span>
                {ongoingEntry
                  ? <ArticleRow id={ongoingEntry.item.id} title={ongoing.text}
                    onClick={event => read(ongoingEntry, event.currentTarget)} />
                  : <span className="t9 back-headline">{ongoing.text}</span>}
              </div>
            )}
            {sum.line && <p className="t9 line">{sum.line}</p>}
          </div>
          <div className="back-summary-actions">
            {sum.cards.length > 0 && (
              <ActionButton onClick={() => setCardIndex(0)}>
                지난 소식 다시 보기
              </ActionButton>
            )}
            <ActionButton variant="primary" ref={action} onClick={onDone}>
              {sum.ok}
            </ActionButton>
          </div>
        </Panel>
      )}
      {article && <EventModal game={game} entry={article} at={t} covered={covered} returnFocus={articleTrigger.current} onClose={() => setArticle(null)} />}
    </div>
  );
}
