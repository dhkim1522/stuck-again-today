import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { chapterEdition } from '../edition.ts';
import { CHAPTER_SPEEDS, SPEEDS, setSpeed, type Game } from './game.ts';
import { Icon } from './art.tsx';
import { track } from './metrics.ts';
import { CompactFilterButton } from './UiChrome.tsx';

export function SpeedSeg({ game, disabled, onChange }: { game: Game; disabled: boolean; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const choicesId = useId();
  const expanded = open && !disabled;
  const speed = game.clock.speed;
  const next = SPEEDS.find((option) => option > speed) ?? SPEEDS[0]!;

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!expanded) return;
    const activeChoice = choices.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    (activeChoice ?? choices.current?.querySelector('button'))?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [expanded]);

  const choose = (value: number) => {
    track('speed', { x: value });
    setSpeed(game, value);
    onChange();
    if (expanded) {
      setOpen(false);
      trigger.current?.focus();
    }
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  };

  const moveChoice = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
    const current = buttons.findIndex((button) => button === event.target);
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowLeft': nextIndex = (current - 1 + buttons.length) % buttons.length; break;
      case 'ArrowRight': nextIndex = (current + 1) % buttons.length; break;
      case 'Home': nextIndex = 0; break;
      case 'End': nextIndex = buttons.length - 1; break;
      default: return;
    }
    event.preventDefault();
    buttons[nextIndex]?.focus();
  };

  return (
    <div
      className="speed"
      ref={root}
      onKeyDown={handleKey}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="speed-toggle px6 t9"
        ref={trigger}
        disabled={disabled}
        aria-label={chapterEdition ? `배속 ${speed}배` : `배속 ${speed}배, 누르면 ${next}배`}
        aria-expanded={chapterEdition ? expanded : undefined}
        aria-controls={expanded ? choicesId : undefined}
        onClick={() => chapterEdition ? setOpen(!expanded) : choose(next)}
      >
        <Icon name="fast-forward" size={20} />
        <span>x{speed}</span>
      </button>
      {expanded && (
        <div ref={choices} id={choicesId} className="speed-choices ui-filter-group" role="group" aria-label="배속 설정" onKeyDown={moveChoice}>
          {CHAPTER_SPEEDS.map((value) => (
            <CompactFilterButton
              key={value}
              className="speed-choice"
              aria-label={`${value}배속`}
              selected={value === speed}
              onClick={() => choose(value)}
            >
              {value}배
            </CompactFilterButton>
          ))}
        </div>
      )}
    </div>
  );
}
