import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { keepTabInside } from './dialogFocus.ts';
import { useLeave } from './motion.ts';
import { ConfirmationPanel } from './UiChrome.tsx';

type ConfirmationDialogProps = Omit<ComponentProps<typeof ConfirmationPanel>,
  'ref' | 'className' | 'onKeyDown' | 'tabIndex' | 'cancel' | 'confirm'
> & {
  placement?: 'stage' | 'inline';
  focus?: 'cancel' | 'confirm' | 'dialog';
  isolateKeyEvents?: boolean;
  cancel: Omit<ComponentProps<typeof ConfirmationPanel>['cancel'], 'ref'>;
  confirm: Omit<ComponentProps<typeof ConfirmationPanel>['confirm'], 'ref'>;
  still?: boolean;
};

export function ConfirmationDialog({
  placement = 'inline', focus = 'cancel', isolateKeyEvents = false,
  still = false, cancel, confirm, legacy = false, ...panel
}: ConfirmationDialogProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const [leaving, close] = useLeave(cancel.onClick);
  // 취소·바깥 누르기·Esc는 다른 창처럼 닫히는 연출 뒤에 닫는다. 화면 확인용(still)은 2.0에서 바로 닫는다.
  const dismiss = legacy || !still ? close : cancel.onClick;
  const atStage = placement === 'stage';
  const stage = atStage ? document.getElementById('stage') : null;

  useLayoutEffect(() => {
    const target = focus === 'dialog' ? dialog : focus === 'confirm' ? confirmButton : cancelButton;
    target.current?.focus({ preventScroll: true });
  }, [focus]);

  const layer = (
    <div className={`event-layer set-layer${atStage ? ' exit-layer' : ''}${leaving ? ' out' : ''}${still ? ' still' : ''}`}>
      <div className="scrim" aria-hidden={atStage || undefined} onClick={dismiss} />
      <ConfirmationPanel {...panel} ref={dialog} className={atStage ? 'exit-confirm' : undefined}
        legacy={legacy} tabIndex={atStage ? -1 : undefined}
        cancel={{ ...cancel, onClick: dismiss, ref: cancelButton }}
        confirm={{ ...confirm, ref: confirmButton }}
        onKeyDown={event => {
          if (isolateKeyEvents || event.key === 'Escape') event.stopPropagation();
          if (event.key === 'Escape') {
            event.preventDefault();
            dismiss();
          } else keepTabInside(event.currentTarget, event.nativeEvent);
        }} />
    </div>
  );
  if (atStage) return stage && createPortal(layer, stage);
  return layer;
}
