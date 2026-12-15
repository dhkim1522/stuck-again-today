import type { ReactNode } from 'react';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { ActionButton, ActionRow } from './UiChrome.tsx';

type LifeChoiceAction = {
  key: string;
  label: string;
  minutes?: number;
  detail?: ReactNode;
  detailTone?: string;
  disabled?: boolean;
  variant?: 'primary';
  onClick: () => void;
};

export function LifeChoiceActions({ choices, className }: { choices: readonly LifeChoiceAction[]; className?: string }) {
  const classes = className ? `life-choice-actions ${className}` : 'life-choice-actions';
  return (
    <ActionRow className={classes} data-layout={choices.length > 2 ? 'grid' : undefined}>
      {choices.map(({ key, label, minutes, detail, detailTone, disabled, variant, onClick }) => (
        <ActionButton key={key} disabled={disabled} variant={variant} onClick={onClick}>
          {label}
          <ChoiceDuration minutes={minutes} />
          {detail != null && <span className={detailTone ? `life-choice-cost ${detailTone}` : 'life-choice-cost'}>{detail}</span>}
        </ActionButton>
      ))}
    </ActionRow>
  );
}
