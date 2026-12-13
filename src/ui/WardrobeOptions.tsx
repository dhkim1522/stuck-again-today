import { ACCESSORIES, BOTTOMS, HAIR_COLORS, OUTFITS, type Wardrobe } from '../data/characterAppearance.ts';
import { WARDROBE_SHOP_ITEMS, wardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { CompactFilterButton } from './UiChrome.tsx';
import './wardrobe-options.css';

const HAIR_LABELS = { black: '검은 머리', brown: '밤갈색 머리' };
const OUTFIT_LABELS: Partial<Record<Wardrobe['outfit'], string>> = { puffer: '노란 패딩', suit: '정장 재킷', cardigan: '가디건', hoodie: '회색 후드 집업' };
const BOTTOM_LABELS: Partial<Record<Wardrobe['bottom'], string>> = { jeans: '청바지', slacks: '정장 바지', chinos: '면바지', 'light-jeans': '연청바지' };
const ACCESSORY_LABELS: Partial<Record<Wardrobe['accessory'], string>> = { headset: '빨간 헤드셋', none: '없음', scarf: '남색 목도리', beanie: '주황 비니' };

export function wardrobeLabel({ hair, outfit, bottom, accessory }: Wardrobe) {
  const labels = [
    HAIR_LABELS[hair],
    OUTFIT_LABELS[outfit] ?? wardrobeShopItem(outfit)?.label,
    BOTTOM_LABELS[bottom] ?? wardrobeShopItem(bottom)?.label,
  ];
  if (accessory !== 'none') labels.push(ACCESSORY_LABELS[accessory] ?? wardrobeShopItem(accessory)?.label);
  return labels.join(', ');
}

export function WardrobeOptions({ wardrobe, owned = [], onChange, disabled }: {
  wardrobe: Wardrobe;
  owned?: readonly WardrobeShopItemId[];
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  disabled?: boolean;
}) {
  const purchased = WARDROBE_SHOP_ITEMS.filter(item => owned.includes(item.id));
  function options<Slot extends keyof Wardrobe>(slot: Slot, legend: string, values: readonly Wardrobe[Slot][],
    labels: Partial<Record<Wardrobe[Slot], string>>) {
    return (
      <fieldset className="wardrobe-options" data-slot={slot} disabled={disabled}>
        <legend>{legend}</legend>
        <div className="wardrobe-choices">
          {values.map(value => (
            <CompactFilterButton key={value} selected={wardrobe[slot] === value}
              onClick={() => onChange({ ...wardrobe, [slot]: value }, slot)}>{labels[value] ?? wardrobeShopItem(value)?.label}</CompactFilterButton>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <>
      {options('hair', '머리', HAIR_COLORS, HAIR_LABELS)}
      {options('outfit', '상의', [...OUTFITS, ...purchased.filter(item => item.slot === 'outfit').map(item => item.id)], OUTFIT_LABELS)}
      {options('bottom', '하의', [...BOTTOMS, ...purchased.filter(item => item.slot === 'bottom').map(item => item.id)], BOTTOM_LABELS)}
      {options('accessory', '액세서리', [...ACCESSORIES, ...purchased.filter(item => item.slot === 'accessory').map(item => item.id)], ACCESSORY_LABELS)}
    </>
  );
}
