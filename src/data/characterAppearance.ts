import { wardrobeShopItem, type WardrobeShopItem, type WardrobeShopItemId } from './wardrobeShop.ts';

const LEGACY_OUTFITS = ['puffer', 'suit', 'cardigan'] as const;
const LEGACY_ACCESSORIES = ['headset', 'none', 'scarf'] as const;

export const HAIR_COLORS = ['black', 'brown'] as const;
export const OUTFITS = [...LEGACY_OUTFITS, 'hoodie'] as const;
export const BOTTOMS = ['jeans', 'slacks', 'chinos', 'light-jeans'] as const;
export const ACCESSORIES = [...LEGACY_ACCESSORIES, 'beanie'] as const;

type ShopId<Slot extends WardrobeShopItem['slot']> = Extract<WardrobeShopItem, { slot: Slot }>['id'];

export interface Wardrobe {
  readonly hair: typeof HAIR_COLORS[number];
  readonly outfit: typeof OUTFITS[number] | ShopId<'outfit'>;
  readonly bottom: typeof BOTTOMS[number] | ShopId<'bottom'>;
  readonly accessory: typeof ACCESSORIES[number] | ShopId<'accessory'>;
}

export const DEFAULT_WARDROBE: Wardrobe = { hair: 'black', outfit: 'puffer', bottom: 'jeans', accessory: 'headset' };

export type CharacterMood = 'very-happy' | 'happy' | 'calm' | 'sad' | 'very-sad';
export const STRONG_MOOD_PNL = 50_000;

export function isWardrobe(value: unknown): value is Wardrobe {
  return typeof value === 'object' && value !== null &&
    'outfit' in value && (OUTFITS.some(outfit => outfit === value.outfit) || wardrobeShopItem(value.outfit)?.slot === 'outfit') &&
    'accessory' in value && (ACCESSORIES.some(accessory => accessory === value.accessory) || wardrobeShopItem(value.accessory)?.slot === 'accessory') &&
    'hair' in value && HAIR_COLORS.some(hair => hair === value.hair) &&
    'bottom' in value && (BOTTOMS.some(bottom => bottom === value.bottom) || wardrobeShopItem(value.bottom)?.slot === 'bottom');
}

export function canWearWardrobe(wardrobe: Wardrobe, owned: readonly WardrobeShopItemId[] = []) {
  return [wardrobe.outfit, wardrobe.bottom, wardrobe.accessory].every(id => {
    const item = wardrobeShopItem(id);
    return !item || owned.includes(item.id);
  });
}

/** 이전 판에서 한 벌로 저장한 차림을 같은 모습의 네 부위로 복원한다. */
export function restoreWardrobe(value: unknown): Wardrobe | undefined {
  if (isWardrobe(value)) return value;
  if (typeof value !== 'object' || value === null || 'hair' in value || 'bottom' in value ||
    !('outfit' in value) || !('accessory' in value)) return;
  const outfit = LEGACY_OUTFITS.find(outfit => outfit === value.outfit);
  const accessory = LEGACY_ACCESSORIES.find(accessory => accessory === value.accessory);
  if (!outfit || !accessory) return;
  return { hair: 'black', outfit, bottom: outfit === 'suit' ? 'slacks' : 'jeans', accessory };
}

export const HAIR_STYLES = ['parted', 'natural', 'wavy', 'short'] as const;
export const FACE_STYLES = ['basic', 'calm', 'rounded'] as const;

export interface CharacterAppearance {
  readonly hair: typeof HAIR_STYLES[number];
  readonly face: typeof FACE_STYLES[number];
}

export type StoredCharacterAppearance = CharacterAppearance | {
  readonly hair: CharacterAppearance['hair'];
  readonly face: 'glasses';
};

export function isStoredCharacterAppearance(value: unknown): value is StoredCharacterAppearance {
  return typeof value === 'object' && value !== null &&
    'hair' in value && HAIR_STYLES.some(hair => hair === value.hair) &&
    'face' in value && (value.face === 'glasses' || FACE_STYLES.some(face => face === value.face));
}
