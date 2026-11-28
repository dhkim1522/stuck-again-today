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
import { ActionButton, Panel, PanelHeader } from './UiChrome.tsx';
import './weekend-place.css';

export function WeekendPlaceCard({ nextDay, moved, appointment, pending = false, onChoose, onDismiss, onReschedule }: {
  nextDay: string;
  moved: boolean;
  appointment?: { place: WeekendPlace; art: string; cost: number; minutes: number; affordable: boolean };
  pending?: boolean;
  onChoose: (place?: WeekendPlace) => void;
  onDismiss: () => void;
  onReschedule?: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const activity = appointment && WEEKEND_PLACES[appointment.place];
  useBackStep(true, 4, () => { if (!pending) onDismiss(); });
  useLayoutEffect(() => first.current?.focus({ preventScroll: true }), []);

  return (
    <div className={`event-layer life weekend-place-layer${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <Panel className="modal weekend-place-modal" role="dialog" aria-modal="true" aria-labelledby="weekend-question" onKeyDown={(e) => {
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
          {appointment && activity && (
            <ActionButton ref={appointment.affordable ? first : undefined} variant="bare" className="weekend-place"
              disabled={pending || !appointment.affordable} onClick={() => onChoose(appointment.place)}>
              <span className="weekend-place-art"><img src={appointment.art} alt="" /></span>
              <span className="weekend-place-copy">
                <span className="t11b">{activity.title}</span>
                <span className="t9 sub">{activity.description}</span>
                <span className="t9 sub">{appointment.cost ? `${won(appointment.cost)}원` : '무료'} · <ChoiceDuration minutes={appointment.minutes} /></span>
                {!appointment.affordable && <span className="t9 warn-t">현금이 부족해요</span>}
              </span>
              <Icon name="r" size={16} />
            </ActionButton>
          )}
          {(['home', 'park'] as const).map((place) => {
            const { title, description } = WEEKEND_PLACES[place];
            return (
              <ActionButton key={place} ref={place === 'home' && !appointment?.affordable ? first : undefined} disabled={pending} variant="bare" className="weekend-place" onClick={() => onChoose(place)}>
                <span className="weekend-place-art">
                  <img src={place === 'park' ? park : moved ? twoRoom : home} alt="" />
                </span>
                <span className="weekend-place-copy">
                  <span className="t11b">{title}</span>
                  <span className="t9 sub">{description}</span>
                </span>
                <Icon name="r" size={16} />
              </ActionButton>
            );
          })}
        </div>
        <div className="weekend-place-actions">
          {onReschedule && <ActionButton disabled={pending} onClick={onReschedule}>날짜를 바꾼다</ActionButton>}
          <ActionButton disabled={pending} onClick={() => onChoose()}>
            {nextDay}요일로 넘기기
          </ActionButton>
        </div>
      </Panel>
    </div>
  );
}
