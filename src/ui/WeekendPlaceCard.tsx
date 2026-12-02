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

type WeekendActivity = { place: WeekendPlace; art: string; cost: number; minutes: number; affordable: boolean };

export function WeekendPlaceCard({ nextDay, moved, appointment, activities = [], pending = false, onChoose, onDismiss, onReschedule }: {
  nextDay: string;
  moved: boolean;
  appointment?: WeekendActivity;
  activities?: readonly WeekendActivity[];
  pending?: boolean;
  onChoose: (place?: WeekendPlace) => void;
  onDismiss: () => void;
  onReschedule?: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const plans = appointment ? [appointment, ...activities] : activities;
  const firstPlan = plans.find(plan => plan.affordable);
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
          {plans.map(plan => (
            <ActionButton key={plan.place} ref={plan === firstPlan ? first : undefined} variant="bare" className="weekend-place"
              disabled={pending || !plan.affordable} onClick={() => onChoose(plan.place)}>
              <span className="weekend-place-art"><img src={plan.art} alt="" /></span>
              <span className="weekend-place-copy">
                <span className="t11b">{WEEKEND_PLACES[plan.place].title}</span>
                <span className="t9 sub">{WEEKEND_PLACES[plan.place].description}</span>
                <span className="t9 sub">{plan.cost ? `${won(plan.cost)}원` : '무료'}{plan.minutes > 0 && <> · <ChoiceDuration minutes={plan.minutes} /></>}</span>
                {!plan.affordable && <span className="t9 warn-t">현금이 부족해요</span>}
              </span>
              <Icon name="r" size={16} />
            </ActionButton>
          ))}
          {(['home', 'park'] as const).map((place) => {
            const { title, description } = WEEKEND_PLACES[place];
            return (
              <ActionButton key={place} ref={place === 'home' && !firstPlan ? first : undefined} disabled={pending} variant="bare" className="weekend-place" onClick={() => onChoose(place)}>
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
