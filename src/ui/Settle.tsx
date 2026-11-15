// 20시 결산 모달. 시안: docs/pixel/daily.src.html
// 오늘의 손익, 게임이 써 주는 "오늘의 한 줄"(주인공 얼굴과 함께), 총자산, 가진 종목의 하루, 오늘 있었던 일.
// 닫으면 장면에 잠자기 버튼이 생긴다(UI_RULES "장면 위 표시").

import { useLayoutEffect, useRef } from 'react';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { WEEKDAY_NAMES, dateToEpochDay, weekday } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import type { DayRecord } from '../engine/player.ts';
import { Logo } from './art.tsx';
import { pct, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { recentNews } from './news.ts';
import { heroSprite } from './pixel.ts';
import { useLeave } from './motion.ts';

/** 주인공 얼굴 (물린 날은 고개를 떨구고 눈물 한 방울) */
function Face({ bad }: { bad: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    const { rows, map } = heroSprite();
    g.clearRect(0, 0, 22, 20);
    g.fillStyle = bad ? '#3c456e' : '#6258a0';
    g.fillRect(1, 0, 20, 20);
    g.fillRect(0, 1, 22, 18);
    rows.slice(0, 15).forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const c = map[ch];
        if (!c) return;
        g.fillStyle = c;
        g.fillRect(x - 5 + (bad ? 1 : 0), y + (bad ? 5 : 3), 1, 1);
      }),
    );
    g.fillStyle = '#ee8430';
    g.fillRect(4, bad ? 19 : 18, 13, 2);
    if (bad) {
      g.fillStyle = '#8cc4ff';
      g.fillRect(17, 15, 1, 2);
      g.fillRect(17, 18, 1, 1);
    }
  }, [bad]);
  return <canvas ref={ref} width={22} height={20} aria-hidden="true" />;
}

const LIFE_TAG = { background: '#2e6b58', color: 'var(--ink)' };

export function SettleModal({ game, t, rec, onClose }: { game: Game; t: GameTime; rec: DayRecord; onClose: () => void }) {
  const ed = dateToEpochDay(rec.date);
  const [, m, d] = rec.date.split('-').map(Number);
  const up = rec.pnl >= 0;
  const held = new Set(rec.holdings.map((h) => h.stock));

  // 오늘 있었던 일: 가진 종목 소식과 시장 전체 소식, 생활 카드, 월급·월세. 많으면 넷까지
  const events: { tag: string; kind: 'rumor' | 'off' | 'life'; text: string }[] = [];
  for (const g of rec.day === t.day ? recentNews(t, 1) : []) {
    if (g.date !== rec.date) continue;
    for (const e of g.items) {
      if ((e.item.stock && held.has(e.item.stock)) || e.item.layer === 'macro') {
        events.push({ tag: e.item.tag, kind: e.item.tag === '소문' ? 'rumor' : 'off', text: e.item.title });
      }
    }
  }
  for (const e of game.account.ledger.filter((x) => x.day === rec.day)) {
    if (e.kind === 'salary') events.push({ tag: '생활', kind: 'life', text: `월급 +${won(e.amount)}원` });
    if (e.kind === 'rent') events.push({ tag: '생활', kind: 'life', text: `월세 -${won(-e.amount)}원` });
  }
  for (const c of game.account.cards.filter((x) => x.day === rec.day)) {
    const card = LIFE_CARDS.find((x) => x.id === c.card);
    if (card) events.push({ tag: '생활', kind: 'life', text: card.title.replaceAll('{stock}', c.stock ? stockOf(c.stock).name : '') });
  }

  const [leaving, close] = useLeave(onClose, rec);

  return (
    <div className={`event-layer settle${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal settle-modal px6" role="dialog" aria-label="오늘의 결산">
        <div className="top">
          <span className="tag px6 t9">결산</span>
          <span className="t9 sub">
            {m}월 {d}일 {WEEKDAY_NAMES[weekday(ed)]}요일 · 장 마감
          </span>
        </div>
        <div className="pnl">
          <span className="t9 sub">오늘의 손익</span>
          <span className={`t14 big ${tone(rec.pnl)}`}>
            {rec.pnl > 0 ? '+' : rec.pnl < 0 ? '-' : ''}
            {won(Math.abs(rec.pnl))}
            <small>원</small>
          </span>
          <span className={`t11 ${tone(rec.pnl)}`}>어제보다 {pct(rec.pnlRate)}</span>
        </div>
        <div className="say px6">
          <Face bad={!up} />
          <span className="tx">
            <span className="t9 sub">오늘의 한 줄</span>
            <span className="t11">{rec.line}</span>
          </span>
        </div>
        <div className="box px6">
          <div className="kv">
            <span className="t9 sub">총자산</span>
            <span className="t11">{won(rec.total)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">그중 현금</span>
            <span className={`t9${rec.cash < 0 ? ' up' : ''}`}>{won(rec.cash)}원</span>
          </div>
        </div>
        <span className="t9 sub lab">가진 종목의 하루</span>
        <div className="rows">
          {rec.holdings.length === 0 && <span className="t9 sub">가진 종목이 없었어요</span>}
          {rec.holdings
            .slice()
            .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
            .slice(0, 4)
            .map((h) => (
              <div key={h.stock} className="r">
                <Logo stock={stockOf(h.stock)} size={28} />
                <span className="t11 nm">{stockOf(h.stock).name}</span>
                <span className={`t11 ${tone(h.change)}`}>{pct(h.change)}</span>
              </div>
            ))}
        </div>
        {events.length > 0 && (
          <>
            <span className="t9 sub lab">오늘 있었던 일</span>
            <div className="rows">
              {events.slice(0, 4).map((e, i) => (
                <div key={i} className="r">
                  <span className={`tag px6 t9${e.kind === 'off' ? ' off' : ''}`} style={e.kind === 'life' ? LIFE_TAG : undefined}>
                    {e.tag}
                  </span>
                  <span className="t9 nm">{e.text}</span>
                </div>
              ))}
            </div>
          </>
        )}
        <button type="button" className="ok px6 t11b" onClick={() => close()}>
          닫기
        </button>
      </div>
    </div>
  );
}
