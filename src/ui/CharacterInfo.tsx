import type { ReactNode, RefObject } from 'react';
import type { CharacterMood } from '../data/characterAppearance.ts';
import { WARDROBE_SHOP_OPENS_AT } from '../data/wardrobeShop.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { Icon } from './art.tsx';
import { employmentMode } from '../engine/employment.ts';
import { EMPLOYMENT_COPY } from '../data/employmentCopy.ts';
import type { Game } from './game.ts';
import { ActionButton } from './UiChrome.tsx';
import './character-info.css';

const MOOD_LABELS: Record<CharacterMood, string> = {
  'very-happy': '매우 기쁨',
  happy: '기쁨',
  calm: '평온',
  sad: '슬픔',
  'very-sad': '매우 슬픔',
};

export function CharacterInfo({ game, t, age, mood, line, portrait, onOpenWardrobe, wardrobeButton, onOpenShop, shopButton, onOpenCareer, careerButton }: {
  game: Game;
  t: GameTime;
  age: number;
  mood: CharacterMood;
  line: string;
  portrait: ReactNode;
  onOpenWardrobe: () => void;
  wardrobeButton: RefObject<HTMLButtonElement | null>;
  onOpenShop: () => void;
  shopButton: RefObject<HTMLButtonElement | null>;
  onOpenCareer?: () => void;
  careerButton?: RefObject<HTMLButtonElement | null>;
}) {
  const date = game.world.calendar.dateOf(t.day);
  const [year, month, day] = date.split('-').map(Number);
  const deadline = game.life?.deadline;
  const daysLeft = deadline ? deadline.day - t.day : 0;
  const hasShop = age >= WARDROBE_SHOP_OPENS_AT;

  return (
    <div className="character-info-content">
      <div className="character-info-card">
        <figure className="character-info-portrait">
          {portrait}
          <figcaption className="character-info-mood">{MOOD_LABELS[mood]}</figcaption>
        </figure>
        <dl>
          <dt>오늘 날짜</dt>
          <dd><time dateTime={date}>{year}년 {month}월 {day}일</time></dd>
          <dt>나이</dt>
          <dd className="character-age">{age}세</dd>
          <dt>지금의 삶</dt>
          <dd>{EMPLOYMENT_COPY[employmentMode(game.account)]}</dd>
          {deadline && <>
            <dt>남은 거래일</dt>
            <dd>{daysLeft > 0 ? `${daysLeft}일` : `오늘 ${formatMinute(deadline.minute)} 정산`}</dd>
          </>}
        </dl>
      </div>
      <div className={hasShop || onOpenCareer ? 'character-info-wardrobe-actions' : undefined}>
        <ActionButton className="character-info-wardrobe" textSize="small" ref={wardrobeButton} aria-haspopup="dialog"
          onClick={onOpenWardrobe}>
          {hasShop && (
            <svg className="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 7a3 3 0 0 1 6 0c0 1.5-1.2 2-3 3v2L3 18c-1 .7-.5 2 1 2h16c1.5 0 2-1.3 1-2l-9-6"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          내 모습
        </ActionButton>
        {hasShop && <ActionButton className="wardrobe-shop-entry" textSize="small" ref={shopButton}
          aria-haspopup="dialog" onClick={onOpenShop}>
          <Icon name="bag" size={18} />
          상점
        </ActionButton>}
        {onOpenCareer && <ActionButton textSize="small" ref={careerButton} aria-haspopup="dialog"
          onClick={onOpenCareer}>
          {EMPLOYMENT_COPY.career}
        </ActionButton>}
      </div>
      <section className="character-day">
        <h2>오늘의 한 줄 평</h2>
        <p>{line}</p>
      </section>
    </div>
  );
}
