export const HAIR_COLORS = ['black', 'brown'] as const;
export const OUTFITS = ['puffer', 'suit', 'cardigan'] as const;
export const BOTTOMS = ['jeans', 'slacks', 'chinos'] as const;
export const ACCESSORIES = ['headset', 'none', 'scarf'] as const;

export interface Wardrobe {
  readonly hair: typeof HAIR_COLORS[number];
  readonly outfit: typeof OUTFITS[number];
  readonly bottom: typeof BOTTOMS[number];
  readonly accessory: typeof ACCESSORIES[number];
}

export const DEFAULT_WARDROBE: Wardrobe = { hair: 'black', outfit: 'puffer', bottom: 'jeans', accessory: 'headset' };

export type CharacterMood = 'very-happy' | 'happy' | 'calm' | 'sad' | 'very-sad';
export const STRONG_MOOD_PNL = 50_000;

function hasOutfitAndAccessory(value: unknown): value is Pick<Wardrobe, 'outfit' | 'accessory'> {
  return typeof value === 'object' && value !== null &&
    'outfit' in value && OUTFITS.some(outfit => outfit === value.outfit) &&
    'accessory' in value && ACCESSORIES.some(accessory => accessory === value.accessory);
}

export function isWardrobe(value: unknown): value is Wardrobe {
  return hasOutfitAndAccessory(value) &&
    'hair' in value && HAIR_COLORS.some(hair => hair === value.hair) &&
    'bottom' in value && BOTTOMS.some(bottom => bottom === value.bottom);
}

/** 이전 판에서 한 벌로 저장한 차림을 같은 모습의 네 부위로 복원한다. */
export function restoreWardrobe(value: unknown): Wardrobe | undefined {
  if (isWardrobe(value)) return value;
  if (!hasOutfitAndAccessory(value) || 'hair' in value || 'bottom' in value) return;
  const { outfit, accessory } = value;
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
