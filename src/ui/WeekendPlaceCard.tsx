import { useLayoutEffect, useRef } from 'react';
import home from '../assets/redesign/scenes/homeNight.png';
import twoRoom from '../assets/redesign/scenes/homeNightTwo.png';
import park from '../assets/weekend/park.png';
import { WEEKEND_PLACES, type WeekendPlace } from '../data/weekend.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { Icon } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { devFlags } from './game.ts';
import { won } from './format.ts';
import { PanelHeader } from './UiChrome.tsx';
import './weekend-place.css';

export function WeekendPlaceCard({ nextDay, moved, appointment, pending = false, onChoose, onDismiss }: {
  nextDay: string;
  moved: boolean;
  appointment?: { art: string; cost: number; minutes: number; affordable: boolean };
  pending?: boolean;
  onChoose: (place?: WeekendPlace) => void;
  onDismiss: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useBackStep(true, 4, () => { if (!pending) onDismiss(); });
  useLayoutEffect(() => first.current?.focus({ preventScroll: true }), []);

  return (
    <div className={`event-layer life weekend-place-layer${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal ui-panel weekend-place-modal" role="dialog" aria-modal="true" aria-labelledby="weekend-question" onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (!pending) onDismiss();
        } else {
          keepTabInside(e.currentTarget, e.nativeEvent);
        }
      }}>
        <PanelHeader title="주말" />
        <div className="weekend-places">
          <h2 className="t11b" id="weekend-question">이번 주말, 어디에서 보낼까요?</h2>
          {appointment && (
            <button type="button" className="weekend-place ui-action" disabled={pending || !appointment.affordable} onClick={() => onChoose('blind-date')}>
              <span className="weekend-place-art"><img src={appointment.art} alt="" /></span>
              <span className="weekend-place-copy">
                <span className="t11b">{WEEKEND_PLACES['blind-date'].title}</span>
                <span className="t9 sub">{WEEKEND_PLACES['blind-date'].description}</span>
                <span className="t9 sub">{won(appointment.cost)}원 · <ChoiceDuration minutes={appointment.minutes} /></span>
                {!appointment.affordable && <span className="t9 warn-t">현금이 부족해요</span>}
              </span>
              <Icon name="r" size={16} />
            </button>
          )}
          {(['home', 'park'] as const).map((place) => {
            const { title, description } = WEEKEND_PLACES[place];
            return (
              <button key={place} ref={place === 'home' ? first : undefined} type="button" disabled={pending} className="weekend-place ui-action" onClick={() => onChoose(place)}>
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
          <button type="button" className="btn ui-action t11" disabled={pending} onClick={() => onChoose()}>
            {nextDay}요일로 넘기기
          </button>
        </div>
      </div>
    </div>
  );
}
