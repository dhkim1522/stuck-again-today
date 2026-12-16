import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { Panel, PanelHeader } from './UiChrome.tsx';
import './event-layout.css';

type LifeChoiceDialogProps = {
  title: string;
  description: ReactNode;
  beforeTitle?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  actionsInContent?: boolean;
  hasArt: boolean;
  kind?: 'life' | 'fork';
  afterChoice?: boolean;
  focusableContent?: boolean;
  focusKey?: string;
  leaving?: boolean;
  still?: boolean;
  onDismiss?: () => void;
  hideClose?: boolean;
};

export function LifeChoiceDialog({
  title, description, beforeTitle, children, actions, actionsInContent = false, hasArt,
  kind = 'life', afterChoice = false, focusableContent = false, focusKey,
  leaving = false, still = false, onDismiss, hideClose = false,
}: LifeChoiceDialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const dismissible = onDismiss !== undefined;
  const label = kind === 'fork' ? '갈림길' : '생활';
  const cardClass = kind === 'fork' ? 'fork-modal' : 'life-choice-dialog';

  useBackStep(dismissible && !leaving, 4, () => onDismiss?.());
  useLayoutEffect(() => {
    if (dismissible) panel.current?.focus({ preventScroll: true });
  }, [dismissible, focusKey]);

  return (
    <div className={`event-layer life${leaving ? ' out' : ''}${still ? ' still' : ''}`}>
      <div className="scrim" />
      <Panel ref={panel} modal className={`card-modal scene-event-card ${cardClass}${hasArt ? ' has-life-art' : ''}`}
        role="dialog" aria-label={`${label}: ${title}`} aria-modal={dismissible || undefined} tabIndex={dismissible ? -1 : 0}
        inert={leaving}
        onKeyDown={onDismiss && (event => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onDismiss();
          } else keepTabInside(event.currentTarget, event.nativeEvent);
        })}>
        <PanelHeader title={label} icon={kind === 'fork' ? 'chart' : 'wallet'}
          closeLabel="생활 카드 닫기" onClose={hideClose ? undefined : onDismiss} />
        <div className="scene-event-content" tabIndex={focusableContent ? 0 : undefined}>
          {beforeTitle}
          <h1 className="t14 title">{title}</h1>
          <p className={`t9 txt${afterChoice ? ' swap' : ''}`} key={afterChoice ? 'after' : 'text'}>{description}</p>
          {children}
          {actionsInContent && actions}
        </div>
        {!actionsInContent && actions}
      </Panel>
    </div>
  );
}
