import { useLayoutEffect, useRef, type RefObject } from 'react';
import calm from '../assets/redesign/character-info/calm.webp';
import happy from '../assets/redesign/character-info/happy.webp';
import sad from '../assets/redesign/character-info/sad.webp';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { Icon } from './art.tsx';
import { characterAge, characterDay } from './characterDay.ts';
import { keepTabInside } from './dialogFocus.ts';
import type { Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { PanelHeader } from './UiChrome.tsx';
import './character-info.css';

const PORTRAITS = {
  calm: { image: calm, alt: '평온한 표정의 캐릭터' },
  happy: { image: happy, alt: '웃는 표정의 캐릭터' },
  sad: { image: sad, alt: '울먹이는 표정의 캐릭터' },
};

export function CharacterInfoButton({ buttonRef, pressed, onPress }: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  pressed: boolean;
  onPress: () => void;
}) {
  return (
    <button type="button" className="hbtn" ref={buttonRef} aria-label="내 정보" aria-haspopup="dialog" aria-expanded={pressed} aria-pressed={pressed} onClick={onPress}>
      <Icon name="person" />
    </button>
  );
}

export function CharacterInfo({ game, t, swap, closer, onClose }: {
  game: Game;
  t: GameTime;
  swap: boolean;
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
  useLayoutEffect(() => {
    panel.current?.querySelector('button')?.focus({ preventScroll: true });
  }, []);

  const date = game.world.calendar.dateOf(t.day);
  const [year, month, day] = date.split('-').map(Number);
  const deadline = game.life?.deadline;
  const daysLeft = deadline ? deadline.day - t.day : 0;
  const { mood, line } = characterDay(game.account, game.world, t);
  const { image, alt } = PORTRAITS[mood];

  return (
    <>
      <div className={`nb-shade${leaving ? ' out' : swap ? '' : ' in'}`} aria-hidden="true" onClick={close} />
      <div ref={panel} className={`nb character-info ui-panel ${leaving ? 'out' : 'in'}`} role="dialog" aria-modal="true" aria-label="내 정보" inert={leaving} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          close();
        } else {
          keepTabInside(event.currentTarget, event.nativeEvent);
        }
      }}>
        <PanelHeader title="내 정보" closeLabel="내 정보 닫기" onClose={close} />
        <div className="character-info-content">
          <div className="character-info-card">
            <div className="character-info-portrait">
              {game.appearance
                ? <CharacterPortrait appearance={game.appearance} mood={mood} label={alt} />
                : <img src={image} alt={alt} />}
            </div>
            <dl>
              <dt>오늘 날짜</dt>
              <dd><time dateTime={date}>{year}년<br />{month}월 {day}일</time></dd>
              <dt>나이</dt>
              <dd className="character-age">{game.life?.age ?? characterAge(date)}세</dd>
              <dt>지금의 삶</dt>
              <dd>{game.account.retired ? '은퇴 후' : '직장 생활 중'}</dd>
              {deadline && <>
                <dt>남은 거래일</dt>
                <dd>{daysLeft > 0 ? `${daysLeft}일` : `오늘 ${formatMinute(deadline.minute)} 정산`}</dd>
              </>}
            </dl>
          </div>
          <section className="character-day">
            <h2>오늘의 한줄평</h2>
            <p>{line}</p>
          </section>
        </div>
      </div>
    </>
  );
}
