import { ACCESSORIES, BOTTOMS, HAIR_COLORS, OUTFITS, type Wardrobe } from '../data/characterAppearance.ts';
import { WARDROBE_SHOP_ITEMS, wardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { CompactFilterButton } from './UiChrome.tsx';
import './wardrobe-options.css';

export const WARDROBE_SLOTS = ['hair', 'outfit', 'bottom', 'accessory'] as const;
export const WARDROBE_SLOT_LABELS = { hair: '머리', outfit: '상의', bottom: '하의', accessory: '액세서리' };

const ITEM_LABELS: Partial<Record<Wardrobe[keyof Wardrobe], string>> = {
  black: '검은 머리', brown: '밤갈색 머리',
  puffer: '노란 패딩', suit: '정장 재킷', cardigan: '가디건', hoodie: '회색 후드 집업',
  jeans: '청바지', slacks: '정장 바지', chinos: '면바지', 'light-jeans': '연청바지',
  headset: '빨간 헤드셋', none: '없음', scarf: '남색 목도리', beanie: '주황 비니',
};

export function wardrobeItemLabel(id: Wardrobe[keyof Wardrobe]) {
  return ITEM_LABELS[id] ?? wardrobeShopItem(id)?.label;
}

export function wardrobeLabel({ hair, outfit, bottom, accessory }: Wardrobe) {
  const labels = [hair, outfit, bottom].map(wardrobeItemLabel);
  if (accessory !== 'none') labels.push(wardrobeItemLabel(accessory));
  return labels.join(', ');
}

export function wardrobeItems(owned: readonly WardrobeShopItemId[]) {
  const purchased = WARDROBE_SHOP_ITEMS.filter(item => owned.includes(item.id));
  return {
    hair: HAIR_COLORS,
    outfit: [...OUTFITS, ...purchased.filter(item => item.slot === 'outfit').map(item => item.id)],
    bottom: [...BOTTOMS, ...purchased.filter(item => item.slot === 'bottom').map(item => item.id)],
    accessory: [...ACCESSORIES, ...purchased.filter(item => item.slot === 'accessory').map(item => item.id)],
  } satisfies { [Slot in keyof Wardrobe]: readonly Wardrobe[Slot][] };
}

export function WardrobeOptions({ wardrobe, owned = [], onChange, disabled }: {
  wardrobe: Wardrobe;
  owned?: readonly WardrobeShopItemId[];
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  disabled?: boolean;
}) {
  const items = wardrobeItems(owned);
  return (
    <>
      {WARDROBE_SLOTS.map(slot => (
        <fieldset key={slot} className="wardrobe-options" data-slot={slot} disabled={disabled}>
          <legend>{WARDROBE_SLOT_LABELS[slot]}</legend>
          <div className="wardrobe-choices">
            {items[slot].map(value => (
              <CompactFilterButton key={value} selected={wardrobe[slot] === value}
                onClick={() => onChange({ ...wardrobe, [slot]: value }, slot)}>{wardrobeItemLabel(value)}</CompactFilterButton>
            ))}
          </div>
        </fieldset>
      ))}
    </>
  );
}
