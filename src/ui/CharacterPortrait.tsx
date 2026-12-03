import { ACCESSORIES, OUTFITS, type CharacterMood, type Wardrobe } from '../data/characterAppearance.ts';
import veryHappy from '../assets/wardrobe/portraits/very-happy.webp';
import happy from '../assets/wardrobe/portraits/happy.webp';
import calm from '../assets/wardrobe/portraits/calm.webp';
import sad from '../assets/wardrobe/portraits/sad.webp';
import verySad from '../assets/wardrobe/portraits/very-sad.webp';
import './character-portrait.css';

const PORTRAITS = { 'very-happy': veryHappy, happy, calm, sad, 'very-sad': verySad };

export function CharacterPortrait({ wardrobe, mood = 'calm', label }: {
  wardrobe: Wardrobe;
  mood?: CharacterMood;
  label?: string;
}) {
  const column = ACCESSORIES.indexOf(wardrobe.accessory);
  const row = OUTFITS.indexOf(wardrobe.outfit);
  return (
    <span className="character-portrait" data-mood={mood} data-outfit={wardrobe.outfit} data-accessory={wardrobe.accessory}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="character-portrait-cell" style={{
        backgroundImage: `url(${PORTRAITS[mood]})`,
        backgroundPosition: `${column * 50}% ${row * 50}%`,
      }} />
    </span>
  );
}
