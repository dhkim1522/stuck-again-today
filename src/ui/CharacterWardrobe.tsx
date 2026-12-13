import type { CharacterMood, Wardrobe } from '../data/characterAppearance.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { ActionButton } from './UiChrome.tsx';
import { wardrobeLabel, WardrobeOptions } from './WardrobeOptions.tsx';

export function CharacterWardrobe({ wardrobe, age, mood, onChange, onWear, saving, failed }: {
  wardrobe: Wardrobe;
  age: number;
  mood: CharacterMood;
  onChange: (wardrobe: Wardrobe) => void;
  onWear: () => void;
  saving: boolean;
  failed: boolean;
}) {
  return (
    <form className="character-wardrobe" onSubmit={event => { event.preventDefault(); onWear(); }}>
      <div className="character-wardrobe-preview">
        <CharacterPortrait wardrobe={wardrobe} age={age} mood={mood} label={wardrobeLabel(wardrobe)} />
      </div>
      <WardrobeOptions wardrobe={wardrobe} onChange={onChange} disabled={saving} />
      {failed && <p className="t9 lobby-save-error" role="alert">옷차림을 저장할 수 없어요. 다시 시도해 주세요.</p>}
      <ActionButton type="submit" variant="primary" disabled={saving}>{saving ? '저장 중…' : '입기'}</ActionButton>
    </form>
  );
}
