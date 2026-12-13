import type { CharacterMood, Wardrobe } from '../data/characterAppearance.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { ActionButton } from './UiChrome.tsx';
import { wardrobeLabel, WardrobeOptions } from './WardrobeOptions.tsx';

export function CharacterWardrobe({ wardrobe, age, mood, onChange, onClose }: {
  wardrobe: Wardrobe;
  age: number;
  mood: CharacterMood;
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  onClose: () => void;
}) {
  return (
    <div className="character-wardrobe">
      <div className="character-wardrobe-preview">
        <CharacterPortrait wardrobe={wardrobe} age={age} mood={mood} label={wardrobeLabel(wardrobe)} />
      </div>
      <WardrobeOptions wardrobe={wardrobe} onChange={onChange} />
      <ActionButton onClick={onClose}>닫기</ActionButton>
    </div>
  );
}
