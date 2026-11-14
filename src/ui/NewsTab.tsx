// 뉴스 탭: 지난 소식이 날짜별로 쌓인다. 누르면 그때의 모달을 다시 본다. 시안: docs/pixel/phone.src.html
// 열어 보지 않은 소식에는 빨간 점. "내 종목만"은 가진 종목과 그 업종, 시장 전체 소식.

import { useState } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { tone } from './format.ts';
import type { Game } from './game.ts';
import { stockOf } from './market.ts';
import { moveText, newsMove, newsWhen, recentNews, type NewsEntry } from './news.ts';

export function NewsTab({ game, t, onOpen }: { game: Game; t: GameTime; onOpen: (e: NewsEntry) => void }) {
  const [mine, setMine] = useState(false);
  const held = Object.keys(game.account.holdings);
  const heldSectors = new Set(held.map((id) => stockOf(id).sector));
  const relevant = (e: NewsEntry) =>
    e.item.stock ? held.includes(e.item.stock) : e.item.layer === 'macro' || e.item.sectors.some((s) => heldSectors.has(s));
  const groups = recentNews(t)
    .map((g) => ({ ...g, items: mine ? g.items.filter(relevant) : g.items }))
    .filter((g) => g.items.length);

  return (
    <div className="pane">
      <div className="ttl">
        <span className="t14">뉴스</span>
      </div>
      <div className="chips pane-chips" role="group" aria-label="소식 범위">
        <button type="button" className="chip t9 px6" aria-pressed={!mine} onClick={() => setMine(false)}>
          전체
        </button>
        <button type="button" className="chip t9 px6" aria-pressed={mine} onClick={() => setMine(true)}>
          내 종목만
        </button>
      </div>
      {groups.length === 0 && (
        <div className="empty">
          <span className="t11">{mine ? '내 종목 소식이 아직 없어요' : '아직 소식이 없어요'}</span>
          <span className="t9 sub">{mine ? '가진 종목과 그 업종의 소식이 여기 모여요' : '새 소식이 나오면 여기 쌓여요'}</span>
        </div>
      )}
      {groups.map((g) => (
        <div key={g.date} className="news-day">
          <div className="t9 sub day">{g.label}</div>
          {g.items.map((e) => {
            const m = newsMove(e, t);
            return (
              <button key={e.item.id} type="button" className="news px6" onClick={() => onOpen(e)}>
                <span className="m">
                  <span className={`tag px6 t9${e.item.tag === '소문' ? '' : ' off'}`}>{e.item.tag}</span>
                  <span className="t9 sub">{newsWhen(e)}</span>
                  {!game.seen.includes(e.item.id) && <i className="new" aria-label="새 소식" />}
                </span>
                <span className="t11">{e.item.title}</span>
                <span className={`t9 ${tone(m.change)}`}>{moveText(m)}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** 오늘 나온 소식 중 아직 열어 보지 않은 것이 있나 (뉴스 탭의 빨간 점) */
export function hasUnseen(game: Game, t: GameTime): boolean {
  const today = recentNews(t, 1)[0];
  return !!today && today.label === '오늘' && today.items.some((e) => !game.seen.includes(e.item.id));
}
