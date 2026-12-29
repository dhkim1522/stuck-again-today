import { useLayoutEffect, useRef, type Ref } from 'react';
import home from '../assets/redesign/scenes/homeNight.png';
import twoRoom from '../assets/redesign/scenes/homeNightTwo.png';
import park from '../assets/weekend/park.png';
import racecourseWinter from '../assets/weekend/racecourse-card-winter.webp';
import racecourse from '../assets/weekend/racecourse-card.webp';
import { WEEKEND_PLACES, type WeekendPlace } from '../data/weekend.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { Icon } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { devFlags } from './game.ts';
import { choiceWon } from './format.ts';
import { ActionButton, Panel, PanelHeader } from './UiChrome.tsx';
import './weekend-place.css';

type WeekendActivity = { place: WeekendPlace; art: string; cost: number; minutes: number; affordable: boolean };

function WeekendPlaceButton({ place, art, details, raceEntry = false, disabled, onClick, ref }: {
  place: WeekendPlace;
  art: string;
  details?: Pick<WeekendActivity, 'cost' | 'minutes' | 'affordable'>;
  raceEntry?: boolean;
  disabled: boolean;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  const { title, description } = WEEKEND_PLACES[place];
  return (
    <ActionButton ref={ref} variant="bare" className={raceEntry ? 'weekend-place weekend-race-place' : 'weekend-place'} disabled={disabled} onClick={onClick}>
      <span className="weekend-place-art"><img src={art} alt="" /></span>
      <span className="weekend-place-copy">
        <span className="t11b">{title}</span>
        <span className="t9 sub">{description}</span>
        {details && (
          <>
            <span className="t9 sub">{details.cost ? choiceWon(details.cost) : '무료'}{details.minutes > 0 && <> · <ChoiceDuration minutes={details.minutes} /></>}</span>
            {!details.affordable && <span className="t9 warn-t">현금이 부족해요</span>}
          </>
        )}
      </span>
      <Icon name="r" size={16} />
    </ActionButton>
  );
}

export function WeekendPlaceCard({ nextDay, winter = false, moved, appointment, activities = [], pending = false, feedback, onChoose, onDismiss, onReschedule, onRace, focusRace = false }: {
  nextDay: string;
  winter?: boolean;
  moved: boolean;
  appointment?: WeekendActivity;
  activities?: readonly WeekendActivity[];
  pending?: boolean;
  feedback?: string;
  onChoose: (place?: WeekendPlace) => void;
  onDismiss: () => void;
  onReschedule?: () => void;
  onRace?: () => void;
  focusRace?: boolean;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const race = useRef<HTMLButtonElement>(null);
  const plans = appointment ? [appointment, ...activities] : activities;
  const firstPlan = plans.find(plan => plan.affordable);
  useBackStep(true, 4, () => { if (!pending) onDismiss(); }, true);
  useLayoutEffect(() => {
    if (focusRace && race.current) race.current.focus();
    else first.current?.focus({ preventScroll: true });
  }, [focusRace, feedback]);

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
          {feedback && <p className="t9 warn-t" role="alert">{feedback}</p>}
          {plans.map(plan => (
            <WeekendPlaceButton key={plan.place} ref={plan === firstPlan ? first : undefined} place={plan.place} art={plan.art}
              details={plan} disabled={pending || !plan.affordable} onClick={() => onChoose(plan.place)} />
          ))}
          <WeekendPlaceButton ref={!firstPlan ? first : undefined} place="home" art={moved ? twoRoom : home}
            disabled={pending} onClick={() => onChoose('home')} />
          <WeekendPlaceButton place="park" art={park} disabled={pending} onClick={() => onChoose('park')} />
          {onRace && (
            <WeekendPlaceButton ref={race} place="racecourse" art={winter ? racecourseWinter : racecourse} raceEntry disabled={pending} onClick={onRace} />
          )}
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
