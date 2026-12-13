import type { ReactNode } from 'react';
import type { Wardrobe } from '../data/characterAppearance.ts';
import { ActionButton } from './UiChrome.tsx';
import { WardrobeOptions } from './WardrobeOptions.tsx';

export function CharacterWardrobe({ wardrobe, portrait, onChange, onClose }: {
  wardrobe: Wardrobe;
  portrait: ReactNode;
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  onClose: () => void;
}) {
  return (
    <div className="character-wardrobe">
      <div className="character-wardrobe-preview">
        {portrait}
      </div>
      <WardrobeOptions wardrobe={wardrobe} onChange={onChange} />
      <ActionButton onClick={onClose}>닫기</ActionButton>
    </div>
  );
}
