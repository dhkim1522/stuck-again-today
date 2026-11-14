// 돌아왔을 때와 주말 주마등. 시안: docs/pixel/flow.src.html "돌아왔을 때"
// 그사이 큰 소식의 수채화가 제목과 함께 2.6초씩 스쳐 가고(누르면 건너뜀), 마지막에 요약 한 장.

import { useEffect, useState } from 'react';
import { EVENT_ART } from '../data/eventArt.ts';
import { WEEKDAY_NAMES, dateToEpochDay, weekday } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { backDate, backSummary, type Away } from './back.ts';
import { WcCut } from './EventModal.tsx';
import { dateLabel, pct, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { newsWhen } from './news.ts';

const CARD_MS = 2600;
const LIFE_TAG = { background: '#2e6b58', color: 'var(--ink)' };

export function BackView({ game, t, away, onDone }: { game: Game; t: GameTime; away: Away; onDone: () => void }) {
  // 들어온 순간의 요약을 그대로 둔다 (보는 동안 시계가 흘러도 바뀌지 않게)
  const [sum] = useState(() => backSummary(game, away, t));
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
            <WcCut key={card.item.id} scene={EVENT_ART[card.item.template]!.scene} alt={EVENT_ART[card.item.template]!.alt} />
            <span className="cap">
              <span className="m">
                <span className="tag px6 t9 off">{card.item.tag}</span>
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
          <span className="t9 skip">누르면 건너뛰어요</span>
        </>
      ) : (
        <div className="sum px6" role="dialog" aria-label="그사이 있었던 일">
          <span className="m">
            <span className="tag px6 t9">{away.weekend ? '주말 지남' : '돌아옴'}</span>
            <span className="t9 sub">
              {dateLabel(backDate(t))} · {sum.gap}
            </span>
          </span>
          <div className="col">
            <span className="t9 sub">그사이 내 자산</span>
            <span className={`t14 big ${tone(Math.round(diff))}`}>
              {diff > 0 ? '+' : diff < 0 ? '-' : ''}
              {won(Math.abs(diff))}
              <small>원</small>
            </span>
            <span className={`t11 ${tone(Math.round(diff))}`}>
              {won(sum.before)}원 → {won(sum.after)}원
            </span>
          </div>
          {sum.movers.length > 0 && (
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
              <span className="t9 sub">그사이 있었던 일</span>
              {sum.happened.map((h, k) => (
                <div key={k} className="r">
                  <span className={`tag px6 t9${h.kind === 'off' ? ' off' : ''}`} style={h.kind === 'life' ? LIFE_TAG : undefined}>
                    {h.tag}
                  </span>
                  <span className="t9 nm">{h.text}</span>
                </div>
              ))}
            </div>
          )}
          <button type="button" className="go px6 t11b" onClick={onDone}>
            하루 시작하기
          </button>
        </div>
      )}
    </div>
  );
}
