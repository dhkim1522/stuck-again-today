import calm from '../assets/redesign/character-info/calm.webp';
import happy from '../assets/redesign/character-info/happy.webp';
import sad from '../assets/redesign/character-info/sad.webp';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { characterAge, characterDay } from './characterDay.ts';
import type { Game } from './game.ts';
import './character-info.css';

const PORTRAITS = {
  calm: { image: calm, alt: '평온한 표정의 캐릭터' },
  happy: { image: happy, alt: '웃는 표정의 캐릭터' },
  sad: { image: sad, alt: '울먹이는 표정의 캐릭터' },
};

export function CharacterInfo({ game, t }: { game: Game; t: GameTime }) {
  const date = game.world.calendar.dateOf(t.day);
  const [year, month, day] = date.split('-').map(Number);
  const deadline = game.life?.deadline;
  const daysLeft = deadline ? deadline.day - t.day : 0;
  const { mood, line } = characterDay(game.account, game.world, t);
  const { image, alt } = PORTRAITS[mood];

  return (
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
  );
}
