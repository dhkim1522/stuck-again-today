// 뉴스 탭: 지난 소식이 날짜별로 쌓인다. 누르면 그때의 모달을 다시 본다. 시안: docs/pixel/phone.src.html
// 열어 보지 않은 소식에는 빨간 점. "내 종목 관련"은 가진 종목과 그 업종, 시장 전체 소식.

import { chapterEdition } from '../edition.ts';
import { useLayoutEffect, useRef, useState } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { dateLabel } from './format.ts';
import { ArticleRow } from './ArticleRow.tsx';
import type { Game } from './game.ts';
import { affectsOrder } from './breaking.ts';
import { CompactFilterButton, EmptyState } from './UiChrome.tsx';
import { newsMove, newsWhen, recentNews, type NewsEntry } from './news.ts';

export function NewsTab({ game, t, onOpen, hidden }: { game: Game; t: GameTime; onOpen: (e: NewsEntry, trigger: HTMLButtonElement) => void; hidden: boolean }) {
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
  const chapterDate = chapterEdition ? game.world.calendar.dateOf(game.account.startDay) : undefined;
  const allGroups = recentNews(t, undefined, game.world, chapterDate);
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
          {g.items.map((entry) => (
            <ArticleRow key={entry.item.id} id={entry.item.id} title={entry.item.title} tag={entry.item.tag}
              when={newsWhen(entry)} unseen={!game.seen.includes(entry.item.id)} move={newsMove(entry, t, game.world)}
              onClick={event => {
                lastArticle.current = event.currentTarget;
                onOpen(entry, event.currentTarget);
              }} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** 오늘 나온 소식 중 아직 열어 보지 않은 것이 있나 (뉴스 탭의 빨간 점) */
export function hasUnseen(game: Game, t: GameTime): boolean {
  const chapterDate = chapterEdition ? game.world.calendar.dateOf(game.account.startDay) : undefined;
  const today = recentNews(t, chapterEdition ? 2 : 1, game.world, chapterDate)[0];
  return !!today && today.label === '오늘' && today.items.some((e) => !game.seen.includes(e.item.id));
}
