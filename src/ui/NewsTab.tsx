// 뉴스 탭: 지난 소식이 날짜별로 쌓인다. 누르면 그때의 모달을 다시 본다. 시안: docs/pixel/phone.src.html
// 열어 보지 않은 소식에는 빨간 점. "내 종목 관련"은 가진 종목과 그 업종, 시장 전체 소식.

import { chapterEdition } from '../edition.ts';
import { useLayoutEffect, useRef, useState } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { dateLabel, newsTag, pct, tone } from './format.ts';
import type { Game } from './game.ts';
import { affectsOrder } from './breaking.ts';
import { CompactFilterButton, EmptyState, StatusBadge } from './UiChrome.tsx';
import { newsMove, newsWhen, recentNews, type NewsEntry } from './news.ts';

export function NewsTab({ game, t, onOpen, hidden }: { game: Game; t: GameTime; onOpen: (e: NewsEntry) => void; hidden: boolean }) {
  const [mine, setMine] = useState(false);
  const lastArticle = useRef<HTMLButtonElement>(null);
  const allNewsButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!hidden && lastArticle.current?.isConnected) lastArticle.current.focus({ preventScroll: true });
  }, [hidden]);
  const held = Object.keys(game.account.holdings);
  const relevant = (e: NewsEntry) => {
    if (!e.item.impact && e.item.layer === 'macro' && !e.item.stock) return true;
    return held.some((id) => affectsOrder(e.item, id));
  };
  const allGroups = recentNews(t, undefined, game.world);
  const groups = mine ? allGroups
    .map((g) => ({ ...g, items: g.items.filter(relevant) }))
    .filter((g) => g.items.length) : allGroups;
  const showAllNews = () => {
    setMine(false);
    allNewsButton.current?.focus({ preventScroll: true });
  };

  return (
    <div className="pane news-feed" hidden={hidden}>
      <div className="news-feed-head">
        <h2 className="t14">뉴스</h2>
        <div className="ui-filter-group" role="group" aria-label="소식 범위">
          <CompactFilterButton ref={allNewsButton} selected={!mine} onClick={() => setMine(false)}>전체</CompactFilterButton>
          <CompactFilterButton selected={mine} onClick={() => setMine(true)}>내 종목 관련</CompactFilterButton>
        </div>
      </div>
      {groups.length === 0 && (chapterEdition
        ? <EmptyState icon="news" title="소식 없음"
          action={mine && allGroups.length ? { label: '전체 뉴스 보기', onClick: showAllNews } : undefined} />
        : <div className="empty"><span className="t11">소식 없음</span></div>)}
      {groups.map((g) => (
        <div key={g.date} className="news-day">
          <h3 className="day">
            {g.label === '오늘' || g.label === '어제' ? (
              <>
                <span>{g.label}</span>
                <time className="news-date-detail" dateTime={g.date}>{dateLabel(g.date)}</time>
              </>
            ) : (
              <time dateTime={g.date}>{g.label}</time>
            )}
          </h3>
          {g.items.map((e) => {
            const m = newsMove(e, t, game.world);
            return (
              <button key={e.item.id} type="button" className="news" onClick={event => {
                lastArticle.current = event.currentTarget;
                onOpen(e);
              }}>
                <span className="news-feed-title-row">
                  <span className="news-feed-title">{e.item.title}</span>
                  {!game.seen.includes(e.item.id) && <i className="new" role="img" aria-label="새 소식" />}
                </span>
                <span className="news-feed-details">
                  <span className="news-feed-move">
                    <span className="sub">{m.label}</span>
                    <strong className={tone(m.change)}>{pct(m.change)}</strong>
                  </span>
                  <span className="m news-feed-meta">
                    {chapterEdition
                      ? <StatusBadge label={e.item.tag} />
                      : <span className={`tag px6${newsTag(e.item.tag)}`}>{e.item.tag}</span>}
                    <span className="sub">{newsWhen(e)}</span>
                  </span>
                </span>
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
  const today = recentNews(t, 1, game.world)[0];
  return !!today && today.label === '오늘' && today.items.some((e) => !game.seen.includes(e.item.id));
}
