import type { ComponentPropsWithRef } from 'react';
import { IconButton } from './UiChrome.tsx';
import './back-button.css';

type BackButtonProps = Omit<ComponentPropsWithRef<'button'>, 'aria-label' | 'children' | 'type'> & {
  label: string;
  showLabel?: boolean;
};

export function BackButton({ label, showLabel, className, ...button }: BackButtonProps) {
  const classes = [showLabel && 'ui-back-button-labeled', className].filter(Boolean).join(' ') || undefined;
  return (
    <IconButton {...button} className={classes} icon="back" label={label}>
      {showLabel && <span className="t9" aria-hidden="true">{label}</span>}
    </IconButton>
  );
}
