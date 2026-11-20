import { useLayoutEffect, useRef } from 'react';
import home from '../assets/redesign/scenes/homeNight.png';
import twoRoom from '../assets/redesign/scenes/homeNightTwo.png';
import park from '../assets/weekend/park.png';
import { WEEKEND_PLACES, type WeekendPlace } from '../data/weekend.ts';
import { Icon } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { devFlags } from './game.ts';
import { PanelHeader } from './UiChrome.tsx';
import './weekend-place.css';

export function WeekendPlaceCard({ nextDay, moved, onChoose, onDismiss }: {
  nextDay: string;
  moved: boolean;
  onChoose: (place?: WeekendPlace) => void;
  onDismiss: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useBackStep(true, 4, onDismiss);
  useLayoutEffect(() => first.current?.focus({ preventScroll: true }), []);

  return (
    <div className={`event-layer life weekend-place-layer${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal ui-panel weekend-place-modal" role="dialog" aria-modal="true" aria-labelledby="weekend-question" onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onDismiss();
        } else {
          keepTabInside(e.currentTarget, e.nativeEvent);
        }
      }}>
        <PanelHeader title="주말" />
        <div className="weekend-places">
          <h2 className="t11b" id="weekend-question">이번 주말, 어디에서 보낼까요?</h2>
          {(['home', 'park'] as const).map((place) => {
            const { title, description } = WEEKEND_PLACES[place];
            return (
              <button key={place} ref={place === 'home' ? first : undefined} type="button" className="weekend-place ui-action" onClick={() => onChoose(place)}>
                <span className="weekend-place-art">
                  <img src={place === 'park' ? park : moved ? twoRoom : home} alt="" />
                </span>
                <span className="weekend-place-copy">
                  <span className="t11b">{title}</span>
                  <span className="t9 sub">{description}</span>
                </span>
                <Icon name="r" size={16} />
              </button>
            );
          })}
        </div>
        <div className="weekend-place-actions">
          <button type="button" className="btn ui-action t11" onClick={() => onChoose()}>
            {nextDay}요일로 넘기기
          </button>
        </div>
      </div>
    </div>
  );
}
