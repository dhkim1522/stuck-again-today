import { ACCESSORIES, OUTFITS, type CharacterMood, type Wardrobe } from '../data/characterAppearance.ts';
import veryHappy from '../assets/wardrobe/portraits/very-happy.webp';
import happy from '../assets/wardrobe/portraits/happy.webp';
import calm from '../assets/wardrobe/portraits/calm.webp';
import sad from '../assets/wardrobe/portraits/sad.webp';
import verySad from '../assets/wardrobe/portraits/very-sad.webp';
import tear from '../assets/wardrobe/portraits/tear.png';
import './character-portrait.css';

const PORTRAITS = { 'very-happy': veryHappy, happy, calm, sad, 'very-sad': verySad };

const CELL_WIDTH = 1024 / ACCESSORIES.length;
const CELL_HEIGHT = 1536 / OUTFITS.length;
const TEAR_WIDTH = 15;

// 매우 슬픔 시트의 칸별 눈물 시작점이다. 시트 전체의 픽셀 좌표다.
const TEAR_ORIGINS = {
  puffer: { headset: [149, 146], none: [477, 147], scarf: [805, 147] },
  suit: { headset: [149, 650], none: [477, 651], scarf: [805, 651] },
  cardigan: { headset: [149, 1156], none: [477, 1157], scarf: [805, 1157] },
} satisfies Record<Wardrobe['outfit'], Record<Wardrobe['accessory'], [x: number, y: number]>>;

export function CharacterPortrait({ wardrobe, mood = 'calm', label }: {
  wardrobe: Wardrobe;
  mood?: CharacterMood;
  label?: string;
}) {
  const column = ACCESSORIES.indexOf(wardrobe.accessory);
  const row = OUTFITS.indexOf(wardrobe.outfit);
  const [tearX, tearY] = TEAR_ORIGINS[wardrobe.outfit][wardrobe.accessory];
  return (
    <span className="character-portrait" data-mood={mood} data-outfit={wardrobe.outfit} data-accessory={wardrobe.accessory}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="character-portrait-cell" style={{
        backgroundImage: `url(${PORTRAITS[mood]})`,
        backgroundPosition: `${column * 50}% ${row * 50}%`,
      }}>
        {mood === 'very-sad' && (
          <img className="character-portrait-tear" src={tear} alt="" style={{
            left: `${100 * (tearX / CELL_WIDTH - column)}%`,
            top: `${100 * (tearY / CELL_HEIGHT - row)}%`,
            width: `${100 * TEAR_WIDTH / CELL_WIDTH}%`,
          }} />
        )}
      </span>
    </span>
  );
}
