import type { MouseEventHandler } from 'react';
import { chapterEdition } from '../edition.ts';
import { Icon } from './art.tsx';
import { newsTag, pct, tone } from './format.ts';
import { ActionButton, StatusBadge } from './UiChrome.tsx';
import './article-row.css';

export function ArticleRow({ id, title, tag, when, dateTime, context, unseen, move, confirmation, onClick }: {
  id: string;
  title: string;
  tag?: string;
  when?: string;
  dateTime?: string;
  context?: string;
  unseen?: boolean;
  move?: { label: string; change: number };
  confirmation?: 'unread' | 'read';
  onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <ActionButton variant="listRow" className="article-row" data-news-id={id} aria-haspopup="dialog" onClick={onClick}>
      <span className="article-head">
        <span className="article-title">{title}</span>
        {unseen && <i className="article-unseen" role="img" aria-label="새 소식" />}
        {confirmation && <span className="article-confirmation">{confirmation === 'read' ? '확인함' : '확인하기'}</span>}
        <Icon name="r" size={20} />
      </span>
      {(tag || when || context || move) && (
        <span className="article-details">
          {(tag || when || context) && (
            <span className="article-meta">
              {tag && (chapterEdition
                ? <StatusBadge label={tag} />
                : <span className={`tag px6${newsTag(tag)}`}>{tag}</span>)}
              {when && (dateTime
                ? <time className="sub" dateTime={dateTime}>{when}</time>
                : <span className="sub">{when}</span>)}
              {context && <span className="sub">{context}</span>}
            </span>
          )}
          {move && (
            <span className="article-move">
              <span className="sub">{move.label}</span>
              <strong className={tone(move.change)}>{pct(move.change)}</strong>
            </span>
          )}
        </span>
      )}
    </ActionButton>
  );
}
