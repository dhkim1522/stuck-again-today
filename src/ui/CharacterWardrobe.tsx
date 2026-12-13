import type { ReactNode } from 'react';
import type { Wardrobe } from '../data/characterAppearance.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { ActionButton } from './UiChrome.tsx';
import { WardrobeOptions } from './WardrobeOptions.tsx';

export function CharacterWardrobe({ wardrobe, owned, portrait, onChange, onClose }: {
  wardrobe: Wardrobe;
  owned?: readonly WardrobeShopItemId[];
  portrait: ReactNode;
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  onClose: () => void;
}) {
  return (
    <div className="character-wardrobe">
      <div className="character-wardrobe-preview">
        {portrait}
      </div>
      <WardrobeOptions wardrobe={wardrobe} owned={owned} onChange={onChange} />
      <ActionButton onClick={onClose}>닫기</ActionButton>
    </div>
  );
}
