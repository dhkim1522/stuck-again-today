// 속보는 기사를 바로 열고, 새 기사 묶음의 첫 소식에 신호음을 한 번 낸다.
// 주문과 무관한 소식은 위쪽 알림 한 줄로 표시한다.
// 속보에서는 기사를 읽고, 관련 종목은 주식에서 확인한다.

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { SoundId } from '../data/sounds.ts';
import { eventArtFor } from '../data/eventArt.ts';
import { chapterEdition } from '../edition.ts';
import type { GameTime } from '../engine/clock.ts';
import { AnnouncementIntraday, AnnouncementOpening, AnnouncementPending } from './CompanyAnnouncement.tsx';
import { Icon } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { ownText, subjectOf, verdictOf, verdictText } from './breaking.ts';
import { keepTabInside } from './dialogFocus.ts';
import { devFlags, type Game } from './game.ts';
import type { NewsEntry } from './news.ts';
import { eventImageUrl, loadLegacyScene } from './watercolor.ts';
import { reducedMotion, useLeave } from './motion.ts';
import { play } from './sound.ts';
import {
  intradayAnnouncementResult, intradayCompanyNewsBody, publicationDateTime, publicationLabel, publicationTime, scheduledNotice, scheduledResult,
} from './scheduledCompanyNews.ts';
import { ActionButton, Panel, PanelHeader, StatusBadge } from './UiChrome.tsx';
import './event-layout.css';
import './console-dialogs.css';

/** 이미지가 준비된 장면은 사건 창과 도감에서 같은 파일을 쓴다. */
export function WcCut({ scene, alt }: { scene: string; alt: string }) {
  const url = eventImageUrl(scene);
  const [failed, setFailed] = useState<string>();
  return (
    <div className="cut">
      {url && url !== failed ? (
        <img
          src={url}
          alt={alt}
          decoding="async"
          onError={() => setFailed(url)}
        />
      ) : <LegacyCut key={scene} scene={scene} alt={alt} />}
    </div>
  );
}

