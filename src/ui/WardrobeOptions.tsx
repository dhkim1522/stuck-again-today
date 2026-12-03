import { ACCESSORIES, OUTFITS, type Wardrobe } from '../data/characterAppearance.ts';
import { CompactFilterButton } from './UiChrome.tsx';
import './wardrobe-options.css';

const OUTFIT_LABELS = { puffer: '노란 패딩', suit: '정장', cardigan: '가디건' };
const ACCESSORY_LABELS = { headset: '빨간 헤드셋', none: '없음', scarf: '남색 목도리' };

export function wardrobeLabel({ outfit, accessory }: Wardrobe) {
  return accessory === 'none' ? OUTFIT_LABELS[outfit] : `${OUTFIT_LABELS[outfit]}, ${ACCESSORY_LABELS[accessory]}`;
}

export function WardrobeOptions({ wardrobe, onChange, disabled }: {
  wardrobe: Wardrobe;
  onChange: (wardrobe: Wardrobe) => void;
  disabled: boolean;
}) {
  return (
    <>
      <fieldset className="wardrobe-options" disabled={disabled}>
        <legend>의상</legend>
        <div className="wardrobe-choices">
          {OUTFITS.map(outfit => (
            <CompactFilterButton key={outfit} selected={wardrobe.outfit === outfit}
              onClick={() => onChange({ ...wardrobe, outfit })}>{OUTFIT_LABELS[outfit]}</CompactFilterButton>
          ))}
        </div>
      </fieldset>
      <fieldset className="wardrobe-options" disabled={disabled}>
        <legend>액세서리</legend>
        <div className="wardrobe-choices">
          {ACCESSORIES.map(accessory => (
            <CompactFilterButton key={accessory} selected={wardrobe.accessory === accessory}
              onClick={() => onChange({ ...wardrobe, accessory })}>{ACCESSORY_LABELS[accessory]}</CompactFilterButton>
          ))}
        </div>
      </fieldset>
    </>
  );
}
