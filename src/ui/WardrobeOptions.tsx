import { ACCESSORIES, BOTTOMS, HAIR_COLORS, OUTFITS, type Wardrobe } from '../data/characterAppearance.ts';
import { CompactFilterButton } from './UiChrome.tsx';
import './wardrobe-options.css';

const HAIR_LABELS = { black: '검은 머리', brown: '밤갈색 머리' };
const OUTFIT_LABELS = { puffer: '노란 패딩', suit: '정장 재킷', cardigan: '가디건', hoodie: '회색 후드 집업' };
const BOTTOM_LABELS = { jeans: '청바지', slacks: '정장 바지', chinos: '면바지', 'light-jeans': '연청바지' };
const ACCESSORY_LABELS = { headset: '빨간 헤드셋', none: '없음', scarf: '남색 목도리', beanie: '주황 비니' };

export function wardrobeLabel({ hair, outfit, bottom, accessory }: Wardrobe) {
  const labels = [HAIR_LABELS[hair], OUTFIT_LABELS[outfit], BOTTOM_LABELS[bottom]];
  if (accessory !== 'none') labels.push(ACCESSORY_LABELS[accessory]);
  return labels.join(', ');
}

export function WardrobeOptions({ wardrobe, onChange, disabled }: {
  wardrobe: Wardrobe;
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  disabled?: boolean;
}) {
  function options<Slot extends keyof Wardrobe>(slot: Slot, legend: string, values: readonly Wardrobe[Slot][],
    labels: Record<Wardrobe[Slot], string>) {
    return (
      <fieldset className="wardrobe-options" data-slot={slot} disabled={disabled}>
        <legend>{legend}</legend>
        <div className="wardrobe-choices">
          {values.map(value => (
            <CompactFilterButton key={value} selected={wardrobe[slot] === value}
              onClick={() => onChange({ ...wardrobe, [slot]: value }, slot)}>{labels[value]}</CompactFilterButton>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <>
      {options('hair', '머리', HAIR_COLORS, HAIR_LABELS)}
      {options('outfit', '상의', OUTFITS, OUTFIT_LABELS)}
      {options('bottom', '하의', BOTTOMS, BOTTOM_LABELS)}
      {options('accessory', '액세서리', ACCESSORIES, ACCESSORY_LABELS)}
    </>
  );
}