/** 기존 수채화 한 컷. 글꼴이 온 뒤에 칠하고 1초에 12장으로 움직인다. */
function LegacyCut({ scene, alt }: { scene: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let alive = true;
    void loadLegacyScene(scene).then((sc) => {
      if (!alive || !sc || !ref.current) return;
      const c: Record<string, HTMLCanvasElement> = {};
      for (const k of ['back', 'clouds', 'front', 'fx', 'paper']) {
        const cv = document.createElement('canvas');
        cv.className = k;
        ref.current.appendChild(cv);
        c[k] = cv;
      }
      const frame = sc.setup(c, 2);
      const t0 = performance.now();
      let last = -1e9;
      const loop = (ms: number) => {
        if (ms - last >= (reducedMotion() ? 600 : 83)) {
          last = ms;
          frame((ms - t0) / 1000 + 3);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    const container = ref.current;
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      container?.replaceChildren();
    };
  }, [scene]);
  return <div className="wc" ref={ref} role="img" aria-label={alt} />;
}

function findTitleSubject(title: string, name: string, isSector: boolean) {
  if (!name) return;
  const index = title.indexOf(name);
  if (index >= 0) return { index, name };
  if (!isSector || !name.includes('·')) return;

  // 제목에 복합 업종명의 한 부분만 쓴 경우, 처음 등장한 부분을 강조한다.
  let first: { index: number; name: string } | undefined;
  for (const part of name.split('·')) {
    const at = /^[A-Za-z]+$/.test(part)
      ? title.search(new RegExp('\\b' + part + '\\b'))
      : title.indexOf(part);
    if (at >= 0 && (!first || at < first.index)) first = { index: at, name: part };
  }
  return first;
}

export function EventModal({
  game,
  entry,
  at,
  cue,
  covered = false,
  returnFocus,
  onClose,
  onRelated,
}: {
  game: Game;
  entry: NewsEntry;
  at: GameTime;
  cue?: SoundId;
  covered?: boolean;
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onRelated?: () => void;
}) {
  const { item } = entry;
  const titleId = useId();
  const art = eventArtFor(item.template, item.stage);
  const subject = subjectOf(item);
  const verdict = verdictOf(item);
  const vText = verdictText(item);
  const own = ownText(item, game.account);
  const publication = game.life && item.layer === 'company' && item.tag === '공식 발표' ? publicationTime(entry) : undefined;
  const pending = game.life && scheduledNotice(game.world, entry, at);
  const result = publication && scheduledResult(game.world, game.account, entry, at);
  const intraday = publication && intradayAnnouncementResult(game.world, game.account, entry, at);
  const ownBadge = !result && !intraday && own && (subject?.kind === 'stock' && own.startsWith('보유 ') ? '보유 종목' : own);
  const titleSubject = subject && findTitleSubject(item.title, subject.name, subject.kind === 'sector');
  // 닫을 때는 살짝 내려가며 사라진 뒤 닫힌다
  const [leaving, close] = useLeave(onClose, entry);

  const layer = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const related = useRef(false);
  useLayoutEffect(() => {
    if (!cue || covered) return;
    let active = true;
    let stop: (() => void) | undefined;
    // 개발판에서 화면을 다시 연결해도 표시된 기사 한 건에만 신호를 붙인다.
    queueMicrotask(() => { if (active) stop = play(cue); });
    return () => {
      active = false;
      stop?.();
    };
  }, [cue, item.id]);
  useBackStep(!covered && !leaving, 5, close);

  useLayoutEffect(() => {
    const root = layer.current!;
    const previous = returnFocus ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    return () => {
      window.requestAnimationFrame(() => {
        const active = document.activeElement;
        // 이어서 다른 기사가 열리면 그 창의 초점을 유지한다.
        if (root.isConnected || (active && active !== document.body && !root.contains(active))) return;
        const original = previous?.isConnected && previous !== document.body && !previous.closest('[inert]') ? previous : null;
        const fallback = () => document.querySelector<HTMLElement>('.sheet.open .portfolio-header button, .sheet .peek-row');
        (related.current ? fallback() : original ?? fallback())?.focus({ preventScroll: true });
      });
    };
  }, [returnFocus]);
  useLayoutEffect(() => {
    if (covered) return;
    const target = leaving ? layer.current : dialog.current;
    target?.focus({ preventScroll: true });
  }, [covered, leaving]);
  useEffect(() => {
    if (covered) return;
    const root = layer.current!;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!leaving) close();
      }
      keepTabInside(root, e);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [covered, leaving, close]);

  const articleMetadata = (
    <div className="band">
      {chapterEdition
        ? <StatusBadge label={item.tag} />
        : <span className={`t9 stg px6${item.tag === '소문' ? ' rumor' : ''}`}>{item.tag}</span>}
      {vText && <span className="t11b vd">{vText}</span>}
      {subject && !titleSubject && (
        <span className="t9 stg px6 news-subject">{subject.kind === 'stock' ? '종목' : '업종'} · {subject.name}</span>
      )}
      {publication && (
        <time className="news-published-time" dateTime={publicationDateTime(publication)}>{publicationLabel(publication)}</time>
      )}
      {ownBadge && <span className="t9 own px6">{ownBadge}</span>}
    </div>
  );

  return (
    <div
      ref={layer}
      className={`event-layer brk${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}
      tabIndex={-1}
      inert={covered}
    >
      <div className="scrim" onClick={close} />
      <Panel ref={dialog} className={`modal nw ${verdict}`} data-scope={item.layer} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} inert={leaving}>
        <PanelHeader title="속보" icon="radio" closeLabel="속보 닫기" onClose={close} />
        {!chapterEdition && articleMetadata}
        <div className="news-article" role="region" aria-label="기사 본문" tabIndex={0}>
          {chapterEdition && articleMetadata}
          <div className="why">
            <h2 className="t11b hd" id={titleId}>
              {titleSubject ? (
                <>
                  {item.title.slice(0, titleSubject.index)}
                  <strong className="news-subject">{titleSubject.name}</strong>
                  {item.title.slice(titleSubject.index + titleSubject.name.length)}
                </>
              ) : item.title}
            </h2>
            {intraday && <AnnouncementIntraday result={intraday} />}
            <p className="t9 txt">{intraday ? intradayCompanyNewsBody(item) : item.body}</p>
          </div>
          {pending && <AnnouncementPending schedule={pending} showSource />}
          {art && <WcCut scene={art.scene} alt={art.alt} />}
          {result && <AnnouncementOpening result={result} />}
        </div>
        <div className="news-actions">
          <ActionButton variant={onRelated ? 'secondary' : 'primary'} onClick={close}>
            {onRelated ? '닫기' : '요약으로'}
          </ActionButton>
          {onRelated && (
            <ActionButton variant="primary" className="news-related" onClick={() => {
              related.current = true;
              onRelated();
            }}>
              관련 종목 보기
            </ActionButton>
          )}
        </div>
      </Panel>
    </div>
  );
}

/** 폰 위쪽 알림. 열 수 있는 상태에서만 버튼으로 표시한다. */
export interface TopAlertItem {
  tag: string;
  title: string;
  life?: boolean;
  /** 친구 딱지 (친구가 시작했을 때, V3-3. 새 메시지, 2026-11-16) */
  friend?: boolean;
  /** 딱지 옆 작은 이름 (없으면 앱 이름 "주식". 친구 메시지는 "메시지") */
  app?: string;
  /** 이름표 색. 들고 있는 종목의 급등(up)·급락(down) 알림(이슈 #354) */
  tone?: 'up' | 'down';
  open?: () => void;
}

export function TopAlert({ item, phoneOpen, placement }: { item: TopAlertItem; phoneOpen: boolean; placement: 'scene' | 'phone' }) {
  const open = chapterEdition && phoneOpen ? undefined : item.open;
  const cls = `alert px6${devFlags.includes('still') ? ' still' : ''}`;
  const content = chapterEdition ? (
    <>
      <StatusBadge label={item.tag} tone={item.tone} />
      <span className="ttl-line">{item.title}</span>
      {open && <Icon name="r" size={18} />}
    </>
  ) : (
    <>
      <span className={`tag px6 t9${item.life ? ' life' : ''}${item.friend ? ' friend' : ''}${item.tag === '공식 발표' ? ' official' : ''}${item.tone ? ` ${item.tone}` : ''}`}>{item.tag}</span>
      <span className="tt col">
        {item.open && <span className="t9 app-name">{item.app ?? '주식'}</span>}
        <span className="t9 ttl-line">{item.title}</span>
      </span>
      {item.open && <Icon name="r" size={18} />}
    </>
  );
  if (!open) return <div className={cls} role="status" data-placement={placement}>{content}</div>;
  return (
    <button type="button" className={cls} aria-label={`${item.tag} · ${item.title} 보기`} onClick={open}>
      {content}
    </button>
  );
}
