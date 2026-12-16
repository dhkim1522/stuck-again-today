import type { ComponentProps, MouseEventHandler, ReactNode } from 'react';
import { chapterEdition } from '../edition.ts';
import { Icon } from './art.tsx';
import { newsTag, pct, tone } from './format.ts';
import { ActionButton, StatusBadge } from './UiChrome.tsx';
import './article-row.css';

type ArticleRowProps = { id: string; title: string } & (
  | {
    onClick: MouseEventHandler<HTMLButtonElement>;
    tag?: string;
    when?: string;
    dateTime?: string;
    context?: string;
    unseen?: boolean;
    move?: { label: string; change: number };
    confirmation?: 'unread' | 'read';
  }
  | {
    onClick?: never;
    status: ComponentProps<typeof StatusBadge>;
    detail: ReactNode;
  }
);

export function ArticleRow(props: ArticleRowProps) {
  const { id, title, onClick } = props;
  const status = 'status' in props ? props.status : undefined;
  const unseen = 'unseen' in props && props.unseen;
  const confirmation = 'confirmation' in props && props.confirmation;
  const heading = (
    <span className="article-head">
      <span className="article-title">{title}</span>
      {status && <StatusBadge {...status} />}
      {unseen && <i className="article-unseen" role="img" aria-label="새 소식" />}
      {confirmation && <span className="article-confirmation">{confirmation === 'read' ? '확인함' : '확인하기'}</span>}
      {onClick && <Icon name="r" size={20} />}
    </span>
  );
  if (!onClick) {
    return (
      <div className="article-row article-row-readonly">
        {heading}
        <span className="article-details"><span className="sub">{props.detail}</span></span>
      </div>
    );
  }
  const { tag, when, dateTime, context, move } = props;
  return (
    <ActionButton variant="listRow" className="article-row" data-news-id={id} aria-haspopup="dialog" onClick={onClick}>
      {heading}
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
