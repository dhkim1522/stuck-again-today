import { useId, useLayoutEffect, useRef } from 'react';
import freeMorning from '../assets/ending/freeMorning.webp';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { FULL_VERSION_COPY as COPY } from './fullVersion.ts';
import './full-version.css';

export type FullVersionDialogProps = {
  /** store는 앱의 결제, web-trial은 웹 체험판의 앱 안내다. */
  mode: 'store' | 'web-trial';
  /** 스토어가 준 가격 문자열. null이면 아직 받는 중이다. */
  price: string | null;
  priceFailed?: boolean;
  /** 결제 결과처럼 창 안에 잠깐 보일 한 줄. */
  notice?: string | null;
  busy?: boolean;
  /** 승인을 기다리는 구매가 있다. 다른 안내가 없을 때 대기 안내를 보인다. */
  pending?: boolean;
  storeUrl?: string | null;
  onBuy: () => void;
  onRestore: () => void;
  onRetry: () => void;
  onLater: () => void;
};

/** 35세부터 게임 전체를 여는 한 번 결제 창. 뒤의 방은 부르는 쪽이 멈춰 둔다. */
export function FullVersionDialog({
  mode, price, priceFailed = false, notice, busy = false, pending = false, storeUrl,
  onBuy, onRestore, onRetry, onLater,
}: FullVersionDialogProps) {
  const panel = useRef<HTMLElement>(null);
  const titleId = useId();
  const noteId = useId();
  const store = mode === 'store';
  const message = notice ?? (store && pending ? COPY.pending : store && priceFailed ? COPY.priceFailed : null);
  // 처리 중에도 나갈 수 있다. 늦게 끝난 결과는 부르는 쪽이 기록한다.
  const later = () => onLater();

  useBackStep(true, 4, later);
  useLayoutEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  // 처리 중에 누른 버튼이 잠기거나 바뀌면 초점이 창 밖으로 빠지므로 창에 되돌린다.
  useLayoutEffect(() => {
    const node = panel.current;
    const active = document.activeElement;
    if (!node || node.contains(active) && !(active instanceof HTMLButtonElement && active.disabled)) return;
    node.focus({ preventScroll: true });
  });

  return (
    <div className="full-version-layer">
      <div className="full-version-frame">
      <article ref={panel} className="full-version-card" role="dialog" aria-modal="true"
        aria-labelledby={titleId} aria-describedby={noteId} aria-busy={busy || undefined} tabIndex={-1}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            later();
          } else keepTabInside(event.currentTarget, event.nativeEvent);
        }}>
        <figure className="full-version-art">
          <img src={freeMorning} alt="" decoding="async" />
          <h1 id={titleId} className="full-version-title">
            <span aria-hidden="true">✦</span>{COPY.title}<span aria-hidden="true">✦</span>
          </h1>
        </figure>
        <p className="full-version-body">{COPY.body}</p>
        <small id={noteId} className="full-version-note">{store ? COPY.note : COPY.webNote}</small>
        <p className="full-version-notice" role="status" aria-live="polite">{message}</p>
        <footer className="full-version-actions" data-single={!store || undefined}>
          {store && (priceFailed
            ? <button type="button" className="full-version-buy" disabled={busy} onClick={onRetry}>
              <strong>{COPY.retry}</strong>
            </button>
            : <button type="button" className="full-version-buy" disabled={busy || price === null}
              aria-label={price === null ? COPY.loading : `${COPY.buyLabel} ${price}`} onClick={onBuy}>
              {price === null ? <span>{COPY.loading}</span> : <strong>{price}</strong>}
            </button>)}
          {!store && storeUrl && (
            <a className="full-version-buy" href={storeUrl} target="_blank" rel="noopener noreferrer">
              <strong>{COPY.store}</strong>
            </a>)}
          {store && <button type="button" className="full-version-plain" disabled={busy} onClick={onRestore}>{COPY.restore}</button>}
          <button type="button" className="full-version-plain" onClick={later}>{COPY.later}</button>
        </footer>
      </article>
      </div>
    </div>
  );
}
