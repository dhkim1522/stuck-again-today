import type { RefObject } from 'react';
import { DEFAULT_WARDROBE, type CharacterMood } from '../data/characterAppearance.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { characterAge } from './characterDay.ts';
import type { Game } from './game.ts';
import { ActionButton } from './UiChrome.tsx';
import { wardrobeLabel } from './WardrobeOptions.tsx';
import './character-info.css';

const MOOD_LABELS: Record<CharacterMood, string> = {
  'very-happy': '매우 좋음',
  happy: '약간 좋음',
  calm: '보통',
  sad: '약간 슬픔',
  'very-sad': '매우 슬픔',
};

export function CharacterInfo({ game, t, mood, line, onOpenWardrobe, wardrobeButton }: {
  game: Game;
  t: GameTime;
  mood: CharacterMood;
  line: string;
  onOpenWardrobe: () => void;
  wardrobeButton: RefObject<HTMLButtonElement | null>;
}) {
  const wardrobe = game.wardrobe ?? DEFAULT_WARDROBE;
  const date = game.world.calendar.dateOf(t.day);
  const [year, month, day] = date.split('-').map(Number);
  const deadline = game.life?.deadline;
  const daysLeft = deadline ? deadline.day - t.day : 0;

  return (
    <div className="character-info-content">
      <div className="character-info-card">
        <figure className="character-info-portrait">
          <CharacterPortrait wardrobe={wardrobe} mood={mood} label={wardrobeLabel(wardrobe)} />
          <figcaption className="character-info-mood">{MOOD_LABELS[mood]}</figcaption>
        </figure>
        <dl>
          <dt>오늘 날짜</dt>
          <dd><time dateTime={date}>{year}년 {month}월 {day}일</time></dd>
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
      <ActionButton className="character-info-wardrobe" textSize="small" ref={wardrobeButton} aria-haspopup="dialog"
        onClick={onOpenWardrobe}>옷장 열기</ActionButton>
      <section className="character-day">
        <h2>오늘의 한줄평</h2>
        <p>{line}</p>
      </section>
    </div>
  );
}
