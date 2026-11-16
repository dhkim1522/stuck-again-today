// 돌아왔을 때와 주말 주마등. 시안: docs/pixel/flow.src.html "돌아왔을 때"
// 그사이 큰 소식의 수채화가 제목과 함께 2.6초씩 스쳐 가고(누르면 건너뜀), 마지막에 요약 한 장.

import { useEffect, useState } from 'react';
import { eventArtFor } from '../data/eventArt.ts';
import { WEEKDAY_NAMES, dateToEpochDay, weekday } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { backSummary, totalNow, type Away } from './back.ts';
import './back.css';
import { WcCut } from './EventModal.tsx';
import { newsTag, pct, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { newsWhen } from './news.ts';

const CARD_MS = 2600;
const LIFE_TAG = { background: '#2e6b58', color: 'var(--ink)' };

/** 화면 확인용: 주소에 -weekend를 붙이면 전 거래일 23:40에 잠든 주말 요약으로 본다 (예: #0930-d5-back-weekend-summary-still) */
function devAway(game: Game, t: GameTime, away: Away): Away {
  if (!devFlags.includes('weekend')) return away;
  const from = { day: t.day - 1, minute: 23 * 60 + 40 };
  return { from, fromTotal: totalNow(game, from), weekend: true };
}

export function BackView({ game, t, away, onDone }: { game: Game; t: GameTime; away: Away; onDone: () => void }) {
  // 들어온 순간의 요약을 그대로 둔다 (보는 동안 시계가 흘러도 바뀌지 않게)
  const [sum] = useState(() => backSummary(game, devAway(game, t, away), t));
  const [i, setI] = useState(() => (devFlags.includes('summary') || sum.cards.length === 0 ? sum.cards.length : 0));
  const card = sum.cards[i];
  useEffect(() => {
    if (!card || devFlags.includes('still')) return;
    const id = setTimeout(() => setI((n) => n + 1), CARD_MS);
    return () => clearTimeout(id);
  }, [card]);

  const diff = sum.after - sum.before;
  return (
    <div className={`view back${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="dim" style={{ background: 'rgba(13,11,26,0.78)' }} />
      {card ? (
        <>
          <button type="button" className="card px6" aria-label="건너뛰기" onClick={() => setI(sum.cards.length)}>
            <WcCut key={card.item.id} scene={eventArtFor(card.item.template, card.item.stage)!.scene} alt={eventArtFor(card.item.template, card.item.stage)!.alt} />
            <span className="cap">
              <span className="m">
                <span className={`tag px6 t9${newsTag(card.item.tag)}`}>{card.item.tag}</span>
                <span className="t9 sub">
                  {WEEKDAY_NAMES[weekday(dateToEpochDay(card.item.date))]} {newsWhen(card)}
                </span>
              </span>
              <span className="t11b">{card.item.title}</span>
            </span>
            <span className="prog">
              {sum.cards.map((c, k) => (
                <i key={c.item.id} className={k <= i ? 'on' : ''} />
              ))}
            </span>
          </button>
        </>
      ) : (
        <div className="sum px6" role="dialog" aria-label="그동안 있었던 일">
          <span className="m">
            <span className="tag px6 t9">{sum.weekend ? '주말' : '그동안'}</span>
            <span className="t9 sub">{sum.when}</span>
          </span>
          {sum.weekend ? (
            <div className="col">
              <span className="t9 sub">주말에 나간 돈</span>
              {/* 나가는 돈은 등락 색(빨강·파랑)을 쓰지 않는다: 본문 색에 - (UI_RULES 색) */}
              <span className="t14 big">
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
          {sum.weekend
            ? sum.watch.length > 0 && (
                <div className="box px6">
                  <span className="t9 sub">{sum.nextDay}요일 장이 열리면 움직일 내 종목</span>
                  {sum.watch.map((w) => (
                    <div key={w.stock} className="r">
                      <span className="t11 nm fix">{stockOf(w.stock).name}</span>
                      <span className="t9 sub why">{w.why}</span>
                    </div>
                  ))}
                </div>
              )
            : sum.movers.length > 0 && (
                <div className="box px6">
                  <span className="t9 sub">크게 움직인 내 종목</span>
                  {sum.movers.map((m) => (
                    <div key={m.stock} className="r">
                      <span className="t11 nm">{stockOf(m.stock).name}</span>
                      <span className={`t11 ${tone(m.change)}`}>{pct(m.change)}</span>
                    </div>
                  ))}
                </div>
              )}
          {sum.happened.length > 0 && (
            <div className="box px6">
              <span className="t9 sub">그동안 있었던 일</span>
              {sum.happened.map((h, k) => (
                <div key={k} className="r">
                  <span className={`tag px6 t9${h.kind === 'life' ? '' : newsTag(h.tag)}`} style={h.kind === 'life' ? LIFE_TAG : undefined}>
                    {h.tag}
                  </span>
                  <span className="t9 nm">{h.text}</span>
                </div>
              ))}
            </div>
          )}
          {sum.line && <p className="t9 line">{sum.line}</p>}
          <button type="button" className="go px6 t11b" onClick={onDone}>
            {sum.ok}
          </button>
        </div>
      )}
    </div>
  );
}
